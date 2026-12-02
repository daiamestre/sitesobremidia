@file:OptIn(kotlinx.serialization.InternalSerializationApi::class)
package com.antigravity.sync.service

import com.antigravity.core.domain.model.MediaItem
import com.antigravity.core.domain.model.MediaType
import com.antigravity.core.domain.model.Playlist
import com.antigravity.core.util.Logger
import com.antigravity.sync.dto.*
import io.github.jan.supabase.postgrest.*
import io.github.jan.supabase.postgrest.query.*
import io.github.jan.supabase.postgrest.query.filter.FilterOperation
import io.github.jan.supabase.postgrest.query.filter.FilterOperator
import io.github.jan.supabase.gotrue.auth
import io.github.jan.supabase.realtime.*
import io.github.jan.supabase.storage.*
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.flow.launchIn
import kotlinx.coroutines.flow.onEach
import kotlinx.serialization.json.put
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.contentOrNull
import com.antigravity.sync.storage.TokenStorage

class RemoteDataSource {
    
    private val client = SupabaseModule.client
    val postgrest: Postgrest get() = client.postgrest
    val realtime: Realtime get() = client.realtime
    
    private var tokenStorage: TokenStorage? = null
    private var appContext: android.content.Context? = null

    fun init(context: android.content.Context) {
        appContext = context.applicationContext
        if (tokenStorage == null) {
            tokenStorage = TokenStorage(context)
        }
    }

    // [IDEMPOTENCY] Cache de IDs de comandos já processados para evitar re-execução em reconnects
    private val processedCommandIds = java.util.Collections.synchronizedSet(mutableSetOf<String>())

    private companion object {
        const val COMMAND_POLL_MAX_AGE_MS = 120_000L
        // F-199: nas TV Box em que o tempo real não conecta, a consulta é o ÚNICO caminho — então todos os comandos do
        // painel vêm por ela (cada um é respondido e sai de "pending"; repetição barrada por processedCommandIds).
        val COMMAND_POLL_SAFE = listOf(
            "screenshot", "take_screenshot", "reload", "reboot", "restart_player", "update_app", "check_update",
            "install_update", "sync", "maintenance_open", "open_maintenance", "maintenance_close", "close_maintenance",
            "rotate_portrait", "rotate_landscape", "reboot_device", "unpair",
            "launcher_sobremidia", "launcher_original", // F-200
            "trocar_tela" // F-205
        )
        /** F-205: desvincular/trocar de tela valem mesmo atrasados (aparelho que ficou offline); o Player confere no servidor. */
        val COMANDOS_DE_VINCULO = listOf("unpair", "trocar_tela")
    }

    /**
     * O WebSocket do Realtime NAO passava pelo interceptor que injeta o JWT nas chamadas HTTP: entrava com a chave
     * anonima. Consequencias provadas em emulador: o filtro em screens falhava ("invalid column for filter id", o papel
     * anon nao tem SELECT) e, por RLS, nenhum evento chegava (todo comando vinha so pelo polling). Importar o JWT do
     * Player no Auth faz o Realtime entrar (e renovar) como o usuario autenticado.
     */
    private suspend fun ensureRealtimeAuth() {
        val token = SessionManager.currentAccessToken
        if (token.isNullOrBlank() || token == "LOCAL_SESSION") return
        try {
            if (client.auth.currentAccessTokenOrNull() != token) {
                client.auth.importAuthToken(token, refreshToken = "", retrieveUser = false, autoRefresh = false)
                Logger.i("REALTIME", "JWT do Player aplicado ao Realtime (papel autenticado).")
            }
        } catch (e: Throwable) {
            // F-207: erro de classe (ex.: java.time ausente no Android 7.1) também não pode derrubar o app
            if (e is kotlinx.coroutines.CancellationException) throw e
            Logger.w("REALTIME", "Falha ao aplicar o JWT ao Realtime: ${e.javaClass.simpleName}: ${e.message}")
        }
    }

    // [HIGH-END] Realtime Handshake: PostgreSQL CDC via Websockets (Yeloo Style)
    suspend fun subscribeToRealtimeSync(screenToken: String, playlistId: String?, scope: CoroutineScope) {
        ensureRealtimeAuth()
        val channel = client.realtime.channel("yeloo_sync_channel")
        // Canal PRÓPRIO para a tela (is_active/orientação/playlist_id). Antes ficava no mesmo canal de playlists/devices:
        // uma tabela fora da publicação supabase_realtime faz o servidor derrubar o canal INTEIRO
        // ("Unable to subscribe to changes ... table: playlists") e a Tela Ativa só chegava no polling de 60 s.
        val screensChannel = client.realtime.channel("yeloo_screens_channel")
        
        // 1. Screens Subscription: O canal oficial do Dashboard (is_active, audio_enabled, orientation, playlist_id)
        val screenUuid = SessionManager.currentUUID ?: tokenStorage?.getUUID()
        if (screenUuid != null) {
            // Todo heartbeat (a cada 60 s) atualiza a linha de screens e chega aqui: só reage a MUDANÇA real de playlist.
            var knownPlaylistId: String? = playlistId
            // F-181: última orientação VISTA na linha da tela (não a efetiva do Player, que vem da playlist).
            var knownScreenOrientation: String? = null
            val screenFlow = screensChannel.postgresChangeFlow<PostgresAction>(schema = "public") {
                table = "screens"
                filter(FilterOperation("id", FilterOperator.EQ, screenUuid))
            }
            
            screenFlow.onEach { action ->
                Logger.i("REALTIME", "Screen Update Detected via CDC! Action: ${action.javaClass.simpleName}")
                if (action is PostgresAction.Update) {
                    try {
                        // A. Checa Tela Ativa (is_active)
                        val isActiveStr = action.record["is_active"]?.toString()?.replace("\"", "")
                        val isActive = isActiveStr?.toBooleanStrictOrNull()
                        if (isActive != null && isActive != SessionManager.isScreenActive) {
                            Logger.w("REALTIME", ">>> Screen active changed via Realtime: $isActive")
                            SessionManager.triggerScreenActive(isActive)
                        }

                        // B. Checa Rotação (orientation) e Playlist na tabela screens
                        val remoteOrientation = action.record["orientation"]?.toString()?.replace("\"", "")
                        val remotePlaylistId = action.record["playlist_id"]?.toString()?.replace("\"", "")
                        val playlistChanged = !remotePlaylistId.isNullOrBlank() && remotePlaylistId != knownPlaylistId
                        if (playlistChanged) knownPlaylistId = remotePlaylistId
                        // Comparar com a orientação efetiva (da playlist) fazia TODA atualização da linha — inclusive o sinal de
                        // vida do próprio aparelho — pedir sincronização, e cada sincronização atualiza a linha: laço sem fim.
                        val orientationChanged = !remoteOrientation.isNullOrBlank() && knownScreenOrientation != null && remoteOrientation != knownScreenOrientation
                        if (!remoteOrientation.isNullOrBlank()) knownScreenOrientation = remoteOrientation
                        if (playlistChanged || orientationChanged) {
                            Logger.i("REALTIME", ">>> Screen configuration or orientation changed via Realtime ($remoteOrientation). Triggering sync nudge...")
                            SessionManager.triggerSyncNudge()
                        }
                    } catch (e: Exception) {
                        Logger.e("REALTIME", "Erro ao processar alteração em screens: ${e.message}")
                    }
                }
            }.launchIn(scope)
        }

        // 2. (removido) Devices: a tabela não está na publicação supabase_realtime (derrubava o canal) e cada heartbeat
        //    do próprio aparelho dispararia uma sincronização. A configuração vem de screens/playlists/playlist_items.
        screensChannel.subscribe()

        // 3. Playlists Subscription: Monitor the actual playlist content
        if (playlistId != null) {
            // 3. Playlist Header Subscription: Critical for Metadata (Audio, Loop, Rotation)
            val playlistFlow = channel.postgresChangeFlow<PostgresAction>(schema = "public") {
                table = "playlists"
            }
            
            playlistFlow.onEach { action ->
                val record = when (action) {
                    is PostgresAction.Insert -> action.record
                    is PostgresAction.Update -> action.record
                    else -> null
                }
                val targetId = record?.get("id")?.toString()?.replace("\"", "")
                if (targetId == null || targetId == playlistId) {
                    Logger.i("REALTIME", "Playlist Header Update Detected! Triggering download...")
                    SessionManager.triggerSyncNudge()
                }
            }.launchIn(scope)

            // 4. Playlist Items Subscription: Critical for Media Add/Remove/Sort
            val playlistItemsFlow = channel.postgresChangeFlow<PostgresAction>(schema = "public") {
                table = "playlist_items"
            }

            playlistItemsFlow.onEach { action ->
                val record = when (action) {
                    is PostgresAction.Insert -> action.record
                    is PostgresAction.Update -> action.record
                    is PostgresAction.Delete -> action.oldRecord
                    else -> null
                }
                val targetPlaylistId = record?.get("playlist_id")?.toString()?.replace("\"", "")
                if (targetPlaylistId == null || targetPlaylistId == playlistId) {
                    Logger.i("REALTIME", "Playlist Items Updated! Triggering download...")
                    SessionManager.triggerSyncNudge()
                }
            }.launchIn(scope)
        }

        channel.subscribe()
        Logger.i("REALTIME", "Subscribed to Websockets for Screen Token: $screenToken (UUID: $screenUuid)")
    }

