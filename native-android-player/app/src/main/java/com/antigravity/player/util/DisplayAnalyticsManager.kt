package com.antigravity.player.util

import android.content.Context
import android.os.SystemClock
import com.antigravity.core.util.Logger
import com.antigravity.player.di.ServiceLocator
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import com.antigravity.cache.entity.ExibicaoEvento
import com.antigravity.sync.service.ProvaDeExibicao
import com.antigravity.sync.service.RemoteDataSource
import com.antigravity.sync.service.SessionManager
import java.util.UUID
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import org.json.JSONArray
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone

/** Regras puras do contador (testáveis sem Android). */
object AnalyticsFormat {
    /** Itens repetidos na playlist têm id "abc~1"; a exibição pertence à mídia "abc". */
    fun normalizeMediaId(id: String): String = id.substringBefore('~')

    /** O painel lê `started_at` como UTC: a data TEM que ser UTC (antes saía em hora local com sufixo "Z"). */
    fun utcTimestamp(date: Date): String =
        SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US).apply { timeZone = TimeZone.getTimeZone("UTC") }.format(date)
}

/**
 * [CONTADOR DE EXIBIÇÕES - PROVA DE EXIBIÇÃO v2 (2.4)]
 *
 * Antes: o cofre JSON gravava só no FIM, com a duração PLANEJADA e sem id (reenvio duplicava).
 * Agora cada exibição é um EVENTO na fila Room (exibicao_evento):
 *  - iniciarExibicao: ANTES do play — gera o event_id (UUID) e o started_at e grava na hora;
 *  - marcarVisivel: quando a mídia aparece — o started_at e o relógio passam a contar dali;
 *  - encerrarExibicao: ended_at + duração REAL (relógio monotônico) + resultado OK / FALHA / INTERROMPIDA;
 *  - evento que ficou aberto (app morto) vira INTERROMPIDA na próxima abertura.
 * O envio usa a v2 (idempotente por event_id) e volta sozinho para a v1 se a v2 não existir (EnvioDeExibicoes).
 */
object DisplayAnalyticsManager {

    // Cofre JSON antigo (até o 5.7.x): convertido UMA vez para a fila Room e apagado.
    private const val FILE_NAME = "analytics_vault.json"
    private const val SENDING_FILE_NAME = "analytics_vault.sending.json"
    private const val FLUSH_MIN_INTERVAL_MS = 30_000L

    private val syncMutex = Mutex()
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    /** Escritas na fila em ordem (inserir antes de fechar), sem prender a thread do laço. */
    @OptIn(ExperimentalCoroutinesApi::class)
    private val escritor = Dispatchers.IO.limitedParallelism(1)
    @Volatile private var lastFlushAt = 0L
    @Volatile private var orfaosTratados = false
    @Volatile private var envio: EnvioDeExibicoes? = null

    /** Exibição em andamento (na memória); a cópia durável está na fila Room. */
    class Exibicao internal constructor(
        val eventId: String,
        val screenId: String,
        val mediaId: String,
        val playlistId: String?,
        val zonaId: String?,
        val campanhaId: String?,
        @Volatile var inicioEpochMs: Long,
        @Volatile var inicioElapsedMs: Long
    ) {
        @Volatile internal var visivel = false
        @Volatile internal var encerrada = false
    }

    private fun screenIdSalvo(context: Context): String? =
        context.getSharedPreferences("player_prefs", Context.MODE_PRIVATE).getString("saved_screen_id", null)
            ?.takeIf { it.isNotBlank() }

    /** 1. ANTES do play. Devolve null sem tela pareada (não há a quem atribuir a prova). */
    fun iniciarExibicao(
        context: Context, mediaId: String, playlistId: String?, zonaId: String? = null, campanhaId: String? = null
    ): Exibicao? {
        val screenId = screenIdSalvo(context) ?: return null
        val app = context.applicationContext
        val ex = Exibicao(
            eventId = ProvaDeExibicao.novoEventId(),
            screenId = screenId,
            mediaId = AnalyticsFormat.normalizeMediaId(mediaId),
            playlistId = playlistId,
            zonaId = zonaId,
            campanhaId = campanhaId,
            inicioEpochMs = System.currentTimeMillis(),
            inicioElapsedMs = SystemClock.elapsedRealtime()
        )
        scope.launch(escritor) {
            try {
                tratarOrfaos(app)
                ServiceLocator.getExibicaoEventoDao(app).inserir(
                    ExibicaoEvento(
                        eventId = ex.eventId, screenId = ex.screenId, mediaId = ex.mediaId,
                        playlistId = ex.playlistId, zonaId = ex.zonaId, campanhaId = ex.campanhaId,
                        startedAt = ProvaDeExibicao.utc(ex.inicioEpochMs), endedAt = null,
                        duracaoRealMs = 0L, resultado = null, hash = null, criadoEm = System.currentTimeMillis()
                    )
                )
            } catch (e: Exception) {
                Logger.e("ANALYTICS", "Falha ao abrir evento de exibição: ${e.message}")
            }
        }
        return ex
    }

