package com.antigravity.player

import com.antigravity.player.util.EnvioDeExibicoes
import com.antigravity.sync.service.ProvaDeExibicao
import com.antigravity.sync.service.ProvaDeExibicao.Evento
import com.antigravity.sync.service.RemoteDataSource.EnvioV2
import kotlinx.coroutines.runBlocking
import kotlinx.serialization.json.jsonPrimitive
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

/**
 * [2.4] Prova de exibição: evento com event_id (UUID) criado antes do play, duração REAL,
 * resultado OK/FALHA/INTERROMPIDA, envio idempotente pela v2 e volta para a v1.
 */
class ProvaDeExibicaoTest {

    private fun ev(id: String, resultado: String? = ProvaDeExibicao.OK, ms: Long = 15_000L) = Evento(
        eventId = id, screenId = "tela-1", mediaId = "midia-$id", playlistId = "pl-1", zonaId = null, campanhaId = null,
        startedAt = "2026-12-02T12:00:00.000Z", endedAt = "2026-12-02T12:00:15.000Z",
        duracaoRealMs = ms, resultado = resultado, hash = "h"
    )

    /** Fila falsa (como a Room: chave = event_id). */
    private class FilaFalsa(vararg eventos: Evento) : EnvioDeExibicoes.Fila {
        val itens = linkedMapOf<String, Evento>().apply { eventos.forEach { put(it.eventId, it) } }
        override suspend fun fechados(limite: Int) = itens.values.filter { it.resultado != null }.take(limite)
        override suspend fun fechadosOk(limite: Int) =
            itens.values.filter { it.resultado == ProvaDeExibicao.OK }.take(limite)
        override suspend fun apagar(ids: List<String>) { ids.forEach { itens.remove(it) } }
        override suspend fun podar(corteMs: Long) = Unit
    }

    /** Servidor falso da v2: idempotente por event_id, como a fn_player_registrar_exibicoes_v2. */
    private class ServidorV2 {
        val gravados = linkedMapOf<String, Evento>()
        var perderResposta = false
        var chamadas = 0
        fun receber(lote: List<Evento>): EnvioV2 {
            chamadas++
            var aceitos = 0
            var duplicados = 0
            lote.forEach { if (gravados.putIfAbsent(it.eventId, it) == null) aceitos++ else duplicados++ }
            return if (perderResposta) EnvioV2.Erro("timeout depois de gravar") else EnvioV2.Ok(aceitos, duplicados)
        }
    }

    @Test
    fun `reenviar o mesmo lote 3 vezes nao muda o total no servidor`() = runBlocking {
        val servidor = ServidorV2()
        val lote = listOf(ev("a"), ev("b", ProvaDeExibicao.FALHA), ev("c", ProvaDeExibicao.INTERROMPIDA))
        repeat(3) { servidor.receber(lote) }
        assertEquals(3, servidor.gravados.size)

        // Resposta perdida (o servidor gravou, o Player não soube): a fila guarda e reenvia os MESMOS ids.
        val fila = FilaFalsa(*lote.toTypedArray())
        val s2 = ServidorV2().apply { perderResposta = true }
        val envio = EnvioDeExibicoes(fila, { s2.receber(it) }, { error("v1 não deve ser usada") })
        assertEquals(EnvioDeExibicoes.Via.FALHOU, envio.enviar())
        assertEquals(EnvioDeExibicoes.Via.FALHOU, envio.enviar())
        assertEquals(3, fila.itens.size) // erro: nada sai da fila
        s2.perderResposta = false
        assertEquals(EnvioDeExibicoes.Via.V2, envio.enviar())
        assertEquals(3, s2.chamadas)
        assertEquals(3, s2.gravados.size) // 3 envios, nenhum duplicado
        assertTrue(fila.itens.isEmpty())
        assertEquals(EnvioDeExibicoes.Via.NADA, envio.enviar())
    }

