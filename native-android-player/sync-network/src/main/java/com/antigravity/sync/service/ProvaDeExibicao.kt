package com.antigravity.sync.service

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonArray
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.put
import java.security.MessageDigest
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone
import java.util.UUID

/**
 * [2.4 PROVA DE EXIBIÇÃO v2] Regras puras (testáveis na JVM) do contrato
 * fn_player_registrar_exibicoes_v2(p_eventos jsonb) → {aceitos, duplicados}, idempotente por event_id.
 *
 * Campos de cada evento: event_id, screen_id, media_id, playlist_id, zona_id, campanha_id,
 * started_at, ended_at, duracao_real_ms, resultado ('OK'|'FALHA'|'INTERROMPIDA'), hash.
 *
 * hash = SHA-256 (hex minúsculo) de
 *   device_id|event_id|screen_id|media_id|started_at|ended_at|duracao_real_ms|resultado
 * (campos nulos viram ""). O servidor pode recalcular com screens.bound_device_id.
 * É prova de integridade, não autenticação (a autenticação é a sessão/JWT da tela).
 */
object ProvaDeExibicao {
    const val OK = "OK"
    const val FALHA = "FALHA"
    const val INTERROMPIDA = "INTERROMPIDA"
    val RESULTADOS = setOf(OK, FALHA, INTERROMPIDA)

    const val RPC_V2 = "fn_player_registrar_exibicoes_v2"
    const val LOTE_MAXIMO = 200

    data class Evento(
        val eventId: String,
        val screenId: String,
        val mediaId: String,
        val playlistId: String?,
        val zonaId: String?,
        val campanhaId: String?,
        val startedAt: String,
        val endedAt: String?,
        val duracaoRealMs: Long,
        val resultado: String?,
        val hash: String?
    )

    /** Resposta da v2: quantos o servidor aceitou agora e quantos já tinha (reenvio). */
    data class RespostaV2(val aceitos: Int, val duplicados: Int)

    fun novoEventId(): String = UUID.randomUUID().toString()

    /** UTC com milissegundos (o painel lê como UTC). */
    fun utc(epochMs: Long): String =
        SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US)
            .apply { timeZone = TimeZone.getTimeZone("UTC") }
            .format(Date(epochMs))

    /** Duração REAL medida pelo relógio monotônico (não muda com acerto de hora). Nunca negativa. */
    fun duracaoReal(inicioElapsedMs: Long, fimElapsedMs: Long): Long = (fimElapsedMs - inicioElapsedMs).coerceAtLeast(0L)

    /** PlaybackStage.play devolve true quando o item deve ser pulado (erro do ExoPlayer/arquivo). */
    fun resultadoDoPlay(pularPorFalha: Boolean): String = if (pularPorFalha) FALHA else OK

    /** Cancelamento do laço = troca de playlist, pausa ou app fechando → INTERROMPIDA; outra exceção → FALHA. */
    fun resultadoDaExcecao(e: Throwable): String =
        if (e is java.util.concurrent.CancellationException) INTERROMPIDA else FALHA

    fun hash(
        deviceId: String?, eventId: String, screenId: String, mediaId: String,
        startedAt: String, endedAt: String?, duracaoRealMs: Long, resultado: String?
    ): String {
        val base = listOf(
            deviceId.orEmpty(), eventId, screenId, mediaId, startedAt,
            endedAt.orEmpty(), duracaoRealMs.toString(), resultado.orEmpty()
        ).joinToString("|")
        return MessageDigest.getInstance("SHA-256").digest(base.toByteArray(Charsets.UTF_8))
            .joinToString("") { "%02x".format(it) }
    }

    /** device_id no corpo é a reserva da autenticação: a v2 usa o cabeçalho x-device-id e, na falta, este campo. */
    fun eventoJson(e: Evento, deviceId: String? = null): JsonObject = buildJsonObject {
        put("event_id", e.eventId)
        put("device_id", deviceId)
        put("screen_id", e.screenId)
        put("media_id", e.mediaId)
        put("playlist_id", e.playlistId)
        put("zona_id", e.zonaId)
        put("campanha_id", e.campanhaId)
        put("started_at", e.startedAt)
        put("ended_at", e.endedAt)
        put("duracao_real_ms", e.duracaoRealMs)
        put("resultado", e.resultado)
        put("hash", e.hash)
    }

    fun loteJson(eventos: List<Evento>, deviceId: String? = null): JsonArray =
        buildJsonArray { eventos.forEach { add(eventoJson(it, deviceId)) } }

    /**
     * A v2 ainda não existe no banco? PostgREST responde 404 + PGRST202 ("Could not find the function");
     * o Postgres, 42883 (undefined_function). Só nesses casos o Player volta para a v1.
     */
    fun funcaoInexistente(statusHttp: Int?, corpo: String?): Boolean {
        val c = corpo.orEmpty()
        return statusHttp == 404 ||
            c.contains("PGRST202") ||
            c.contains("42883") ||
            c.contains("Could not find the function", ignoreCase = true) ||
            (c.contains("function", ignoreCase = true) && c.contains("does not exist", ignoreCase = true))
    }

    /** Lê {aceitos, duplicados} (número ou lista de ids); aceita também o objeto embrulhado em lista. */
    fun lerResposta(corpo: String): RespostaV2? {
        val raiz: JsonElement = try { Json.parseToJsonElement(corpo) } catch (_: Exception) { return null }
        val obj = when (raiz) {
            is JsonObject -> raiz
            is JsonArray -> raiz.firstOrNull() as? JsonObject
            else -> null
        } ?: return null
        fun contar(chave: String): Int? = when (val v = obj[chave]) {
            is JsonPrimitive -> v.intOrNull ?: v.content.toIntOrNull()
            is JsonArray -> v.size
            else -> null
        }
        val aceitos = contar("aceitos") ?: return null
        return RespostaV2(aceitos, contar("duplicados") ?: 0)
    }

    /**
     * Reserva v1 (playback_logs): só as exibições OK, com a duração REAL em segundos (arredondada, mínimo 1).
     * FALHA/INTERROMPIDA não têm como ir pela v1 e ficam guardadas para a v2.
     */
    fun paraV1(eventos: List<Evento>): List<Map<String, Any>> =
        eventos.filter { it.resultado == OK }.map {
            mapOf(
                "screen_id" to it.screenId,
                "media_id" to it.mediaId,
                "duration_seconds" to ((it.duracaoRealMs + 500) / 1000).toInt().coerceAtLeast(1),
                "played_at" to it.startedAt
            )
        }

}