    /** 2. A mídia apareceu na tela: a exibição (e a duração) conta daqui. Só a primeira vez vale. */
    fun marcarVisivel(ex: Exibicao?) {
        if (ex == null || ex.visivel || ex.encerrada) return
        ex.visivel = true
        ex.inicioEpochMs = System.currentTimeMillis()
        ex.inicioElapsedMs = SystemClock.elapsedRealtime()
    }

    /** 3. Ao terminar (também no finally de um laço cancelado). Não suspende: seguro sob cancelamento. */
    fun encerrarExibicao(context: Context, ex: Exibicao?, resultado: String) {
        if (ex == null || ex.encerrada) return
        ex.encerrada = true
        val res = if (resultado in ProvaDeExibicao.RESULTADOS) resultado else ProvaDeExibicao.FALHA
        val duracao = ProvaDeExibicao.duracaoReal(ex.inicioElapsedMs, SystemClock.elapsedRealtime())
        val startedAt = ProvaDeExibicao.utc(ex.inicioEpochMs)
        val endedAt = ProvaDeExibicao.utc(ex.inicioEpochMs + duracao)
        val hash = ProvaDeExibicao.hash(
            SessionManager.deviceIdentityHash, ex.eventId, ex.screenId, ex.mediaId, startedAt, endedAt, duracao, res
        )
        val app = context.applicationContext
        scope.launch(escritor) {
            try {
                ServiceLocator.getExibicaoEventoDao(app).fechar(ex.eventId, startedAt, endedAt, duracao, res, hash)
            } catch (e: Exception) {
                Logger.e("ANALYTICS", "Falha ao fechar evento de exibição: ${e.message}")
            }
        }
        flushSoon(app)
    }

    /** Eventos que ficaram abertos num processo morto: INTERROMPIDA, sem inventar duração (0 ms). */
    private suspend fun tratarOrfaos(app: Context) {
        if (orfaosTratados) return
        orfaosTratados = true
        val dao = ServiceLocator.getExibicaoEventoDao(app)
        for (o in dao.abertos()) {
            val hash = ProvaDeExibicao.hash(
                SessionManager.deviceIdentityHash, o.eventId, o.screenId, o.mediaId,
                o.startedAt, o.startedAt, 0L, ProvaDeExibicao.INTERROMPIDA
            )
            dao.fechar(o.eventId, o.startedAt, o.startedAt, 0L, ProvaDeExibicao.INTERROMPIDA, hash)
        }
    }

    /** Dispara o envio em segundo plano, no máximo 1 vez a cada 30 s (o batimento cobre as falhas). */
    private fun flushSoon(appContext: Context) {
        val now = SystemClock.elapsedRealtime()
        if (lastFlushAt != 0L && now - lastFlushAt < FLUSH_MIN_INTERVAL_MS) return
        lastFlushAt = now
        scope.launch {
            try {
                syncWithDashboard(appContext)
            } catch (e: Exception) {
                Logger.e("ANALYTICS", "Flush imediato falhou: ${e.message}")
            }
        }
    }

    private fun ExibicaoEvento.paraEvento() = ProvaDeExibicao.Evento(
        eventId, screenId, mediaId, playlistId, zonaId, campanhaId, startedAt, endedAt, duracaoRealMs, resultado, hash
    )