    // [INDUSTRIAL] Realtime Command Listener: The "Soberana" Remote control (com Idempotência)
    // F-199: canal e ouvinte da tentativa anterior (o tempo real é tentado de novo quando não conecta)
    @Volatile private var canalDeComandos: io.github.jan.supabase.realtime.RealtimeChannel? = null
    @Volatile private var ouvinteDeComandos: kotlinx.coroutines.Job? = null

    suspend fun subscribeToRemoteCommands(screenUuid: String, scope: CoroutineScope) {
        Logger.w("SYNC_SNIFFER", ">>> ATTEMPTING COMMAND SUBSCRIPTION FOR UUID: $screenUuid")
        ensureRealtimeAuth()
        // F-199: descarta a tentativa anterior que não conectou (sem ouvinte nem canal duplicado)
        ouvinteDeComandos?.cancel()
        canalDeComandos?.let { antigo ->
            try { client.realtime.removeChannel(antigo) } catch (e: Exception) {
                if (e is kotlinx.coroutines.CancellationException) throw e
            }
        }
        val channel = client.realtime.channel("remote_commands_channel")
        canalDeComandos = channel
        
        val commandFlow = channel.postgresChangeFlow<PostgresAction>(schema = "public") {
            table = "remote_commands"
        }
        
        commandFlow.onEach { action ->
            val record = when (action) {
                is PostgresAction.Insert -> action.record
                is PostgresAction.Update -> action.record
                else -> null
            } ?: return@onEach

            val targetScreenId = record["screen_id"]?.toString()?.replace("\"", "")
            if (targetScreenId != null && targetScreenId != screenUuid) {
                return@onEach
            }

            val status = record["status"]?.toString()?.replace("\"", "")
            val command = record["command"]?.toString()?.replace("\"", "")
            val commandId = record["id"]?.toString()?.replace("\"", "")
            
            // Verifica se o comando possui um dispositivo de destino específico (ex: unpair direcionado ao aparelho antigo)
            val payloadElement = record["payload"]
            val targetDeviceId = when (payloadElement) {
                is kotlinx.serialization.json.JsonObject -> payloadElement["target_device_id"]?.jsonPrimitive?.contentOrNull
                is Map<*, *> -> (payloadElement["target_device_id"] ?: payloadElement["targetDeviceId"])?.toString()?.replace("\"", "")
                else -> null
            }

            if (!PairingPolicy.comandoEhDesteAparelho(targetDeviceId, SessionManager.deviceIdentityHash, SessionManager.boundDeviceId)) {
                Logger.w("UNPAIR", "[UNPAIR] Comando $command (ID: $commandId) direcionado ao aparelho $targetDeviceId, ignorado por este dispositivo (${SessionManager.boundDeviceId})")
                return@onEach
            }
            
            // Processa apenas comandos pendentes e com identificadores válidos
            if (command != null && commandId != null && (status == null || status == "pending")) {
                if (processedCommandIds.contains(commandId)) {
                    Logger.w("SYNC_SNIFFER", "Ignorando comando duplicado (já processado): $commandId ($command)")
                    return@onEach
                }
                processedCommandIds.add(commandId)
                // Limpa histórico para evitar leak de memória (mantém os últimos 200)
                if (processedCommandIds.size > 200) {
                    val iterator = processedCommandIds.iterator()
                    repeat(50) { if (iterator.hasNext()) { iterator.next(); iterator.remove() } }
                }
                
                Logger.w("SYNC_SNIFFER", "!!! COMMAND PACKET RECEIVED: $command (ID: $commandId)")
                SessionManager.triggerRemoteCommand(command, commandId)
            } else if (command == null || commandId == null) {
                Logger.e("SYNC_SNIFFER", "### MALFORMED COMMAND PACKET: cmd=$command, id=$commandId")
            }
        }.launchIn(scope).also { ouvinteDeComandos = it }
        
        channel.subscribe()
        Logger.i("SYNC_SNIFFER", "### SUBSCRIPTION ACTIVE FOR UUID: $screenUuid")
    }

    @kotlinx.serialization.Serializable
    private data class PendingCommandRow(
        val id: String,
        val command: String,
        val status: String? = null,
        val payload: kotlinx.serialization.json.JsonElement? = null
    )

    @Volatile
    private var commandPollJob: kotlinx.coroutines.Job? = null

    /**
     * Plano B dos comandos do painel: consulta periódica dos comandos "pending" RECENTES desta tela.
     * O Realtime continua sendo o caminho imediato; este laço cobre WebSocket caído/ainda não
     * conectado (sem ele o "Timeout (30s)" do screenshot no painel era certo). Só comandos seguros
     * para repetir (screenshot/reload), com no máximo 2 min de idade, e com a mesma deduplicação do Realtime.
     */
    @Synchronized
    fun startCommandPolling(screenUuid: String, scope: CoroutineScope, intervalMs: Long = 10_000L) {
        commandPollJob?.cancel()
        commandPollJob = scope.launch {
            Logger.i("CMD_POLL", "Polling de comandos ativo para a tela $screenUuid (${intervalMs}ms)")
            var voltas = 0
            while (isActive) {
                try {
                    // F-199: uma consulta presa (rede ruim da TV Box) nunca pode travar o laço para sempre
                    kotlinx.coroutines.withTimeout(15_000L) {
                        ensureRealtimeAuth() // acompanha a renovação do JWT
                        pollPendingCommands(screenUuid)
                        // F-205: a cada ~1 min, desvincular/trocar de tela pendentes de qualquer idade
                        if (voltas++ % 6 == 0) pollComandosDeVinculo(screenUuid)
                    }
                } catch (e: kotlinx.coroutines.TimeoutCancellationException) {
                    Logger.w("CMD_POLL", "Consulta de comandos passou de 15 s; tentando de novo.")
                } catch (e: Exception) {
                    if (e is kotlinx.coroutines.CancellationException) throw e
                    Logger.w("CMD_POLL", "Falha ao consultar comandos: ${e.message}")
                }
                delay(intervalMs)
            }
        }
    }

