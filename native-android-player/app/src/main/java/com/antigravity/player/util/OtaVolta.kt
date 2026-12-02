package com.antigravity.player.util

import android.content.Context
import com.antigravity.core.util.Logger
import com.antigravity.player.di.ServiceLocator
import com.antigravity.sync.service.SessionManager
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeoutOrNull
import java.io.File
import java.util.concurrent.atomic.AtomicBoolean

/**
 * [2.3] Volta automática de OTA (o lado Android das regras de OtaCanario).
 *
 *  1. Antes de instalar a versão nova, guarda uma cópia do APK que está rodando (files/ota/anterior.apk).
 *  2. Ao abrir uma versão nova, começa a vigia: cada queda do app (FalhaDoApp) é anotada na hora (commit).
 *  3. Mais de N quedas em M minutos: bloqueia a versão neste aparelho (o OTA não a reinstala), avisa o servidor
 *     (screens.status_note "AppUpdate" + device_logs OTA_ROLLBACK) e reinstala a anterior por cima (-d):
 *     root (`pm install -r -d`) ou app de sistema/Device Owner (sessão com pedido de downgrade). Sem nada disso o Android
 *     não deixa voltar sem apagar os dados: fica só o bloqueio + o aviso para o painel.
 */
object OtaVolta {
    private const val PREFS = "ota_vigia"
    private const val K_VISTA = "versao_vista"
    private const val K_ANTERIOR = "versao_anterior"
    private const val K_ATUALIZADO_EM = "atualizado_em"
    private const val K_QUEDAS = "quedas"
    private const val K_BLOQUEADAS = "bloqueadas"
    private const val K_PENDENTE = "volta_pendente"
    private const val K_APK_CODE = "apk_anterior_code"
    private const val ARQUIVO = "ota/anterior.apk"

    private val voltando = AtomicBoolean(false)
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    private fun prefs(ctx: Context) = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    private fun voltasKey(v: Int) = "voltas_$v"

    fun versaoAtual(): Int = com.antigravity.player.BuildConfig.VERSION_CODE

    fun bloqueada(ctx: Context, versionCode: Int): Boolean =
        versionCode in OtaCanario.lerBloqueadas(prefs(ctx).getString(K_BLOQUEADAS, null))

    /** 1. Antes de instalar: cópia do APK atual (uma vez por versão). */
    fun guardarAnterior(ctx: Context) {
        try {
            val atual = versaoAtual()
            val destino = File(ctx.filesDir, ARQUIVO)
            if (destino.exists() && destino.length() > 0L && prefs(ctx).getInt(K_APK_CODE, 0) == atual) return
            val origem = File(ctx.applicationInfo.sourceDir)
            destino.parentFile?.mkdirs()
            val tmp = File(destino.parentFile, "anterior.tmp")
            origem.inputStream().use { i -> tmp.outputStream().use { o -> i.copyTo(o) } }
            if (!tmp.renameTo(destino)) { destino.delete(); tmp.renameTo(destino) }
            prefs(ctx).edit().putInt(K_APK_CODE, atual).commit()
            Logger.i("OTA_VOLTA", "Cópia da versão $atual guardada para uma eventual volta.")
        } catch (e: Exception) {
            Logger.w("OTA_VOLTA", "Não guardei a versão atual (a volta automática fica sem APK): ${e.message}")
        }
    }

    /** 2. Ao abrir o app: versão nova começa a vigia; volta que ficou pela metade continua. */
    fun aoAbrir(ctx: Context, agoraMs: Long = System.currentTimeMillis()) {
        try {
            val p = prefs(ctx)
            val atual = versaoAtual()
            // 1ª vez com este código: a última versão executada vem do aviso de atualização (player_prefs)
            val vista = p.getInt(K_VISTA, 0).takeIf { it > 0 }
                ?: ctx.getSharedPreferences("player_prefs", Context.MODE_PRIVATE).getInt("ultima_versao_executada", 0)
            if (OtaStatus.versaoMudou(vista, atual)) {
                p.edit().putInt(K_ANTERIOR, vista).putLong(K_ATUALIZADO_EM, agoraMs).remove(K_QUEDAS)
                    .remove(K_PENDENTE).commit()
                Logger.i("OTA_VOLTA", "Versão $atual nova (antes $vista): vigiando quedas.")
            }
            if (vista != atual) p.edit().putInt(K_VISTA, atual).commit()
            if (p.getBoolean(K_PENDENTE, false)) disparar(ctx)
        } catch (e: Exception) {
            Logger.w("OTA_VOLTA", "Vigia não iniciou: ${e.message}")
        }
    }

