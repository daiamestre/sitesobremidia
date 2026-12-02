package com.antigravity.player

import com.antigravity.player.widget.ContratoDoWidget
import com.antigravity.player.widget.WidgetKind
import com.antigravity.player.widget.WidgetSpecParser
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File
import java.net.URLEncoder

/** [2.9] Contrato formal dos widgets: entradas declaradas, reserva em erro e nenhuma falha silenciosa no motor. */
class ContratoDoWidgetTest {

    private fun url(tipo: String, cfg: String = "{}") =
        "native_widget://$tipo/w1?config=" + URLEncoder.encode(cfg, "UTF-8")

    @Test
    fun `todo tipo de widget tem contrato com reserva`() {
        WidgetKind.values().forEach { k ->
            val c = ContratoDoWidget.de(k)
            assertTrue("reserva vazia: $k", c.reserva.isNotBlank())
            if (k != WidgetKind.UNKNOWN) assertTrue("sem entradas: $k", c.entradas.isNotEmpty())
        }
    }

    @Test
    fun `faltando aponta as entradas obrigatorias ausentes`() {
        assertEquals(listOf("feedUrl|noticias"), ContratoDoWidget.faltando(WidgetSpecParser.parse(url("rss"))))
        assertTrue(ContratoDoWidget.faltando(WidgetSpecParser.parse(url("rss", """{"feedUrl":"https://x.com/rss"}"""))).isEmpty())
        assertEquals(listOf("post"), ContratoDoWidget.faltando(WidgetSpecParser.parse(url("social"))))
        assertEquals(listOf("campanha"), ContratoDoWidget.faltando(WidgetSpecParser.parse(url("advertising"))))
        assertTrue(ContratoDoWidget.faltando(WidgetSpecParser.parse(url("clock"))).isEmpty())
        // Toda entrada que o validador cobra está declarada como obrigatória no contrato
        WidgetKind.values().forEach { k ->
            val obrig = ContratoDoWidget.de(k).entradas.filter { it.obrigatoria }.map { it.chave }.toSet()
            val tipo = when (k) {
                WidgetKind.RSS -> "rss"; WidgetKind.INSTITUTIONAL -> "institutional"; WidgetKind.OFFER -> "offer"
                WidgetKind.ADVERTISING -> "advertising"; WidgetKind.SOCIAL -> "social"; WidgetKind.YOUTUBE -> "youtube"
                WidgetKind.SPORTS -> "sports"; WidgetKind.SPORTS_NEWS -> "sports_news"; else -> null
            } ?: return@forEach
            val spec = WidgetSpecParser.parse(url(tipo))
            if (spec.kind == k) assertTrue("$k cobra fora do contrato", obrig.containsAll(ContratoDoWidget.faltando(spec)))
        }
    }

    @Test
    fun `limitador deixa 1 registro por hora por chave`() {
        val l = ContratoDoWidget.Limitador(intervaloMs = 1000)
        assertTrue(l.deixa("a", 0)); assertFalse(l.deixa("a", 500)); assertTrue(l.deixa("b", 500)); assertTrue(l.deixa("a", 1000))
    }

    @Test
    fun `motor mostra reserva e registra erro em vez de falhar em silencio`() {
        val src = File("src/main/java/com/antigravity/player/util/NativeWidgetEngine.kt").readText()
        val render = src.substringAfter("suspend fun renderWidget(").substringBefore("private fun montar(")
        assertTrue(render.contains("catch (e: CancellationException)"))
        assertTrue(render.contains("registrarFalha(appContext, spec, \"MONTAGEM\", e)"))
        assertTrue(render.contains("reserva(context, background, w, h, base, spec)"))
        assertTrue(render.contains("registrarFalha(appContext, spec, \"DADOS\", e)"))
        val warm = src.substringAfter("suspend fun warm(").substringBefore("suspend fun renderWidget(")
        assertTrue("aquecimento sem proteção", warm.contains("catch (e: Exception)"))
        assertTrue(src.contains("insertErrorLog(tela, tipo, msg"))
        assertTrue(src.contains("ContratoDoWidget.reserva(spec.kind)"))
    }
}