    private suspend fun pollPendingCommands(screenUuid: String) {
        val cutoff = isoTimestampAt(com.antigravity.core.util.TimeManager.utcMillis() - COMMAND_POLL_MAX_AGE_MS)
        val rows = client.from("remote_commands")
            .select(columns = Columns.list("id", "command", "status", "payload")) {
                filter {
                    eq("screen_id", screenUuid)
                    eq("status", "pending")
                    isIn("command", COMMAND_POLL_SAFE)
                    gte("created_at", cutoff)
                }
                order("created_at", Order.ASCENDING)
                limit(10)
            }.decodeList<PendingCommandRow>()

        for (row in rows) {
            val targetDeviceId = (row.payload as? kotlinx.serialization.json.JsonObject)
                ?.get("target_device_id")?.jsonPrimitive?.contentOrNull
            if (!PairingPolicy.comandoEhDesteAparelho(targetDeviceId, SessionManager.deviceIdentityHash, SessionManager.boundDeviceId)) {
                continue
            }
            if (!processedCommandIds.add(row.id)) continue // já tratado (Realtime ou ciclo anterior)
            Logger.w("CMD_POLL", "Comando recebido por polling: ${row.command} (ID: ${row.id})")
            SessionManager.triggerRemoteCommand(row.command, row.id)
        }
    }

    /** F-205: "unpair"/"trocar_tela" pendentes desta tela, sem limite de idade (o Player confere no servidor antes de agir). */
    private suspend fun pollComandosDeVinculo(screenUuid: String) {
        val rows = client.from("remote_commands")
            .select(columns = Columns.list("id", "command", "status", "payload")) {
                filter {
                    eq("screen_id", screenUuid)
                    eq("status", "pending")
                    isIn("command", COMANDOS_DE_VINCULO)
                }
                order("created_at", Order.ASCENDING)
                limit(5)
            }.decodeList<PendingCommandRow>()
        for (row in rows) {
            val targetDeviceId = (row.payload as? kotlinx.serialization.json.JsonObject)
                ?.get("target_device_id")?.jsonPrimitive?.contentOrNull
            if (!PairingPolicy.comandoEhDesteAparelho(targetDeviceId, SessionManager.deviceIdentityHash, SessionManager.boundDeviceId)) continue
            if (!processedCommandIds.add(row.id)) continue
            Logger.w("CMD_POLL", "Comando de vínculo pendente: ${row.command} (ID: ${row.id})")
            SessionManager.triggerRemoteCommand(row.command, row.id)
        }
    }

    /** F-205: libera o comando para ser tratado de novo numa próxima consulta (ex.: servidor não respondeu). */
    fun esquecerComando(commandId: String) { processedCommandIds.remove(commandId) }

    /**
     * F-205: a qual tela este aparelho está ligado no servidor agora (screens.bound_device_id, só telas da conta logada).
     * Devolve (true, id) ligado, (false, null) livre/desvinculado, ou null se o servidor não respondeu.
     */
    suspend fun telaDoAparelho(aparelho: String): Pair<Boolean, String?>? = try {
        ensureRealtimeAuth()
        val r = client.postgrest.rpc("fn_player_tela_do_aparelho", buildJsonObject { put("p_aparelho", aparelho) })
            .decodeAs<kotlinx.serialization.json.JsonObject>()
        val status = r["status"]?.jsonPrimitive?.contentOrNull
        val tela = r["screen_id"]?.jsonPrimitive?.contentOrNull
        when (status) {
            "LIGADO" -> true to tela
            "LIVRE" -> false to null
            else -> null
        }
    } catch (e: Exception) {
        if (e is kotlinx.coroutines.CancellationException) throw e
        Logger.w("VINCULO", "Não consegui perguntar a tela deste aparelho: ${e.message}")
        null
    }

    /** F-188 — fluidez de um vídeo exibido (melhor esforço: falha não interrompe nada). */
    suspend fun registrarDesempenhoVideo(dados: kotlinx.serialization.json.JsonObject) {
        try {
            client.postgrest.rpc("fn_player_registrar_desempenho_video", buildJsonObject { put("p", dados) })
        } catch (e: Exception) {
            if (e is kotlinx.coroutines.CancellationException) throw e
            Logger.w("DESEMPENHO", "Falha ao enviar a medição de fluidez: ${e.message}")
        }
    }

    private fun isoTimestampAt(epochMs: Long): String {
        val sdf = java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", java.util.Locale.US)
        sdf.timeZone = java.util.TimeZone.getTimeZone("UTC")
        return sdf.format(java.util.Date(epochMs))
    }

    // [INDUSTRIAL] Download Visibility: Progress Reporting
    suspend fun reportDownloadProgress(deviceId: String, mediaId: String, progress: Int) {
        try {
            // JsonObject, NUNCA um mapa heterogeneo: o supabase-kt nao serializa "Any" e o upsert falhava SEMPRE
            // (download_status ficou com 0 linhas), engolido pelo catch abaixo.
            val payload = buildJsonObject {
                put("device_id", deviceId)
                put("media_id", mediaId)
                put("progress", progress)
                put("updated_at", getIsoTimestamp())
            }
            // Upsert progress into download_status table
            client.from("download_status").upsert(payload, onConflict = "device_id,media_id")
        } catch (e: Exception) {
            if (e is kotlinx.coroutines.CancellationException) throw e
            // Nao critico para a reproducao, mas a falha nao pode mais sumir: fica no log.
            Logger.w("DOWNLOAD_STATUS", "Falha ao reportar progresso (media=${mediaId}, progress=${progress}): ${e.message}")
        }
    }

    // [INDUSTRIAL] Command Acknowledgement (Normalizado e Seguro com Payload)
    suspend fun acknowledgeCommand(
        commandId: String, 
        status: String, 
        errorMessage: String? = null,
        extraPayload: Map<String, Any>? = null
    ) {
        try {
            val payloadMap = mutableMapOf<String, Any>()
            if (!errorMessage.isNullOrBlank()) {
                payloadMap["error_message"] = errorMessage
                payloadMap["status_note"] = errorMessage
            }
            extraPayload?.let { payloadMap.putAll(it) }

            // JsonObject, NUNCA Map<String, Any>: o supabase-kt nao serializa "Any" e o ack falhava SEMPRE
            // ("Serializer for class 'Any' is not found"), deixando todo comando "pending" para sempre.
            val updateData = buildJsonObject {
                put("status", status)
                put("executed_at", getIsoTimestamp())
                if (payloadMap.isNotEmpty()) {
                    put("payload", buildJsonObject {
                        payloadMap.forEach { (key, value) ->
                            when (value) {
                                is Boolean -> put(key, value)
                                is Number -> put(key, value)
                                else -> put(key, value.toString())
                            }
                        }
                    })
                }
            }

            // Ate 3 tentativas: um ack perdido deixa o painel carregando ate o timeout.
            var lastError: Exception? = null
            for (attempt in 1..3) {
                try {
                    client.from("remote_commands").update(updateData) {
                        filter { eq("id", commandId) }
                    }
                    Logger.i("COMMANDS", "Command $commandId acknowledged with status '$status' (tentativa $attempt)")
                    return
                } catch (e: Exception) {
                    if (e is kotlinx.coroutines.CancellationException) throw e
                    lastError = e
                    if (attempt < 3) delay(1_000L * attempt)
                }
            }
            throw lastError ?: IllegalStateException("ack sem erro registrado")
        } catch (e: Exception) {
            if (e is kotlinx.coroutines.CancellationException) throw e
            Logger.e("COMMANDS", "Failed to acknowledge command $commandId: ${e.message}")
        }
    }

