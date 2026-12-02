package com.antigravity.player.widget

/**
 * [2.9] Contrato formal dos widgets nativos: o que cada widget RECEBE (config do painel / dados que o servidor junta)
 * e o que ele MOSTRA quando dá erro. Nenhum widget pode falhar em silêncio: se a montagem quebrar, o motor mostra
 * a [Contrato.reserva] e registra o erro em log + telemetria (device_logs).
 *
 * Entradas obrigatórias que faltam só geram aviso no log: cada widget já tem tela própria para "sem dados", então
 * as telas atuais não mudam.
 */
object ContratoDoWidget {

    data class Entrada(val chave: String, val descricao: String, val obrigatoria: Boolean = false)

    data class Contrato(val kind: WidgetKind, val entradas: List<Entrada>, val reserva: String)

    private val fundo = Entrada("background", "imagem de fundo (paisagem/retrato), opcional")

    val contratos: Map<WidgetKind, Contrato> = listOf(
        Contrato(WidgetKind.CLOCK, listOf(
            Entrada("format24h", "formato 24h"), Entrada("showDate", "mostrar data"),
            Entrada("showSeconds", "mostrar segundos"), Entrada("cores", "cores do modelo Futurista"), fundo
        ), "Relógio indisponível no momento"),
        Contrato(WidgetKind.WEATHER, listOf(
            Entrada("latitude/longitude", "local da previsão (padrão: São Paulo)"),
            Entrada("locationName", "nome do local"), Entrada("open-meteo", "dados do tempo (rede ou cache)"), fundo
        ), "Clima indisponível no momento"),
        Contrato(WidgetKind.RSS, listOf(
            Entrada("feedUrl|noticias", "feed RSS ou manchetes prontas do servidor", obrigatoria = true),
            Entrada("maxItems", "quantidade de notícias"), Entrada("secondsPerItem", "tempo por notícia"), fundo
        ), "Notícias indisponíveis no momento"),
        Contrato(WidgetKind.INSTITUTIONAL, listOf(
            Entrada("institucional", "selo, título, texto, linhas, contato e endereço", obrigatoria = true),
            Entrada("qrConteudo", "conteúdo do QR Code"), fundo
        ), "Aviso indisponível no momento"),
        Contrato(WidgetKind.OFFER, listOf(
            Entrada("oferta", "oferta vigente juntada pelo servidor (nunca fora da validade)", obrigatoria = true),
            Entrada("fotos", "fotos dos produtos (rede ou cache)"), fundo
        ), "Ofertas indisponíveis no momento"),
        Contrato(WidgetKind.ADVERTISING, listOf(
            Entrada("campanha", "campanha atual juntada pelo servidor", obrigatoria = true),
            Entrada("cta", "chamada (botão)"), Entrada("criativos", "imagens da campanha"), fundo
        ), "Publicidade indisponível no momento"),
        Contrato(WidgetKind.SOCIAL, listOf(
            Entrada("post", "post enviado pelo usuário (título, texto ou foto)", obrigatoria = true), Entrada("imagem", "foto do post"), fundo
        ), "Post indisponível no momento"),
        Contrato(WidgetKind.YOUTUBE, listOf(
            Entrada("youtube", "vídeo/playlist validado", obrigatoria = true), Entrada("internet", "conexão ativa"), fundo
        ), "Vídeo indisponível no momento"),
        Contrato(WidgetKind.SPORTS, listOf(
            Entrada("esportes", "jogos confirmados juntados pelo servidor", obrigatoria = true),
            Entrada("escudos", "escudos dos times (rede ou cache)"), fundo
        ), "Esportes indisponível no momento"),
        Contrato(WidgetKind.SPORTS_NEWS, listOf(
            Entrada("esportesNews", "notícias com imagem juntadas pelo servidor", obrigatoria = true)
        ), "Notícias de esporte indisponíveis no momento"),
        Contrato(WidgetKind.UNKNOWN, emptyList(), "Widget não suportado"),
    ).associateBy { it.kind }

    fun de(kind: WidgetKind): Contrato = contratos.getValue(kind)

    fun reserva(kind: WidgetKind): String = de(kind).reserva

    /** Entradas obrigatórias que faltam neste widget (vazio = contrato cumprido). */
    fun faltando(spec: WidgetSpec): List<String> {
        val falta = mutableListOf<String>()
        fun exige(ok: Boolean, chave: String) { if (!ok) falta += chave }
        when (spec.kind) {
            WidgetKind.RSS -> exige(spec.feedUrl.isNotBlank() || !spec.noticiasProntas.isNullOrEmpty(), "feedUrl|noticias")
            WidgetKind.INSTITUTIONAL -> exige(spec.institucional != null, "institucional")
            WidgetKind.OFFER -> exige(spec.oferta != null, "oferta")
            WidgetKind.ADVERTISING -> exige(spec.campanha != null, "campanha")
            WidgetKind.SOCIAL -> exige(spec.post?.let { p -> listOf(p.titulo, p.texto, p.imagemUrl).any { !it.isNullOrBlank() } } == true, "post")
            WidgetKind.YOUTUBE -> exige(spec.youtube != null, "youtube")
            WidgetKind.SPORTS -> exige(spec.esportes != null, "esportes")
            WidgetKind.SPORTS_NEWS -> exige(!spec.esportesNews.isNullOrEmpty(), "esportesNews")
            WidgetKind.CLOCK, WidgetKind.WEATHER, WidgetKind.UNKNOWN -> Unit
        }
        return falta
    }

    /** Telemetria sem enxurrada: no máximo 1 registro por widget+erro a cada [intervaloMs]. */
    class Limitador(private val intervaloMs: Long = 60 * 60_000L) {
        private val ultimo = HashMap<String, Long>()

        @Synchronized
        fun deixa(chave: String, agoraMs: Long): Boolean {
            val antes = ultimo[chave]
            if (antes != null && agoraMs - antes < intervaloMs) return false
            ultimo[chave] = agoraMs
            return true
        }
    }
}
