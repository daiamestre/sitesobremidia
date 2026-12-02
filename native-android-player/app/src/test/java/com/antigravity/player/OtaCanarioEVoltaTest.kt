package com.antigravity.player

import com.antigravity.player.util.OtaCanario
import com.antigravity.player.util.RootInstaller
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

/** [2.3] Canário de OTA (rollout_percent / screen_ids) e volta automática depois de quedas. */
class OtaCanarioEVoltaTest {

    private val min = 60_000L

    @Test
    fun `faixa e fixa e fica entre 0 e 99`() {
        repeat(500) { i ->
            val f = OtaCanario.faixa("dev-$i", 580)
            assertTrue(f in 0..99)
            assertEquals(f, OtaCanario.faixa("dev-$i", 580))
        }
    }

    @Test
    fun `10 por cento pega cerca de um decimo dos aparelhos`() {
        val n = (0 until 10_000).count { OtaCanario.elegivel(10, null, "aparelho-$it", "tela-$it", 580) }
        assertTrue("recebeu $n", n in 800..1200)
    }

    @Test
    fun `subir o percentual mantem quem ja recebeu`() {
        val ids = (0 until 2_000).map { "hw-$it" }
        val com10 = ids.filter { OtaCanario.elegivel(10, null, it, "tela", 581) }.toSet()
        val com50 = ids.filter { OtaCanario.elegivel(50, null, it, "tela", 581) }.toSet()
        assertTrue(com50.containsAll(com10))
        assertTrue(com50.size > com10.size)
    }

    @Test
    fun `sem colunas e 100 por cento como antes`() {
        assertTrue(OtaCanario.elegivel(null, null, "x", "tela", 580))
        assertTrue(OtaCanario.elegivel(null, emptyList(), null, null, 580))
        assertTrue(OtaCanario.elegivel(100, null, null, null, 580))
        assertFalse(OtaCanario.elegivel(0, null, "x", "tela", 580))
    }

    @Test
    fun `screen_ids - so as telas listadas, ou listadas mais o percentual`() {
        val lista = listOf("TELA-A ", "tela-b")
        assertTrue(OtaCanario.elegivel(null, lista, "x", "tela-a", 580))
        assertTrue(OtaCanario.elegivel(null, lista, "x", "TELA-B", 580))
        assertFalse(OtaCanario.elegivel(null, lista, "x", "tela-c", 580))
        assertTrue(OtaCanario.elegivel(100, lista, "x", "tela-c", 580))
    }

    @Test
    fun `sem identidade e percentual parcial fica na versao segura`() {
        assertFalse(OtaCanario.elegivel(50, null, null, null, 580))
        assertFalse(OtaCanario.elegivel(99, null, "  ", "tela", 580))
        // aparelho conhecido mas sem tela confiável: fora do canário
        assertFalse((0 until 500).any { OtaCanario.elegivel(99, null, "hw-$it", null, 580) })
        assertFalse(OtaCanario.elegivel(99, null, "hw-1", " ", 580))
        // liberada para todos continua chegando mesmo sem identidade
        assertTrue(OtaCanario.elegivel(100, null, "hw-1", null, 580))
    }

    @Test
    fun `APK baixado e descartado em 7 dias ou quando o app ja esta em dia`() {
        val dia = 24 * 60 * 60_000L
        val agora = 100 * dia
        assertFalse(OtaCanario.descartarApk("update_5.8.0.apk", agora - 6 * dia, agora, appEmDia = false))
        assertTrue(OtaCanario.descartarApk("update_5.8.0.apk", agora - 8 * dia, agora, appEmDia = false))
        assertTrue(OtaCanario.descartarApk("update_5.8.0.apk", agora, agora, appEmDia = true))
        assertFalse(OtaCanario.descartarApk("anterior.apk", 0L, agora, appEmDia = true))
        assertFalse(OtaCanario.descartarApk("update_5.8.0.json", 0L, agora, appEmDia = true))
    }

    @Test
    fun `instalar agora so fura o canario com pedido assinado conferido no servidor`() {
        val ota = File("src/main/java/com/antigravity/player/util/OTAUpdateManager.kt").readText()
        val check = ota.substringAfter("fun checkForUpdates").substringBefore("private fun getCurrentVersionCode")
        assertTrue(check.contains("!pedidoAssinadoDoPainel()"))
        val fn = ota.substringAfter("private suspend fun pedidoAssinadoDoPainel")
        assertTrue(fn.indexOf("OtaPolicy.pedidoDoPainelAtivo(") in 0 until fn.indexOf("remoteDataSource.otaPedidoAssinado("))
        val rds = File("../sync-network/src/main/java/com/antigravity/sync/service/RemoteDataSource.kt").readText()
        assertTrue(rds.contains("rpc(\"fn_ota_pedido_assinado\""))
        assertTrue(rds.contains("rpc(\"get_latest_app_release_v2\")"))
        assertTrue(ota.contains("descartarApksVelhos("))
    }

