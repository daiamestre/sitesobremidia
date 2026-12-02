package com.antigravity.player.util

import java.security.MessageDigest

/**
 * [2.3] Canário e volta automática de OTA — regras puras (testadas na JVM).
 *
 * CANÁRIO: a versão nova vai primeiro para parte das telas.
 *  - app_releases.screen_ids: telas listadas sempre recebem;
 *  - app_releases.rollout_percent: cada aparelho cai numa faixa 0..99 fixa (hash do deviceId + versão) e recebe se faixa < %.
 *    Subir o % mantém quem já recebeu (a faixa não muda para a mesma versão).
 *  - Sem nenhum dos dois: 100% (comportamento de antes). Só screen_ids: só as telas listadas.
 *
 * VOLTA: se a versão nova cair mais de [QUEDAS_LIMITE] vezes em [JANELA_MS] dentro da [VIGIA_MS] depois de atualizar,
 * o aparelho avisa o servidor, bloqueia aquela versão e volta para a anterior (OtaVolta).
 */
object OtaCanario {

    /** N: mais que isto de quedas na janela = versão ruim. (decisão do dono) */
    const val QUEDAS_LIMITE = 2

    /** M: janela das quedas. (decisão do dono) */
    const val JANELA_MS = 10 * 60_000L

    /** Só vigia nas primeiras horas da versão nova (queda depois disso não é culpa da atualização). */
    const val VIGIA_MS = 2 * 60 * 60_000L

    /** Voltas automáticas por versão: evita ciclo atualiza → cai → volta → atualiza de novo. */
    const val VOLTAS_POR_VERSAO = 1

    /** Faixa fixa 0..99 deste aparelho para esta versão. */
    fun faixa(deviceId: String, versionCode: Int): Int {
        val d = MessageDigest.getInstance("SHA-256").digest("$deviceId|$versionCode".toByteArray(Charsets.UTF_8))
        val n = ((d[0].toLong() and 0xff) shl 24) or ((d[1].toLong() and 0xff) shl 16) or
            ((d[2].toLong() and 0xff) shl 8) or (d[3].toLong() and 0xff)
        return (n % 100L).toInt()
    }

    /** Este aparelho/tela entra nesta versão? Sem identidade e com % parcial: não entra (fica na versão segura). */
    fun elegivel(
        rolloutPercent: Int?,
        screenIds: List<String>?,
        deviceId: String?,
        screenId: String?,
        versionCode: Int
    ): Boolean {
        val lista = screenIds.orEmpty().map { it.trim() }.filter { it.isNotEmpty() }
        if (screenId != null && lista.any { it.equals(screenId, ignoreCase = true) }) return true
        val pct = (rolloutPercent ?: if (lista.isEmpty()) 100 else 0).coerceIn(0, 100)
        if (pct >= 100) return true
        // Liberação parcial: tela sem identidade (sem aparelho ou sem tela confiável) fica FORA do canário.
        if (pct <= 0 || deviceId.isNullOrBlank() || screenId.isNullOrBlank()) return false
        return faixa(deviceId, versionCode) < pct
    }

    /** APK baixado guardado há mais de 7 dias é descartado (não ocupa o aparelho para sempre). */
    const val APK_VALIDADE_MS = 7L * 24 * 60 * 60_000L

    /** Arquivo `update_*.apk` que já pode ser apagado: velho demais ou, com o app em dia, sem serventia. */
    fun descartarApk(nome: String, modificadoMs: Long, agoraMs: Long, appEmDia: Boolean): Boolean {
        if (!nome.startsWith("update_") || !nome.endsWith(".apk")) return false
        return appEmDia || agoraMs - modificadoMs > APK_VALIDADE_MS
    }

    /** Quedas que contam: depois da atualização e dentro da janela M até agora. */
    fun quedasNaJanela(atualizadoEmMs: Long, quedas: List<Long>, agoraMs: Long, janelaMs: Long = JANELA_MS): Int =
        quedas.count { it >= atualizadoEmMs && agoraMs - it in 0..janelaMs }

    /** A versão nova está caindo demais? (só durante a vigia depois da atualização) */
    fun deveVoltar(
        atualizadoEmMs: Long,
        quedas: List<Long>,
        agoraMs: Long,
        limite: Int = QUEDAS_LIMITE,
        janelaMs: Long = JANELA_MS,
        vigiaMs: Long = VIGIA_MS
    ): Boolean {
        if (atualizadoEmMs <= 0L || agoraMs - atualizadoEmMs !in 0..vigiaMs) return false
        return quedasNaJanela(atualizadoEmMs, quedas, agoraMs, janelaMs) > limite
    }

    /** Pode voltar automaticamente desta versão? (há versão anterior guardada e ainda não estourou as voltas) */
    fun podeVoltar(versaoAtual: Int, versaoAnterior: Int, voltasJaFeitas: Int): Boolean =
        versaoAnterior in 1 until versaoAtual && voltasJaFeitas < VOLTAS_POR_VERSAO

    /** Versões bloqueadas guardadas como "12,15" (nunca reinstalar). */
    fun lerBloqueadas(texto: String?): Set<Int> =
        texto.orEmpty().split(',').mapNotNull { it.trim().toIntOrNull() }.toSet()

    fun gravarBloqueadas(v: Set<Int>): String = v.sorted().takeLast(20).joinToString(",")

    /** Quedas guardadas como "t1,t2": guarda só as últimas 20. */
    fun lerQuedas(texto: String?): List<Long> =
        texto.orEmpty().split(',').mapNotNull { it.trim().toLongOrNull() }

    fun gravarQuedas(q: List<Long>): String = q.takeLast(20).joinToString(",")

    /** Texto do aviso ao servidor (screens.status_note "AppUpdate" e device_logs OTA_ROLLBACK). */
    fun aviso(versaoNova: Int, versaoAnterior: Int, quedas: Int, resultado: String): String =
        "versão $versaoNova caiu $quedas vezes em ${JANELA_MS / 60_000} min depois de atualizar: " +
            "bloqueada neste aparelho; volta para $versaoAnterior: $resultado"
}