    @Test
    fun `sem a v2 no banco volta para a v1 so com as exibicoes OK`() = runBlocking {
        var agora = 1_000_000L
        val fila = FilaFalsa(ev("a"), ev("b", ProvaDeExibicao.FALHA), ev("c", ProvaDeExibicao.INTERROMPIDA), ev("d", ms = 29_600))
        var chamadasV2 = 0
        val v1 = mutableListOf<Map<String, Any>>()
        val envio = EnvioDeExibicoes(
            fila,
            enviarV2 = { chamadasV2++; EnvioV2.FuncaoInexistente },
            enviarV1 = { v1 += it; true },
            agora = { agora },
            pausaV2Ms = 60_000L
        )
        assertEquals(EnvioDeExibicoes.Via.V1, envio.enviar())
        assertEquals(listOf("midia-a", "midia-d"), v1.map { it["media_id"] })
        assertEquals(30, v1[1]["duration_seconds"]) // duração REAL (29,6 s), não a planejada
        assertEquals(setOf("b", "c"), fila.itens.keys) // FALHA/INTERROMPIDA esperam a v2

        // Durante a pausa nem tenta a v2 de novo; depois dela, tenta.
        assertEquals(EnvioDeExibicoes.Via.NADA, envio.enviar())
        assertEquals(1, chamadasV2)
        agora += 60_000L
        envio.enviar()
        assertEquals(2, chamadasV2)
    }

    @Test
    fun `v1 com erro mantem a fila`() = runBlocking {
        val fila = FilaFalsa(ev("a"))
        val envio = EnvioDeExibicoes(fila, { EnvioV2.FuncaoInexistente }, { false })
        assertEquals(EnvioDeExibicoes.Via.FALHOU, envio.enviar())
        assertEquals(setOf("a"), fila.itens.keys)
    }

    @Test
    fun `duracao real bate com o relogio (mais ou menos 1 s) e nunca e negativa`() {
        val inicio = 5_000_000L
        val fim = inicio + 12_340L
        val dur = ProvaDeExibicao.duracaoReal(inicio, fim)
        assertTrue(Math.abs(dur - 12_340L) <= 1_000L)
        assertEquals(0L, ProvaDeExibicao.duracaoReal(fim, inicio))
        assertEquals("2026-12-02T12:00:00.000Z", ProvaDeExibicao.utc(1_796_212_800_000L))
    }

    @Test
    fun `resultado do play e da excecao`() {
        assertEquals(ProvaDeExibicao.OK, ProvaDeExibicao.resultadoDoPlay(false))
        assertEquals(ProvaDeExibicao.FALHA, ProvaDeExibicao.resultadoDoPlay(true))
        assertEquals(ProvaDeExibicao.INTERROMPIDA, ProvaDeExibicao.resultadoDaExcecao(kotlinx.coroutines.CancellationException("troca")))
        assertEquals(ProvaDeExibicao.FALHA, ProvaDeExibicao.resultadoDaExcecao(IllegalStateException("ExoPlayer")))
    }

    @Test
    fun `event_id e UUID unico e o hash muda com qualquer campo`() {
        val a = ProvaDeExibicao.novoEventId()
        assertNotEquals(a, ProvaDeExibicao.novoEventId())
        assertEquals(a, java.util.UUID.fromString(a).toString())
        val h = ProvaDeExibicao.hash("dev", a, "t", "m", "s", "e", 1000, "OK")
        assertEquals(64, h.length)
        assertEquals(h, ProvaDeExibicao.hash("dev", a, "t", "m", "s", "e", 1000, "OK"))
        assertNotEquals(h, ProvaDeExibicao.hash("dev", a, "t", "m", "s", "e", 1001, "OK"))
        assertNotEquals(h, ProvaDeExibicao.hash("dev", a, "t", "m", "s", "e", 1000, "FALHA"))
    }

