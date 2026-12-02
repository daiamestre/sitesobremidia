package com.antigravity.cache.db

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import com.antigravity.cache.dao.LogDao
import com.antigravity.cache.dao.PlayerDao
import com.antigravity.cache.entity.CachedPlaylist
import com.antigravity.cache.entity.CachedMediaItem
import com.antigravity.cache.entity.CachedPlayLog
import com.antigravity.cache.entity.OfflinePlaybackLog
import com.antigravity.cache.dao.OfflineLogDao
import com.antigravity.cache.entity.ConfiguracaoEntity
import com.antigravity.cache.dao.ConfiguracaoDao
import com.antigravity.cache.entity.LogAuditoriaEntity
import com.antigravity.cache.dao.LogAuditoriaDao
import com.antigravity.cache.entity.ExibicaoEvento
import com.antigravity.cache.dao.ExibicaoEventoDao

import androidx.room.migration.Migration
import androidx.sqlite.db.SupportSQLiteDatabase

@Database(entities = [CachedPlaylist::class, CachedMediaItem::class, CachedPlayLog::class, OfflinePlaybackLog::class, ConfiguracaoEntity::class, LogAuditoriaEntity::class, ExibicaoEvento::class], version = 13, exportSchema = false)
abstract class PlayerDatabase : RoomDatabase() {

    abstract fun playerDao(): PlayerDao
    abstract fun logDao(): LogDao
    abstract fun offlineLogDao(): OfflineLogDao
    abstract fun configuracaoDao(): ConfiguracaoDao
    abstract fun logAuditoriaDao(): LogAuditoriaDao
    abstract fun exibicaoEventoDao(): ExibicaoEventoDao

    companion object {
        @Volatile
        private var INSTANCE: PlayerDatabase? = null

        val MIGRATION_7_8 = object : Migration(7, 8) {
            override fun migrate(db: SupportSQLiteDatabase) {
                db.execSQL("ALTER TABLE configuracoes_player ADD COLUMN tokenAcesso TEXT")
                db.execSQL("ALTER TABLE configuracoes_player ADD COLUMN playerID TEXT")
            }
        }

        val MIGRATION_8_9 = object : Migration(8, 9) {
            override fun migrate(db: SupportSQLiteDatabase) {
                // 1. Adicionar colunas de robustez (Yeloo Style)
                db.execSQL("ALTER TABLE media_item ADD COLUMN file_hash TEXT NOT NULL DEFAULT ''")
                db.execSQL("ALTER TABLE media_item ADD COLUMN media_type TEXT NOT NULL DEFAULT 'video'")
                
                // 2. Tabela de auditoria unificada (se não existir)
                db.execSQL("""
                    CREATE TABLE IF NOT EXISTS log_auditoria (
                        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
                        evento TEXT NOT NULL,
                        timestamp INTEGER NOT NULL,
                        detalhes TEXT
                    )
                """.trimIndent())
            }
        }

        // [SECURITY HARDENING P0/P1] Purge one-time de tokens plaintext legados do Room.
        val MIGRATION_9_10 = object : Migration(9, 10) {
            override fun migrate(db: SupportSQLiteDatabase) {
                db.execSQL("UPDATE configuracoes_player SET tokenAcesso = NULL")
            }
        }

        // [P0] Adição da política de áudio persistida na Playlist
        val MIGRATION_10_11 = object : Migration(10, 11) {
            override fun migrate(db: SupportSQLiteDatabase) {
                db.execSQL("ALTER TABLE playlist ADD COLUMN audioEnabled INTEGER NOT NULL DEFAULT 0")
            }
        }

        // [F-93] Pasta da Biblioteca na playlist: grupo de rodízio por item (só acrescenta a coluna; cache preservado)
        val MIGRATION_11_12 = object : Migration(11, 12) {
            override fun migrate(db: SupportSQLiteDatabase) {
                db.execSQL("ALTER TABLE media_item ADD COLUMN grupo TEXT")
            }
        }

        // [2.4] Prova de exibição v2: fila offline por evento. Só CRIA a tabela nova; o cache existente fica intacto.
        // O SQL é idêntico ao que o Room gera para ExibicaoEvento (conferido por ProvaDeExibicaoTest).
        const val SQL_CRIAR_EXIBICAO_EVENTO =
            "CREATE TABLE IF NOT EXISTS `exibicao_evento` (`event_id` TEXT NOT NULL, `screen_id` TEXT NOT NULL, " +
                "`media_id` TEXT NOT NULL, `playlist_id` TEXT, `zona_id` TEXT, `campanha_id` TEXT, " +
                "`started_at` TEXT NOT NULL, `ended_at` TEXT, `duracao_real_ms` INTEGER NOT NULL, `resultado` TEXT, " +
                "`hash` TEXT, `criado_em` INTEGER NOT NULL, PRIMARY KEY(`event_id`))"
        const val SQL_INDICE_EXIBICAO_EVENTO =
            "CREATE INDEX IF NOT EXISTS `index_exibicao_evento_resultado` ON `exibicao_evento` (`resultado`)"

        val MIGRATION_12_13 = object : Migration(12, 13) {
            override fun migrate(db: SupportSQLiteDatabase) {
                db.execSQL(SQL_CRIAR_EXIBICAO_EVENTO)
                db.execSQL(SQL_INDICE_EXIBICAO_EVENTO)
            }
        }

        fun getDatabase(context: Context): PlayerDatabase {
            return INSTANCE ?: synchronized(this) {
                val instance = Room.databaseBuilder(
                    context.applicationContext,
                    PlayerDatabase::class.java,
                    "player_database"
                )
                .addMigrations(MIGRATION_7_8, MIGRATION_8_9, MIGRATION_9_10, MIGRATION_10_11, MIGRATION_11_12, MIGRATION_12_13)
                .fallbackToDestructiveMigration()
                .build()
                INSTANCE = instance
                instance
            }
        }
    }
}