    /** 3. Chamada de dentro do tratador de erro (FalhaDoApp): só grava, rede vai em segundo plano. */
    fun registrarQueda(ctx: Context, agoraMs: Long = System.currentTimeMillis()) {
        try {
            val p = prefs(ctx)
            val atualizadoEm = p.getLong(K_ATUALIZADO_EM, 0L)
            if (atualizadoEm <= 0L) return
            val quedas = OtaCanario.lerQuedas(p.getString(K_QUEDAS, null)) + agoraMs
            p.edit().putString(K_QUEDAS, OtaCanario.gravarQuedas(quedas)).commit()
            val atual = versaoAtual()
            if (OtaCanario.deveVoltar(atualizadoEm, quedas, agoraMs) &&
                OtaCanario.podeVoltar(atual, p.getInt(K_ANTERIOR, 0), p.getInt(voltasKey(atual), 0))
            ) {
                p.edit().putBoolean(K_PENDENTE, true).commit()
                disparar(ctx)
            }
        } catch (_: Throwable) { }
    }

    private fun disparar(ctx: Context) {
        val app = ctx.applicationContext
        scope.launch { voltar(app) }
    }

    private suspend fun voltar(ctx: Context) {
        if (!voltando.compareAndSet(false, true)) return
        try {
            val p = prefs(ctx)
            val atual = versaoAtual()
            val anterior = p.getInt(K_ANTERIOR, 0)
            val quedas = OtaCanario.quedasNaJanela(p.getLong(K_ATUALIZADO_EM, 0L), OtaCanario.lerQuedas(p.getString(K_QUEDAS, null)), System.currentTimeMillis())
            // Antes de tudo (instalar encerra o processo): bloqueia a versão e conta a volta.
            val bloqueadas = OtaCanario.lerBloqueadas(p.getString(K_BLOQUEADAS, null)) + atual
            p.edit().putString(K_BLOQUEADAS, OtaCanario.gravarBloqueadas(bloqueadas))
                .putInt(voltasKey(atual), p.getInt(voltasKey(atual), 0) + 1)
                .putBoolean(K_PENDENTE, false).commit()

            val apk = File(ctx.filesDir, ARQUIVO)
            val temApk = apk.exists() && apk.length() > 0L && p.getInt(K_APK_CODE, 0) == anterior
            val modo = if (temApk) "reinstalando a anterior" else "sem cópia da anterior: só bloqueada"
            avisarServidor(ctx, OtaCanario.aviso(atual, anterior, quedas, modo))
            Logger.e("OTA_VOLTA", OtaCanario.aviso(atual, anterior, quedas, modo))
            if (temApk) {
                ServiceLocator.init(ctx)
                val nota = ServiceLocator.getOTAUpdateManager(ctx).instalarVersaoAnterior(apk)
                avisarServidor(ctx, "volta para $anterior: $nota")
            }
        } catch (e: Exception) {
            Logger.e("OTA_VOLTA", "Volta automática falhou: ${e.message}")
        } finally {
            voltando.set(false)
        }
    }

    private suspend fun avisarServidor(ctx: Context, texto: String) {
        withTimeoutOrNull(15_000L) {
            try {
                ServiceLocator.init(ctx)
                val remoto = ServiceLocator.getRemoteDataSource()
                SessionManager.currentUUID?.let { remoto.updateScreenActionStatus(it, "AppUpdate", texto) }
                SessionManager.deviceIdentityHash?.let { remoto.insertErrorLog(it, "OTA_ROLLBACK", texto.take(500), texto) }
            } catch (e: Exception) {
                Logger.w("OTA_VOLTA", "Aviso ao servidor não foi: ${e.message}")
            }
        }
    }
}
