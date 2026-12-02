package com.antigravity.cache.dao

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import com.antigravity.cache.entity.ExibicaoEvento

/** [2.4] Fila offline da prova de exibição (tabela exibicao_evento). */
@Dao
interface ExibicaoEventoDao {
    /** IGNORE: o mesmo event_id nunca é regravado (sem duplicar). */
    @Insert(onConflict = OnConflictStrategy.IGNORE)
    suspend fun inserir(evento: ExibicaoEvento): Long

    /** Fecha um evento aberto. Não reabre nem refecha um já fechado. */
    @Query(
        "UPDATE exibicao_evento SET ended_at = :endedAt, duracao_real_ms = :duracaoMs, " +
            "resultado = :resultado, hash = :hash, started_at = :startedAt " +
            "WHERE event_id = :eventId AND resultado IS NULL"
    )
    suspend fun fechar(eventId: String, startedAt: String, endedAt: String, duracaoMs: Long, resultado: String, hash: String): Int

    @Query("SELECT * FROM exibicao_evento WHERE resultado IS NULL")
    suspend fun abertos(): List<ExibicaoEvento>

    @Query("SELECT * FROM exibicao_evento WHERE resultado IS NOT NULL ORDER BY criado_em ASC LIMIT :limite")
    suspend fun fechados(limite: Int = 200): List<ExibicaoEvento>

    @Query("SELECT * FROM exibicao_evento WHERE resultado = :resultado ORDER BY criado_em ASC LIMIT :limite")
    suspend fun fechadosCom(resultado: String, limite: Int = 200): List<ExibicaoEvento>

    @Query("DELETE FROM exibicao_evento WHERE event_id IN (:ids)")
    suspend fun apagar(ids: List<String>): Int

    /** Poda: fechados mais velhos que o corte (o servidor recusa started_at com mais de 7 dias). */
    @Query("DELETE FROM exibicao_evento WHERE resultado IS NOT NULL AND criado_em < :corteMs")
    suspend fun podarAntigos(corteMs: Long): Int

    @Query("SELECT COUNT(*) FROM exibicao_evento")
    suspend fun total(): Int
}