    // Fetch authorized screens for the logged-in user
    suspend fun getAuthorizedScreens(): List<com.antigravity.sync.dto.AuthorizedScreenDto> {
        Logger.i("SYNC", "SCREEN DISCOVERY START: Fetching authorized screens for session...")
        val response = try {
            client.postgrest.rpc(
                "get_authorized_screens_for_player"
            ).decodeAs<com.antigravity.sync.dto.AuthorizedScreensResponse>()
        } catch (e: Exception) {
            Logger.e("SYNC", "SCREEN DISCOVERY ERROR: Failed to fetch authorized screens via RPC: ${e.message}")
            throw e
        }

        if (response.status == "SUCCESS") {
            Logger.i("SYNC", "SCREEN DISCOVERY SUCCESS: Found ${response.data.size} authorized screen(s).")
            return response.data
        } else {
            Logger.e("SYNC", "SCREEN DISCOVERY DENIED: Status=${response.status}, Message=${response.message}")
            throw Exception(response.message ?: response.status)
        }
    }

    // F-200: configuração da launcher Sobre Mídia (fundo, tempos, apps ocultos), em JSON cru. Falha → null (mantém a guardada).
    suspend fun getLauncherDoPlayer(): String? = try {
        ensureRealtimeAuth()
        client.postgrest.rpc("fn_player_launcher").data.takeIf { it.isNotBlank() }
    } catch (e: Exception) {
        if (e is kotlinx.coroutines.CancellationException) throw e
        Logger.w("LAUNCHER", "configuração da launcher não veio: ${e.message}")
        null
    }

    // F-200: apps instalados no aparelho (o dono escolhe no painel o que esconder). Devolve true se o servidor aceitou.
    suspend fun reportarAppsDaLauncher(aparelho: String, apps: List<Pair<String, String>>): Boolean = try {
        ensureRealtimeAuth()
        val corpo = buildJsonObject {
            put("p_aparelho", aparelho)
            put("p_apps", kotlinx.serialization.json.buildJsonArray {
                apps.take(400).forEach { (pacote, nome) ->
                    add(buildJsonObject { put("pacote", pacote); put("nome", nome) })
                }
            })
        }
        client.postgrest.rpc("fn_player_launcher_apps", corpo).data.contains("\"OK\"")
    } catch (e: Exception) {
        if (e is kotlinx.coroutines.CancellationException) throw e
        Logger.w("LAUNCHER", "lista de apps não enviada: ${e.message}")
        false
    }

    // F-103: marca do Gestor de Mídias logado (logo/cores no Player). Falha → null (Player mantém o que tem).
    suspend fun getMarcaDoPlayer(): MarcaPlayerDto? = try {
        client.postgrest.rpc("fn_player_minha_marca").decodeAs<MarcaPlayerDto>()
    } catch (e: Exception) {
        Logger.e("SYNC", "MARCA: falha ao buscar a marca do gestor: ${e.message}")
        null
    }

    // Unpair a screen (device self-unpair)
    suspend fun unpairScreen(screenId: String, deviceId: String) {
        val response = try {
            client.postgrest.rpc(
                "player_unpair_screen",
                mapOf("p_screen_id" to screenId, "p_device_id" to deviceId)
            ).decodeAs<com.antigravity.sync.dto.RpcStatusResponse>()
        } catch (e: Exception) {
            Logger.e("SYNC", "Failed to unpair screen via RPC: ${e.message}")
            throw e
        }

        if (response.status != "SUCCESS") {
            Logger.w("SYNC", "Unpair failed or wasn't bound: ${response.status}")
        }
    }

    // Admin/Owner unpair a screen (clears old device binding for legitimate transfer)
    suspend fun adminUnpairScreen(screenId: String): Boolean {
        return try {
            val response = client.postgrest.rpc(
                "admin_unpair_screen",
                mapOf("p_screen_id" to screenId)
            ).decodeAs<com.antigravity.sync.dto.RpcStatusResponse>()
            response.status == "SUCCESS"
        } catch (e: Exception) {
            Logger.e("SYNC", "Failed to admin-unpair screen via RPC: ${e.message}")
            false
        }
    }

    // Fetch the playlist assigned to this screen (Yeloo Style)
    /**
     * F-149: divisão da tela em zonas. Devolve o JSON bruto de get_player_layout_for_screen (quem interpreta é o
     * ZoneLayoutParser). Só é chamado depois que a playlist já vinculou o aparelho à tela. Erro de rede propaga.
     */
    suspend fun getLayoutForScreenRaw(identifier: String, deviceId: String): String =
        client.postgrest.rpc(
            "get_player_layout_for_screen",
            mapOf("p_identifier" to identifier.trim(), "p_device_id" to deviceId)
        ).data

    /** F-150: Rádio Comércio da tela. Devolve o JSON bruto de get_player_radio_for_screen (lido pelo RadioParser). */
    suspend fun getRadioForScreenRaw(identifier: String, deviceId: String): String =
        client.postgrest.rpc(
            "get_player_radio_for_screen",
            mapOf("p_identifier" to identifier.trim(), "p_device_id" to deviceId)
        ).data

    /** F-149: prova de exibição das zonas (o servidor só aceita o aparelho vinculado à tela). */
    suspend fun registrarExibicoesDasZonas(identifier: String, deviceId: String, registros: kotlinx.serialization.json.JsonArray): Boolean {
        val resposta = client.postgrest.rpc(
            "fn_player_registrar_exibicoes",
            buildJsonObject {
                put("p_identifier", identifier.trim())
                put("p_device_id", deviceId)
                put("p_registros", registros)
            }
        ).data
        return resposta.contains("SUCCESS")
    }

    /** [2.4] Resultado do envio pela v2 da prova de exibição. */
    sealed class EnvioV2 {
        data class Ok(val aceitos: Int, val duplicados: Int) : EnvioV2()
        /** A RPC v2 ainda não existe no banco: usar a v1. */
        object FuncaoInexistente : EnvioV2()
        data class Erro(val motivo: String) : EnvioV2()
    }

    /**
     * [2.4] fn_player_registrar_exibicoes_v2(p_eventos jsonb) → {aceitos, duplicados}. Idempotente por event_id:
     * reenviar o mesmo lote não muda o total. Não lança: devolve Ok / FuncaoInexistente / Erro.
     */
    suspend fun registrarExibicoesV2(eventos: kotlinx.serialization.json.JsonArray): EnvioV2 {
        if (eventos.isEmpty()) return EnvioV2.Ok(0, 0)
        suspend fun chamar(): String = client.postgrest.rpc(
            ProvaDeExibicao.RPC_V2,
            buildJsonObject { put("p_eventos", eventos) }
        ).data
        fun classificar(e: Exception): EnvioV2 {
            val rest = e as? io.github.jan.supabase.exceptions.RestException
            val corpo = listOfNotNull(rest?.error, rest?.description, e.message).joinToString(" ")
            return if (ProvaDeExibicao.funcaoInexistente(rest?.statusCode, corpo)) EnvioV2.FuncaoInexistente
            else EnvioV2.Erro(corpo.take(300))
        }
        fun ler(corpo: String): EnvioV2 =
            ProvaDeExibicao.lerResposta(corpo)?.let { EnvioV2.Ok(it.aceitos, it.duplicados) }
                ?: EnvioV2.Erro("resposta sem {aceitos, duplicados}")
        return try {
            ler(chamar())
        } catch (e: kotlinx.coroutines.CancellationException) {
            throw e
        } catch (e: Exception) {
            val r = classificar(e)
            val motivo = (r as? EnvioV2.Erro)?.motivo.orEmpty()
            if (r is EnvioV2.Erro && (motivo.contains("JWT expired", true) || motivo.contains("401"))) {
                val ctx = appContext ?: return r
                try {
                    com.antigravity.sync.repository.AuthRepository().forceRefreshSession(ctx)
                    ler(chamar())
                } catch (e2: kotlinx.coroutines.CancellationException) {
                    throw e2
                } catch (e2: Exception) {
                    classificar(e2)
                }
            } else r
        }
    }

