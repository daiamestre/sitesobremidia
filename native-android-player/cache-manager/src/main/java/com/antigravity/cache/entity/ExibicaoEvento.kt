package com.antigravity.cache.entity

import androidx.room.ColumnInfo
import androidx.room.Entity
import androidx.room.Index
import androidx.room.PrimaryKey

/**
 * [2.4 PROVA DE EXIBIÇÃO] Um evento por exibição, criado ANTES do play (event_id + started_at)
 * e fechado ao terminar (ended_at + duração REAL + resultado). É a fila offline da RPC
 * fn_player_registrar_exibicoes_v2: o event_id é a chave de idempotência no servidor.
 *
 * resultado = null → ainda em exibição (aberto). Fechado: 'OK' | 'FALHA' | 'INTERROMPIDA'.
 * Sem @ColumnInfo(defaultValue): o SQL da MIGRATION_12_13 precisa bater com o que o Room gera.
 */
@Entity(
    tableName = "exibicao_evento",
    indices = [Index(value = ["resultado"], name = "index_exibicao_evento_resultado")]
)
data class ExibicaoEvento(
    @PrimaryKey @ColumnInfo(name = "event_id") val eventId: String,
    @ColumnInfo(name = "screen_id") val screenId: String,
    @ColumnInfo(name = "media_id") val mediaId: String,
    @ColumnInfo(name = "playlist_id") val playlistId: String?,
    @ColumnInfo(name = "zona_id") val zonaId: String?,
    @ColumnInfo(name = "campanha_id") val campanhaId: String?,
    @ColumnInfo(name = "started_at") val startedAt: String,
    @ColumnInfo(name = "ended_at") val endedAt: String?,
    @ColumnInfo(name = "duracao_real_ms") val duracaoRealMs: Long,
    @ColumnInfo(name = "resultado") val resultado: String?,
    @ColumnInfo(name = "hash") val hash: String?,
    @ColumnInfo(name = "criado_em") val criadoEm: Long
)