    @Test
    fun `json da v2 segue o contrato`() {
        val o = ProvaDeExibicao.eventoJson(ev("x"), "aparelho-1")
        assertEquals("aparelho-1", o["device_id"]!!.jsonPrimitive.content) // sem ele a v2 recusa sem cabeçalho
        assertEquals(
            setOf("event_id", "device_id", "screen_id", "media_id", "playlist_id", "zona_id", "campanha_id",
                "started_at", "ended_at", "duracao_real_ms", "resultado", "hash"),
            o.keys
        )
        assertEquals("15000", o["duracao_real_ms"]!!.jsonPrimitive.content)
        assertEquals(2, ProvaDeExibicao.loteJson(listOf(ev("x"), ev("y"))).size)
        assertEquals("fn_player_registrar_exibicoes_v2", ProvaDeExibicao.RPC_V2)
    }

    @Test
    fun `reconhece funcao inexistente e le a resposta`() {
        assertTrue(ProvaDeExibicao.funcaoInexistente(404, null))
        assertTrue(ProvaDeExibicao.funcaoInexistente(400, "{\"code\":\"PGRST202\"}"))
        assertTrue(ProvaDeExibicao.funcaoInexistente(null, "ERROR: 42883"))
        assertTrue(ProvaDeExibicao.funcaoInexistente(null, "function x(jsonb) does not exist"))
        assertFalse(ProvaDeExibicao.funcaoInexistente(500, "timeout"))
        assertFalse(ProvaDeExibicao.funcaoInexistente(401, "JWT expired"))

        assertEquals(ProvaDeExibicao.RespostaV2(2, 1), ProvaDeExibicao.lerResposta("{\"aceitos\":2,\"duplicados\":1}"))
        assertEquals(ProvaDeExibicao.RespostaV2(1, 2), ProvaDeExibicao.lerResposta("[{\"aceitos\":[\"a\"],\"duplicados\":[\"b\",\"c\"]}]"))
        assertNull(ProvaDeExibicao.lerResposta("nada"))
        assertNull(ProvaDeExibicao.lerResposta("{}"))
    }

    @Test
    fun `MainActivity abre a prova antes do play e fecha no finally`() {
        val src = File("src/main/java/com/antigravity/player/MainActivity.kt").readText()
        val abre = src.indexOf("DisplayAnalyticsManager.iniciarExibicao(")
        val play = src.indexOf("playbackStage.play(item, nextItem, playlist.audioEnabled)")
        val fecha = src.indexOf("DisplayAnalyticsManager.encerrarExibicao(")
        assertTrue(abre in 1 until play)
        assertTrue(fecha > play)
        assertTrue(src.substring(play, fecha).contains("finally"))
        assertTrue(src.contains("DisplayAnalyticsManager.marcarVisivel(exibicaoAberta)"))
        assertFalse(src.contains("registerPlayback("))
    }

    @Test
    fun `migracao 12 para 13 cria a tabela igual ao Room`() {
        val gerado = File("../cache-manager/build/generated/ksp/debug/java/com/antigravity/cache/db/PlayerDatabase_Impl.java")
        val db = File("../cache-manager/src/main/java/com/antigravity/cache/db/PlayerDatabase.kt").readText()
        assertTrue(db.contains("version = 13"))
        assertTrue(db.contains("MIGRATION_12_13"))
        if (!gerado.exists()) return // sem o KSP gerado (build limpo): a checagem do SQL roda após compilar o cache-manager
        val impl = gerado.readText()
        // Junta os pedaços "..." + "..." da constante SQL_CRIAR_EXIBICAO_EVENTO.
        val trecho = db.substringAfter("SQL_CRIAR_EXIBICAO_EVENTO =").substringBefore("const val SQL_INDICE")
        val sqlDb = Regex("\"([^\"]*)\"").findAll(trecho).joinToString("") { it.groupValues[1] }
        assertTrue(sqlDb.startsWith("CREATE TABLE IF NOT EXISTS `exibicao_evento`"))
        assertTrue("SQL da migração diferente do gerado pelo Room", impl.contains(sqlDb))
        assertTrue(impl.contains("CREATE INDEX IF NOT EXISTS `index_exibicao_evento_resultado` ON `exibicao_evento` (`resultado`)"))
        assertTrue(db.contains("CREATE INDEX IF NOT EXISTS `index_exibicao_evento_resultado` ON `exibicao_evento` (`resultado`)"))
    }
}