    suspend fun getPlaylistForScreen(identifier: String, deviceId: String): Pair<com.antigravity.sync.dto.DeviceRemoteDTO, Playlist>? {
        val normalizedId = identifier.trim()
        Logger.i("SYNC", "Starting Full Sync for Device: $normalizedId with Binding ID: $deviceId")
        
        val response = try {
            client.postgrest.rpc(
                "get_player_playlist_for_screen",
                mapOf("p_identifier" to normalizedId, "p_device_id" to deviceId)
            ).decodeAs<com.antigravity.sync.dto.RpcResponseDTO>()
        } catch (e: Exception) {
            Logger.e("SYNC", "Failed to fetch device data via RPC: ${e.message}")
            throw e
        }

        when (response.status) {
            "SCREEN_NOT_FOUND" -> throw Exception("SCREEN_NOT_FOUND")
            "SCREEN_SUSPENDED" -> throw Exception("SCREEN_SUSPENDED")
            "SCREEN_ACCESS_DENIED" -> throw Exception("SCREEN_ACCESS_DENIED")
            "DEVICE_ACCESS_DENIED" -> throw Exception("DEVICE_ACCESS_DENIED")
            "DEVICE_ALREADY_BOUND" -> throw Exception("DEVICE_ALREADY_BOUND")
            "DEVICE_REVOKED" -> throw Exception("DEVICE_REVOKED")
            "NO_PLAYLIST_ASSIGNED" -> throw Exception("NO_PLAYLIST_ASSIGNED")
            "PLAYLIST_NOT_FOUND" -> throw Exception("PLAYLIST_NOT_FOUND")
            "PLAYLIST_EMPTY" -> throw Exception("PLAYLIST_EMPTY")
            "SUCCESS" -> {
                val device = response.data ?: throw Exception("PAYLOAD_INVALID")
                val playlist = device.playlists ?: throw Exception("PAYLOAD_INVALID")
                
                // Dashboard Settings Extraction: Playlist Resolution is the Sovereign Canvas Contract
                val effectivePlaylistRes = playlist.playlistResolution ?: playlist.resolutionFallback
                val resolution = effectivePlaylistRes ?: device.resolution ?: "16x9"
                val resolvedOrientation = com.antigravity.core.domain.model.PlaylistOrientation.fromResolutionOrOrientation(
                    resolution,
                    device.orientation
                ).canonicalName
                
                tokenStorage?.saveUUID(device.id)

                // F-192: sentido do giro escolhido no painel; mudou => a tela redesenha o quadro já
                val giro = SessionManager.giroValido(device.giroQuadro)
                if (giro != SessionManager.giroDoQuadro) {
                    Logger.i("ORIENTATION", "Sentido do giro do quadro mudou no painel: ${SessionManager.giroDoQuadro} -> $giro")
                    SessionManager.giroDoQuadro = giro
                    SessionManager.triggerRotation(resolvedOrientation)
                }

                // F-194: rotação da tela em 4 posições; mudou => a tela gira já
                val rotacao = SessionManager.rotacaoValida(device.rotacaoTela)
                // F-212: a 1ª resposta do painel vale mesmo igual à posição do aparelho (passa a ser guardada como do painel)
                val primeiraDoPainel = rotacao != null && !SessionManager.rotacaoVeioDoPainel
                if (rotacao != null) SessionManager.rotacaoVeioDoPainel = true
                if (rotacao != null && (rotacao != SessionManager.rotacaoTela || primeiraDoPainel)) {
                    Logger.i("ORIENTATION", "Rotação da tela mudou no painel: ${SessionManager.rotacaoTela} -> $rotacao")
                    SessionManager.rotacaoTela = rotacao
                    SessionManager.triggerRotation(resolvedOrientation)
                }

                return Pair(device, mapToProfessionalDomain(device, playlist, resolvedOrientation, resolution))
            }
            else -> throw Exception("RPC_ERROR")
        }
    }

