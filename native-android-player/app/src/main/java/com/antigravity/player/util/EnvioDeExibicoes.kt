package com.antigravity.player.util

import com.antigravity.sync.service.ProvaDeExibicao
import com.antigravity.sync.service.RemoteDataSource.EnvioV2

/**
 * [2.4] Regra de envio da fila de prova de exibição (pura: testável na JVM com fila e servidor falsos).
 *
 * 1. Tenta a v2 (idempotente por event_id): o que o servidor confirmou (aceito ou duplicado) sai da fila.
 * 2. Se a v2 não existe no banco (404 / PGRST202 / 42883), anota "v2 indisponível" por [pausaV2Ms]
 *    e usa a v1 (playback_logs) SÓ com as exibições OK, com a duração REAL.
 *    FALHA/INTERROMPIDA ficam guardadas (até a poda de 7 dias) esperando a v2.
 * 3. Erro de rede/servidor: nada sai da fila; a próxima tentativa reenvia os MESMOS event_id.
 */
class EnvioDeExibicoes(
    private val fila: Fila,
    private val enviarV2: suspend (List<ProvaDeExibicao.Evento>) -> EnvioV2,
    private val enviarV1: suspend (List<Map<String, Any>>) -> Boolean,
    private val agora: () -> Long = System::currentTimeMillis,
    private val pausaV2Ms: Long = 30 * 60_000L,
    private val retencaoMs: Long = 7 * 24 * 60 * 60_000L,
    private val lote: Int = ProvaDeExibicao.LOTE_MAXIMO
) {
    interface Fila {
        suspend fun fechados(limite: Int): List<ProvaDeExibicao.Evento>
        suspend fun fechadosOk(limite: Int): List<ProvaDeExibicao.Evento>
        suspend fun apagar(ids: List<String>)
        suspend fun podar(corteMs: Long)
    }

    enum class Via { NADA, V2, V1, FALHOU }

    @Volatile var v2IndisponivelAte: Long = 0L
        private set

    /** Envia um lote. Devolve por onde foi (para log e testes). */
    suspend fun enviar(): Via {
        fila.podar(agora() - retencaoMs)

        if (agora() >= v2IndisponivelAte) {
            val eventos = fila.fechados(lote)
            if (eventos.isEmpty()) return Via.NADA
            when (val r = enviarV2(eventos)) {
                is EnvioV2.Ok -> {
                    fila.apagar(eventos.map { it.eventId })
                    return Via.V2
                }
                is EnvioV2.Erro -> return Via.FALHOU
                EnvioV2.FuncaoInexistente -> v2IndisponivelAte = agora() + pausaV2Ms
            }
        }

        val oks = fila.fechadosOk(lote)
        if (oks.isEmpty()) return Via.NADA
        return if (enviarV1(ProvaDeExibicao.paraV1(oks))) {
            fila.apagar(oks.map { it.eventId })
            Via.V1
        } else Via.FALHOU
    }
}