    private fun envio(app: Context): EnvioDeExibicoes = envio ?: synchronized(this) {
        envio ?: EnvioDeExibicoes(
            fila = object : EnvioDeExibicoes.Fila {
                private val dao get() = ServiceLocator.getExibicaoEventoDao(app)
                override suspend fun fechados(limite: Int) = dao.fechados(limite).map { it.paraEvento() }
                override suspend fun fechadosOk(limite: Int) =
                    dao.fechadosCom(ProvaDeExibicao.OK, limite).map { it.paraEvento() }
                override suspend fun apagar(ids: List<String>) { if (ids.isNotEmpty()) dao.apagar(ids) }
                override suspend fun podar(corteMs: Long) {
                    val n = dao.podarAntigos(corteMs)
                    if (n > 0) Logger.w("ANALYTICS", "$n exibições com mais de 7 dias descartadas (o servidor recusa).")
                }
            },
            enviarV2 = enviarV2@{ eventos ->
                // Sem a identidade do aparelho o cabeçalho x-device-id iria com outro valor e a v2 recusaria
                // (e a fila apagaria). Então espera: as exibições ficam guardadas até a identidade existir.
                val aparelho = SessionManager.deviceIdentityHash
                    ?: return@enviarV2 RemoteDataSource.EnvioV2.Erro("identidade do aparelho ainda não carregada")
                val r = ServiceLocator.getRemoteDataSource().registrarExibicoesV2(ProvaDeExibicao.loteJson(eventos, aparelho))
                if (r is RemoteDataSource.EnvioV2.Ok) {
                    val recusados = eventos.size - r.aceitos - r.duplicados
                    Logger.i(
                        "ANALYTICS",
                        "v2: ${r.aceitos} aceitas, ${r.duplicados} já registradas" +
                            if (recusados > 0) ", $recusados recusadas pelo servidor" else ""
                    )
                }
                r
            },
            enviarV1 = { logs -> ServiceLocator.getRemoteDataSource().uploadAnalyticsBatch(logs) }
        ).also { envio = it }
    }

    /** Converte o cofre JSON antigo em eventos OK (event_id determinístico: reconverter não duplica). */
    private suspend fun converterCofreAntigo(app: Context, screenId: String) {
        for (nome in listOf(SENDING_FILE_NAME, FILE_NAME)) {
            val f = File(app.filesDir, nome)
            if (!f.exists()) continue
            val arr = try { JSONArray(f.readText()) } catch (e: Exception) { JSONArray() }
            val dao = ServiceLocator.getExibicaoEventoDao(app)
            for (i in 0 until arr.length()) {
                val o = arr.optJSONObject(i) ?: continue
                val mediaId = o.optString("media_id").takeIf { it.isNotBlank() } ?: continue
                val playedAt = o.optString("played_at").takeIf { it.isNotBlank() } ?: continue
                val ms = o.optInt("duration_seconds", 0).coerceAtLeast(0) * 1000L
                val id = UUID.nameUUIDFromBytes("$nome|$i|$screenId|$mediaId|$playedAt".toByteArray()).toString()
                val hash = ProvaDeExibicao.hash(
                    SessionManager.deviceIdentityHash, id, screenId, mediaId, playedAt, playedAt, ms, ProvaDeExibicao.OK
                )
                dao.inserir(
                    ExibicaoEvento(
                        id, screenId, mediaId, null, null, null, playedAt, playedAt, ms,
                        ProvaDeExibicao.OK, hash, System.currentTimeMillis()
                    )
                )
            }
            f.delete()
            Logger.i("ANALYTICS", "Cofre antigo ($nome) convertido: ${arr.length()} exibições na fila.")
        }
    }

    // Envio (a cada exibição, no máximo 1 a cada 30 s, e a cada batimento do PersistentHeartbeatService)
    suspend fun syncWithDashboard(context: Context) {
        val app = context.applicationContext
        syncMutex.withLock {
            try {
                withContext(escritor) {
                    screenIdSalvo(app)?.let { converterCofreAntigo(app, it) }
                    tratarOrfaos(app)
                }
                when (envio(app).enviar()) {
                    EnvioDeExibicoes.Via.V2 -> Logger.i("ANALYTICS", "Lote de exibições confirmado (v2).")
                    EnvioDeExibicoes.Via.V1 -> Logger.i("ANALYTICS", "Exibições OK enviadas pela v1 (v2 indisponível).")
                    EnvioDeExibicoes.Via.FALHOU -> Logger.e("ANALYTICS", "Envio falhou; exibições seguem na fila.")
                    EnvioDeExibicoes.Via.NADA -> Unit
                }
            } catch (e: kotlinx.coroutines.CancellationException) {
                throw e
            } catch (e: Exception) {
                Logger.e("ANALYTICS", "Erro no envio de exibições (dados preservados): ${e.message}")
            }
        }
    }
}