    suspend fun updateScreenActionStatus(id: String, action: String, value: String) {
        try {
            val timestamp = java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", java.util.Locale.getDefault()).format(java.util.Date())
            client.from("screens").update(
                mapOf(
                    "last_action" to action,
                    "last_action_value" to value,
                    "last_action_at" to timestamp,
                    "status_note" to "Applied: $action ($value) at $timestamp"
                )
            ) {
                filter { eq("id", id) }
            }
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }

    @Suppress("UNUSED_PARAMETER")
    private fun mapToProfessionalDomain(
        device: com.antigravity.sync.dto.DeviceRemoteDTO,
        playlist: com.antigravity.sync.dto.PlaylistRemoteDTO,
        orientation: String,
        resolution: String
    ): Playlist {
        val rawItems = playlist.items
        val domainItems = rawItems.mapNotNull { item ->
            val media = item.media
            val widget = item.widget
            val externalLink = item.externalLink

            val itemId: String
            val itemName: String
            val itemType: MediaType
            val itemUrl: String
            val itemHash: String

            when {
                media != null -> {
                    itemId = media.id
                    itemName = media.name
                    itemType = when (media.mediaType) {
                        "video" -> MediaType.VIDEO
                        "image" -> MediaType.IMAGE
                        else -> inferMediaType(media.fileUrl)
                    }
                    itemUrl = media.fileUrl
                    itemHash = media.fileHash ?: media.id
                }
                widget != null -> {
                    itemId = widget.id
                    itemName = widget.name ?: "Widget ${widget.type}"
                    itemType = MediaType.WEB_WIDGET
                    val baseWidgetUrl = "native_widget://${widget.type.lowercase()}/${widget.id}"
                    val configJson = widget.configJson
                    itemUrl = if (!configJson.isNullOrBlank()) {
                        "$baseWidgetUrl?config=${java.net.URLEncoder.encode(configJson, "UTF-8")}"
                    } else {
                        baseWidgetUrl
                    }
                    itemHash = itemUrl.hashCode().toString()
                }
                externalLink != null -> {
                    itemId = externalLink.id
                    itemName = externalLink.title
                    itemType = MediaType.WEB_WIDGET
                    itemUrl = externalLink.url
                    itemHash = itemUrl.hashCode().toString()
                }
                // Users new list focuses on medias/widgets/links
                else -> {
                    Logger.e("SYNC", "FILTERED: Item ${item.id} (Pos: ${item.position}) has no valid Media, Widget, or ExternalLink metadata.")
                    return@mapNotNull null
                }
            }

            MediaItem(
                id = itemId,
                name = itemName,
                type = itemType,
                // duration no banco já é em segundos; 0/negativo em imagem/widget vira o padrão (video 0 = video inteiro)
                durationSeconds = com.antigravity.core.util.PlaybackDuration.effectiveSeconds(itemType, item.duration.toLong()),
                remoteUrl = itemUrl,
                localPath = null,
                hash = itemHash,
                orderIndex = item.position,
                startTime = item.startTime,
                endTime = item.endTime,
                daysOfWeek = item.daysOfWeek,
                transitionEffect = "crossfade",
                grupo = item.grupo?.takeIf { it.isNotBlank() }
            )
        }.sortedBy { it.orderIndex }

        return Playlist(
            id = playlist.id,
            name = playlist.name,
            version = System.currentTimeMillis(),
            items = domainItems,
            orientation = orientation,
            resolution = resolution,
            heartbeatIntervalSeconds = 60,
            seamlessTransition = true,
            cacheNextMedia = true,
            audioEnabled = playlist.audioEnabled
        )
    }

    // [NEW] Find screen by Custom ID (entered by user) - Case Insensitive
    suspend fun findScreenByCustomId(customId: String): RemoteScreen? {
         val id = customId.trim()
         return client.from("screens")
             .select {
                 filter {
                     or {
                         eq("custom_id", id)
                         eq("custom_id", id.uppercase())
                         eq("custom_id", id.lowercase())
                     }
                 }
             }
             .decodeSingleOrNull<RemoteScreen>()
    }

    // [REFINED] Error Reporting to 'device_logs'
    // [P0 FIX] Schema real: device_id (uuid, FK devices.id), log_type,
    // message, occurrence_time. O payload antigo usava colunas inexistentes
    // (error_type/stack_trace/hardware_info) e o INSERT falhava sempre.
    // device_id DEVE ser o UUID do device vinculado (devices.id), resolvido
    // pelo fn_device_bind — a RLS exige devices do próprio tenant.
    suspend fun insertErrorLog(
        deviceId: String,
        type: String,
        message: String,
        stackTrace: String
    ) {
        // Fail-safe: sem device vinculado (devices.id), não há como registrar
        // um log válido (FK + RLS). O erro fica apenas no logcat local.
        val boundDeviceId = SessionManager.boundDeviceId
        if (boundDeviceId.isNullOrBlank() || deviceId.isBlank()) {
            com.antigravity.core.util.Logger.w("ERROR_SYNC", "Error log skipped (sem device vinculado): $type")
            return
        }
        try {
            val params = mapOf(
                "device_id" to boundDeviceId,
                "log_type" to type,
                "message" to com.antigravity.core.util.Logger.limpar(message + "\n" + stackTrace).take(4000), // F-197: sem login/chaves
                "occurrence_time" to getIsoTimestamp()
            )
            client.from("device_logs").insert(params)
            com.antigravity.core.util.Logger.i("ERROR_SYNC", "Persistent error log sent to 'device_logs'")
        } catch (e: Exception) {
            com.antigravity.core.util.Logger.e("ERROR_SYNC", "Failed to buffer/send error log: ${e.message}")
        }
    }

    // [NEW] Proof-of-Life: High-Res Screenshot Upload with UPSERT (Overwrite)
    suspend fun uploadScreenshot(deviceId: String, data: ByteArray, source: String = "manual") {
        val uuid = SessionManager.currentUUID ?: deviceId
        Logger.w("SYNC_SNIFFER", ">>> STARTING SCREENSHOT UPLOAD. ID=$uuid, Source=$source, Size=${data.size} bytes")
        
        if (uuid.isBlank() || uuid == "UNKNOWN") {
            Logger.e("SYNC_SNIFFER", "### UPLOAD ABORTED: ID IS INVALID (NULL/UNKNOWN)")
            return
        }
        
        try {
            val fileName = "$uuid.jpg"
            val bucket = client.storage.from("screenshots")
            
            Logger.w("SYNC_SNIFFER", ">>> UPLOADING TO STORAGE: screenshots/$fileName")
            bucket.upload(fileName, data, upsert = true)
            Logger.i("SYNC_SNIFFER", ">>> STORAGE UPLOAD SUCCESSFUL: $fileName")
            
            // [MISSION CRITICAL] Confirmation: Sync timestamp to trigger Dashboard refresh
            val timestamp = getIsoTimestamp()
            
            try {
                Logger.w("SYNC_SNIFFER", ">>> UPDATING METADATA IN 'screens' TABLE FOR UUID: $uuid")
                client.from("screens").update(
                    buildJsonObject {
                        put("last_screenshot_at", timestamp)
                        put("last_screenshot_type", source)
                        put("last_screenshot_url", "screenshots/$uuid.jpg?t=${System.currentTimeMillis()}")
                    }
                ) {
                    filter { eq("id", uuid) }
                }
                Logger.i("SYNC_SNIFFER", ">>> DATABASE METADATA UPDATED SUCCESSFULLY")
            } catch (dbError: Exception) {
                Logger.e("SYNC_SNIFFER", "### DATABASE UPDATE FAILED: ${dbError.message}")
            }
        } catch (e: Exception) {
            val errorBody = (e as? io.github.jan.supabase.exceptions.RestException)?.description ?: e.message
            Logger.e("SYNC_SNIFFER", "### UPLOAD CRASHED: $errorBody")
            throw e
        }
    }

    // [REFINED] Direct Heartbeat for 'last_heartbeat' column confirmation
    suspend fun updateDevicesHeartbeat(deviceId: String) {
        try {
            val timestamp = getIsoTimestamp()
            client.from("devices").update(
                mapOf("last_heartbeat" to timestamp)
            ) {
                filter { eq("id", deviceId) }
            }
            Logger.i("SYNC", "Realtime Confirmation: table 'devices' updated.")
        } catch (e: Exception) {
            val msg = e.message ?: ""
            val isRecursionError = msg.contains("stack depth limit exceeded", ignoreCase = true)
            val isRlsError = msg.contains("403", ignoreCase = true) || msg.contains("permission", ignoreCase = true)
            
            if (isRecursionError) {
                Logger.e("DB_CRITICAL", "RECURSION DETECTED: A tabela 'devices' está em loop infinito (RLS/Trigger).")
                Logger.w("SYNC", "Otimização: Ignorando update redundante em 'devices' para evitar crash.")
                return 
            }

            if (isRlsError) {
                Logger.e("AUTH_SHIELD", "RLS BLOCK: Dispositivo sem permissão para atualizar 'devices' (ID: $deviceId)")
            } else {
                if (msg.contains("JWT expired", ignoreCase = true) || msg.contains("401", ignoreCase = true)) {
                    appContext?.let { ctx ->
                        try {
                            com.antigravity.sync.repository.AuthRepository().forceRefreshSession(ctx)
                            val newTimestamp = getIsoTimestamp()
                            client.from("devices").update(mapOf("last_heartbeat" to newTimestamp)) { filter { eq("id", deviceId) } }
                            Logger.i("SYNC", "Realtime Confirmation: updated after JWT refresh.")
                            return
                        } catch (retryEx: Exception) {
                            Logger.e("SYNC", "Realtime Heartbeat Failed after retry: ${retryEx.message}")
                            return
                        }
                    }
                }
                Logger.e("SYNC", "Realtime Heartbeat Failed: $msg")
            }
        }
    }


    // [SCALE 10K] Ultra-Lightweight Heartbeat -> device_health table (1kb payload)
    // NOTE: Prefer using HeartbeatManager.sendPulse() for the full DTO.
    //       This method is kept as a simplified fallback.
    suspend fun upsertDeviceHealth(
        deviceId: String,
        status: String = "online",
        appVersion: String? = null,
        storageUsagePercent: Int? = null
    ) {
        if (deviceId.isBlank() || deviceId == "N/A") return
        try {
            // JsonObject (um mapa com valores "Any?" nao e serializavel pelo supabase-kt).
            val payload = buildJsonObject {
                put("device_id", deviceId)
                put("status", status)
                put("last_seen", getIsoTimestamp())
                if (appVersion != null) put("app_version", appVersion)
                if (storageUsagePercent != null) put("storage_usage_percent", storageUsagePercent)
            }
            client.from("device_health").upsert(payload, onConflict = "device_id")
            Logger.d("PULSE", "Heartbeat OK -> device_health (ID: $deviceId)")
        } catch (e: Exception) {
            Logger.w("PULSE", "Heartbeat to device_health failed: ${e.message}")
        }
    }

    // [NEW] Update Screen Status (Heartbeat)
    suspend fun updateScreenStatus(
        id: String, 
        status: String, 
        version: String, 
        ipAddress: String?,
        freeSpace: String? = null,
        ramUsage: String? = null,
        cpuTemp: String? = "N/A",
        uptime: String? = "N/A"
    ) {
        if (id.isBlank() || id == "N/A") {
            com.antigravity.core.util.Logger.e("SYNC", "Aborting Heartbeat: ID is blank or N/A")
            return
        }
        val updateParams = buildMap {
            put("status", status)
            put("version", version)
            put("last_ping_at", getIsoTimestamp())
            ramUsage?.let { if (it.isNotBlank() && it != "N/A") put("ram_usage", it) }
            freeSpace?.let { if (it.isNotBlank() && it != "N/A") put("free_space", it) }
            cpuTemp?.let { if (it.isNotBlank() && it != "N/A") put("cpu_temp", it) }
            uptime?.let { if (it.isNotBlank() && it != "N/A") put("uptime", it) }
            ipAddress?.let { if (it.isNotBlank() && it != "N/A") put("ip_address", it) }
        }

        try {
            client.from("screens").update(updateParams) {
                filter {
                    eq("id", id)
                }
            }
            com.antigravity.core.util.Logger.i("SYNC", "Heartbeat (Direct Table Update) confirmed for ID: $id")
        } catch (e: Exception) {
            val errorBody = (e as? io.github.jan.supabase.exceptions.RestException)?.description ?: e.message
            
            if (errorBody?.contains("JWT expired", ignoreCase = true) == true || errorBody?.contains("401", ignoreCase = true) == true) {
                appContext?.let { ctx ->
                    try {
                        com.antigravity.sync.repository.AuthRepository().forceRefreshSession(ctx)
                        client.from("screens").update(updateParams) {
                            filter {
                                eq("id", id)
                            }
                        }
                        com.antigravity.core.util.Logger.i("SYNC", "Heartbeat confirmed for ID: $id after JWT refresh.")
                        return
                    } catch (retryEx: Exception) {
                        com.antigravity.core.util.Logger.e("SYNC", "Heartbeat Error after retry [ID=$id]: ${retryEx.message}")
                        throw retryEx
                    }
                }
            }

            com.antigravity.core.util.Logger.e("SYNC", "Heartbeat Error [ID=$id]: $errorBody")
            throw e
        }
    }

    private fun inferMediaType(url: String): MediaType {
        // Remove query params if present (e.g. signed URLs)
        val cleanUrl = url.substringBefore('?')
        val extension = cleanUrl.substringAfterLast('.', "").lowercase()
        return when {
            extension in listOf("mp4", "mkv", "webm", "avi", "mov") -> MediaType.VIDEO
            else -> MediaType.IMAGE // Default to Image for jpg, png, etc.
        }
    }

    suspend fun insertPlayLogs(logs: List<com.antigravity.sync.dto.PlayLogDto>) {
        if (logs.isEmpty()) return
        try {
            // [2.4] Sem despejar o lote inteiro no log (era o "BRUTAL SNIFFER"): só a contagem.
            com.antigravity.core.util.Logger.i("SYNC_AUTOPSY", ">>> UPLOADING BATCH: ${logs.size} items")
            
            client.from("playback_logs").insert(logs)
            
            com.antigravity.core.util.Logger.i("SYNC_AUTOPSY", "<<< SERVER SUCCESS (201/200 OK)")
            com.antigravity.core.util.Logger.d("SYNC", "Logs uploaded successfully.")
        } catch (e: Exception) {
            val restException = e as? io.github.jan.supabase.exceptions.RestException
            val errorBody = restException?.description ?: e.message
            val statusCode = restException?.error ?: "UNKNOWN" // Usually captures HTTP error code string
            
            com.antigravity.core.util.Logger.e("SYNC_AUTOPSY", "!!! SERVER REJECTION !!!")
            com.antigravity.core.util.Logger.e("SYNC_AUTOPSY", "!!! HTTP STATUS/ERROR: $statusCode")
            com.antigravity.core.util.Logger.e("SYNC_AUTOPSY", "!!! RESPONSE BODY: $errorBody")
            
            // [FORENSICS] Log local date to check for clock drift
            com.antigravity.core.util.Logger.e("SYNC_AUTOPSY", "!!! LOCAL SYSTEM TIME: ${getIsoTimestamp()}")
            
            // Re-throw to handle in repository (e.g. keep logs in Room)
            throw e
        }
    }

    // [OFFLINE ANALYTICS] Descarregamento Diário Assíncrono do Cofre
    // [P1 FIX] A RPC process_display_analytics_batch NÃO existe no banco
    // (nem a tabela display_stats). O painel lê playback_logs — o cofre é
    // roteado para insertPlayLogs (mesmo canal offline-first do buffer Room).
    suspend fun uploadAnalyticsBatch(logs: List<Map<String, Any>>): Boolean {
        if (logs.isEmpty()) return true

        val dtos = logs.mapNotNull { log ->
            val screenId = log["screen_id"]?.toString()
                ?.takeIf { it.isNotBlank() && it != "null" } ?: return@mapNotNull null
            val mediaId = log["media_id"]?.toString()
                ?.takeIf { it.isNotBlank() && it != "null" } ?: return@mapNotNull null
            val duration = (log["duration_seconds"] as? Number)?.toInt() ?: 0
            val startedAt = log["played_at"]?.toString() ?: getIsoTimestamp()
            PlayLogDto(
                screenId = screenId,
                mediaId = mediaId,
                duration = duration,
                startedAt = startedAt,
                status = "COMPLETED"
            )
        }
        if (dtos.isEmpty()) {
            com.antigravity.core.util.Logger.w("SYNC_ANALYTICS", "Batch filtrado a zero logs válidos. Purged.")
            return true
        }

        return try {
            com.antigravity.core.util.Logger.w("SYNC_ANALYTICS", ">>> INICIANDO DESCARGA BATCH: ${dtos.size} EXIBIÇÕES -> playback_logs")
            insertPlayLogs(dtos)
            com.antigravity.core.util.Logger.i("SYNC_ANALYTICS", ">>> BATCH [OK]. O painel estatístico foi atualizado (playback_logs).")
            true
        } catch (e: Exception) {
            val errorBody = (e as? io.github.jan.supabase.exceptions.RestException)?.description ?: e.message

            // Automatic Retry on JWT Expired specifically for Analytics Batch
            if (errorBody?.contains("JWT expired", ignoreCase = true) == true || errorBody?.contains("401", ignoreCase = true) == true) {
                appContext?.let { ctx ->
                    try {
                        com.antigravity.core.util.Logger.w("SYNC_ANALYTICS", "JWT Expirado durante Batch. Refazendo Sessão...")
                        com.antigravity.sync.repository.AuthRepository().forceRefreshSession(ctx)
                        insertPlayLogs(dtos)
                        com.antigravity.core.util.Logger.i("SYNC_ANALYTICS", ">>> BATCH [OK] (Após refresh de JWT).")
                        return true
                    } catch (retryEx: Exception) {
                        com.antigravity.core.util.Logger.e("SYNC_ANALYTICS", "Falha de Batch mesmo após refresh: ${retryEx.message}")
                        return false
                    }
                }
            }

            com.antigravity.core.util.Logger.e("SYNC_ANALYTICS", "### REJEIÇÃO BATCH [REST ERROR]: $errorBody")
            false
        }
    }

    // Helper for ISO 8601 Timestamp (MinSDK 21 safe)
    private fun getIsoTimestamp(): String {
        return try {
            val sdf = java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", java.util.Locale.US)
            sdf.timeZone = java.util.TimeZone.getTimeZone("UTC")
            // [MISSION CRITICAL] Use Synced Clock instead of System Clock
            sdf.format(java.util.Date(com.antigravity.core.util.TimeManager.utcMillis()))
        } catch (e: Exception) {
            // Fallback
            java.util.Date().toString()
        }
    }

    // [DEVICE IDENTITY - FIX] Sucesso detectado por PARSE JSON, nao por substring.
    // O corpo pode conter espacos ("ok": true) e a substring "\"ok\":true"
    // nunca casava: boundDeviceId ficava null (firstBind eterno) e o attest
    // nunca era executado pelo app.
    private fun parseRpcOkResult(body: String?): Pair<Boolean, kotlinx.serialization.json.JsonObject?> {
        if (body.isNullOrBlank()) return false to null
        return try {
            val obj = kotlinx.serialization.json.Json.parseToJsonElement(body)
                as? kotlinx.serialization.json.JsonObject
            val okVal = obj?.get("ok")
            val ok = when (okVal) {
                is kotlinx.serialization.json.JsonPrimitive -> okVal.booleanOrNull ?: (okVal.contentOrNull == "true")
                else -> false
            }
            ok to obj
        } catch (e: Exception) {
            Logger.w("DEVICE_ID", "RPC result parse failed: ${e.message}")
            false to null
        }
    }

    // [DEVICE IDENTITY] Bind/activate hardware identity to screen (tenant-safe RPC)
    suspend fun bindDevice(identityHash: String, screenUuid: String): Boolean {
        if (identityHash.isBlank() || screenUuid.isBlank()) return false
        return try {
            val result = client.postgrest.rpc(
                "fn_device_bind",
                buildJsonObject {
                    put("p_identity_hash", identityHash)
                    put("p_screen_id", screenUuid)
                }
            )
            val body = result.data.toString()
            val (ok, obj) = parseRpcOkResult(body)
            if (ok) {
                // [P0 FIX] boundDeviceId DEVE ser o UUID real (devices.id),
                // não o JSON inteiro da resposta. device_logs.device_id é FK
                // -> devices(id) e a RLS exige o device do próprio tenant.
                val deviceId = obj?.get("device_id")?.jsonPrimitive?.contentOrNull
                SessionManager.boundDeviceId = deviceId ?: body
                SessionManager.isDeviceRevoked = false
                Logger.i("DEVICE_ID", "Device bound successfully to screen $screenUuid (device_id=$deviceId)")
            } else {
                val err = body
                Logger.e("DEVICE_ID", "Device bind rejected: $err")
                if (err.contains("revoked", ignoreCase = true)) {
                    SessionManager.isDeviceRevoked = true
                }
            }
            ok
        } catch (e: Exception) {
            Logger.w("DEVICE_ID", "Device bind failed: ${e.message}")
            false
        }
    }

    // [DEVICE IDENTITY] Attest periodic identity; revoked device -> blocked
    suspend fun attestDevice(identityHash: String, screenUuid: String): Boolean {
        if (identityHash.isBlank() || screenUuid.isBlank()) return false
        return try {
            val result = client.postgrest.rpc(
                "fn_device_attest",
                buildJsonObject {
                    put("p_identity_hash", identityHash)
                    put("p_screen_id", screenUuid)
                }
            )
            val body = result.data.toString()
            val (ok, _) = parseRpcOkResult(body)
            if (!ok) {
                Logger.e("DEVICE_ID", "Device attestation rejected: $body")
                if (body.contains("revoked", ignoreCase = true)) {
                    SessionManager.isDeviceRevoked = true
                }
            } else {
                SessionManager.isDeviceRevoked = false
            }
            ok
        } catch (e: Exception) {
            Logger.w("DEVICE_ID", "Device attest failed: ${e.message}")
            false
        }
    }

    // [TELEMETRY] Caminho OFICIAL de telemetria: player_heartbeats via RPC
    // SECURITY DEFINER (fn_player_report_telemetry). Tenant/player são
    // resolvidos server-side pela screen — o player nunca escreve em
    // tabelas de outros tenants. Substitui o antigo sendHeartbeat duplicado.
    suspend fun reportPlayerTelemetry(
        screenId: String,
        cpuUsage: Float?,
        memoryUsage: Float?,
        tempCelsius: Float?,
        storageFreeMb: Long?,
        appVersion: String?,
        ipAddress: String?
    ): Boolean {
        if (screenId.isBlank() || screenId == "N/A") return false
        return try {
            val json = buildJsonObject {
                put("p_screen_id", screenId)
                if (cpuUsage != null) put("p_cpu_usage", cpuUsage)
                if (memoryUsage != null) put("p_memory_usage", memoryUsage)
                if (tempCelsius != null) put("p_temp_celsius", tempCelsius)
                if (storageFreeMb != null) put("p_storage_free_mb", storageFreeMb)
                if (appVersion != null) put("p_versao_app", appVersion)
                if (ipAddress != null) put("p_ip_address", ipAddress)
            }
            val result = client.postgrest.rpc("fn_player_report_telemetry", json)
            result.data.toString().contains("\"ok\":true")
        } catch (e: Exception) {
            Logger.w("TELEMETRY", "Telemetry report failed: ${e.message}")
            false
        }
    }

    /** F-183: a falha de rede vira Result.failure (antes virava null, igual a "estou em dia"). */
    suspend fun fetchLatestAppRelease(): Result<com.antigravity.sync.dto.AppReleaseDto?> = try {
        // função get_latest_app_release: devolve só os dados públicos da última versão e funciona SEM login
        // (aparelho parado na tela de entrada também se atualiza)
        // [2.3] v2 traz o canário (rollout_percent/screen_ids); servidor antigo sem v2 → cai na v1
        val bruto = try {
            client.postgrest.rpc("get_latest_app_release_v2").data.trim()
        } catch (e: Exception) {
            if (e is kotlinx.coroutines.CancellationException) throw e
            client.postgrest.rpc("get_latest_app_release").data.trim()
        }
        Result.success(
            if (bruto.isEmpty() || bruto == "null") null
            else kotlinx.serialization.json.Json { ignoreUnknownKeys = true }.decodeFromString<com.antigravity.sync.dto.AppReleaseDto>(bruto)
        )
    } catch (e: Exception) {
        if (e is kotlinx.coroutines.CancellationException) throw e
        com.antigravity.core.util.Logger.e("OTA_SYNC", "Failed to fetch latest release: ${e.message}")
        Result.failure(e)
    }

    /** [2.3] Há pedido "instalar agora" do painel ASSINADO (HMAC no servidor) e no prazo para esta tela? */
    suspend fun otaPedidoAssinado(tela: String): Boolean = try {
        client.postgrest.rpc("fn_ota_pedido_assinado", buildJsonObject { put("p_tela", tela) })
            .data.trim().equals("true", ignoreCase = true)
    } catch (e: Exception) {
        if (e is kotlinx.coroutines.CancellationException) throw e
        com.antigravity.core.util.Logger.w("OTA_SYNC", "Pedido assinado não conferido: ${e.message}")
        false
    }

    suspend fun getLatestAppRelease(): com.antigravity.sync.dto.AppReleaseDto? {
        return try {
            client.from("app_releases")
                .select {
                    order("version_code", Order.DESCENDING)
                    limit(1)
                }.decodeSingleOrNull<com.antigravity.sync.dto.AppReleaseDto>()
        } catch (e: Exception) {
            com.antigravity.core.util.Logger.e("OTA_SYNC", "Failed to fetch latest release: ${e.message}")
            null
        }
    }
}