    @Test
    fun `volta so com mais de 2 quedas em 10 min dentro da vigia`() {
        val up = 1_000_000L
        val agora = up + 30 * min
        val tres = listOf(agora - 9 * min, agora - 5 * min, agora)
        assertTrue(OtaCanario.deveVoltar(up, tres, agora))
        assertFalse(OtaCanario.deveVoltar(up, tres.drop(1), agora))
        // espalhadas: só 2 na janela
        assertFalse(OtaCanario.deveVoltar(up, listOf(agora - 20 * min, agora - 5 * min, agora), agora))
        // quedas de antes da atualização não contam
        assertFalse(OtaCanario.deveVoltar(up, listOf(up - 2 * min, up - min, agora), agora))
        // depois da vigia de 2 h: não é culpa da atualização
        val tarde = up + 3 * 60 * min
        assertFalse(OtaCanario.deveVoltar(up, listOf(tarde - 2 * min, tarde - min, tarde), tarde))
        assertFalse(OtaCanario.deveVoltar(0L, tres, agora))
    }

    @Test
    fun `uma volta por versao e so para versao menor`() {
        assertTrue(OtaCanario.podeVoltar(581, 580, 0))
        assertFalse(OtaCanario.podeVoltar(581, 580, 1))
        assertFalse(OtaCanario.podeVoltar(581, 0, 0))
        assertFalse(OtaCanario.podeVoltar(581, 581, 0))
        assertFalse(OtaCanario.podeVoltar(581, 590, 0))
    }

    @Test
    fun `listas guardadas em texto`() {
        assertEquals(setOf(12, 15), OtaCanario.lerBloqueadas("15, 12,x,"))
        assertEquals("12,15", OtaCanario.gravarBloqueadas(setOf(15, 12)))
        assertEquals(emptySet<Int>(), OtaCanario.lerBloqueadas(null))
        val q = (1L..30L).toList()
        val gravado = OtaCanario.gravarQuedas(q)
        assertEquals((11L..30L).toList(), OtaCanario.lerQuedas(gravado))
        assertTrue(OtaCanario.aviso(581, 580, 3, "ok").contains("581"))
    }

    @Test
    fun `root - volta usa pm install -r -d e o comando normal nao muda`() {
        val normal = RootInstaller.comandoDeInstalacao("/a.apk", "p", "p.A")
        val volta = RootInstaller.comandoDeInstalacao("/a.apk", "p", "p.A", voltar = true)
        assertTrue(normal.contains("pm install -r /data/local/tmp/sobremidia_update.apk"))
        assertFalse(normal.contains(" -d "))
        assertTrue(volta.contains("pm install -r -d /data/local/tmp/sobremidia_update.apk"))
        assertEquals(normal, volta.replace("pm install -r -d", "pm install -r"))
    }

    @Test
    fun `codigo - canario e bloqueio antes de baixar, copia antes de instalar, quedas e abertura ligadas`() {
        val base = "src/main/java/com/antigravity/player/"
        val ota = File(base + "util/OTAUpdateManager.kt").readText()
        val check = ota.substringAfter("fun checkForUpdates").substringBefore("fun downloadAndInstall")
        assertTrue(check.indexOf("OtaVolta.bloqueada(") in 0 until check.indexOf("downloadAndInstall("))
        assertTrue(check.indexOf("OtaCanario.elegivel(") in 0 until check.indexOf("downloadAndInstall("))
        val baixar = ota.substringAfter("suspend fun downloadAndInstall")
        assertTrue(baixar.indexOf("OtaVolta.guardarAnterior(context)") in 0 until baixar.indexOf("installApk(apkFile)"))
        assertTrue(ota.contains("internal fun instalarVersaoAnterior(file: File): String"))
        assertTrue(ota.contains("setRequestDowngrade"))
        assertTrue(File(base + "util/FalhaDoApp.kt").readText().contains("OtaVolta.registrarQueda(ctx)"))
        val app = File(base + "UserApplication.kt").readText()
        assertTrue(app.indexOf("OtaVolta.aoAbrir(this)") in 0 until app.indexOf("OtaCycle.start"))
        val dto = File("../sync-network/src/main/java/com/antigravity/sync/dto/RemoteDTOs.kt").readText()
        assertTrue(dto.contains("@SerialName(\"rollout_percent\") val rolloutPercent: Int? = null"))
        assertTrue(dto.contains("@SerialName(\"screen_ids\") val screenIds: List<String>? = null"))
    }
}
