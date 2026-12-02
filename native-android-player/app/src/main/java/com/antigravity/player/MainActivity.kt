package com.antigravity.player

import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.View
import android.view.WindowManager
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.TextView
import android.content.Intent
import android.content.Context
import android.app.AlarmManager
import android.app.PendingIntent
import android.graphics.Color
import android.os.Build
import android.content.pm.ActivityInfo
import android.annotation.SuppressLint
import android.graphics.Bitmap
import android.view.PixelCopy
import androidx.core.content.FileProvider
import java.io.File
import androidx.annotation.OptIn
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.edit
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.core.graphics.toColorInt
import androidx.lifecycle.lifecycleScope
import androidx.lifecycle.ViewModelProvider
import com.antigravity.player.ui.PlayerViewModel
import com.antigravity.player.ui.PlayerViewModelFactory
import com.antigravity.core.domain.model.RegionalConfig
import androidx.media3.common.util.UnstableApi
import androidx.media3.ui.PlayerView
import androidx.core.view.isVisible
import com.antigravity.player.util.DeviceTypeUtil
import com.antigravity.player.util.PlayerFlowPolicy
import com.antigravity.player.util.SyncReport
import com.antigravity.player.util.SmartCacheCleaner
import com.antigravity.player.service.ThermalGuard
import com.antigravity.player.service.AutoCleanManager
import com.antigravity.core.util.SchedulingEngine
import com.antigravity.core.util.TimeManager
import com.antigravity.player.util.DeviceControl
import com.antigravity.player.util.MasterClockBridge
import com.antigravity.media.exoplayer.ExoPlayerRenderer
import com.antigravity.media.util.PlaybackWatchdog
import com.antigravity.media.util.MediaIntegrityChecker
import com.antigravity.core.domain.model.MediaItem
import com.antigravity.core.domain.model.MediaType
import com.antigravity.core.domain.model.Playlist
import com.antigravity.player.di.ServiceLocator

import com.antigravity.player.ui.SplashActivity
import com.antigravity.player.util.RegionalContextManager
import com.antigravity.sync.service.SessionManager
import com.antigravity.core.domain.renderer.RendererState
import kotlinx.coroutines.flow.firstOrNull

import com.antigravity.core.util.Logger

import kotlinx.coroutines.*
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.channels.Channel
import com.bumptech.glide.Glide
import com.bumptech.glide.load.engine.DiskCacheStrategy

import com.antigravity.core.domain.state.SurfaceState
import com.antigravity.core.domain.state.PlayerRuntimeState
import com.antigravity.core.domain.state.consumer.SurfaceTarget
import com.antigravity.core.domain.state.consumer.RuntimeSurfaceConsumer
import com.antigravity.core.domain.state.adapter.PlaybackStateAdapter
import com.antigravity.core.domain.state.adapter.SyncStateAdapter
import com.antigravity.core.domain.state.adapter.KioskStateAdapter
import com.antigravity.core.domain.state.adapter.MaintenanceStateAdapter
import com.antigravity.core.domain.state.adapter.SessionStateAdapter
import com.antigravity.core.domain.state.adapter.NetworkStateAdapter
import com.antigravity.core.domain.state.adapter.PlayerRuntimeStateComposer

@OptIn(UnstableApi::class)
class MainActivity : AppCompatActivity() {

    private lateinit var playerRenderer1: ExoPlayerRenderer
    private lateinit var playerRenderer2: ExoPlayerRenderer
    private var activePlayer: ExoPlayerRenderer? = null
    private var standbyPlayer: ExoPlayerRenderer? = null
    private var lastPlayedMediaId: String? = null
    
    private lateinit var viewModel: PlayerViewModel
    // [WATCHDOG] Playback freeze detector — restarts only video engine on freeze >6s
    private lateinit var playbackWatchdog: PlaybackWatchdog

    private lateinit var statusTextView: TextView
    private lateinit var syncGuard: com.antigravity.player.util.SyncGuard
    private lateinit var blockOverlay: FrameLayout
    private lateinit var playerView1: PlayerView
    private lateinit var playerView2: PlayerView
    private lateinit var standbyImage: ImageView
    private lateinit var staticImageLayer: ImageView // Motor Estático
    private lateinit var staticImageLayer2: ImageView // Motor Estático (revezamento p/ cruzamento)
    // Palco de reprodução profissional: tempo exato, pré-carga do próximo item e cruzamento entre mídias
    private lateinit var playbackStage: com.antigravity.player.playback.PlaybackStage
    // F-149: divisão da tela em zonas (não cria nada quando a tela não está dividida)
    private var zoneController: com.antigravity.player.zone.ZoneController? = null
    // F-150: Rádio Comércio (não cria nada quando a tela não tem rádio ligada)
    private var radioController: com.antigravity.player.radio.RadioController? = null
    private lateinit var nativeWidgetContainer: FrameLayout
    // WebViews removidas permanentemente (Widgets 100% Nativos)

    // [P0.4.6] Canonical Runtime Surface Consumer
    private lateinit var surfaceConsumer: RuntimeSurfaceConsumer

    // Ponte entre o palco de reprodução e o resto da Activity (arquivo local, widget, watchdog, tela de sincronização).
    private val stageHooks = object : com.antigravity.player.playback.PlaybackStage.Hooks {
        override suspend fun resolveFile(item: MediaItem): java.io.File? {
            val storageManager = ServiceLocator.getFileStorageManager(applicationContext)
            val hashedFile = storageManager.getFileForMedia(item.id, item.hash)
            val legacyFile = java.io.File(java.io.File(filesDir, "media_content"), "${item.id}.dat")
            val directPath = item.localPath
            val directPathFile = if (!directPath.isNullOrBlank()) java.io.File(directPath) else null
            val localFile = when {
                directPathFile != null && directPathFile.exists() && directPathFile.length() > 0 -> directPathFile
                hashedFile.exists() && hashedFile.length() > 0 -> hashedFile
                legacyFile.exists() && legacyFile.length() > 0 -> legacyFile
                else -> com.antigravity.player.util.CacheManager.verificarEBaixar(this@MainActivity, item.remoteUrl, hashedFile.name)
            }
            if (!localFile.exists() || localFile.length() <= 0L) {
                Logger.e("PLAYBACK_STAGE", "Arquivo crítico ausente/0 bytes: ${item.name}")
                exibirAlertaDeMidiaCorrompida(item.name)
                return null
            }
            return localFile
        }

        override suspend fun renderWidget(item: MediaItem) {
            com.antigravity.player.util.NativeWidgetEngine.renderWidget(this@MainActivity, nativeWidgetContainer, item.remoteUrl)
        }

        override suspend fun warmWidget(item: MediaItem) {
            com.antigravity.player.util.NativeWidgetEngine.warm(this@MainActivity, nativeWidgetContainer, item.remoteUrl)
        }

        override fun mediaVisible() {
            com.antigravity.player.util.DisplayAnalyticsManager.marcarVisivel(exibicaoAberta) // 2.4: conta da hora em que aparece
            viewModel.confirmarMidiaPronta()
            statusTextView.visibility = View.GONE
            standbyImage.visibility = View.GONE
        }

        override fun videoShown(player: androidx.media3.common.Player, active: ExoPlayerRenderer, standby: ExoPlayerRenderer) {
            iniciarMedicaoDeVideo(active)
            activePlayer = active
            standbyPlayer = standby
            playbackWatchdog.watch(player)
        }

        override fun nonVideoShown() {
            if (::playbackWatchdog.isInitialized) playbackWatchdog.stop()
        }

        override fun itemFinished() {
            encerrarMedicaoDeVideo()
            if (::playbackWatchdog.isInitialized) playbackWatchdog.reset()
        }

        // O detector força o EMULADOR em modo legado. Para TESTAR o caminho de decodificador duplo (aparelho moderno) no
        // emulador: criar files/force_dual_decoder (depuração; em produção o arquivo não existe).
        override fun isLegacyHardware(): Boolean =
            com.antigravity.media.exoplayer.ChipsetDetector.getRecommendedProfile() ==
                com.antigravity.media.exoplayer.ChipsetDetector.HardwareProfile.LEGACY_STABILITY &&
                !java.io.File(filesDir, "force_dual_decoder").exists()

        override fun log(state: String, details: String) {
            logBlackBox(state, details)
        }
    }

    private val surfaceTarget = object : SurfaceTarget {
        override fun showLoginSurface() {
            runOnUiThread {
                if (!isFinishing && !isDestroyed) {
                    val intent = Intent(this@MainActivity, com.antigravity.player.ui.LoginActivity::class.java).apply {
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK)
                    }
                    startActivity(intent)
                    finish()
                }
            }
        }

        override fun showScreenSelectionSurface() {
            runOnUiThread {
                if (!isFinishing && !isDestroyed) {
                    val intent = Intent(this@MainActivity, com.antigravity.player.ui.ScreenSelectionActivity::class.java).apply {
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK)
                    }
                    startActivity(intent)
                    finish()
                }
            }
        }

        override fun showSyncGuardSurface(message: String?) {
            runOnUiThread {
                syncGuard.lockScreen(message ?: "Sincronizando mídias...")
                statusTextView.visibility = View.GONE
                playerView1.visibility = View.INVISIBLE
                playerView2.visibility = View.INVISIBLE
                blockOverlay.visibility = View.GONE
            }
        }

        override fun showMediaOnlySurface() {
            runOnUiThread {
                syncGuard.releaseLock()
                statusTextView.visibility = View.GONE
                blockOverlay.visibility = View.GONE
                // Restaura a camada do item que está na tela (forçar o playerView1 aqui punha um retângulo preto por cima
                // da imagem/vídeo quando a camada atual era outra).
                if (::playbackStage.isInitialized) playbackStage.restoreShown()
                standbyImage.visibility = View.GONE
            }
        }

        override fun showBlockedSurface(message: String?) {
            runOnUiThread {
                findViewById<TextView>(R.id.block_title)?.text = message ?: SessionManager.blockMessage ?: "TELA BLOQUEADA"
                blockOverlay.visibility = View.VISIBLE
                playerView1.visibility = View.GONE
                playerView2.visibility = View.GONE
                syncGuard.releaseLock()
                statusTextView.visibility = View.GONE
            }
        }
    }

    // (P0.4.6) Aplica a projeção canônica SurfaceState através do RuntimeSurfaceConsumer.
    fun applySurface(surface: SurfaceState, message: String? = null): SurfaceState {
        return surfaceConsumer.applySurface(surface, message)
    }

    // (P0.4.6) Amostra o estado consolidado de runtime a partir dos 6 eixos canônicos.
    fun sampleRuntimeState(): PlayerRuntimeState {
        val currentRenderer = activePlayer ?: playerRenderer1
        val playback = PlaybackStateAdapter.adaptExoPlayerState(
            playbackState = currentRenderer.getPlayerInstance()?.playbackState ?: 1,
            isPlaying = currentRenderer.getPlayerInstance()?.isPlaying ?: false,
            mediaId = lastPlayedMediaId
        )
        val sync = SyncStateAdapter.adapt(
            isSyncInProgress = isSyncInProgress
        )
        val kiosk = KioskStateAdapter.adapt(
            isKioskEnforced = isKioskEnforced
        )
        val prefs = getSharedPreferences("player_prefs", Context.MODE_PRIVATE)
        val maintenanceUntil = prefs.getLong("maintenance_until", 0L)
        val maintenance = MaintenanceStateAdapter.adapt(
            maintenanceUntilMs = maintenanceUntil,
            currentTimeMs = System.currentTimeMillis()
        )
        // O SessionManager fica em UNKNOWN até o 1º sync ok e o token em memória some se o processo renasce:
        // com a tela já escolhida neste aparelho a sessão local é válida (senão a projeção mandava ao Login
        // e fechava o player logo depois de o usuário escolher a tela).
        val sessionInputs = PlayerFlowPolicy.effectiveSessionInputs(
            stateName = SessionManager.sessionState.value.name,
            accessToken = SessionManager.currentAccessToken,
            userId = SessionManager.currentUserId,
            savedScreenId = prefs.getString("saved_screen_id", null)
        )
        val session = SessionStateAdapter.adapt(
            sessionStateName = sessionInputs.stateName,
            isDeviceRevoked = SessionManager.isDeviceRevoked,
            isScreenActive = SessionManager.isScreenActive,
            currentAccessToken = sessionInputs.accessToken,
            currentUserId = sessionInputs.userId,
            deviceIdentityHash = SessionManager.deviceIdentityHash,
            blockMessage = SessionManager.blockMessage
        )
        val network = NetworkStateAdapter.adapt(
            isConnected = com.antigravity.player.util.NetworkMonitor(applicationContext).isConnected.value
        )
        return PlayerRuntimeStateComposer.compose(
            playback = playback,
            sync = sync,
            kiosk = kiosk,
            maintenance = maintenance,
            session = session,
            network = network
        )
    }

    // (P0.4.6) Sincroniza a superfície física com a projeção canônica do PlayerRuntimeState.
    fun syncSurfaceWithCanonicalProjection(): SurfaceState {
        return surfaceConsumer.consume(sampleRuntimeState())
    }
    
    // [SELF-HEALING] Protocol Flags
    private var consecutiveGlobalFailures = 0
    
    // [HARDENING] Idempotency Flags
    private var isSyncInProgress = false
    private var isSyncLoopRunning = false
    private var playbackLoopJob: Job? = null
    private var isThermalGuardStarted = false
    private var otaBanner: TextView? = null
    private val esconderAvisoDeAtualizacao = Runnable { otaBanner?.visibility = View.GONE; com.antigravity.player.util.OtaStatus.definir(com.antigravity.player.util.OtaStatus.Estado.Nenhum) }
    /** Tela física que não girou como pedido (ex.: totem/tablet com a rotação travada): o quadro gira por software. */
    private var rotacaoPorSoftwareLiberada = false
    private val PREF_GIRO_POR_SOFTWARE = "giro_por_software"
    private val PREF_GIRO_DO_QUADRO = "giro_do_quadro"
    private val PREF_ROTACAO_TELA = "rotacao_tela"
    private val PREF_GIRO_POR_SOFTWARE_PARA = "giro_por_software_para"
    private var isAutoCleanStarted = false
    
    // [ADVANCED KIOSK] Maintenance Mode State
    private var isKioskEnforced = true // Global control for resilience

    // [SIGNAGE NOTIFICATION SHIELD] Filtro de interrupcao anterior (restauro ao sair)
    private var previousInterruptionFilter: Int = android.app.NotificationManager.INTERRUPTION_FILTER_UNKNOWN
    private var dndAccessRequestedOnce = false
    
    // [ESCAPE PROTOCOL]
    private var maintenanceCounter = 0
    private var lastInputTime = 0L
    private var maintenanceJob: Job? = null

    // [P0-FIX RC3] Bootstrap guard: prevents onWindowFocusChanged / onStop events
    // that fire during the ScreenSelection→MainActivity transition from being counted
    // as real user-initiated exits. Set to true after checkLocalCacheAndPlay() completes.
    private var isBootstrapComplete = false

    companion object {
        /** F-202: abrir o Player só para trazê-lo para a frente (sem refazer a sincronização). */
        const val EXTRA_SO_TRAZER_PARA_FRENTE = "so_trazer_para_frente"
        /** F-202: o Player está aberto (a launcher só o traz para a frente). */
        @Volatile var viva = false
        @Volatile private var instancia: java.lang.ref.WeakReference<MainActivity>? = null

        /** F-210: a pergunta da launcher terminou (resposta, 30 s sem resposta ou não apareceu) — começa o minuto fora. */
        fun perguntaTerminou() {
            Handler(Looper.getMainLooper()).post { instancia?.get()?.comecarMinutoFora() }
        }
        /** F-203: o Player está na frente / quando saiu da frente (o Home conta só se foi apertado com ele na frente). */
        @Volatile var naFrente = false
        @Volatile var pausouEm = 0L
        /** F-198: reaberta por giro do quadro: não liga o modo nitidez de novo nesta execução (evita laço de reabertura). */
        @Volatile var nitidezSuspensa = false
        // [EXIT COUNTER] Persistencia (sobrevive a recriacao da Activity/processo)
        private const val PREF_EXIT_COUNT = "exit_count"
        private const val PREF_LAST_EXIT_AT = "last_exit_at"
        private const val PREF_MAINTENANCE_UNTIL = "maintenance_until"
        private const val SCREENSHOT_CAPTURE_TIMEOUT_MS = 15_000L
        private const val ACTION_MAINTENANCE_MODE = "com.antigravity.player.ACTION_MAINTENANCE_MODE"
        private const val EXTRA_RESTORE_MAINTENANCE = "extra_restore_maintenance"
        private const val REQUEST_CODE_MAINTENANCE_RECOVERY = 4242
        // [P0 SPEC] Timeout de manutencao: 3 minutos obrigatorios
        private const val MAINTENANCE_TIMEOUT_MS = 180_000L
        // Debounce: focus-loss + onStop do MESMO episodio nao contam duas saidas;
        // lifecycle consecutivo (rotacao/dialogo) nao conta (rotacao nem chega a onStop).
        private const val EXIT_DEBOUNCE_MS = 15_000L
        // Auto-reset: 10 min de operacao estavel zeram o contador (sem prisao eterna)
        private const val EXIT_COUNT_RESET_MS = 10 * 60_000L
    }

    // [DEVICE FLEET] Manager para Device Fleet / Device Health
    private var deviceFleetManager: com.antigravity.player.util.DeviceFleetManager? = null

    // [DEVICE FLEET] Inicializa Device Fleet Manager após sync bem-sucedido
    private fun initializeDeviceFleet(screenId: String) {
        if (deviceFleetManager != null) return
        
        deviceFleetManager = com.antigravity.player.util.DeviceFleetManager(
            context = applicationContext,
            remoteDataSource = com.antigravity.player.di.ServiceLocator.getRemoteDataSource()
        )
        
        deviceFleetManager?.initialize(screenId)
        Logger.i("DEVICE_FLEET", "Device Fleet Manager inicializado para screen: $screenId")
        // F-198: resolução da saída HDMI x tela do Android (diz se o modo nitidez faz diferença neste aparelho)
        if (descricaoDaTela.isNotBlank()) lifecycleScope.launch(Dispatchers.IO) {
            delay(20_000)
            try {
                ServiceLocator.getRemoteDataSource().insertErrorLog(SessionManager.deviceIdentityHash ?: screenId, "TELA_FISICA", descricaoDaTela, "")
            } catch (e: Exception) { Logger.w("NITIDEZ", "medição não enviada: ${e.message}") }
        }
        // F-207: erro que o anti-queda engoliu (ex.: launcher quebrando) vai ao painel
        lifecycleScope.launch(Dispatchers.IO) { delay(25_000); com.antigravity.player.util.FalhaDoApp.enviar(applicationContext) }
    }

    // ------------------------------------------------------------------ F-198: modo nitidez (versão de TESTE)
    private var modoNitidez = false

    private var descricaoDaTela = ""

    /** Saída física (HDMI) e tela lógica do Android: (lógica L, lógica A, física L, física A). */
    @Suppress("DEPRECATION")
    private fun medidasDaTela(): IntArray {
        val d = windowManager.defaultDisplay
        val real = android.graphics.Point().also { d.getRealSize(it) }
        var fw = real.x; var fh = real.y
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            val maior = d.supportedModes?.maxByOrNull { it.physicalWidth.toLong() * it.physicalHeight }
            val atual = d.mode
            // a saída em uso; se o aparelho não informa, a maior suportada não vale (pode não estar ligada)
            fw = maxOf(atual.physicalWidth, 0).takeIf { it > 0 } ?: fw
            fh = maxOf(atual.physicalHeight, 0).takeIf { it > 0 } ?: fh
            Logger.i("NITIDEZ", "modo atual ${atual.physicalWidth}x${atual.physicalHeight}@${atual.refreshRate} · maior suportado ${maior?.physicalWidth}x${maior?.physicalHeight}")
        }
        // a física vem na orientação natural do painel; compara pelo lado maior
        return intArrayOf(real.x, real.y, fw, fh)
    }

    private fun decidirModoNitidez() {
        if (nitidezSuspensa) {
            // reaberta porque o quadro passou a girar: fica na camada comum até o aplicativo abrir de novo
            Logger.i("NITIDEZ", "modo nitidez suspenso (quadro girado)")
            modoNitidez = false
            return
        }
        try {
            val m = medidasDaTela()
            val girado = PlayerFlowPolicy.tvCanvasTransform(
                isTelevision = DeviceTypeUtil.isTelevision(applicationContext) || rotacaoPorSoftwareLiberada,
                canonicalOrientation = SessionManager.currentOrientation,
                displayWidth = m[0], displayHeight = m[1],
                giroGraus = SessionManager.giroDoQuadro,
                rotacaoTela = SessionManager.rotacaoTela
            ) != null
            modoNitidez = com.antigravity.player.util.ModoNitidez.usar(m[0], m[1], m[2], m[3], girado)
            descricaoDaTela = com.antigravity.player.util.ModoNitidez.descrever(m[0], m[1], m[2], m[3], modoNitidez)
            Logger.i("NITIDEZ", descricaoDaTela + (if (girado) " (quadro girado: fica a camada comum)" else ""))
            if (modoNitidez) {
                trocarPorCamadaDeHardware(R.id.playerView1)
                trocarPorCamadaDeHardware(R.id.playerView2)
            }
        } catch (e: Exception) {
            modoNitidez = false
            Logger.w("NITIDEZ", "não foi possível decidir o modo nitidez: ${e.message}")
        }
    }

    /** Troca o PlayerView (TextureView) do layout por um igual com SurfaceView, no mesmo lugar e com o mesmo id. */
    private fun trocarPorCamadaDeHardware(id: Int) {
        val antigo = findViewById<View>(id) ?: return
        val pai = antigo.parent as? android.view.ViewGroup ?: return
        val indice = pai.indexOfChild(antigo)
        val lp = antigo.layoutParams
        pai.removeViewAt(indice)
        val novo = layoutInflater.inflate(R.layout.player_view_surface, pai, false)
        novo.id = id
        pai.addView(novo, indice, lp)
    }

    private var isOTACycleStarted = false
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        viva = true
        instancia = java.lang.ref.WeakReference(this)
        // F-214: o Player abriu — na ROM ele só abre depois do 1º toque da pessoa, então daqui em diante abre e volta sozinho
        com.antigravity.player.launcher.LauncherDoAparelho.marcarPlayerIniciado(applicationContext)
        vigiaDaSaida.ligar()
        try {
            androidx.core.content.ContextCompat.registerReceiver(this, contadorDeHome,
                android.content.IntentFilter(Intent.ACTION_CLOSE_SYSTEM_DIALOGS), androidx.core.content.ContextCompat.RECEIVER_EXPORTED)
        } catch (e: Exception) { }
        
        // [SANDBOX] Must be called BEFORE any WebView is instantiated (including XML inflation)
        if (Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.P) {
            try {
                android.webkit.WebView.setDataDirectorySuffix("webview_sandbox")
            } catch (e: Exception) {
                Logger.w("WEBVIEW", "DataDirectorySuffix already set: ${e.message}")
            }
        }
        
        setContentView(R.layout.activity_main)

        // [SMART_CLEANER] 1. Faxina de Boot: Remove rastros de 0 bytes da sessão anterior
        lifecycleScope.launch(Dispatchers.IO) {
            SmartCacheCleaner.purgeOrphanedMedia(applicationContext)
        }

        // Keep screen on
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        
        // [ADAPTIVE UI] Detect hardware and set appropriate orientation from Session/Prefs
        val isTV = DeviceTypeUtil.isTelevision(applicationContext)
        val savedPrefs = getSharedPreferences("player_prefs", Context.MODE_PRIVATE)
        val initialOrientation = SessionManager.currentOrientation
            ?: savedPrefs.getString("current_orientation",
                // [P0-FIX RC2] Correct mobile fallback: MOBILE starts in portrait until the
                // first playlist sync delivers the content-defined orientation. The previous
                // hardcoded "landscape" for MOBILE caused orientation whiplash (PORTRAIT in
                // ScreenSelectionActivity → forced LANDSCAPE in MainActivity on mobile).
                if (isTV) "landscape" else "portrait")
        // F-186: aparelho que ignora o pedido de girar (totem/TV Box de painel deitado) já abre com o quadro girado,
        // ANTES de qualquer vídeo começar. Antes a decisão vinha 2,5 s depois de abrir: ao religar o aparelho, o vídeo
        // (que parte do cache em 1 s) já estava tocando quando a área de vídeo mudava de tamanho e girava, e o
        // decodificador por hardware ficava em tela preta.
        SessionManager.giroDoQuadro = SessionManager.giroValido(savedPrefs.getInt(PREF_GIRO_DO_QUADRO, 90))
        val rotacaoDoPainel = SessionManager.rotacaoValida(savedPrefs.getInt(PREF_ROTACAO_TELA, -1))
        SessionManager.rotacaoVeioDoPainel = rotacaoDoPainel != null
        // F-212: antes de o painel responder vale a posição física do aparelho ("Posição da tela" ou ROM de totem)
        SessionManager.rotacaoTela = rotacaoDoPainel ?: com.antigravity.player.util.OrientacaoDoAparelho.rotacaoSemPainel(applicationContext)
        rotacaoPorSoftwareLiberada = !isTV && PlayerFlowPolicy.giroPorSoftwareGuardado(
            savedPrefs.getBoolean(PREF_GIRO_POR_SOFTWARE, false),
            savedPrefs.getString(PREF_GIRO_POR_SOFTWARE_PARA, null),
            PlayerFlowPolicy.chaveDoGiro(
                com.antigravity.core.domain.model.PlaylistOrientation.fromResolutionOrOrientation(initialOrientation).canonicalName,
                SessionManager.rotacaoTela
            )
        )
        applyScreenRotation(initialOrientation)
        
        // [MISSION CRITICAL] Native Immersive Mode (Zero-Touch)
        setFullscreenMode()

        

        // UI initialization
        statusTextView = findViewById<TextView>(R.id.status_text)
        syncGuard = com.antigravity.player.util.SyncGuard(this)
        // O timer de segurança do SyncGuard só solta a tela quando já há mídia pronta (PLAYING).
        syncGuard.keepLockedWhile = {
            !::viewModel.isInitialized || PlayerFlowPolicy.keepSyncScreenLocked(viewModel.playerState.value)
        }
        // Já no primeiro quadro: "Sincronizando Mídias" (e arma o timer de segurança) — nada aparece antes disso.
        syncGuard.lockScreen()
        // F-198 (TESTE 5.7.11): modo nitidez — vídeo no plano de hardware, na resolução da saída HDMI
        decidirModoNitidez()
        playerView1 = findViewById<PlayerView>(R.id.playerView1)
        playerView2 = findViewById<PlayerView>(R.id.playerView2)
        standbyImage = findViewById<ImageView>(R.id.standbyImage)
        blockOverlay = findViewById<FrameLayout>(R.id.block_overlay)
        // F-183: aviso de atualização do aplicativo na tela
        otaBanner = findViewById(R.id.ota_banner)
        iniciarAvisoDeAtualizacao()
        // F-103: logo do gestor de mídias (definido no login) no aviso de suspensão
        com.antigravity.player.util.MarcaDoGestor.aplicarLogo(this, findViewById(R.id.block_logo))
        staticImageLayer = findViewById<ImageView>(R.id.static_image_layer)
        staticImageLayer2 = findViewById<ImageView>(R.id.static_image_layer2)
        nativeWidgetContainer = findViewById<FrameLayout>(R.id.native_widget_container)
        // F-149: zonas. O motor principal segue igual; só passa a ocupar o retângulo da zona principal quando há divisão.
        try {
            (nativeWidgetContainer.parent as? FrameLayout)?.let { raiz ->
                zoneController = com.antigravity.player.zone.ZoneController(
                    activity = this, scope = lifecycleScope, root = raiz,
                    mainViews = listOf(findViewById<View>(R.id.main_engine_layer), nativeWidgetContainer),
                    insertAbove = nativeWidgetContainer
                ).also { it.start() }
            }
        } catch (e: Exception) {
            Logger.e("ZONAS", "controlador de zonas não iniciou (${e.message}); seguindo em tela cheia")
        }
        try {
            radioController = com.antigravity.player.radio.RadioController(this, lifecycleScope).also { it.start() }
        } catch (e: Exception) {
            Logger.e("RADIO", "rádio não iniciou (${e.message}); seguindo sem rádio")
        }
        
        // [P0.4.6] Inicializa consumidor de projeção de superfície
        surfaceConsumer = RuntimeSurfaceConsumer(surfaceTarget)
        
        hideAllLayers()
        com.antigravity.player.util.PlaybackProbe.startIfEnabled(this) // depuração: só liga com files/probe_enabled
        
        // A camada de standby (antes logo sobre preto) NÃO aparece no boot: o que o usuário vê primeiro é a
        // tela de sincronização, já visível no layout (nada pode piscar antes dela).
        standbyImage.visibility = View.GONE
        // [TEORIA DO SURFACE] Mantém invisível em vez de GONE no boot para o Surface ser criado imediatamente
        playerView1.visibility = View.INVISIBLE
        playerView2.visibility = View.INVISIBLE
        blockOverlay.visibility = View.GONE
        statusTextView.visibility = View.GONE

        try {
            // [MISSION CRITICAL] Initialize Time Module (Persistent NTP Offset)
            TimeManager.init(applicationContext)
            lifecycleScope.launch { 
                delay(5000) // Give network time to settle
                TimeManager.syncTime() 
                
                // [OFFLINE ANALYTICS - BOOT SYNC] Escoa qualquer métrica presa no cofre local se a box desligou ontem
                try {
                    com.antigravity.player.util.DisplayAnalyticsManager.syncWithDashboard(applicationContext)
                } catch (e: Exception) {
                    Logger.e("BOOT", "Falha no Analytics de Boot: ${e.message}")
                }
            }
            
            // [REGIONAL CONTEXT - OFFLINE FIRST] Inicialização profissional da ViewModel
            val repository = ServiceLocator.getRepository(applicationContext)
            
            // [NETWORK MONITOR] Reage fisicamente às mudanças da placa de rede
            val networkMonitor = com.antigravity.player.util.NetworkMonitor(applicationContext)
            networkMonitor.startMonitoring()
            
            viewModel = ViewModelProvider(this@MainActivity, PlayerViewModelFactory(repository, networkMonitor))[PlayerViewModel::class.java]

            // O SEGREDO: Observar os dados
            viewModel.localizacao.observe(this@MainActivity) { config: RegionalConfig? ->
                config?.let {
                    // Instantly load the Singleton for active injections
                    RegionalContextManager.loadFromCache(it.cidade, it.estado, it.timezone)
                }
            }

            // [GATEKEEPER] Observer de Estado do Fluxo de Inicialização
            // [P0.4.8] PlayerUIState continua orquestrando use cases e lifecycle interno do ViewModel.
            // A decisão de superfície foi removida deste observer — ela flui exclusivamente pelo
            // caminho canônico: RuntimeAuthorities → Adapters → PlayerRuntimeState
            //   → SurfaceProjectionEngine → RuntimeSurfaceConsumer → SurfaceTarget.
            // Os pontos de transição (startSyncAndPlay, onSyncSuccess, prepararPrimeiraMidia,
            // confirmarMidiaPronta) já chamam syncSurfaceWithCanonicalProjection() diretamente.
            lifecycleScope.launch {
                viewModel.playerState.collect { estado ->
                    when (estado) {
                        com.antigravity.player.ui.PlayerUIState.SYNCING -> {
                            android.util.Log.d("PLAYER_FLUXO", "Estado: SYNCING - Fluxo de sincronização em andamento.")
                        }
                        com.antigravity.player.ui.PlayerUIState.PLAYING -> {
                            // [SIGNAGE NOTIFICATION SHIELD] Dispositivo em operacao signage dedicada:
                            // bloqueia heads-up notifications de outros apps (WhatsApp, Shopee, etc.)
                            // via filtro oficial do Android. O filtro anterior e guardado para restaurar
                            // no modo manutencao/desvinculacao.
                            runOnUiThread {
                                if (DeviceControl.isNotificationPolicyAccessGranted(this@MainActivity)) {
                                    if (previousInterruptionFilter == android.app.NotificationManager.INTERRUPTION_FILTER_UNKNOWN) {
                                        previousInterruptionFilter = (getSystemService(Context.NOTIFICATION_SERVICE) as android.app.NotificationManager).currentInterruptionFilter
                                    }
                                    if (DeviceControl.suppressHeadsUpNotifications(this@MainActivity)) {
                                        Logger.i("KIOSK", "Modo signage: heads-up notifications suprimidas.")
                                    }
                                }
                            }
                            // PLAYING = mídia válida sendo exibida => superfície MEDIA_ONLY: a tela de
                            // sincronização não pode ficar por cima (antes só sumia pelo timer de 25 s).
                            // Só libera o overlay; não força nenhum PlayerView (A/B renderer).
                            // ("Mídias sincronizadas" fica visível o tempo mínimo antes de a mídia assumir a tela.)
                            syncGuard.releaseWhenMediaReady()
                            android.util.Log.d("PLAYER_FLUXO", "Estado: PLAYING - Mídias prontas. Reprodução iniciada.")
                        }
                        com.antigravity.player.ui.PlayerUIState.AUTH -> {
                            android.util.Log.d("PLAYER_FLUXO", "Estado: AUTH - Conexão de tela.")
                        }
                        com.antigravity.player.ui.PlayerUIState.PREPARING -> {
                            android.util.Log.d("PLAYER_FLUXO", "Estado: PREPARING - Verificação de cache local e Pre-Roll.")
                        }
                    }
                }
            }

            // Background Sync: The ViewModel now handles this automatically when network is restored via observing NetworkMonitor.

            // Enable Kiosk Mode (Full Screen, Keep Screen On)
            DeviceControl.enableKioskMode(this)

            // [P0 AUDIT] Verificacao explicita de Device Owner (nao fingir que esta provisionado)
            Logger.i("KIOSK", "DEVICE_OWNER = ${if (DeviceControl.isDeviceOwner(this)) "VERIFIED" else "NOT VERIFIED"} | LOCK_TASK_PERMITTED = ${
                try { DeviceControl.isLockTaskPermitted(this) } catch (e: Exception) { false }}")

            // [MAINTENANCE RECOVERY] Sobrevive a morte do processo durante a janela de manutencao.
            // Se renasceu com janela vigente: permanece liberado e reagenda o alarme de retorno.
            // Se a janela venceu enquanto morto: estado e limpo e o kiosk ja reforcado acima segue valendo.
            try {
                val maintUntil = getSharedPreferences("player_prefs", MODE_PRIVATE).getLong(PREF_MAINTENANCE_UNTIL, 0L)
                if (maintUntil > System.currentTimeMillis()) {
                    Logger.w("ESCAPE_PROTOCOL", "Processo renasceu durante manutencao. Mantendo janela ate $maintUntil.")
                    isKioskEnforced = false
                    DeviceControl.disableKioskMode(this)
                    releaseSystemBars()
                    scheduleMaintenanceRecoveryAlarm(maintUntil)
                } else if (maintUntil > 0L) {
                    restoreFromMaintenance(force = true)
                }
            } catch (e: Exception) {
                Logger.e("ESCAPE_PROTOCOL", "Falha ao avaliar manutencao no boot: ${e.message}")
            }

            // [MISSION CRITICAL] Populate SessionManager from Disk
            val prefs = getSharedPreferences("player_prefs", MODE_PRIVATE)
            val savedId = prefs.getString("saved_screen_id", null)
            SessionManager.currentUserId = savedId
            val hardwareHash = DeviceControl.getHardwareIdentity(applicationContext)
            SessionManager.setIdentity(hardwareHash)
            Logger.i("BOOT", "SessionManager Initialized with Screen ID: $savedId, DeviceHash: ${SessionManager.deviceIdentityHash}")

            // [SECURITY & SESSION] O servidor e o Realtime são a autoridade de suspensão
            SessionManager.onScreenActiveChanged = { active ->
                prefs.edit { putBoolean("screen_is_active", active) }
                Logger.w("BILLING", "Screen active state persisted: $active")
            }





            
            // RESET FEATURE: Long press status or overlay to clear screen ID and pick screen again
            val syncOverlay = findViewById<View>(R.id.sync_guard_overlay)
            val resetScreenAction = {
                val currentScreenId = SessionManager.currentUserId
                val currentDeviceId = SessionManager.deviceIdentityHash
                
                lifecycleScope.launch(Dispatchers.IO) {
                    val repo = ServiceLocator.getRepository(applicationContext)
                    try {
                        if (currentScreenId != null && currentDeviceId != null) {
                            repo.unpairScreen(currentScreenId, currentDeviceId)
                        }
                    } catch (e: Exception) {
                        Logger.e("SYNC", "Failed to unpair on backend: ${e.message}")
                    }
                    
                    repo.clearLocalDatabase()
                    
                    withContext(Dispatchers.Main) {
                        getSharedPreferences("player_prefs", MODE_PRIVATE).edit {
                            remove("saved_screen_id")
                        }
                        ServiceLocator.resetRepository()
                        
                        if (!isFinishing && !isDestroyed) {
                            Logger.i("NAVIGATION", "Redirecionando para Seleção de Tela...")
                        }
                        
                        isKioskEnforced = false
                        // [DEVICE FLEET] Encerra Device Fleet Manager
                        deviceFleetManager?.shutdown()
                        deviceFleetManager = null
                        DeviceControl.restoreInterruptionFilter(this@MainActivity, previousInterruptionFilter)
                        val intent = Intent(this@MainActivity, com.antigravity.player.ui.ScreenSelectionActivity::class.java)
                        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK)
                        startActivity(intent)
                        finish()
                    }
                }
                true
            }

            // Com o kiosk ativo o toque longo é consumido e NÃO desvincula/troca a tela: depois de escolher
            // a tela, o usuário não sai por aqui. A troca é feita pelo painel (Desvincular) ou na janela
            // de manutenção (kiosk liberado).
            statusTextView.setOnLongClickListener { if (isKioskEnforced) true else resetScreenAction() }
            syncOverlay?.setOnLongClickListener { if (isKioskEnforced) true else resetScreenAction() }

            // [OTA] F-183: a checagem de versão nova começa na abertura do aplicativo (OtaCycle, em UserApplication)

            // Initialize Dual Media Engine
            playerRenderer1 = ExoPlayerRenderer(this, "RENDERER_1").apply { currentScreenId = savedId }
            playerRenderer2 = ExoPlayerRenderer(this, "RENDERER_2").apply { currentScreenId = savedId }
            
            // [PROFESSIONAL REPRODUCTION MODE] 
            // A proporção (Aspect Ratio) agora é mantida nativamente pelo ExoPlayer (RESIZE_MODE_FIT),
            // garantindo que vídeos horizontais em telas verticais (e vice-versa) fiquem em Letterbox/Pillarbox 
            // sem NUNCA sofrer cortes ou distorções.
            playerRenderer1.onVideoSizeChanged = { width, height ->
                val displayMetrics = resources.displayMetrics
                val dmWidth = displayMetrics.widthPixels
                val dmHeight = displayMetrics.heightPixels
                val pvWidth = playerView1.width
                val pvHeight = playerView1.height
                val playlistOri = com.antigravity.core.domain.model.PlaylistOrientation.fromResolutionOrOrientation(
                    SessionManager.currentOrientation
                )
                val deviceOri = com.antigravity.core.domain.model.DevicePhysicalOrientation.fromConfig(
                    resources.configuration.orientation
                )
                val resolved = com.antigravity.core.domain.model.PresentationResolver.resolve(
                    playlistOri,
                    dmWidth,
                    dmHeight,
                    deviceOri
                )
                val ratio = if (height > 0) String.format(java.util.Locale.US, "%.2f", width.toFloat() / height) else "N/A"
                val resMode = if (playerView1.resizeMode == androidx.media3.ui.AspectRatioFrameLayout.RESIZE_MODE_FIT) "FIT" else "OTHER(${playerView1.resizeMode})"
                
                Logger.i("ORIENTATION_CONTRACT", """
                    ${resolved.toLogString()}
                    PLAYER VIEW 1: ${pvWidth}x${pvHeight}
                    VIDEO: ${width}x${height} (Ratio: $ratio)
                    RESIZE MODE: $resMode
                """.trimIndent())
            }
            playerRenderer2.onVideoSizeChanged = { width, height ->
                val displayMetrics = resources.displayMetrics
                val dmWidth = displayMetrics.widthPixels
                val dmHeight = displayMetrics.heightPixels
                val pvWidth = playerView2.width
                val pvHeight = playerView2.height
                val playlistOri = com.antigravity.core.domain.model.PlaylistOrientation.fromResolutionOrOrientation(
                    SessionManager.currentOrientation
                )
                val deviceOri = com.antigravity.core.domain.model.DevicePhysicalOrientation.fromConfig(
                    resources.configuration.orientation
                )
                val resolved = com.antigravity.core.domain.model.PresentationResolver.resolve(
                    playlistOri,
                    dmWidth,
                    dmHeight,
                    deviceOri
                )
                val ratio = if (height > 0) String.format(java.util.Locale.US, "%.2f", width.toFloat() / height) else "N/A"
                val resMode = if (playerView2.resizeMode == androidx.media3.ui.AspectRatioFrameLayout.RESIZE_MODE_FIT) "FIT" else "OTHER(${playerView2.resizeMode})"
                
                Logger.i("ORIENTATION_CONTRACT", """
                    ${resolved.toLogString()}
                    PLAYER VIEW 2: ${pvWidth}x${pvHeight}
                    VIDEO: ${width}x${height} (Ratio: $ratio)
                    RESIZE MODE: $resMode
                """.trimIndent())
            }
            
            activePlayer = playerRenderer1
            standbyPlayer = playerRenderer2

            playbackStage = com.antigravity.player.playback.PlaybackStage(
                activity = this,
                scope = lifecycleScope,
                layers = com.antigravity.player.playback.PlaybackStage.Layers(
                    video1 = playerView1, video2 = playerView2,
                    image1 = staticImageLayer, image2 = staticImageLayer2,
                    widget = nativeWidgetContainer
                ),
                r1 = playerRenderer1,
                r2 = playerRenderer2,
                hooks = stageHooks
            )
        
            // Attach ExoPlayers to Views
            playerView1.player = playerRenderer1.getPlayerInstance()
            playerView2.player = playerRenderer2.getPlayerInstance()
            iniciarVigiaDaImagem()
            
            // [HARDENING] Use solid black for shutter to prevent hardware glitches (like green flickering)
            playerView1.setShutterBackgroundColor(Color.BLACK)
            playerView2.setShutterBackgroundColor(Color.BLACK)
            playerView1.setBackgroundColor(Color.BLACK)
            playerView2.setBackgroundColor(Color.BLACK)

            // SMART OFFLINE RECOVERY
            // Listen for Internet Restoration to sync pending updates (Persistent Listener)
            lifecycleScope.launch {
                 var isFirstEmission = true
                 
                 networkMonitor.isConnected.collect { isConnected ->
                     if (isConnected) {
                         if (!isFirstEmission) {
                             Logger.i("NETWORK", "Conexão Restaurada! Sincronizando em background...")
                             // Internet is back! Force Sync + Reconnect Realtime
                             com.antigravity.player.util.PlaybackBufferManager(applicationContext).flushPendingLogs()
                             lifecycleScope.launch(Dispatchers.IO) { syncInBackground() }
                         }
                     } else {
                         if (!isFirstEmission) {
                             Logger.w("NETWORK", "Sem Internet. Modo Offline Ativo (Playback ininterrupto).")
                         }
                     }
                     isFirstEmission = false
                 }
            }

            // [ADVANCED KIOSK] Intelligent Boot & Service Initialization Flow
            lifecycleScope.launch {
                // 1. Start Synchronization Loop (Cache-First) immediately
                checkLocalCacheAndPlay()

                // [P0-FIX RC3] Bootstrap is complete. Transition events from ScreenSelection
                // (focus-loss, onStop during task switch) have now settled. From this point
                // onward, registerValidExit() will count real user-initiated exits.
                isBootstrapComplete = true
                Logger.i("ESCAPE_PROTOCOL", "Bootstrap complete. Exit counter now active.")
                
                // 3. Start Screenshot Heartbeat (Proof of Life - 1 hour)
                startScreenshotHeartbeat()
                iniciarPreparoDaLauncher()

                // 4. Initial Capture (Boot Evidence)
                lifecycleScope.launch(Dispatchers.Main) {
                    delay(2000) // Small extra delay to ensure first media is rendering
                    takeProofOfPlayScreenshot()
                }

                // 5. Start OTA Periodic Check (Every 12 hours)
                startOTACycle()

                // 6. Hybrid Player Services Initialization
                
                // Thermal Guard (Protection against Overheating)
                if (!isThermalGuardStarted) {
                    val thermalGuard = ThermalGuard(this@MainActivity)
                    thermalGuard.startMonitoring()
                    isThermalGuardStarted = true
                }
                
                // Auto-Clean Manager (Periodic Maintenance)
                if (!isAutoCleanStarted) {
                    val autoCleanManager = AutoCleanManager(this@MainActivity)
                    autoCleanManager.onRestartRequested = {
                        if (!isFinishing && !isDestroyed) {
                            Logger.i("AUTO_CLEAN", "Manutenção Programada (Auto-Clean) em execução...")
                            reiniciarMotorDeVideo()
                            
                            // Take screenshot after recovery
                            takeProofOfPlayScreenshot()
                        }
                    }
                    autoCleanManager.startCycle()
                    isAutoCleanStarted = true
                }
            }



            
            // [DYNAMIC RECEIVER] Hot-Swap Orientation Listener
            lifecycleScope.launch {
                SessionManager.rotationEvents.collect { newOrientation ->
                    runOnUiThread {
                        applyScreenRotation(newOrientation)
                        Logger.i("HOT_SWAP", "Orientation changed in real-time: $newOrientation")
                    }
                }
            }


            // [BILLING BLOCK] Deactivation Listener: Block screen when admin disables
            // [P0.4.8] screenActiveEvents preserva responsabilidades operacionais legítimas:
            //   stop() dos renderers, reset do isSyncLoopRunning, syncInBackground.
            // A decisão de superfície (BLOCKED/SYNC_GUARD) foi removida deste ponto —
            // ela flui pelo caminho canônico via syncSurfaceWithCanonicalProjection().
            // SessionManager.triggerScreenActive(false) já chama transitionTo(SUSPENDED),
            // e SessionStateAdapter.adapt(isScreenActive=false) → SessionState.Suspended
            //   → SurfaceProjectionEngine → SurfaceState.BLOCKED.
            lifecycleScope.launch {
                SessionManager.screenActiveEvents.collect { isActive ->
                    Logger.w("BILLING", "Screen active state changed: $isActive")
                    runOnUiThread {
                        if (!isActive) {
                            // BLOCK: Stop everything (operational side effects — preservados)
                            // O laço de reprodução precisa MORRER: só parar os renderers deixava o laço vivo,
                            // que tocava a próxima mídia (e o áudio) por baixo do aviso de bloqueio.
                            playbackLoopJob?.cancel()
                            playbackLoopJob = null
                            if (::playbackStage.isInitialized) playbackStage.forget()
                            if (::playbackWatchdog.isInitialized) playbackWatchdog.stop()
                            playerRenderer1.stop()
                            playerRenderer2.stop()
                            isSyncLoopRunning = false
                            
                            // [P0.4.8] Superfície via projeção canônica.
                            // isScreenActive=false → SessionState.Suspended → SurfaceState.BLOCKED.
                            syncSurfaceWithCanonicalProjection()
                            Logger.w("BILLING", "SCREEN BLOCKED by admin. Message: ${SessionManager.blockMessage}")
                        } else {
                            // UNBLOCK: Only execute re-activation if screen was actually blocked
                            val wasBlocked = blockOverlay.visibility == View.VISIBLE
                            if (wasBlocked) {
                                // [P0.4.8] Superfície via projeção canônica.
                                // isScreenActive=true + Idle → SurfaceState.SYNC_GUARD.
                                syncSurfaceWithCanonicalProjection()
                                Logger.i("BILLING", "SCREEN UNBLOCKED. Resuming playback.")
                                resumeAfterReactivation()
                            }
                        }
                    }
                }
            }

            // [INDUSTRIAL] Maintenance Reset
            lifecycleScope.launch {
                SessionManager.maintenanceEvents.collect {
                    Logger.w("MAIN", "Industrial Maintenance Ping recebido.")
                }
            }
            
            // [INDUSTRIAL] Realtime Maintenance: Remote Command Listener (The "Soberana" Control)
            // Note: Subscription is now handled by PlayerRepositoryImpl on boot
            lifecycleScope.launch {
                SessionManager.remoteCommandEvents.collect { (command, commandId) ->
                    Logger.i("COMMAND", ">>> EVENT RECEIVED: $command (ID: $commandId)")
                    when (command) {
                        "screenshot", "take_screenshot" -> takeProofOfPlayScreenshot(commandId)
                        "maintenance_open", "open_maintenance" -> {
                            Logger.i("COMMAND", ">>> MAINTENANCE OPEN COMMAND RECEIVED (ID: $commandId)")
                            ackRemoteCommand(commandId, "executed")
                            runOnUiThread { enableSystemNavigation("remote_command") }
                        }
                        "maintenance_close", "close_maintenance" -> {
                            Logger.i("COMMAND", ">>> MAINTENANCE CLOSE COMMAND RECEIVED (ID: $commandId)")
                            ackRemoteCommand(commandId, "executed")
                            runOnUiThread { restoreFromMaintenance(force = true) }
                        }
                        "sync" -> {
                            ackRemoteCommand(commandId, "executed")
                            runOnUiThread { startSyncAndPlay() }
                        }
                        // F-183: "Atualizar aplicativo" — pergunta já por versão nova (o aviso aparece na tela do aparelho)
                        "update_app", "check_update" -> {
                            ackRemoteCommand(commandId, "executed")
                            lifecycleScope.launch { com.antigravity.player.util.OtaCycle.checarAgora(applicationContext) }
                        }
                        // F-194: "Instalar atualização agora" — alguém está ao lado da TV: por 10 min o instalador pode abrir
                        "install_update" -> {
                            com.antigravity.player.util.OtaPolicy.registrarPedidoDoPainel()
                            ackRemoteCommand(commandId, "executed")
                            lifecycleScope.launch { com.antigravity.player.util.OtaCycle.checarAgora(applicationContext) }
                        }
                        "reload" -> updatePlayerNow(commandId)
                        "rotate_portrait" -> {
                            applyScreenRotation("portrait", forcePhysicalLock = true)
                            ackRemoteCommand(commandId, "executed")
                        }
                        "rotate_landscape" -> {
                            applyScreenRotation("landscape", forcePhysicalLock = true)
                            ackRemoteCommand(commandId, "executed")
                        }
                        // "Reiniciar Player" do painel: fecha e abre o Player (nova sincronização), sem depender de Device Owner.
                        "reboot", "restart_player" -> restartPlayerApp(commandId)
                        // Reinício FÍSICO do aparelho (só Device Owner). Não é enviado pelo botão do painel.
                        "reboot_device" -> {
                            val dpm = getSystemService(android.content.Context.DEVICE_POLICY_SERVICE) as android.app.admin.DevicePolicyManager
                            val componentName = android.content.ComponentName(this@MainActivity, com.antigravity.player.receiver.AdminReceiver::class.java)
                            
                            if (dpm.isDeviceOwnerApp(packageName)) {
                                ackRemoteCommand(commandId, "executed")
                                Logger.i("COMMAND", "Comando Remoto: Reiniciando Player FÍSICO...")
                                Handler(Looper.getMainLooper()).postDelayed({
                                    try {
                                        dpm.reboot(componentName)
                                    } catch (e: Exception) {
                                        Logger.e("COMMAND", "Falha ao reiniciar o dispositivo: ${e.message}")
                                        // Fallback para restart de App se houver exceção
                                        val intent = Intent(this@MainActivity, SplashActivity::class.java)
                                        startActivity(intent)
                                        finish()
                                    }
                                }, 2000)
                            } else {
                                // Não mascarar limitação física (P0-04)
                                ackRemoteCommand(commandId, "unsupported - Device Owner required for physical reboot")
                                Logger.w("COMMAND", "Reboot Físico ignorado. App não é Device Owner.")
                            }
                        }
                        // F-205: desvincular / trocar de tela. O Player confere no servidor a qual tela está ligado agora e
                        // segue isso (comando atrasado ou repetido nunca tira do ar uma tela que está certa)
                        "unpair", "trocar_tela" -> resolverVinculo(command, commandId)
                        // F-200: "Launcher Sobre Mídia" — liga a launcher, tenta torná-la a tela inicial e mostra (uso livre)
                        "launcher_sobremidia" -> {
                            val minutos = com.antigravity.player.launcher.ConfigDaLauncher.atual(applicationContext).minutosDeUsoLivre
                            com.antigravity.player.launcher.LauncherDoAparelho.UsoLivre.liberar(applicationContext, minutos)
                            lifecycleScope.launch(Dispatchers.IO) {
                                val padrao = com.antigravity.player.launcher.LauncherDoAparelho.tornarPadraoEmSilencio(applicationContext)
                                Logger.i("COMMAND", "Launcher Sobre Mídia ligada (tela inicial do aparelho: ${if (padrao) "sim" else "pede escolha/modo forçado"}).")
                                ackRemoteCommand(commandId, "executed")
                                withContext(Dispatchers.Main) {
                                    try {
                                        startActivity(Intent(this@MainActivity, com.antigravity.player.launcher.LauncherActivity::class.java)
                                            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                                    } catch (e: Exception) { Logger.e("COMMAND", "Launcher não abriu: ${e.message}") }
                                }
                            }
                        }
                        // F-200: "Launcher original" — abre a launcher do aparelho (uso livre; a Sobre Mídia continua a tela inicial)
                        "launcher_original" -> {
                            val minutos = com.antigravity.player.launcher.ConfigDaLauncher.atual(applicationContext).minutosDeUsoLivre
                            runOnUiThread {
                                if (com.antigravity.player.launcher.LauncherDoAparelho.abrirOriginal(this@MainActivity, minutos)) {
                                    ackRemoteCommand(commandId, "executed")
                                } else {
                                    ackRemoteCommand(commandId, "failed - nenhuma outra launcher encontrada neste aparelho")
                                }
                            }
                        }
                        else -> Logger.w("COMMAND", "Comando desconhecido ignorado: $command")
                    }
                }
            }

            // [HIGH-END] Reactive Playlist Observation (SSOT)
            lifecycleScope.launch {
                ServiceLocator.getRepository(this@MainActivity).getActivePlaylist()
                    .distinctUntilChanged { old, new ->
                        // [FIX] Also detect changes in item order, count and individual durations
                        val oldFingerprint = old?.items?.joinToString("|") { "${it.id}:${it.orderIndex}:${it.durationSeconds}" }
                        val newFingerprint = new?.items?.joinToString("|") { "${it.id}:${it.orderIndex}:${it.durationSeconds}" }
                        old?.id == new?.id &&
                        old?.orientation == new?.orientation &&
                        oldFingerprint == newFingerprint
                    }
                    .collect { playlist ->
                    if (playlist != null && playlist.items.isNotEmpty()) {
                        com.antigravity.core.util.Logger.i("MAIN", "Reactive Update: Playlist '${playlist.name}' received (${playlist.items.size} items).")
                        
                        runOnUiThread {
                            // 2. Aplica rotação e inicia/atualiza o motor de vídeo
                            applyScreenRotation(playlist.orientation)
                            
                            // START PLAYBACK LOOP (Centralized SSOT)
                            // Aguarda 2000ms antes de iniciar os renders para que o WindowManager
                            // tenha finalizado a rotação e a GPU esteja estável
                            if (activePlayer?.getPlayerInstance() == null || activePlayer?.getPlayerInstance()?.playbackState == androidx.media3.common.Player.STATE_IDLE) {
                                Handler(Looper.getMainLooper()).postDelayed({
                                    startPlaybackLoop()
                                }, 2000)
                            } else {
                                startPlaybackLoop()
                            }
                        }
                    }
                }
            }

            // [FIX] Realtime Sync Nudge Listener: Triggers full re-sync when dashboard changes playlist
            lifecycleScope.launch {
                SessionManager.syncEvents.collect {
                    Logger.i("REALTIME", "Sync nudge received! Re-syncing playlist from server...")
                    // O reinício do laço é decidido em syncInBackground (só se a playlist mudou).
                    lifecycleScope.launch(Dispatchers.IO) {
                        syncInBackground()
                    }
                }
            }

            // 1. Observe Sync Progress (Enterprise Sync UI)
            lifecycleScope.launch {
                ServiceLocator.getRepository(this@MainActivity).getSyncProgress().collect { progress ->
                    // Tela de sincronização: nome "Sincronizando Mídias" + contador; ao final "Mídias sincronizadas".
                    // Textos de "aguarde"/erro/bloqueio internos não são exibidos ao usuário.
                    val shown = PlayerFlowPolicy.sanitizeSyncProgress(progress)
                    SyncReport.onProgress(progress) // F-156: o painel mostra baixando/atualizado/pendente
                    syncGuard.updateProgress(shown)
                    statusTextView.text = shown
                }
            }
            
        } catch (e: Exception) {
            Logger.e("CRITICAL_BOOT", e.message ?: "Unknown Boot Error")

            // [SELF-HEALING] Nunca expulsa o usuário (Login) nem solta o kiosk por uma falha de boot:
            // sem mensagem na tela, tenta reiniciar o fluxo local em silêncio.
            Handler(Looper.getMainLooper()).postDelayed({
                if (!isFinishing && !isDestroyed) checkLocalCacheAndPlay()
            }, 10_000)
        }
    }

private fun checkLocalCacheAndPlay() {
        lifecycleScope.launch(Dispatchers.IO) {
            val repository = ServiceLocator.getRepository(applicationContext)
            
            // 1. Tenta buscar a última playlist salva no banco local
            repository.loadLocalCache()
            val localPlaylist = repository.getActivePlaylist().firstOrNull()

            // [FIX P3] Verificar se a screen ainda existe e está ativa no Dashboard.
            // A fonte de verdade deve ser o conjunto atual de Screens válidas do backend.
            // Se a screen foi deletada do painel, o player deve limpar o saved_screen_id
            // e voltar à seleção de tela, em vez de tentar reproduzir mídia de screen inexistente.
            val screenIdValid = verificarScreenNoBackend(localPlaylist)
            
            // [FIX P3] Se tem items locais MAS a screen foi removida do painel,
            // invalida o cache e força sync (que vai limpar o saved_screen_id)
            val hasLocalItems = localPlaylist != null && localPlaylist.items.isNotEmpty()
            
            withContext(Dispatchers.Main) {
                if (hasLocalItems && screenIdValid) {
                    Logger.i("OFFLINE_FIRST", "Cache local encontrado e screen válida. Iniciando reprodução imediata.")
                    
                    // 2. Trava a interface no estado PREPARING via Gatekeeper,
                    // para que a tela de Sync continue travando o fundo até o motor de fato começar o frame 0.
                    viewModel.prepararPrimeiraMidia()
                    
                    // 3. Aplica a orientação que já estava salva para este dispositivo
                    applyScreenRotation(localPlaylist?.orientation)
                    
                    // 4. Inicia o loop de reprodução com os arquivos locais
                    Handler(Looper.getMainLooper()).postDelayed({
                        startPlaybackLoop()
                    }, 100)

                    // 5. APÓS iniciar o vídeo, dispara a sincronização em background (silenciosa)
                    // Para verificar se há atualizações, mas sem travar o início da reprodução
                    lifecycleScope.launch(Dispatchers.IO) {
                        Logger.i("SYNC", "Verificando atualizações em segundo plano enquanto vídeo toca...")
                        syncInBackground()
                    }

                    // 6. F-197: saúde do aparelho (CPU, memória, temperatura, rede) para o painel. Este caminho — o normal
                    // depois da primeira sincronização — nunca ligava o envio, e o quadro "Saúde do Dispositivo" ficava
                    // parado em dias atrás (só a abertura sem mídias guardadas ligava).
                    val telaDaSaude = SessionManager.currentUUID ?: SessionManager.currentUserId
                    if (!telaDaSaude.isNullOrBlank() && telaDaSaude != "N/A" && telaDaSaude != "UNKNOWN") {
                        initializeDeviceFleet(telaDaSaude)
                    }
                } else if (hasLocalItems && !screenIdValid) {
                    // Screen foi deletada/órfã do Dashboard. Invalida o saved_screen_id e força re-pareamento.
                    Logger.w("OFFLINE_FIRST", "Screen do cache foi removida do painel. Invalidação do saved_screen_id.")
                    val prefs = getSharedPreferences("player_prefs", Context.MODE_PRIVATE)
                    prefs.edit().remove("saved_screen_id").apply()
                    SessionManager.currentUserId = null
                    // Reinicia o fluxo sem screen ID - vai para seleção
                    startSyncAndPlay()
                } else if (!hasLocalItems && screenIdValid) {
                    // Sem cache local, mas screen é válida no backend. Inicia sync para baixar playlist.
                    Logger.i("OFFLINE_FIRST", "Sem cache local, screen válida no backend. Iniciando sincronização inicial.")
                    startSyncAndPlay()
                } else {
                    // Caso não tenha NADA no cache (primeira execução ou screen inválida),
                    // inicia o fluxo de sincronização visível
                    Logger.w("OFFLINE_FIRST", "Sem cache local suficiente ou screen inválida. Aguardando sincronização inicial.")
                    startSyncAndPlay()
                }
            }
        }
    }

    /**
     * Verifica se a screen corrente ainda existe e está ativa no Dashboard.
     * Usa a lista de screens autorizadas do RemoteDataSource como fonte de verdade.
     */
    private suspend fun verificarScreenNoBackend(localPlaylist: Playlist?): Boolean {
        // Se não há playlist local, não temos como determinar qual screen está ativa.
        // Em caso de primeiro fluxo, a validade sera checada quando o sync ocorrer.
        if (localPlaylist == null) return true // Permitir sync para verificar
        
        try {
            val remoteDS = ServiceLocator.getRemoteDataSource()
            val authorizedScreens = remoteDS.getAuthorizedScreens()
            
            val savedId = getSharedPreferences("player_prefs", Context.MODE_PRIVATE)
                .getString("saved_screen_id", null)
            
            if (savedId.isNullOrEmpty()) return true
            
            // Busca a screen na lista do backend por id, customId ou variações de caso
            val screenValida = authorizedScreens.any { screen ->
                val idMatch = (
                    screen.id.equals(savedId, ignoreCase = true) ||
                    (screen.customId ?: "").equals(savedId, ignoreCase = true)
                )
                val isActive = screen.isActive
                idMatch && isActive
            }
            
            val statusStr = if (screenValida) "VÁLIDA" else "INVÁLIDA"
            Logger.i("SCREEN_VALIDATION", "Screen validation for $savedId: $statusStr (${authorizedScreens.size} screens authorized)")
            return screenValida
        } catch (e: Exception) {
            Logger.e("SCREEN_VALIDATION", "Falha ao validar screen no backend: ${e.message}")
            // Em caso de erro de rede, manter comportamento conservador: permitir playback
            return true
        }
    }

    private suspend fun syncInBackground(): Boolean {
        var succeeded = false
        val repo = ServiceLocator.getRepository(applicationContext)
        val syncUseCase = com.antigravity.core.domain.usecase.SyncPlaylistUseCase(repo)
        
        try {
            // Assinatura ANTES do sync: permite saber se ESTE sync mudou a playlist em exibição.
            val signatureBefore = PlayerFlowPolicy.playlistSignature(repo.getActivePlaylist().firstOrNull())
            val result = syncUseCase()
            if (result.isSuccess) {
                Logger.i("SYNC", "Sincronização de background concluída. Aplicando nova sequência...")

                // [NEW] Aciona a limpeza cirúrgica após baixar as novas mídias
                SmartCacheCleaner.purgeOrphanedMedia(applicationContext)

                // Aplicar configurações silenciosamente (sem piscar a tela)
                val currentPlaylist = repo.getActivePlaylist().firstOrNull()
                currentPlaylist?.let { playlist ->
                    val signatureAfter = PlayerFlowPolicy.playlistSignature(playlist)
                    // F-208: Player fora da tela (launcher/apps) — não mexe na tela nem no laço com a janela parada (isso
                    // deixava a tela preta na volta); guarda e aplica na volta (onRestart recria o motor com a playlist nova)
                    if (motorPausadoForaDaTela) {
                        orientacaoPendente = playlist.orientation
                        Logger.i("SYNC", "Player fora da tela: sequência nova fica para a volta.")
                        return@let
                    }
                    runOnUiThread {
                        SessionManager.apply {
                            heartbeatIntervalSeconds = playlist.heartbeatIntervalSeconds
                            seamlessTransition = playlist.seamlessTransition
                            cacheNextMedia = playlist.cacheNextMedia
                        }
                        applyScreenRotation(playlist.orientation)

                        // Reinicia o laço SOMENTE se este sync mudou a playlist (mídia nova/removida,
                        // ordem, duração, agenda). Sem mudança, a mídia em exibição não é interrompida.
                        val loopActive = isSyncLoopRunning && playbackLoopJob?.isActive == true
                        if (PlayerFlowPolicy.shouldRestartPlaybackLoop(signatureBefore, signatureAfter, loopActive)) {
                            isSyncLoopRunning = false
                            startPlaybackLoop()
                        }
                    }
                }
                succeeded = true
                lastBackgroundSyncError = null
                scheduleNextBackgroundSync()
            } else {
                val msg = result.exceptionOrNull()?.message ?: "Unknown"
                lastBackgroundSyncError = msg
                if (PlayerFlowPolicy.classifySyncError(msg) == PlayerFlowPolicy.SyncErrorAction.REAUTH) {
                    runOnUiThread { handleAuthError() }
                }
                // Silenciosamente tenta de novo em 1 minuto
                scheduleNextBackgroundSync()
            }
        } catch (e: Exception) {
            Logger.e("SYNC", "Background sync error: ${e.message}")
            lastBackgroundSyncError = e.message
            scheduleNextBackgroundSync()
        }
        return succeeded
    }

    @Volatile private var lastBackgroundSyncError: String? = null

    // Um único timer de sync periódico: cada execução cancela o agendamento anterior antes de
    // reagendar (antes, cada nudge/execução acumulava mais uma cadeia paralela de 60 s).
    private val backgroundSyncHandler = Handler(Looper.getMainLooper())
    private val backgroundSyncRunnable = Runnable {
        lifecycleScope.launch(Dispatchers.IO) { syncInBackground() }
    }

    private fun scheduleNextBackgroundSync(delayMs: Long = 60_000L) {
        backgroundSyncHandler.removeCallbacks(backgroundSyncRunnable)
        backgroundSyncHandler.postDelayed(backgroundSyncRunnable, delayMs)
    }

    /**
     * Tela Ativa reativada no painel: a reprodução tem que voltar NA HORA. O bloqueio cancelou o laço de reprodução
     * e o servidor pode ter apagado o cache local, então o sync silencioso de antes (que só reinicia o laço se a
     * playlist MUDAR) deixava a tela em "Sincronizando Mídias" até o timeout de 25 s liberar um logo sobre preto.
     * Agora: sincroniza (baixa/re-salva o que faltar) e reinicia o laço explicitamente; sem playlist pronta,
     * cai no fluxo visível completo do primeiro acesso, que tenta de novo sozinho.
     */
    private fun resumeAfterReactivation() {
        // Um sync iniciado durante o bloqueio não pode fazer a reativação ser ignorada.
        isSyncInProgress = false
        isSyncLoopRunning = false
        lifecycleScope.launch(Dispatchers.IO) {
            val syncOk = try {
                syncInBackground()
            } catch (e: Exception) {
                if (e is kotlinx.coroutines.CancellationException) throw e
                false
            }
            val playlist = try {
                ServiceLocator.getRepository(applicationContext).getActivePlaylist().firstOrNull()
            } catch (e: Exception) {
                null
            }
            withContext(Dispatchers.Main) {
                if (isFinishing || isDestroyed || !SessionManager.isScreenActive) return@withContext
                if (syncOk && playlist != null && playlist.items.isNotEmpty()) {
                    Logger.i("BILLING", "Reativação: playlist pronta (${playlist.items.size} itens). Reiniciando a reprodução.")
                    applyScreenRotation(playlist.orientation)
                    isSyncLoopRunning = false
                    viewModel.prepararPrimeiraMidia()
                    startPlaybackLoop()
                } else {
                    Logger.w("BILLING", "Reativação: sem playlist pronta (sync=${syncOk}). Usando o fluxo visível de sincronização.")
                    startSyncAndPlay()
                }
            }
        }
    }

    private fun startSyncAndPlay() {
        if (isSyncInProgress) {
            Logger.w("SYNC", "Sync already in progress. Skipping redundant call.")
            return
        }
        isSyncInProgress = true
        
        lifecycleScope.launch {
            // [DEVICE IDENTITY] Attest hardware identity BEFORE syncing content
            attestDeviceIdentity()
            
            // [P0.4.8] Superfície aplicada via caminho canônico.
            // SessionStateAdapter → SessionState.Authorized → PlaybackState.Idle → SYNC_GUARD.
            // Não mais via syncGuard.lockScreen() direto (decisão visual concorrente removida).
            updateStatus("Sincronizando mídias...", isError = false)
            runOnUiThread { 
                syncSurfaceWithCanonicalProjection()
                statusTextView.visibility = View.GONE
            }
            
            // [SMART_CLEANER] 2. Faxina Pré-Playlist: Limpa fantasmas antes de sincronizar o banco
            SmartCacheCleaner.purgeOrphanedMedia(applicationContext)
            
            val repo = ServiceLocator.getRepository(applicationContext)
            val syncUseCase = com.antigravity.core.domain.usecase.SyncPlaylistUseCase(repo)
            
try {
                    viewModel.iniciarFluxoDeMidia(
                        syncUseCase = syncUseCase,
                        onSyncSuccess = {
                            // F-181: a sincronização periódica só era armada por um aviso do painel; se a abertura caísse
                            // no modo de contingência, ninguém tentava de novo. Agora ela é armada sempre.
                            scheduleNextBackgroundSync()
                            lifecycleScope.launch(Dispatchers.IO) {
                                val currentPlaylist = repo.getActivePlaylist().firstOrNull()
                                runOnUiThread {
                                    if (currentPlaylist != null) {
                                        val playlist = currentPlaylist
                                        com.antigravity.sync.service.SessionManager.apply {
                                            heartbeatIntervalSeconds = playlist.heartbeatIntervalSeconds
                                            seamlessTransition = playlist.seamlessTransition
                                            cacheNextMedia = playlist.cacheNextMedia
                                        }
                                        applyScreenRotation(playlist.orientation)
                                    }
                                    updateStatus("Sincronizado!")
                                    viewModel.prepararPrimeiraMidia()
                                }
                            }

                            // [DEVICE FLEET] Inicializa Device Fleet Manager após sync bem-sucedido
                            val screenId = SessionManager.currentUUID ?: SessionManager.currentUserId
                            if (!screenId.isNullOrBlank() && screenId != "N/A" && screenId != "UNKNOWN") {
                                initializeDeviceFleet(screenId)
                            }
                        },
                    onSyncError = { errorMsg ->
                        val isAborted = errorMsg.contains("aborted", ignoreCase = true) || errorMsg.contains("timeout", ignoreCase = true)
                        Logger.e("SYNC", "Sync failed: $errorMsg. Is Aborted/Timeout: $isAborted")
                        
                        lifecycleScope.launch(Dispatchers.IO) ioBlock@{
                            val localResult = repo.loadLocalCache()
                            if (localResult.isSuccess) {
                                Logger.i("SYNC", "[RESILIENCE] Network failed ($errorMsg), mas cache local encontrado. Resumindo...")
                                runOnUiThread { updateStatus("Modo Offline Ativo") }
                                viewModel.prepararPrimeiraMidia()
                                return@ioBlock 
                            }

                            // Sem mensagem de erro ao usuário: a tela de sincronização segue neutra.
                            val action = PlayerFlowPolicy.classifySyncError(errorMsg)
                            if (action == PlayerFlowPolicy.SyncErrorAction.REAUTH) {
                                handleAuthError("Sessão Expirada (401)")
                            } else if (action == PlayerFlowPolicy.SyncErrorAction.SCREEN_IN_USE) {
                                // F-182: tela já conectada em outro aparelho (ou este aparelho ainda preso a outra tela): volta à
                                // escolha de tela explicando, em vez de ficar para sempre em "Sincronizando Mídias".
                                Logger.w("SYNC", "Tela em uso por outro aparelho. Voltando à seleção de tela...")
                                isKioskEnforced = false
                                getSharedPreferences("player_prefs", MODE_PRIVATE).edit().remove("saved_screen_id").apply()
                                SessionManager.unpairScreen()
                                ServiceLocator.resetRepository()
                                val intent = Intent(this@MainActivity, com.antigravity.player.ui.ScreenSelectionActivity::class.java)
                                intent.putExtra("extra_aviso", PlayerFlowPolicy.AVISO_TELA_EM_USO)
                                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK)
                                startActivity(intent)
                                finish()
                            } else if (action == PlayerFlowPolicy.SyncErrorAction.SELECT_SCREEN) {
                                Logger.w("SYNC", "Tela Inválida ou não encontrada. Abrindo seleção de tela...")
                                // [EXIT COUNTER] Navegacao intencional: nao conta como saida do usuario
                                isKioskEnforced = false
                                getSharedPreferences("player_prefs", MODE_PRIVATE).edit().remove("saved_screen_id").apply()
                                val intent = Intent(this@MainActivity, com.antigravity.player.ui.ScreenSelectionActivity::class.java)
                                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK)
                                startActivity(intent)
                                finish()
                            } else {
                                val retryDelay = if (isAborted) 15000L else 30000L
                                Handler(Looper.getMainLooper()).postDelayed({ startSyncAndPlay() }, retryDelay)
                            }
                        }
                    }
                )
            } catch (e: Exception) {
                 val errorMsg = e.message ?: "Erro desconhecido"
                 Logger.e("SYNC", "Critical failure: $errorMsg", e)
                 // Sem mensagem de erro ao usuário: tenta de novo em silêncio (a tela de sync permanece).
                 Handler(Looper.getMainLooper()).postDelayed({ startSyncAndPlay() }, 10000)
            } finally {
                isSyncInProgress = false
            }
        }
    }
    
    // [DEVICE IDENTITY] Bind/attest hardware identity; revoked device blocks playback
    private fun attestDeviceIdentity() {
        lifecycleScope.launch(Dispatchers.IO) {
            try {
                val identity = com.antigravity.player.util.DeviceControl.getHardwareIdentity(applicationContext)
                val uuid = SessionManager.currentUUID
                    ?: ServiceLocator.getRepository(applicationContext).deviceId
                if (uuid.isBlank() || uuid == "UNKNOWN" || uuid == "UNKNOWN_DEVICE") {
                    return@launch
                }
                SessionManager.setIdentity(identity)

                val remoteDS = ServiceLocator.getRemoteDataSource()
                val firstBind = SessionManager.boundDeviceId == null
                val attested = if (firstBind) {
                    remoteDS.bindDevice(identity, uuid)
                } else {
                    remoteDS.attestDevice(identity, uuid)
                }

                if (!attested && SessionManager.isDeviceRevoked) {
                    Logger.e("DEVICE_ID", "DEVICE REVOKED BY ADMIN. Blocking playback.")
                    runOnUiThread {
                        SessionManager.triggerScreenActive(false, "Dispositivo revogado pelo administrador. Contate o suporte.")
                    }
                }
            } catch (e: Exception) {
                Logger.w("DEVICE_ID", "Attestation cycle failed (offline?): ${e.message}")
            }
        }
    }
    
    // [NEW] Helper for Permanent Errors
    private fun showChangeScreenOption() {
        runOnUiThread {
            if (!isFinishing && !isDestroyed) {
                Logger.i("SCREEN_OPT", "Dica: Mantenha pressionado o texto de status para trocar de tela.")
            }
        }
    }
    
     private fun handleAuthError(reason: String = "Sessão Expirada") {
          // [SAFEGUARD] Only redirect if screen is indeed not syncing and it's a hard 401
          lifecycleScope.launch(Dispatchers.IO) {
              val auth = ServiceLocator.authRepository
              val isSessionValid = auth.restoreSession(applicationContext)
              if (isSessionValid) {
                  Logger.i("AUTH", "Session is actually valid. Ignoring false auth error.")
                  return@launch
              }
              
              updateStatus(reason, isError = true)
              
              // 1. Centralized SignOut (Clears Tokens & SessionManager)
              ServiceLocator.authRepository.signOut(applicationContext)

              // 2. Clear Config Prefs
              val prefs = getSharedPreferences("player_prefs", MODE_PRIVATE)
              prefs.edit().apply {
                  remove("saved_screen_id")
                  remove("current_orientation")
                  apply()
              }

              // 3. Reset Global State
              ServiceLocator.resetRepository() 
withContext(Dispatchers.Main) {
                   isKioskEnforced = false // [FIX] Impede que a MainActivity roube a tela de volta antes de morrer
                   com.antigravity.player.util.DeviceControl.disableKioskMode(this@MainActivity)
                   com.antigravity.player.util.DeviceControl.restoreInterruptionFilter(this@MainActivity, previousInterruptionFilter)
                   // [DEVICE FLEET] Encerra Device Fleet Manager
                   deviceFleetManager?.shutdown()
                   deviceFleetManager = null
          
                   // 4. Force Restart to Login
                   val intent = Intent(this@MainActivity, com.antigravity.player.ui.LoginActivity::class.java)
                   intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK)
                   startActivity(intent)
                   finish()
               }
          }
     }
    
    // Updated for Professional UI
    private fun updateStatus(text: String, isError: Boolean = false) {
        runOnUiThread {
            // Main Status Text
            statusTextView.text = text
            
            // Device ID (Subtle)
            val prefs = getSharedPreferences("player_prefs", MODE_PRIVATE)
            val deviceId = prefs.getString("saved_screen_id", "N/A") ?: "N/A"
            val deviceIdView = findViewById<TextView>(R.id.status_device_id) 
            if (deviceIdView != null) {
                deviceIdView.text = "ID: $deviceId"
                if (isError) deviceIdView.setTextColor(Color.RED)
                else deviceIdView.setTextColor("#64748B".toColorInt())
            }
 
            if (isError) {
                statusTextView.setTextColor(Color.RED)
            } else {
                statusTextView.setTextColor("#F8FAFC".toColorInt())
            }
        }
    }

    /**
     * [SEAMLESS ENGINE V3] Atômico e Estrito.
     * Troca de visibilidade com gap cirúrgico de 50ms para garantir refresh da GPU.
     */
    private fun performSeamlessSwap(viewToFadeOut: View, viewToFadeIn: View, newPlayer: ExoPlayerRenderer?, audioEnabled: Boolean) {
        runOnUiThread {
            playbackWatchdog.stop()

            Logger.i("AUDIO_POLICY", "[AUDIO_POLICY] Swap Executado. AudioEnabled da Playlist: $audioEnabled | Player: ${newPlayer?.instanceIdentifier}")
            
            // 1. Liberamos o áudio baseado na política da playlist.
            newPlayer?.setAudioEnabled(audioEnabled, reason = "performSeamlessSwap_firstFrame")
            
            // 2. Troca simultânea instantânea (Visibility) sem delay artificial
            viewToFadeOut.visibility = View.INVISIBLE
            viewToFadeIn.visibility = View.VISIBLE
            viewToFadeIn.alpha = 1f
            
            // 3. Limpa a Mídia Antiga para a Próxima Rodada (-RAM)
            val oldPlayerView = (viewToFadeOut as? androidx.media3.ui.PlayerView)
            oldPlayerView?.player?.stop()
            oldPlayerView?.player?.clearMediaItems()
            
            // Cleanup de overlays inativos imediatamente
            // NÃO mostrar standbyImage (logo) durante reprodução ativa!
            standbyImage.visibility = View.GONE
            staticImageLayer.visibility = View.GONE
            nativeWidgetContainer.visibility = View.GONE
            statusTextView.visibility = View.GONE
            
            Logger.i("SEAMLESS_SWAP", "[SEAMLESS_SWAP] Troca visual limpa concluída via FirstFrame.")
        }
    }

    private fun logBlackBox(state: String, details: String = "") {
        try {
            val timestamp = java.text.SimpleDateFormat("HH:mm:ss", java.util.Locale.getDefault()).format(java.util.Date())
            Logger.i("BLACK_BOX", "[$timestamp] STATE: $state | DETAILS: $details")
        } catch (e: Exception) {}
    }

    // [DIAGNÓSTICO VISUAL] Fim do jogo de adivinhação
    private fun exibirAlertaDeMidiaCorrompida(nomeMidia: String) {
        val erroMsg = "⚠️ ERRO DE MÍDIA: [$nomeMidia] Precisa de Re-upload"
        Logger.e("ANTIGRAVITY", erroMsg)
        logBlackBox("MEDIA_CORRUPT", erroMsg)
    }

    private fun startPersistentHeartbeat() {
        val intent = Intent(this, com.antigravity.player.service.PersistentHeartbeatService::class.java)
        try {
            androidx.core.content.ContextCompat.startForegroundService(this, intent)
        } catch (e: Exception) {
            Logger.e("HEARTBEAT_PROC", "Falha ao iniciar Foreground Service: ${e.message}")
        }
    }

    // ========================================================================
    // [INDUSTRIAL ENGINES] ISOLATED PLAYBACK MOTORS
    // ========================================================================
    
    private fun hideAllLayers() {
        runOnUiThread {
            // [TEORIA DO SURFACE] Mantém os players invisíveis em vez de GONE no reset geral,
            // para que a Surface se prepare antes que o primeiro vídeo toque.
            playerView1.visibility = View.INVISIBLE
            playerView2.visibility = View.INVISIBLE
            staticImageLayer.visibility = View.INVISIBLE
            if (::staticImageLayer2.isInitialized) staticImageLayer2.visibility = View.INVISIBLE
            standbyImage.visibility = View.GONE
            nativeWidgetContainer.visibility = View.GONE
            if (::playbackStage.isInitialized) playbackStage.forget()
        }
    }

    /**
     * [CONTINGENCY] Modo de Emergência - Vídeo Interno
     * Tenta reproduzir o standby.mp4 da pasta assets se não houver internet nem cache.
     */
    private fun playStandbyVideo() {
        val standbyUri = android.net.Uri.parse("asset:///standby.mp4")
        
        lifecycleScope.launch {
            try {
                // Previne crash se o player não estiver inicializado
                if (activePlayer == null) {
                    runOnUiThread { standbyImage.visibility = View.VISIBLE }
                    return@launch
                }

                // Substitui a URI real pela URI de Asset diretamente no ExoPlayer underlying
                val rawPlayer = activePlayer?.getPlayerInstance()
                if (rawPlayer != null) {
                    runOnUiThread {
                        rawPlayer.setMediaItem(androidx.media3.common.MediaItem.fromUri(standbyUri))
                        rawPlayer.prepare()
                        rawPlayer.play()
                        
                        // Swap atômico (invisível -> visível)
                        val viewIn = if (activePlayer == playerRenderer1) playerView1 else playerView2
                        val viewOut = if (activePlayer == playerRenderer1) playerView2 else playerView1
                        
                        performSeamlessSwap(viewOut, viewIn, activePlayer, false)
                    }
                }
            } catch (e: Exception) {
                Logger.e("CONTINGENCY", "Falha ao tocar standby.mp4: ${e.message}")
                runOnUiThread { standbyImage.visibility = View.VISIBLE }
            }
        }
    }

    private fun startPlaybackLoop() {
        // F-208: Player fora da tela — o laço só recomeça na volta (onRestart → reiniciarMotorDeVideo), com a janela visível
        if (motorPausadoForaDaTela) {
            Logger.i("PLAYBACK_LOOP", "Player fora da tela: o laço recomeça na volta.")
            return
        }
        // [SINGLE LOOP OWNER] Um loop saudavel bloqueia novos spawns.
        // Chamadores que resetam isSyncLoopRunning=false forcam restart legitimo:
        // o novo Job CANCELA o anterior (cancelAndJoin) em vez de rodar em paralelo.
        // Correcao da causa raiz: cada sync bem-sucedido spawnava um loop ADICIONAL
        // eterno; N loops lutavam pelos mesmos renderers causando trocas rapidas,
        // tela preta e logo entre midias.
        if (isSyncLoopRunning && playbackLoopJob?.isActive == true) return
        isSyncLoopRunning = true

        val previousLoop = playbackLoopJob
        playbackLoopJob = lifecycleScope.launch {
            previousLoop?.cancelAndJoin()
            if (::playbackStage.isInitialized) playbackStage.restartTimeline()

            logBlackBox("BOOT", "Armor Initialized")
            delay(100)
            
            val repository = ServiceLocator.getRepository(applicationContext)
            // Canal único para sinalização de fim de mídia (ExoPlayer)
            val playbackEndedChannel = kotlinx.coroutines.channels.Channel<Unit>(kotlinx.coroutines.channels.Channel.CONFLATED)
            
            // [WATCHDOG] Detector de Congelamento Global
            playbackWatchdog = PlaybackWatchdog {
                logBlackBox("WATCHDOG", "EMERGENCY_SKIP")
                runOnUiThread {
                    // [FAIL-SAFE VISUAL] Oculta o player travado e mostra a logo Neutra
                    val currentView = if (activePlayer == playerRenderer1) playerView1 else playerView2
                    currentView.animate().alpha(0f).setDuration(300).start()
                    standbyImage.visibility = View.VISIBLE
                }
                playbackEndedChannel.trySend(Unit)
            }
            
            // [INDUSTRIAL QUEUE MANAGER]
            val queueManager = com.antigravity.player.util.QueueManager()
            // [F-93] Pasta da Biblioteca: 1 conteúdo da pasta por volta (cursor gravado no aparelho)
            val cursorPastas = com.antigravity.player.util.CursorDePastas(this@MainActivity)
            
            while (isActive) {
                try {
                    // 1. Atualização de Dados (Agendamento Automático)
                    val playlist = repository.getActivePlaylist().firstOrNull()
                    if (playlist == null) {
                        logBlackBox("IDLE", "No playlist found")
                        delay(10000)
                        continue
                    }
                    val agendados = playlist.items.filter { SchedulingEngine.shouldPlay(it) }
                    // [F-93] de cada pasta (grupo) entra só o conteúdo da vez; itens comuns não mudam
                    val playableItems = com.antigravity.player.util.RodizioDePastas.umaPorGrupo(agendados, cursorPastas::daVez)
                        // F-149: anúncio vendido para outra zona não toca na principal (sem divisão, a lista não muda)
                        .let { lista -> zoneController?.filterMain(lista) { it.id } ?: lista }

                    if (playableItems.isEmpty()) {
                        logBlackBox("IDLE", "No items scheduled. Triggering Standby Fallback.")
                        runOnUiThread {
                            hideAllLayers()
                            playStandbyVideo()
                            viewModel.confirmarMidiaPronta()
                            syncGuard.releaseLock()
                            statusTextView.visibility = View.GONE
                        }
                        delay(20000)
                        continue
                    }

                    // [DEBUG] Monitor the exact sequence seen by the player
                    val sequenceLog = playableItems.joinToString(", ") { it.id }
                    Logger.i("PLAYBACK_LOOP", "Active Sequence [Size=${playableItems.size}]: $sequenceLog")

                    // 2. [QUEUE MANAGER] Resilient Cursor and Blacklist Aware Iterator
                    val (item, isWrapAround) = queueManager.getNextPlayableItem(playableItems)
                    if (item == null) {
                        logBlackBox("ERROR", "QueueManager esgotou todas mídias válidas (Todos em Quarentena).")
                        runOnUiThread {
                            hideAllLayers()
                            playStandbyVideo()
                            viewModel.confirmarMidiaPronta()
                            syncGuard.releaseLock()
                        }
                        delay(2000) 
                        continue
                    }
                    
                    // [HARDWARE RESILIENCE] Faxina Profunda de Memória
                    // Rodamos isso EXATAMENTE na virada de ciclo para esconder qualquer stutter (engasgo do Garbage Collector)
                    if (isWrapAround) {
                        com.antigravity.player.util.MemoryLeakGuardian.performSanityCheck(this@MainActivity)
                    }
                    
                    val nextItem = queueManager.peekNext(playableItems, item) ?: playableItems.first()
                    
                    // [AUTO-RESTART WATCHDOG] Postpone OS-level reboot alarm dynamically based on media duration
                    val watchdogTimeout = (item.durationSeconds * 1000L).coerceAtLeast(60000L) + 60000L
                    startWatchdog(watchdogTimeout)
                    startPersistentHeartbeat()
                    
                    Logger.i("AUDIO_FORENSIC", "[AUDIO_FORENSIC] screenId=${com.antigravity.sync.service.SessionManager.currentUserId} playlistId=${playlist.id} audioEnabled=${playlist.audioEnabled} playerInstanceId=${activePlayer?.instanceIdentifier} mediaId=${item.id} volume=${activePlayer?.getPlayerInstance()?.volume}")
                    // 3. EXECUÇÃO PELOS MOTORES (Isolamento de Hardware)
                    // O palco cuida do tempo exato, da pré-carga do próximo item e do cruzamento entre mídias.
                    zoneController?.onMainItemStarted(item.id) // F-149: nenhuma outra zona continua com a mesma mídia
                    itemEmExibicao = item
                    // [2.4 PROVA DE EXIBIÇÃO] event_id + started_at ANTES do play; fim, duração real e resultado no finally
                    val exibicao = com.antigravity.player.util.DisplayAnalyticsManager.iniciarExibicao(this@MainActivity, item.id, playlist.id)
                    exibicaoAberta = exibicao
                    var resultadoProva = com.antigravity.sync.service.ProvaDeExibicao.INTERROMPIDA
                    val skipOnFail = try {
                        playbackStage.play(item, nextItem, playlist.audioEnabled).also {
                            resultadoProva = com.antigravity.sync.service.ProvaDeExibicao.resultadoDoPlay(it)
                        }
                    } catch (e: Throwable) {
                        resultadoProva = com.antigravity.sync.service.ProvaDeExibicao.resultadoDaExcecao(e)
                        throw e
                    } finally {
                        exibicaoAberta = null
                        com.antigravity.player.util.DisplayAnalyticsManager.encerrarExibicao(this@MainActivity, exibicao, resultadoProva)
                    }

                    if (skipOnFail) {
                        logBlackBox("RECOVERY", "Skipping failed item: ${item.name}")
                        // [CRITICAL FIX] Quarentena Ativa: Avisa o QueueManager e freia o CPU
                        queueManager.quarantineItem(item, "EngineSkip (Hardware/Codec Reject)")
                        cursorPastas.avancar(agendados, item) // conteúdo com defeito não prende o rodízio da pasta
                        runOnUiThread {
                            viewModel.confirmarMidiaPronta()
                            syncGuard.releaseLock()
                        }
                        
                        // [TV BOX FREIO DE MÃO] Assíncrono Back-off para a GPU esfriar antes de tentar o próximo vídeo 
                        logBlackBox("RECOVERY", "Aguardando 2000ms GPU cooldown.")
                        delay(2000L) 
                    } else {
                        
                        // [CRITICAL FIX] Marca como tocado garantindo o avanço
                        queueManager.markAsProcessed(item)
                        cursorPastas.avancar(agendados, item) // [F-93] próxima volta: o conteúdo seguinte da pasta

                        // [2.4] A prova de exibição (OK) já foi fechada no finally do play, com a duração real.
                    }
                } catch (e: Exception) {
                    // F-198: laço cancelado de propósito (reinício do motor, troca de playlist) não é falha
                    if (e is kotlinx.coroutines.CancellationException) throw e
                    Logger.e("LOOP_CRASH", "Exception in playback loop: ${e.message}", e)
                    logBlackBox("LOOP_CRASH", e.message ?: "Unknown")
                    reportErrorToSupabase("FATAL_LOOP_EXCEPTION", e.message ?: "Unknown")
                    delay(5000)
                }
            }
        }
    }


    override fun onDestroy() {
        viva = false
        vigiaDaSaida.desligar()
        try { unregisterReceiver(contadorDeHome) } catch (e: Exception) { }
        super.onDestroy()
        zoneController?.stop()
        radioController?.stop()
        backgroundSyncHandler.removeCallbacks(backgroundSyncRunnable)

        // [DEVICE FLEET] Encerra Device Fleet Manager
        deviceFleetManager?.shutdown()
        deviceFleetManager = null
        
        if (::playerRenderer1.isInitialized) playerRenderer1.release()
        if (::playerRenderer2.isInitialized) playerRenderer2.release()
    }

    // --- KIOSK MODE ENFORCEMENT ---
    
    @SuppressLint("MissingSuperCall")
    @Suppress("DEPRECATION")
    override fun onBackPressed() {
        // Block Back Button in Kiosk Mode - do nothing
        if (isKioskEnforced) {
            Logger.d("KIOSK", "Back button blocked")
            return
        }
        super.onBackPressed()
    }

    override fun onKeyDown(keyCode: Int, event: android.view.KeyEvent?): Boolean {
        // Block HOME, RECENT, and other system keys in Kiosk Mode
        if (isKioskEnforced) {
            when (keyCode) {
                android.view.KeyEvent.KEYCODE_HOME,
                android.view.KeyEvent.KEYCODE_APP_SWITCH,
                android.view.KeyEvent.KEYCODE_WINDOW -> {
                    Logger.d("KIOSK", "System key blocked: $keyCode")
                    return true // Consume the event
                }
            }
        }
        // [MICRO-GATE P0.1] Normal remote keys / navigation keys MUST NOT trigger maintenance.
        return super.onKeyDown(keyCode, event)
    }

    override fun onPause() {
        super.onPause()
        naFrente = false
        pausouEm = System.currentTimeMillis()
        // F-203: o Player fica fora no MÁXIMO 1 minuto (launcher, outro app, Ajustes…): depois disso volta sozinho
        voltaObrigatoria.removeCallbacksAndMessages(null)
        // F-210: com a pergunta da launcher na tela o minuto ainda não começou (começa quando ela termina)
        if (isKioskEnforced && !esperandoPergunta) voltaObrigatoria.postDelayed({ voltarDepoisDoLimite() }, com.antigravity.player.launcher.LauncherPolicy.MAX_FORA_DO_PLAYER_MS)
    }

    /**
     * F-210 — regra do dono para quem usa a launcher ORIGINAL: no 3º Home a pergunta "usar a launcher Sobre Mídia como
     * padrão?" aparece e o minuto fora do Player SÓ COMEÇA quando ela termina (respondeu Sim/Agora não, ou 30 s sem
     * resposta). Depois, 60 s e o Player volta. Se a pergunta não chegar a aparecer, a espera acaba sozinha.
     */
    @Volatile private var esperandoPergunta = false
    private val esperaDaPergunta = Handler(Looper.getMainLooper())

    private fun esperarPergunta() {
        esperandoPergunta = true
        voltaObrigatoria.removeCallbacksAndMessages(null)
        esperaDaPergunta.removeCallbacksAndMessages(null)
        esperaDaPergunta.postDelayed({ comecarMinutoFora() },
            com.antigravity.player.launcher.PerguntaLauncherActivity.TEMPO_NA_TELA_MS + 6_000L)
    }

    /** A pergunta terminou (ou não veio): agora sim conta 1 minuto fora e o Player volta. */
    private fun comecarMinutoFora() {
        esperaDaPergunta.removeCallbacksAndMessages(null)
        if (!esperandoPergunta) return
        esperandoPergunta = false
        if (naFrente || isFinishing || isDestroyed || !isKioskEnforced) return
        pausouEm = System.currentTimeMillis()
        val uso = com.antigravity.player.launcher.LauncherDoAparelho.UsoLivre
        uso.encerrar(applicationContext)
        uso.liberar(applicationContext, 1)
        com.antigravity.player.launcher.LauncherDoAparelho.pedirVoltaDoPlayer(com.antigravity.player.launcher.LauncherPolicy.VOLTA_LIVRE_S)
        voltaObrigatoria.removeCallbacksAndMessages(null)
        voltaObrigatoria.postDelayed({ voltarDepoisDoLimite() }, com.antigravity.player.launcher.LauncherPolicy.MAX_FORA_DO_PLAYER_MS)
        Logger.i("KIOSK", "Pergunta da launcher terminou: o Player volta em 60 s.")
    }

    private val voltaObrigatoria = Handler(Looper.getMainLooper())

    /** Hora de voltar (1º/2º Home ou 1 minuto fora) — o Player volta para a frente (sem refazer a sincronização). */
    private fun voltarDepoisDoLimite() {
        if (naFrente || isFinishing || isDestroyed || !isKioskEnforced || DeviceControl.instaladorDoSistemaAberto()) return
        if (esperandoPergunta) return // F-210: a pergunta da launcher ainda está na tela
        Logger.i("KIOSK", "Hora de voltar: voltando às mídias.")
        com.antigravity.player.launcher.LauncherDoAparelho.UsoLivre.encerrar(applicationContext)
        try {
            startActivity(Intent(applicationContext, MainActivity::class.java).putExtra(EXTRA_SO_TRAZER_PARA_FRENTE, true)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        } catch (e: Exception) { Logger.e("KIOSK", "Player não voltou depois de 1 minuto: ${e.message}") }
    }

    /** F-208: volta rápida do 1º/2º Home (não é apagada pelo onPause, que chega depois do aviso do Home). */
    private val voltaRapida = Handler(Looper.getMainLooper())
    private var voltaRapidaPedidaEm = 0L

    override fun onResume() {
        super.onResume()
        naFrente = true
        voltaObrigatoria.removeCallbacksAndMessages(null)
        voltaRapida.removeCallbacksAndMessages(null)
        com.antigravity.player.launcher.LauncherDoAparelho.limparVoltaDoPlayer()
        esperandoPergunta = false
        esperaDaPergunta.removeCallbacksAndMessages(null)
        // F-200: o Player voltou para a frente — acabou o uso livre da launcher
        com.antigravity.player.launcher.LauncherDoAparelho.UsoLivre.encerrar(this)
        
        // Ensure player resumes immediately if it was paused/stopped
        val resumePlayer = activePlayer?.getPlayerInstance()
        if (resumePlayer != null && !resumePlayer.isPlaying && resumePlayer.playbackState == androidx.media3.common.Player.STATE_READY) {
            resumePlayer.play()
        }
        
        // Re-enforce Kiosk Mode (includes Lock Task if Device Owner)
        // [MAINTENANCE FIX] Somente quando o kiosk esta vigente: durante a janela
        // de manutencao o operador precisa das barras do sistema preservadas.
        if (isKioskEnforced) {
            DeviceControl.enableKioskMode(this)
        }

        // [MAINTENANCE RECOVERY] Rede de seguranca: restaura se a janela venceu
        evaluateMaintenanceState()
    }

    /**
     * F-203 — regra do dono para o Home no Player (com o quiosque ligado): 1º e 2º Home → a launcher Sobre Mídia aparece e
     * o Player volta logo; 3º Home seguido (até 1 min entre eles) → a pessoa fica livre por 1 minuto (launcher ou qualquer
     * app) e só então o Player volta.
     */
    private var homesSeguidos = 0
    private var ultimoHomeMs = 0L
    private val contadorDeHome = object : android.content.BroadcastReceiver() {
        override fun onReceive(c: Context?, i: Intent?) {
            val motivo = i?.getStringExtra("reason")
            val agora = System.currentTimeMillis()
            if (motivo != "homekey" || !isKioskEnforced) return
            if (!(naFrente || agora - pausouEm < 1_500L)) return // o Home não foi apertado com o Player na frente
            homesSeguidos = com.antigravity.player.launcher.LauncherPolicy.contarHome(homesSeguidos, ultimoHomeMs, agora)
            ultimoHomeMs = agora
            val volta = com.antigravity.player.launcher.LauncherPolicy.voltaDoPlayerEmSegundos(homesSeguidos)
            Logger.i("KIOSK", "Home $homesSeguidos de 3: o Player volta em $volta s.")
            if (homesSeguidos >= com.antigravity.player.launcher.LauncherPolicy.HOMES_PARA_FICAR_LIVRE) {
                // F-208: 3º Home seguido — a pessoa fica livre e o Player só volta em 60 s
                voltaRapida.removeCallbacksAndMessages(null)
                voltaRapidaPedidaEm = 0L
                liberarSaidaDoPlayer()
            } else {
                // F-208: 1º e 2º Home = toque acidental — a launcher aparece e o Player volta logo
                voltaRapidaPedidaEm = agora
                com.antigravity.player.launcher.LauncherDoAparelho.pedirVoltaDoPlayer(volta)
                voltaRapida.removeCallbacksAndMessages(null)
                voltaRapida.postDelayed({ voltarDepoisDoLimite() }, volta * 1000L)
            }
            run {
                val launcher = com.antigravity.player.launcher.LauncherDoAparelho
                if (launcher.deveOferecer(applicationContext)) {
                    // F-204: quem usa a launcher original fica nela e recebe a pergunta (40 s) a cada saída pelo 3º Home
                    if (homesSeguidos >= com.antigravity.player.launcher.LauncherPolicy.HOMES_PARA_FICAR_LIVRE) {
                        esperarPergunta() // F-210: o minuto só começa quando a pergunta terminar
                        com.antigravity.player.launcher.PerguntaLauncherActivity.aoSairDoApp(applicationContext)
                    }
                } else if (!launcher.ehPadrao(applicationContext)) {
                    // escolheu a launcher Sobre Mídia mas o aparelho não deixou ser a tela inicial: abre ela (modo forçado)
                    try {
                        startActivity(Intent(applicationContext, com.antigravity.player.launcher.LauncherActivity::class.java)
                            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                    } catch (e: Exception) { }
                }
            }
        }
    }

    /**
     * F-206: o Player saiu da frente (Home ou outra saída para a launcher/apps). Nem o Player nem o vigia puxam a tela de
     * volta durante 1 minuto; a launcher conta 60 s e a volta obrigatória do onPause traz o Player no fim do minuto.
     */
    private fun liberarSaidaDoPlayer() {
        // F-208: o 1º/2º Home acabou de pedir a volta rápida — esta saída é ele (não vira 1 minuto livre)
        if (voltaRapidaPedidaEm > 0L && System.currentTimeMillis() - voltaRapidaPedidaEm < 5_000L) return
        val uso = com.antigravity.player.launcher.LauncherDoAparelho.UsoLivre
        if (!uso.ativo(applicationContext)) uso.liberar(applicationContext, 1)
        com.antigravity.player.launcher.LauncherDoAparelho.pedirVoltaDoPlayer(com.antigravity.player.launcher.LauncherPolicy.VOLTA_LIVRE_S)
    }

    /** F-200: Home/Recentes saindo do Player de verdade (manutenção, sem o quiosque puxar de volta): oferece a launcher. */
    private val vigiaDaSaida by lazy {
        com.antigravity.player.launcher.PerguntaLauncherActivity.Companion.VigiaDaSaida(applicationContext) { !isKioskEnforced }
    }

    override fun onStop() {
        super.onStop()
        // [EXIT COUNTER P0] Perda efetiva de primeiro plano provocada pelo usuario.
        // Rotacao NAO chega aqui (configChanges no Manifest); dialogs internos tambem nao.
        registerValidExit()
        pausarMotorForaDaTela()
    }

    /**
     * F-208 — tela preta na volta: fora da tela o Player continuava tocando "escondido" (sem superfície de vídeo); na TV
     * Box, que tem poucos decodificadores, a launcher usa o decodificador nos Destaques e o vídeo do Player ficava preso
     * sem imagem quando ele voltava. Agora, ao sair da tela, o laço para e os vídeos pausam (decodificador livre); ao
     * voltar, o motor de vídeo é recriado e a reprodução recomeça na hora (sem "Sincronizando mídias").
     */
    private var motorPausadoForaDaTela = false

    private fun pausarMotorForaDaTela() {
        if (isFinishing || isDestroyed || !isKioskEnforced || !isBootstrapComplete) return
        if (!::playerRenderer1.isInitialized || !::playerRenderer2.isInitialized) return
        motorPausadoForaDaTela = true
        playbackLoopJob?.cancel()
        if (::playbackWatchdog.isInitialized) playbackWatchdog.stop()
        cancelPlaybackWatchdogAlarm() // o laço religa o alarme quando recomeçar
        try { playerRenderer1.getPlayerInstance()?.pause() } catch (e: Exception) { }
        try { playerRenderer2.getPlayerInstance()?.pause() } catch (e: Exception) { }
        Logger.i("KIOSK", "Player fora da tela: reprodução pausada (decodificador livre).")
    }

    /** F-208: giro da playlist que chegou com o Player fora da tela (aplicado na volta). */
    @Volatile private var orientacaoPendente: String? = null

    override fun onRestart() {
        super.onRestart()
        if (motorPausadoForaDaTela) {
            motorPausadoForaDaTela = false
            orientacaoPendente?.let { o -> orientacaoPendente = null; try { applyScreenRotation(o) } catch (e: Exception) { } }
            Logger.i("KIOSK", "Player de volta à tela: motor de vídeo recriado, reprodução recomeça.")
            reiniciarMotorDeVideo()
        }
    }

    override fun onNewIntent(intent: Intent?) {
        super.onNewIntent(intent)
        setIntent(intent)
        // F-202: o quiosque ou a launcher só trouxeram o Player para a frente: nada de refazer a sincronização
        if (intent?.getBooleanExtra(EXTRA_SO_TRAZER_PARA_FRENTE, false) == true) {
            Logger.i("NAVIGATION", "Player trazido para a frente (sem nova sincronização).")
            return
        }
        // [MAINTENANCE RECOVERY] Alarme de 3 min entrega este intent quando a
        // Activity existe (singleInstance). Se morreu, onCreate cobre o caso.
        val isExplicitRestore = intent?.getBooleanExtra(EXTRA_RESTORE_MAINTENANCE, false) == true
        evaluateMaintenanceState(force = isExplicitRestore)

        // [P0-FIX RC2] Re-entry from ScreenSelectionActivity
        // If returning to existing singleInstance MainActivity after screen selection,
        // sync volatile state, restore Kiosk lock, and initiate the sync/playback loop.
        val prefs = getSharedPreferences("player_prefs", MODE_PRIVATE)
        val savedId = prefs.getString("saved_screen_id", null)
        if (!savedId.isNullOrBlank()) {
            Logger.i("NAVIGATION", "MainActivity.onNewIntent: Screen ID $savedId active. Initiating synchronization...")
            // Clear any lingering maintenance or exit counters from selection navigation
            prefs.edit().remove(PREF_MAINTENANCE_UNTIL).remove(PREF_EXIT_COUNT).putLong(PREF_LAST_EXIT_AT, 0L).apply()
            cancelMaintenanceRecoveryAlarm()
            maintenanceCounter = 0
            lastInputTime = 0L

            val rendererScreenId = if (::playerRenderer1.isInitialized) playerRenderer1.currentScreenId else null
            val reentrySurface = resolveReentrySurface(sampleRuntimeState(), rendererScreenId, savedId)

            SessionManager.currentUserId = savedId
            SessionManager.currentUUID = savedId
            if (::playerRenderer1.isInitialized) playerRenderer1.currentScreenId = savedId
            if (::playerRenderer2.isInitialized) playerRenderer2.currentScreenId = savedId

            isKioskEnforced = true
            DeviceControl.enableKioskMode(this)
            setFullscreenMode()

            lifecycleScope.launch {
                isBootstrapComplete = false
                reentrySurface?.let { applySurface(it, "Sincronizando mídias...") }
                checkLocalCacheAndPlay()
                isBootstrapComplete = true
                Logger.i("NAVIGATION", "MainActivity.onNewIntent: Bootstrap complete.")
            }
        }
    }


    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        // [MISSION CRITICAL] Silent Immersive Enforcement (No prompts, no Toasts)
        if (hasFocus) {
            val windowInsetsController = androidx.core.view.WindowCompat.getInsetsController(window, window.decorView)
            // Hide status and navigation bars
            windowInsetsController.hide(androidx.core.view.WindowInsetsCompat.Type.systemBars())
            // Ensure they only appear if user swipes (and disappear shortly after)
            windowInsetsController.systemBarsBehavior = 
                androidx.core.view.WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            
            // Re-apply Lock Task Mode if Device Owner (can be lost after focus changes)
            if (isKioskEnforced && com.antigravity.player.util.DeviceControl.isDeviceOwner(this)) {
                try {
                    startLockTask()
                } catch (e: Exception) {
                    // Already in lock task or not permitted
                }
            }
        } else {
            // [KIOSK LOCK] Lost focus (e.g., Home pressed, another intent opening)
            // If kiosk mode is enforced, force immediate return to MainActivity.
            // F-200: no uso livre (comando de launcher do painel) o Player não puxa a tela de volta.
            if (isKioskEnforced && !com.antigravity.player.launcher.LauncherDoAparelho.UsoLivre.ativo(this)) {
                // [EXIT COUNTER P0] Tentativa real de abandono (HOME/recents/outro app).
                // O debounce interno evita dupla contagem com onStop do mesmo episodio.
                registerValidExit()
                // F-206 — REGRA ABSOLUTA DO DONO: sair do Player (Home, Recentes, launcher, outro app) NÃO faz o Player
                // se jogar de volta. Antes ele esperava só 0,5 s e, se a launcher ainda não estava na tela (TV Box lenta),
                // voltava por cima "a todo custo". Agora: se o Player saiu mesmo da tela, a pessoa fica livre e ele volta
                // sozinho em exatamente 1 minuto (volta obrigatória do onPause). Janela por cima do Player (ele continua
                // na tela) não é saída: nada a fazer.
                Handler(Looper.getMainLooper()).postDelayed({
                    if (!isFinishing && !isDestroyed && !naFrente && isKioskEnforced && !DeviceControl.instaladorDoSistemaAberto()) {
                        Logger.i("KIOSK", "Player saiu da tela: livre por 1 minuto, depois volta sozinho.")
                        liberarSaidaDoPlayer()
                    }
                }, 500)
            }
        }
    }
    
    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        // Ensure immersive mode is set when window attaches
        if (isKioskEnforced) {
            setFullscreenMode()
        }
    }

    private fun performAutoRepair() {
        if (isFinishing || isDestroyed) return
        
        Logger.w("SELF_HEALING", "INITIATING AUTO-REPAIR PROTOCOL (3 Failures Detected)")
        consecutiveGlobalFailures = 0
        
        // [WATCHDOG] Stop monitoring during repair
        if (::playbackWatchdog.isInitialized) playbackWatchdog.stop()
        
        lifecycleScope.launch(Dispatchers.IO) {
            try {
                // 1. Audit Log to Supabase
                reportErrorToSupabase("AUTO_REPAIR_EXECUTED", "Threshold reached. Resetting database state.")
                
                // 2. Data Hygiene: Mass Delete Tables
                val db = com.antigravity.cache.db.PlayerDatabase.getDatabase(applicationContext)
                db.playerDao().deleteAllPlaylists()
                db.playerDao().deleteAllMediaItems()
                Logger.i("SELF_HEALING", "Data Hygiene Complete: Local Tables Wiped.")
                
                // 3. Memory Hygiene — force GC after full cleanup
                System.gc()
                
                // 4. Force Sync 
                withContext(Dispatchers.Main) {
                    if (!this@MainActivity.isFinishing && !this@MainActivity.isDestroyed) {
                        Logger.w("SELF_HEALING", "Reparo Automático: Atualizando Playlist...")
                        startSyncAndPlay()
                    }
                }
            } catch (e: Exception) {
                Logger.e("SELF_HEALING", "Auto-Repair Failed: ${e.message}")
            }
        }
    }

    /**
     * "Atualizar Player" (painel): sincroniza AGORA playlist, mídias (delta por hash) e sequência, sem tirar a
     * mídia do ar se nada mudou. O painel só recebe "executed" depois da sincronização de verdade
     * (antes confirmava no ato e a sincronização podia ser descartada por outra em andamento).
     */
    private fun updatePlayerNow(commandId: String) {
        lifecycleScope.launch(Dispatchers.IO) {
            Logger.i("COMMAND", "Atualizar Player: sincronizando playlist, mídias e sequência (ID: $commandId)")
            val ok = try {
                syncInBackground()
            } catch (e: Exception) {
                if (e is kotlinx.coroutines.CancellationException) throw e
                lastBackgroundSyncError = e.message
                false
            }
            val (status, note) = PlayerFlowPolicy.updateAck(ok, lastBackgroundSyncError)
            ServiceLocator.getRemoteDataSource().acknowledgeCommand(commandId, status, note)
            Logger.i("COMMAND", "Atualizar Player concluído: $status ${note.orEmpty()}")
        }
    }

    /**
     * "Reiniciar Player" (painel): fecha e abre o Player como no primeiro acesso — a Splash reabre o app e ele volta
     * na tela "Sincronizando Mídias" sincronizando de novo. Serve para tela travada (ex.: ExoPlayer congelado),
     * por isso encerra o PROCESSO, não só a tela. O id do comando fica salvo: repetição (polling/Realtime) é ignorada.
     */
    private fun restartPlayerApp(commandId: String) {
        val prefs = getSharedPreferences("player_prefs", MODE_PRIVATE)
        if (!PlayerFlowPolicy.shouldRunRestart(commandId, prefs.getString("last_restart_command_id", null))) {
            Logger.w("COMMAND", "Reiniciar Player ignorado (comando vazio ou já atendido): $commandId")
            return
        }
        prefs.edit().putString("last_restart_command_id", commandId).commit()
        Logger.w("COMMAND", ">>> REINICIANDO O PLAYER (ID: $commandId)")

        lifecycleScope.launch(Dispatchers.IO) {
            // Confirma ANTES de fechar (o painel mostra "reiniciando"), com teto para não prender o reinício.
            try {
                kotlinx.coroutines.withTimeoutOrNull(6_000L) {
                    ServiceLocator.getRemoteDataSource().acknowledgeCommand(commandId, "executed")
                }
            } catch (e: Exception) {
                Logger.w("COMMAND", "ACK do reinício falhou: ${e.message}")
            }
            withContext(Dispatchers.Main) { relaunchPlayerProcess() }
        }
    }

    private fun relaunchPlayerProcess() {
        // Nada pode "roubar" a tela de volta nem ressuscitar o Player antes da hora durante o reinício.
        isKioskEnforced = false
        backgroundSyncHandler.removeCallbacks(backgroundSyncRunnable)
        cancelPlaybackWatchdogAlarm()
        playbackLoopJob?.cancel()
        deviceFleetManager?.shutdown()
        deviceFleetManager = null
        try {
            if (::playerRenderer1.isInitialized) playerRenderer1.release()
            if (::playerRenderer2.isInitialized) playerRenderer2.release()
        } catch (e: Exception) {
            Logger.w("COMMAND", "Falha ao liberar renderers antes do reinício: ${e.message}")
        }

        try {
            val bridge = Intent(this, com.antigravity.player.ui.PlayerRestartActivity::class.java).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_ANIMATION)
                putExtra(com.antigravity.player.ui.PlayerRestartActivity.EXTRA_MAIN_PID, android.os.Process.myPid())
            }
            startActivity(bridge)
            finishAndRemoveTask()
            // Se a ponte não derrubar o processo a tempo, derruba aqui (o novo nasce pela Splash aberta pela ponte).
            Handler(Looper.getMainLooper()).postDelayed({ android.os.Process.killProcess(android.os.Process.myPid()) }, 4_000L)
        } catch (e: Exception) {
            // Sem a ponte: reabre a Splash direto (reinicia dentro do mesmo processo, ainda re-sincroniza).
            Logger.e("COMMAND", "Ponte de reinício indisponível (${e.message}); reabrindo pela Splash.")
            startActivity(Intent(this, com.antigravity.player.ui.SplashActivity::class.java).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK)
            })
            finish()
        }
    }

    /**
     * F-205: "unpair" (Desvincular no painel) e "trocar_tela" (Vincular outro aparelho). Decide pelo servidor:
     * mesma tela, segue tocando; outra tela, vai para ela (escolha automática, sincroniza a playlist nova e a limpeza da
     * sincronização apaga as mídias da antiga); sem tela, tela de suporte.
     */
    private fun resolverVinculo(command: String, commandId: String?) {
        lifecycleScope.launch(Dispatchers.IO) {
            val aparelho = SessionManager.deviceIdentityHash?.takeIf { it.isNotBlank() }
                ?: DeviceControl.getHardwareIdentity(applicationContext)
            val remoto = ServiceLocator.getRemoteDataSource()
            var vinculo = remoto.telaDoAparelho(aparelho)
            if (vinculo == null) { delay(3_000); vinculo = remoto.telaDoAparelho(aparelho) }
            // a tela atual pode estar guardada pelo código (TEL-...) ou pelo id: vale qualquer um que bata com o servidor
            val candidatos = listOfNotNull(SessionManager.currentUUID, SessionManager.currentUserId,
                getSharedPreferences("player_prefs", MODE_PRIVATE).getString("saved_screen_id", null))
            val atual = candidatos.firstOrNull { it.equals(vinculo?.second, ignoreCase = true) } ?: candidatos.firstOrNull()
            val acao = com.antigravity.sync.service.PairingPolicy.acaoDoVinculo(command, atual, vinculo?.first, vinculo?.second)
            Logger.w("VINCULO", "Comando $command: servidor=${vinculo?.first}/${vinculo?.second}, tela atual=$atual, ação=$acao")
            withContext(Dispatchers.Main) {
                when (acao) {
                    com.antigravity.sync.service.PairingPolicy.AcaoDoVinculo.CONTINUAR ->
                        ackRemoteCommand(commandId, "failed - aparelho continua ligado a esta tela (comando antigo ignorado)")
                    com.antigravity.sync.service.PairingPolicy.AcaoDoVinculo.TENTAR_DEPOIS ->
                        commandId?.let { remoto.esquecerComando(it) } // a consulta de vínculo traz de novo em ~1 min
                    com.antigravity.sync.service.PairingPolicy.AcaoDoVinculo.TROCAR_DE_TELA -> {
                        sairDaTelaAtual()
                        ackRemoteCommand(commandId, "executed")
                        startActivity(Intent(this@MainActivity, com.antigravity.player.ui.ScreenSelectionActivity::class.java).apply {
                            putExtra("extra_select_screen_id", vinculo?.second)
                            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK)
                        })
                        finish()
                    }
                    com.antigravity.sync.service.PairingPolicy.AcaoDoVinculo.TELA_DE_SUPORTE -> {
                        sairDaTelaAtual()
                        com.antigravity.player.ui.AparelhoDesvinculadoActivity.marcar(applicationContext, true)
                        ackRemoteCommand(commandId, "executed")
                        startActivity(Intent(this@MainActivity, com.antigravity.player.ui.AparelhoDesvinculadoActivity::class.java)
                            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK))
                        finish()
                    }
                }
            }
        }
    }

    /** Deixa a tela atual (o mesmo que o desvincular sempre fez): sem quiosque, sem tela salva, sessão da tela limpa. */
    private fun sairDaTelaAtual() {
        try {
            // [EXIT COUNTER] Navegacao intencional: nao conta como saida do usuario
            isKioskEnforced = false
            getSharedPreferences("player_prefs", MODE_PRIVATE).edit().remove("saved_screen_id").apply()
            SessionManager.unpairScreen()
            playbackWatchdog.stop()
            // [DEVICE FLEET] Encerra Device Fleet Manager
            deviceFleetManager?.shutdown()
            deviceFleetManager = null
            // [SIGNAGE NOTIFICATION SHIELD] Saiu do modo signage: restaura notificacoes
            DeviceControl.restoreInterruptionFilter(this@MainActivity, previousInterruptionFilter)
            Logger.i("COMMAND", "Aparelho saiu da tela atual (painel).")
        } catch (e: Exception) {
            Logger.e("COMMAND", "Erro ao sair da tela atual: ${e.message}", e)
        }
    }

    private fun ackRemoteCommand(commandId: String?, status: String) {
        if (commandId.isNullOrBlank()) return
        lifecycleScope.launch(Dispatchers.IO) {
            try {
                ServiceLocator.getRemoteDataSource().acknowledgeCommand(commandId, status)
                Logger.i("COMMAND", "ACK $commandId -> $status")
            } catch (e: Exception) {
                Logger.w("COMMAND", "ACK $commandId falhou: ${e.message}")
            }
        }
    }

    private fun reportErrorToSupabase(type: String, detail: String) {
        lifecycleScope.launch(Dispatchers.IO) {
            try {
                val remoteDataSource = ServiceLocator.getRemoteDataSource()
                val screenId = getSharedPreferences("player_prefs", MODE_PRIVATE).getString("saved_screen_id", "UNKNOWN") ?: "UNKNOWN"
                
                remoteDataSource.insertErrorLog(
                    deviceId = screenId,
                    type = "SAFE_LOADING_$type",
                    message = detail,
                    stackTrace = "Source: MainActivity.SafeLoading"
                )
                Logger.e("SUPABASE_LOG", "Silent Error [$type] reported for Screen: $screenId")
            } catch (e: Exception) {
                Logger.e("SUPABASE_LOG", "Failed to report error: ${e.message}")
            }
        }
    }

    // --- SYSTEM UTILITIES (Recovered from regression) ---

    private fun setFullscreenMode() {
        WindowCompat.setDecorFitsSystemWindows(window, false)
        val windowInsetsController = WindowCompat.getInsetsController(window, window.decorView)
        windowInsetsController.hide(WindowInsetsCompat.Type.systemBars())
        windowInsetsController.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
    }

    /**
     * TV Box / Smart TV: 16x9 = TV deitada; 9x16 = TV virada em pé (totem). A TV ignora o pedido de orientação
     * do app, então o player gira o PRÓPRIO canvas (toda a tela: vídeo, imagem, widget, sync e bloqueio) 90°
     * quando a playlist não casa com o painel físico. Celular/tablet não passam por aqui (o sistema trava).
     */
    private fun applyTvCanvasOrientation(reiniciarSeGirar: Boolean = true) {
        val content = findViewById<android.view.ViewGroup>(android.R.id.content) ?: return
        val canvas = content.getChildAt(0) ?: return
        if (content.width <= 0 || content.height <= 0) {
            content.post { applyTvCanvasOrientation(reiniciarSeGirar) }
            return
        }
        val t = PlayerFlowPolicy.tvCanvasTransform(
            isTelevision = DeviceTypeUtil.isTelevision(applicationContext) || rotacaoPorSoftwareLiberada,
            canonicalOrientation = SessionManager.currentOrientation,
            displayWidth = content.width,
            displayHeight = content.height,
            giroGraus = SessionManager.giroDoQuadro,
            rotacaoTela = SessionManager.rotacaoTela
        )
        val lp = canvas.layoutParams
        val wantW = t?.width ?: android.view.ViewGroup.LayoutParams.MATCH_PARENT
        val wantH = t?.height ?: android.view.ViewGroup.LayoutParams.MATCH_PARENT
        val wantRot = t?.rotation ?: 0f
        if (lp.width == wantW && lp.height == wantH && canvas.rotation == wantRot) {
            // F-212: o quadro já está certo, mas a rotação pode ter acabado de chegar do painel: guarda
            try {
                val p = getSharedPreferences("player_prefs", MODE_PRIVATE)
                p.edit().putInt(PREF_ROTACAO_TELA, rotacaoParaGuardar(p)).apply()
            } catch (e: Exception) { /* preferência é só um atalho */ }
            return
        }
        // F-198: a camada de hardware não gira com a View: com o quadro girando, reabre a tela na camada comum
        if (modoNitidez && wantRot != 0f) {
            Logger.w("NITIDEZ", "quadro vai girar ($wantRot°): reabrindo a tela sem o modo nitidez")
            modoNitidez = false
            // guarda a rotação nova ANTES de reabrir (senão a abertura lê a antiga, liga o modo de novo e entra em laço)
            try {
                getSharedPreferences("player_prefs", MODE_PRIVATE).edit()
                    .putInt(PREF_GIRO_DO_QUADRO, SessionManager.giroDoQuadro)
                    .putInt(PREF_ROTACAO_TELA, rotacaoParaGuardar(getSharedPreferences("player_prefs", MODE_PRIVATE)))
                    .commit()
            } catch (e: Exception) { /* a trava abaixo segura */ }
            nitidezSuspensa = true
            content.post { recreate() }
            return
        }
        // F-192: o sentido do giro foi trocado (90 <-> 270) com o quadro já girado: guarda e recomeça o motor de vídeo
        // F-194: com a rotação escolhida no painel, qualquer troca de giro com vídeo no ar recomeça o motor
        val inverteuOSentido = if (SessionManager.rotacaoTela != null) canvas.rotation != wantRot && reiniciarSeGirar
            else canvas.rotation != 0f && wantRot != 0f && canvas.rotation != wantRot
        try {
            getSharedPreferences("player_prefs", MODE_PRIVATE).edit()
                .putInt(PREF_GIRO_DO_QUADRO, SessionManager.giroDoQuadro)
                .putInt(PREF_ROTACAO_TELA, rotacaoParaGuardar(getSharedPreferences("player_prefs", MODE_PRIVATE)))
                .apply()
        } catch (e: Exception) { /* preferência é só um atalho */ }
        lp.width = wantW
        lp.height = wantH
        canvas.layoutParams = lp
        canvas.rotation = wantRot
        canvas.translationX = t?.translationX ?: 0f
        canvas.translationY = t?.translationY ?: 0f
        Logger.i("ORIENTATION", "TV canvas: playlist=${SessionManager.currentOrientation} panel=${content.width}x${content.height} " +
            (if (t != null) "-> ${t.width}x${t.height} rot=${t.rotation}" else "-> normal"))
        if (inverteuOSentido && PlayerFlowPolicy.reiniciarMotorAoMudarGiro(::playerRenderer1.isInitialized, isSyncInProgress)) {
            content.post { reiniciarMotorDeVideo() }
        }
    }

    /** F-212: só a rotação que veio do painel é guardada como "do painel"; a do aparelho/ROM fica onde está. */
    private fun rotacaoParaGuardar(p: android.content.SharedPreferences): Int =
        if (SessionManager.rotacaoVeioDoPainel) SessionManager.rotacaoTela ?: -1 else p.getInt(PREF_ROTACAO_TELA, -1)

    override fun onConfigurationChanged(newConfig: android.content.res.Configuration) {
        super.onConfigurationChanged(newConfig)
        setFullscreenMode()
        // Painel mudou de tamanho/orientação: recalcula o canvas depois do novo layout.
        findViewById<android.view.ViewGroup>(android.R.id.content)?.post { applyTvCanvasOrientation() }
        val displayMetrics = resources.displayMetrics
        val dmWidth = displayMetrics.widthPixels
        val dmHeight = displayMetrics.heightPixels
        val playlistOri = com.antigravity.core.domain.model.PlaylistOrientation.fromResolutionOrOrientation(
            SessionManager.currentOrientation
        )
        val deviceOri = com.antigravity.core.domain.model.DevicePhysicalOrientation.fromConfig(newConfig.orientation)
        val resolved = com.antigravity.core.domain.model.PresentationResolver.resolve(
            playlistOri,
            dmWidth,
            dmHeight,
            deviceOri
        )
        Logger.i("ORIENTATION_CONTRACT", """
            [CONFIGURATION_CHANGED]
            ${resolved.toLogString()}
        """.trimIndent())
        window.decorView.requestLayout()
    }

    /**
     * F-183 — a playlist manda: 9x16 é em pé (totem), 16x9 é deitada. Celular/tablet/totem com Android pedem a orientação
     * ao sistema; se a tela física NÃO girou (rotação travada pelo fabricante, placa de totem que só liga deitada), a mídia
     * ficava pequena no meio, com faixas pretas. Depois do pedido, se o painel continua diferente da playlist, o quadro
     * inteiro gira por software e ocupa a tela toda (a TV já fazia isso). Se a tela física girar depois, o giro some sozinho.
     */
    /**
     * F-186 — reinício suave do motor de vídeo (manutenção e mudança de giro): decodificadores liberados, ExoPlayers
     * NOVOS, telas de vídeo religadas a eles e a reprodução retomada. Antes só liberava: o motor ficava sem player e a
     * tela ficava preta, pulando item atrás de item, até alguém reabrir o aplicativo.
     */
    private fun reiniciarMotorDeVideo() {
        if (isFinishing || isDestroyed) return
        if (!::playerRenderer1.isInitialized || !::playerRenderer2.isInitialized) return
        // O laço de reprodução PARA antes da troca e RECOMEÇA do zero depois dela. Se ele continuasse (ou se o recomeço
        // dependesse de startSyncAndPlay, que desiste quando há sincronização em andamento), o palco seguia "exibindo"
        // itens num player que não existe mais: registro de exibição normal, sinal normal e TELA PRETA.
        playbackLoopJob?.cancel()
        if (::playbackWatchdog.isInitialized) playbackWatchdog.stop()
        try {
            if (::playbackStage.isInitialized) playbackStage.forget() // o que estava na tela era do player antigo
            playerRenderer1.recreate()
            playerRenderer2.recreate()
            playerView1.player = playerRenderer1.getPlayerInstance()
            playerView2.player = playerRenderer2.getPlayerInstance()
            Logger.i("AUTO_CLEAN", "Motor de vídeo recriado (players novos ligados às telas).")
        } catch (e: Exception) {
            Logger.e("AUTO_CLEAN", "Falha ao recriar o motor de vídeo: ${e.message}")
        }
        isSyncLoopRunning = false
        startPlaybackLoop()
    }

    // ------------------------------------------------------------------ F-188: fluidez de cada vídeo exibido
    @Volatile private var itemEmExibicao: com.antigravity.core.domain.model.MediaItem? = null
    /** 2.4: prova de exibição do item da zona principal em andamento (fechada no finally do play). */
    @Volatile private var exibicaoAberta: com.antigravity.player.util.DisplayAnalyticsManager.Exibicao? = null
    private class MedicaoDeVideo(val item: com.antigravity.core.domain.model.MediaItem, val motor: ExoPlayerRenderer, val inicio: IntArray?, val inicioMs: Long)
    private var medicaoDeVideo: MedicaoDeVideo? = null

    private fun iniciarMedicaoDeVideo(motor: ExoPlayerRenderer) {
        encerrarMedicaoDeVideo() // item emendado: fecha o anterior antes de abrir o novo
        val item = itemEmExibicao ?: return
        // sem decodificador aberto ainda (ele abre logo depois): a leitura final conta o item inteiro
        medicaoDeVideo = MedicaoDeVideo(item, motor, motor.contadoresDeQuadros(), android.os.SystemClock.elapsedRealtime())
    }

    private fun encerrarMedicaoDeVideo() {
        val m = medicaoDeVideo ?: return
        medicaoDeVideo = null
        val fim = m.motor.contadoresDeQuadros() ?: return
        val duracaoMs = android.os.SystemClock.elapsedRealtime() - m.inicioMs
        if (duracaoMs < 2_000L) return
        val d = com.antigravity.player.util.DesempenhoDeVideo.delta(m.inicio, fim)
        val formato = m.motor.formatoDeVideo
        val esperados = com.antigravity.player.util.DesempenhoDeVideo.quadrosEsperados(duracaoMs, com.antigravity.player.util.DesempenhoDeVideo.fpsDoFormato(formato))
        val veredito = com.antigravity.player.util.DesempenhoDeVideo.veredito(d[0], d[1], esperados)
        val decodificador = m.motor.decodificadorDeVideo
        Logger.i("DESEMPENHO", "${m.item.name}: $formato decod=$decodificador exibidos=${d[0]}/$esperados perdidos=${d[1]} seguidos=${d[2]} -> $veredito")
        val screenId = SessionManager.currentUUID ?: return
        val dados = kotlinx.serialization.json.buildJsonObject {
            put("screen_id", kotlinx.serialization.json.JsonPrimitive(screenId))
            put("device_id", kotlinx.serialization.json.JsonPrimitive(SessionManager.deviceIdentityHash ?: ""))
            put("media_id", kotlinx.serialization.json.JsonPrimitive(m.item.id))
            put("midia", kotlinx.serialization.json.JsonPrimitive(m.item.name))
            put("decodificador", kotlinx.serialization.json.JsonPrimitive(decodificador ?: ""))
            put("por_software", kotlinx.serialization.json.JsonPrimitive(com.antigravity.player.util.DesempenhoDeVideo.porSoftware(decodificador)))
            put("formato", kotlinx.serialization.json.JsonPrimitive(formato ?: ""))
            put("duracao_ms", kotlinx.serialization.json.JsonPrimitive(duracaoMs))
            put("quadros_exibidos", kotlinx.serialization.json.JsonPrimitive(d[0]))
            put("quadros_perdidos", kotlinx.serialization.json.JsonPrimitive(d[1]))
            put("max_perdidos_seguidos", kotlinx.serialization.json.JsonPrimitive(d[2]))
            put("quadros_esperados", kotlinx.serialization.json.JsonPrimitive(esperados))
            put("veredito", kotlinx.serialization.json.JsonPrimitive(veredito))
            put("giro_por_software", kotlinx.serialization.json.JsonPrimitive(rotacaoPorSoftwareLiberada))
            put("app_version", kotlinx.serialization.json.JsonPrimitive(com.antigravity.player.BuildConfig.VERSION_NAME))
            put("modelo", kotlinx.serialization.json.JsonPrimitive(android.os.Build.MANUFACTURER + " " + android.os.Build.MODEL + " / " + android.os.Build.HARDWARE))
        }
        lifecycleScope.launch(Dispatchers.IO) { ServiceLocator.getRemoteDataSource().registrarDesempenhoVideo(dados) }
    }

    // ------------------------------------------------------------------ F-187: vigia da imagem
    private var vigiaDaImagemJob: Job? = null
    private var vigiaSyncDesdeMs = 0L
    private var vigiaCamadaDesdeMs = 0L
    private var vigiaVideoDesdeMs = 0L
    private var vigiaUltimaPosicaoMs = -1L
    private var vigiaUltimoReinicioMs = 0L
    private var vigiaSemItemDesdeMs = 0L
    private val vigiaReinicios = java.util.ArrayDeque<Long>()

    /** Olha a tela a cada 2 s: mídia no ar tem de APARECER (ver PlayerFlowPolicy.acaoDoVigia). */
    private fun iniciarVigiaDaImagem() {
        if (vigiaDaImagemJob?.isActive == true) return
        vigiaDaImagemJob = lifecycleScope.launch {
            while (isActive) {
                delay(PlayerFlowPolicy.VIGIA_INTERVALO_MS)
                try { vigiarImagem() } catch (e: Exception) {
                    if (e is kotlinx.coroutines.CancellationException) throw e
                    Logger.w("VIGIA", "Falha ao vigiar a imagem: ${e.message}")
                }
            }
        }
    }

    private fun vigiarImagem() {
        if (isFinishing || isDestroyed || !::playbackStage.isInitialized) return
        if (!naFrente || motorPausadoForaDaTela) return // F-208: Player fora da tela (launcher/apps)
        // Ensaio em bancada: files/ensaio_tela_presa provoca UMA vez o defeito (tela de sincronização por cima e áreas de
        // vídeo escondidas com mídia no ar) para provar que o vigia desfaz. Em produção o arquivo não existe.
        java.io.File(filesDir, "ensaio_tela_presa").let { f ->
            if (f.exists() && f.delete()) {
                Logger.w("VIGIA", "ENSAIO: provocando tela de sincronização presa sobre mídia no ar.")
                surfaceTarget.showSyncGuardSurface(null)
            }
        }
        val agora = android.os.SystemClock.elapsedRealtime()
        val itemNoAr = playbackStage.temItemNoAr()
        val telaLiberada = SessionManager.isScreenActive && blockOverlay.visibility != View.VISIBLE
        // F-187: a verdade sobre a tela vai para o sinal de vida (painel: "não está reproduzindo" + causa)
        vigiaSemItemDesdeMs = if (itemNoAr) 0L else (if (vigiaSemItemDesdeMs == 0L) agora else vigiaSemItemDesdeMs)
        while (vigiaReinicios.isNotEmpty() && agora - vigiaReinicios.peekFirst()!! > com.antigravity.player.util.SaudeDaReproducao.REINICIOS_JANELA_MS) vigiaReinicios.pollFirst()
        val (reproduzindo, causa) = com.antigravity.player.util.SaudeDaReproducao.avaliar(
            itemNoAr = itemNoAr,
            telaLiberada = telaLiberada,
            semItemHaMs = if (vigiaSemItemDesdeMs == 0L) 0L else agora - vigiaSemItemDesdeMs,
            presoNaSincronizacao = syncGuard.isLocked(),
            reiniciosDoMotorNaJanela = vigiaReinicios.size
        )
        com.antigravity.player.util.SaudeDaReproducao.informar(reproduzindo, causa, agora)
        if (!itemNoAr || !telaLiberada) {
            vigiaSyncDesdeMs = 0L; vigiaCamadaDesdeMs = 0L; vigiaVideoDesdeMs = 0L; vigiaUltimaPosicaoMs = -1L
            return
        }
        vigiaSyncDesdeMs = if (syncGuard.isLocked()) (if (vigiaSyncDesdeMs == 0L) agora else vigiaSyncDesdeMs) else 0L
        vigiaCamadaDesdeMs = if (!playbackStage.camadaDoItemVisivel()) (if (vigiaCamadaDesdeMs == 0L) agora else vigiaCamadaDesdeMs) else 0L
        val videoNoAr = playbackStage.videoNoAr()
        if (videoNoAr) {
            val player = playbackStage.playerDoVideoNoAr()
            val posicao = player?.currentPosition ?: -1L
            val andando = PlayerFlowPolicy.videoAndando(player != null, player?.isPlaying == true, posicao, vigiaUltimaPosicaoMs)
            vigiaUltimaPosicaoMs = posicao
            vigiaVideoDesdeMs = if (andando) 0L else (if (vigiaVideoDesdeMs == 0L) agora else vigiaVideoDesdeMs)
        } else {
            vigiaVideoDesdeMs = 0L; vigiaUltimaPosicaoMs = -1L
        }
        val acao = PlayerFlowPolicy.acaoDoVigia(
            itemNoAr = true,
            telaLiberada = true,
            syncPorCimaHaMs = if (vigiaSyncDesdeMs == 0L) 0L else agora - vigiaSyncDesdeMs,
            camadaEscondidaHaMs = if (vigiaCamadaDesdeMs == 0L) 0L else agora - vigiaCamadaDesdeMs,
            videoNoAr = videoNoAr,
            videoParadoHaMs = if (vigiaVideoDesdeMs == 0L) 0L else agora - vigiaVideoDesdeMs
        )
        when (acao) {
            PlayerFlowPolicy.AcaoDoVigia.NADA -> Unit
            PlayerFlowPolicy.AcaoDoVigia.MOSTRAR_MIDIA -> {
                Logger.w("VIGIA", "Mídia no ar sem aparecer (sincronização por cima=${syncGuard.isLocked()}, camada visível=${playbackStage.camadaDoItemVisivel()}): mostrando a mídia.")
                logBlackBox("VIGIA", "MOSTRAR_MIDIA")
                syncGuard.releaseLock()
                statusTextView.visibility = View.GONE
                standbyImage.visibility = View.GONE
                playerView1.visibility = View.VISIBLE
                playerView2.visibility = View.VISIBLE
                playbackStage.restoreShown()
                vigiaSyncDesdeMs = 0L; vigiaCamadaDesdeMs = 0L
            }
            PlayerFlowPolicy.AcaoDoVigia.REINICIAR_MOTOR -> {
                if (agora - vigiaUltimoReinicioMs < 30_000L) return // no máximo um reinício a cada 30 s
                vigiaUltimoReinicioMs = agora
                vigiaReinicios.addLast(agora)
                Logger.w("VIGIA", "Vídeo no ar parado: reiniciando o motor de vídeo.")
                logBlackBox("VIGIA", "REINICIAR_MOTOR")
                vigiaVideoDesdeMs = 0L; vigiaUltimaPosicaoMs = -1L
                syncGuard.releaseLock()
                reiniciarMotorDeVideo()
            }
        }
    }

    private fun reavaliarGiroDoQuadroDepoisDoPedido() {
        if (DeviceTypeUtil.isTelevision(applicationContext)) return
        val content = findViewById<android.view.ViewGroup>(android.R.id.content) ?: return
        content.postDelayed({
            if (isFinishing || isDestroyed) return@postDelayed
            val c = findViewById<android.view.ViewGroup>(android.R.id.content) ?: return@postDelayed
            if (c.width <= 0 || c.height <= 0) return@postDelayed
            @Suppress("DEPRECATION")
            val rotacaoDoDisplay = try { windowManager.defaultDisplay.rotation } catch (e: Exception) { null }
            val liberar = PlayerFlowPolicy.precisaGirarQuadroPorSoftware(
                c.width, c.height,
                PlayerFlowPolicy.orientacaoDesejada(SessionManager.rotacaoTela, SessionManager.currentOrientation),
                SessionManager.rotacaoTela, rotacaoDoDisplay
            )
            // guarda a decisão: na próxima abertura (ex.: depois de faltar energia) o quadro já nasce girado
            try {
                getSharedPreferences("player_prefs", MODE_PRIVATE).edit()
                    .putBoolean(PREF_GIRO_POR_SOFTWARE, liberar)
                    .putString(PREF_GIRO_POR_SOFTWARE_PARA, PlayerFlowPolicy.chaveDoGiro(SessionManager.currentOrientation, SessionManager.rotacaoTela))
                    .apply()
            } catch (e: Exception) { /* preferência é só um atalho */ }
            if (liberar != rotacaoPorSoftwareLiberada) {
                rotacaoPorSoftwareLiberada = liberar
                Logger.i("ORIENTATION", "Tela física ${c.width}x${c.height} x playlist ${SessionManager.currentOrientation} (rotação ${SessionManager.rotacaoTela}): quadro girado por software = $liberar")
                applyTvCanvasOrientation(reiniciarSeGirar = false)
                // F-186: o giro mudou com o vídeo já no ar => o motor de vídeo recomeça com a área no tamanho final
                // (mesmo reinício suave da manutenção). Durante a tela de sincronização não precisa: nada toca ainda.
                if (PlayerFlowPolicy.reiniciarMotorAoMudarGiro(::playerRenderer1.isInitialized, isSyncInProgress)) {
                    Logger.w("ORIENTATION", "Giro do quadro mudou durante a reprodução: reiniciando o motor de vídeo.")
                    c.post {
                        if (isFinishing || isDestroyed) return@post
                        reiniciarMotorDeVideo()
                    }
                }
            }
        }, 2500L)
    }

    private fun applyScreenRotation(orientation: String?, forcePhysicalLock: Boolean = false) {
        runOnUiThread {
            val canonicalOrientation = com.antigravity.core.domain.model.PlaylistOrientation.fromResolutionOrOrientation(
                orientation
            ).canonicalName
            
            SessionManager.currentOrientation = canonicalOrientation
            try {
                val prefs = getSharedPreferences("player_prefs", android.content.Context.MODE_PRIVATE)
                prefs.edit().putString("current_orientation", canonicalOrientation).apply()
            } catch (e: Exception) {}

            // Signage: celular/tablet travam na orientação da playlist (não giram com o sensor);
            // TV só trava por comando explícito do painel (rotate_*).
            val lock = PlayerFlowPolicy.physicalOrientationLock(
                canonicalOrientation,
                isTelevision = DeviceTypeUtil.isTelevision(applicationContext),
                forcedByPanel = forcePhysicalLock,
                rotacaoTela = SessionManager.rotacaoTela
            )
            // Ensaio em bancada: files/ignorar_pedido_de_giro faz o aparelho se comportar como TV Box/totem que IGNORA o
            // pedido de orientação (em produção o arquivo não existe).
            val ignoraPedido = java.io.File(filesDir, "ignorar_pedido_de_giro").exists()
            if (lock != null && requestedOrientation != lock && !ignoraPedido) {
                Logger.i("ORIENTATION", "Physical lock: $canonicalOrientation (playlist) -> requestedOrientation=$lock")
                requestedOrientation = lock
            }
            applyTvCanvasOrientation()
            reavaliarGiroDoQuadroDepoisDoPedido()

            val displayMetrics = resources.displayMetrics
            val dmWidth = displayMetrics.widthPixels
            val dmHeight = displayMetrics.heightPixels
            val playlistOri = com.antigravity.core.domain.model.PlaylistOrientation.fromResolutionOrOrientation(
                canonicalOrientation
            )
            val deviceOri = com.antigravity.core.domain.model.DevicePhysicalOrientation.fromConfig(
                resources.configuration.orientation
            )
            val resolved = com.antigravity.core.domain.model.PresentationResolver.resolve(
                playlistOri,
                dmWidth,
                dmHeight,
                deviceOri
            )
            Logger.i("ORIENTATION_CONTRACT", resolved.toLogString())

            window.decorView.requestLayout()
        }
    }

    private fun startScreenshotHeartbeat() {
        lifecycleScope.launch {
            while (isActive) {
                delay(21600000) // 6 hours (Optimization: drastically reduce egress/quota)
                if (SessionManager.isScreenActive) {
                    takeProofOfPlayScreenshot()
                }
            }
        }
    }

    /**
     * F-204: enquanto o Player toca, deixa a launcher pronta — as mídias dos Destaques que o dono/ADM mudou no painel já
     * ficam baixadas e a logo da empresa (Minha Marca ou foto de perfil) já fica guardada. Sem APK novo.
     */
    private var preparoDaLauncherIniciado = false
    private fun iniciarPreparoDaLauncher() {
        if (preparoDaLauncherIniciado) return
        preparoDaLauncherIniciado = true
        lifecycleScope.launch(Dispatchers.IO) {
            while (isActive) {
                delay(com.antigravity.player.launcher.ConfigDaLauncher.PREPARAR_A_CADA_MS)
                try {
                    val l = com.antigravity.player.launcher.LauncherDoAparelho
                    if (l.escolhida(applicationContext) || l.ehPadrao(applicationContext)) {
                        com.antigravity.player.launcher.ConfigDaLauncher.atualizar(applicationContext)
                    }
                    com.antigravity.player.util.MarcaDoGestor.atualizar(applicationContext)
                    com.antigravity.player.util.FalhaDoApp.enviar(applicationContext) // F-207
                } catch (e: Exception) { Logger.w("LAUNCHER", "Preparo da launcher: ${e.message}") }
            }
        }
    }

    /** Mostra na tela que o aplicativo está atualizando (e que acabou de atualizar) para quem está olhando o aparelho. */
    private fun iniciarAvisoDeAtualizacao() {
        val prefs = getSharedPreferences("player_prefs", MODE_PRIVATE)
        val anterior = prefs.getInt("ultima_versao_executada", 0)
        val atual = com.antigravity.player.BuildConfig.VERSION_CODE
        if (com.antigravity.player.util.OtaStatus.versaoMudou(anterior, atual)) {
            com.antigravity.player.util.OtaStatus.definir(
                com.antigravity.player.util.OtaStatus.Estado.Atualizado(com.antigravity.player.BuildConfig.VERSION_NAME)
            )
        }
        if (anterior != atual) prefs.edit().putInt("ultima_versao_executada", atual).apply()
        lifecycleScope.launch {
            com.antigravity.player.util.OtaStatus.estado.collect { mostrarAvisoDeAtualizacao(it) }
        }
    }

    private fun mostrarAvisoDeAtualizacao(estado: com.antigravity.player.util.OtaStatus.Estado) {
        val banner = otaBanner ?: return
        banner.removeCallbacks(esconderAvisoDeAtualizacao)
        // F-194: a atualização é invisível para quem assiste; o aviso só aparece a pedido do painel
        val texto = if (com.antigravity.player.util.OtaPolicy.mostrarAvisoNaTela()) com.antigravity.player.util.OtaStatus.mensagem(estado) else null
        if (texto == null) {
            banner.visibility = View.GONE
            return
        }
        banner.text = texto
        banner.visibility = View.VISIBLE
        val ms = com.antigravity.player.util.OtaStatus.duracaoDoAvisoMs(estado)
        if (ms > 0L) banner.postDelayed(esconderAvisoDeAtualizacao, ms)
    }

    private fun startOTACycle() {
        // F-183: o ciclo (abertura + a cada 15 min) roda no processo (OtaCycle); aqui só garante que está de pé
        com.antigravity.player.util.OtaCycle.start(applicationContext, ServiceLocator.getCoroutineScope())
    }

    private fun takeProofOfPlayScreenshot(commandId: String? = null) {
        lifecycleScope.launch {
            // 1. [SILENCIADOR] Bloqueia o tráfego do Heartbeat Service enquanto o print sobe
            com.antigravity.player.util.ScreenshotCoordinator.isHeartbeatPaused = true

            // 2. Captura NA HORA (sem espera): UI + vídeo (PixelCopy no Android 8+; fallback próprio no 6/7).
            //    A imagem sai reduzida (lado maior <= 1280 px) e vive só em memória até o upload:
            //    NADA é gravado no aparelho.
            // 2b. Vigia: se a captura nunca devolver (janela destruida, PixelCopy travado), o heartbeat volta
            //     e o painel recebe "failed" em vez de ficar carregando / mostrar o aparelho offline.
            val captureSettled = java.util.concurrent.atomic.AtomicBoolean(false)
            val mainHandler = Handler(Looper.getMainLooper())
            val captureWatchdog = Runnable {
                if (captureSettled.compareAndSet(false, true)) {
                    com.antigravity.player.util.ScreenshotCoordinator.isHeartbeatPaused = false
                    Logger.e("SCREENSHOT", "Captura sem resposta em ${SCREENSHOT_CAPTURE_TIMEOUT_MS}ms; heartbeat liberado")
                    if (commandId != null) {
                        lifecycleScope.launch(Dispatchers.IO) {
                            ServiceLocator.getRemoteDataSource().acknowledgeCommand(commandId, "failed", "Captura sem resposta do player")
                        }
                    }
                }
            }
            mainHandler.postDelayed(captureWatchdog, SCREENSHOT_CAPTURE_TIMEOUT_MS)

            com.antigravity.media.util.ScreenCapture.capture(window, window.decorView, mainHandler) { bitmap, error ->
                mainHandler.removeCallbacks(captureWatchdog)
                if (!captureSettled.compareAndSet(false, true)) {
                    bitmap?.recycle() // o vigia ja respondeu "failed"
                    return@capture
                }
                if (bitmap != null) {
                    uploadScreenshotBitmap(bitmap, commandId)
                } else {
                    com.antigravity.player.util.ScreenshotCoordinator.isHeartbeatPaused = false
                    Logger.e("SCREENSHOT", "Captura falhou: $error")
                    if (commandId != null) {
                        lifecycleScope.launch(Dispatchers.IO) {
                            ServiceLocator.getRemoteDataSource().acknowledgeCommand(commandId, "failed", error ?: "Falha na captura")
                        }
                    }
                }
            }
        }
    }

    private fun uploadScreenshotBitmap(bitmap: Bitmap, commandId: String?) {
        lifecycleScope.launch(Dispatchers.IO) {
            try {
                val stream = java.io.ByteArrayOutputStream()
                bitmap.compress(Bitmap.CompressFormat.JPEG, 70, stream)
                bitmap.recycle() // libera a memória do print assim que foi comprimido
                val byteArray = stream.toByteArray()

                val screenId = getSharedPreferences("player_prefs", MODE_PRIVATE).getString("saved_screen_id", "UNKNOWN") ?: "UNKNOWN"
                // Um único print por tela no painel: o upload SOBRESCREVE screenshots/<tela>.jpg (upsert),
                // então o anterior deixa de existir. Sem comando = print automático (checagem de mídia).
                ServiceLocator.getRemoteDataSource().uploadScreenshot(screenId, byteArray, if (commandId == null) "heartbeat" else "manual")
                
                if (commandId != null) {
                    ServiceLocator.getRemoteDataSource().acknowledgeCommand(
                        commandId,
                        "executed",
                        null,
                        mapOf("url" to "screenshots/$screenId.jpg")
                    )
                }
                Logger.i("SCREENSHOT", "Screenshot manual salvo e ACK enviado com sucesso.")
            } catch (e: Exception) {
                Logger.e("SCREENSHOT", "Upload failed: ${e.message}")
                if (commandId != null) {
                    ServiceLocator.getRemoteDataSource().acknowledgeCommand(
                        commandId,
                        "failed",
                        "Falha no upload do screenshot para o servidor: ${e.message}"
                    )
                }
            } finally {
                if (!bitmap.isRecycled) bitmap.recycle()
                // [LIBERAÇÃO] Devolve o controle ao Heartbeat
                com.antigravity.player.util.ScreenshotCoordinator.isHeartbeatPaused = false
            }
        }
    }

    // ========================================================================
    // [MICRO-GATE P0.1] KIOSK TOUCH & KEY ISOLATION
    // Ordinary touchscreen taps (single, double, triple, repeated) during PLAYING
    // are 100% ignored. Maintenance mode cannot be triggered by touch or keys.
    // ========================================================================

    override fun dispatchTouchEvent(event: android.view.MotionEvent?): Boolean {
        // [MICRO-GATE P0.1] Touch events during playing are passed normally to view hierarchy
        // and NEVER trigger maintenance mode or count towards maintenance escape.
        return super.dispatchTouchEvent(event)
    }

    /**
     * [MICRO-GATE P0.1] ENTRADA EM MODO MANUTENÇÃO (EXCLUSIVAMENTE AUTENTICADA)
     * Somente acionada por comando remoto autenticado ou mecanismo administrativo explícito.
     * Totalmente silenciosa: sem Toast de entrada.
     */
    private fun enableSystemNavigation(source: String = "authenticated_command") {
        Logger.i("KIOSK", "Ativando Modo Manutenção (origem: $source).")
        if (!isKioskEnforced) {
            // Se já estiver liberado, zera o timer e reinicia a janela de 3 min
            maintenanceJob?.cancel()
        } else {
            // 1. Pausa a blindagem (Kiosk Lock no onWindowFocusChanged)
            isKioskEnforced = false
            Logger.w("ESCAPE_PROTOCOL", "Modo Manutenção ativado ($source). System UI liberada.")

            // [SIGNAGE NOTIFICATION SHIELD] Sai do modo dedicado: restaura notificacoes
            DeviceControl.restoreInterruptionFilter(this, previousInterruptionFilter)

            // 2. Libera as barras de navegação (Home / Back Buttons) visíveis de forma silenciosa
            runOnUiThread {
                releaseSystemBars()
            }

            // [MAINTENANCE P0] Persiste a janela, sincroniza o SelfHealingService
            // (para de brigar pelo foco durante a manutencao), congela o watchdog
            // de playback e agenda recuperacao via AlarmManager (sobrevive a morte
            // da Activity/processo).
            val prefs = getSharedPreferences("player_prefs", MODE_PRIVATE)
            val testTimeout = prefs.getLong("test_maintenance_timeout_ms", 0L)
            val timeoutMs = if (testTimeout > 0L) testTimeout else MAINTENANCE_TIMEOUT_MS
            val until = System.currentTimeMillis() + timeoutMs
            prefs.edit().putLong(PREF_MAINTENANCE_UNTIL, until).apply()
            notifySelfHealing(true)
            cancelPlaybackWatchdogAlarm()
            scheduleMaintenanceRecoveryAlarm(until)

            // [SIGNAGE NOTIFICATION SHIELD] Se o operador ainda nao concedeu o
            // acesso de "Nao Perturbe", oferece UMA vez durante manutencao
            // (momento interativo; sem prompts intrusivos durante playback).
            if (!DeviceControl.isNotificationPolicyAccessGranted(this) && !dndAccessRequestedOnce) {
                dndAccessRequestedOnce = true
                getSharedPreferences("player_prefs", MODE_PRIVATE).edit().putBoolean("dnd_access_requested", true).apply()
                try {
                    DeviceControl.requestNotificationPolicyAccess(this)
                } catch (e: Exception) {}
            }
        }

        // 3. Timer da sessão de manutenção: 3 MINUTOS obrigatórios para retorno ao Kiosk.
        // A restauracao real acontece em restoreFromMaintenance(), que tambem e
        // acionada pelo AlarmManager se a Activity/processo morrer no intervalo.
        val prefs = getSharedPreferences("player_prefs", MODE_PRIVATE)
        val testTimeout = prefs.getLong("test_maintenance_timeout_ms", 0L)
        val timeoutMs = if (testTimeout > 0L) testTimeout else MAINTENANCE_TIMEOUT_MS
        maintenanceJob = lifecycleScope.launch {
            delay(timeoutMs)
            restoreFromMaintenance(force = true)
        }
    }

    /**
     * [MICRO-GATE P0.1] RETORNO SILENCIOSO E SEGURO DO CONTROLE AO KIOSK
     * Retorno obrigatório do controle após a janela de manutenção de 3 min.
     * Idempotente: valida o deadline persistido antes de agir.
     * 100% SILENCIOSO: NENHUM Toast, Snackbar ou Overlay emitido ao retornar ao Kiosk.
     */
    private fun restoreFromMaintenance(force: Boolean = false) {
        val prefs = getSharedPreferences("player_prefs", MODE_PRIVATE)
        val until = prefs.getLong(PREF_MAINTENANCE_UNTIL, 0L)
        val now = System.currentTimeMillis()
        if (!force) {
            if (until <= 0L) return
            if (now < until - 2000L) {
                // Janela ainda vigente (ex.: onCreate renasceu no meio): so garante o alarme
                scheduleMaintenanceRecoveryAlarm(until)
                return
            }
        }

        prefs.edit().remove(PREF_MAINTENANCE_UNTIL).remove(PREF_EXIT_COUNT).putLong(PREF_LAST_EXIT_AT, 0L).apply()
        cancelMaintenanceRecoveryAlarm()
        notifySelfHealing(false)
        Logger.i("ESCAPE_PROTOCOL", "Modo Kiosk Total restabelecido silenciosamente via Timer de Segurança.")
        if (isFinishing || isDestroyed) return

        runOnUiThread {
            // [MICRO-GATE P0.1] RETORNO SILENCIOSO: NENHUM Toast emitido
            isKioskEnforced = true
            maintenanceCounter = 0
            lastInputTime = 0L
            setFullscreenMode() // Esconde a barra e reativa Swipe Mode

            // [SIGNAGE NOTIFICATION SHIELD] Volta ao modo dedicado: bloqueia heads-up
            if (DeviceControl.isNotificationPolicyAccessGranted(this@MainActivity)) {
                if (DeviceControl.suppressHeadsUpNotifications(this@MainActivity)) {
                    Logger.i("KIOSK", "Heads-up notifications suprimidas (retorno ao modo signage).")
                }
            }

            // Força um foco instantâneo caso tenha minimizado
            val am = getSystemService(Context.ACTIVITY_SERVICE) as android.app.ActivityManager
            try {
                am.moveTaskToFront(taskId, android.app.ActivityManager.MOVE_TASK_WITH_HOME)
            } catch (ignore: Exception) {}

            // Reativa o Dead Man's Switch ate o proximo ciclo do loop reagendar
            startWatchdog(MAINTENANCE_TIMEOUT_MS)
        }
    }

    /**
     * Avalia o estado da janela de manutencao persistida.
     * Chamado em onNewIntent/onResume (e no onCreate quando aplicavel).
     */
    private fun evaluateMaintenanceState(force: Boolean = false) {
        val until = getSharedPreferences("player_prefs", MODE_PRIVATE).getLong(PREF_MAINTENANCE_UNTIL, 0L)
        if (force || until > 0L) {
            restoreFromMaintenance(force = force)
        }
    }

    /**
     * [EXIT COUNTER P0] Conta SOMENTE saídas reais para auditoria interna.
     * [MICRO-GATE P0.1] Perdas de foco NUNCA acionam modo manutenção automaticamente.
     * O SelfHealingService e o Handler de foco recuperam o Kiosk silenciosamente.
     */
    private fun registerValidExit() {
        if (!isKioskEnforced) return
        if (com.antigravity.player.launcher.LauncherDoAparelho.UsoLivre.ativo(this)) return // F-200: saída liberada
        if (!isBootstrapComplete) {
            Logger.d("ESCAPE_PROTOCOL", "registerValidExit() ignorado: bootstrap ainda em progresso.")
            return
        }
        if (!::playerRenderer1.isInitialized) return // boot/interno
        val now = System.currentTimeMillis()
        if (now < DeviceControl.suppressExitCountUntilMs) return // config interna (ex.: instalador OTA)

        val prefs = getSharedPreferences("player_prefs", MODE_PRIVATE)
        val lastAt = prefs.getLong(PREF_LAST_EXIT_AT, 0L)
        if (now - lastAt < EXIT_DEBOUNCE_MS) {
            Logger.d("ESCAPE_PROTOCOL", "Saida ignorada por debounce (${now - lastAt}ms).")
            return
        }
        val count = if (lastAt == 0L || now - lastAt > EXIT_COUNT_RESET_MS) 1 else prefs.getInt(PREF_EXIT_COUNT, 0) + 1
        prefs.edit().putInt(PREF_EXIT_COUNT, count).putLong(PREF_LAST_EXIT_AT, now).apply()
        Logger.w("ESCAPE_PROTOCOL", "Saída válida registrada ($count). Kiosk enforce ativo.")
    }

    /** Barras do sistema visiveis durante manutencao (usada na entrada e no boot renascido). */
    private fun releaseSystemBars() {
        try {
            val c = WindowCompat.getInsetsController(window, window.decorView)
            c.show(WindowInsetsCompat.Type.systemBars())
            c.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_DEFAULT
        } catch (e: Exception) {}
    }

    /** Sincroniza a blindagem do SelfHealingService com o estado da manutencao (contrato existente). */
    private fun notifySelfHealing(active: Boolean) {
        try {
            val i = Intent(this, com.antigravity.player.service.SelfHealingService::class.java).apply {
                action = ACTION_MAINTENANCE_MODE
                putExtra("is_active", active)
            }
            sendBroadcast(i)
            startService(i)
        } catch (e: Exception) {
            Logger.w("ESCAPE_PROTOCOL", "Falha ao notificar SelfHealing: ${e.message}")
        }
    }

    /**
     * Backup confiavel da recuperacao de 3 min via AlarmManager (mecanismo ja
     * usado por startWatchdog). Sobrevive a morte da Activity/processo: entrega
     * via onNewIntent (singleInstance) ou onCreate.
     */
    private fun scheduleMaintenanceRecoveryAlarm(atMs: Long) {
        try {
            val intent = Intent(this, MainActivity::class.java).apply {
                putExtra(EXTRA_RESTORE_MAINTENANCE, true)
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
            }
            val pi = PendingIntent.getActivity(
                this, REQUEST_CODE_MAINTENANCE_RECOVERY, intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            val am = getSystemService(Context.ALARM_SERVICE) as AlarmManager
            val exactAllowed = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || am.canScheduleExactAlarms()
            if (exactAllowed) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, atMs, pi)
            } else {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, atMs, pi)
            }
            Logger.i("ESCAPE_PROTOCOL", "Alarme de recuperação agendado (deadline=$atMs exact=$exactAllowed).")
        } catch (e: Exception) {
            Logger.e("ESCAPE_PROTOCOL", "Falha ao agendar recuperação: ${e.message}")
        }
    }

    private fun cancelMaintenanceRecoveryAlarm() {
        try {
            val intent = Intent(this, MainActivity::class.java).apply { putExtra(EXTRA_RESTORE_MAINTENANCE, true) }
            val pi = PendingIntent.getActivity(
                this, REQUEST_CODE_MAINTENANCE_RECOVERY, intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            (getSystemService(Context.ALARM_SERVICE) as AlarmManager).cancel(pi)
        } catch (e: Exception) {}
    }

    fun exportarRelatorio() {
        viewModel.gerarRelatorioCSV { conteudoCsv ->
            val nomeArquivo = "Relatorio_SobreMidia_${System.currentTimeMillis()}.csv"
            
            try {
                // Criar o arquivo temporário para compartilhamento no cache
                val file = File(cacheDir, nomeArquivo)
                file.writeText(conteudoCsv)

                val uri = FileProvider.getUriForFile(this, "${applicationContext.packageName}.fileprovider", file)

                val intent = Intent(Intent.ACTION_SEND).apply {
                    type = "text/csv"
                    putExtra(Intent.EXTRA_STREAM, uri)
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                }
                
                startActivity(Intent.createChooser(intent, "Exportar Logs de Auditoria"))
            } catch (e: Exception) {
                Logger.e("EXPORT", "Falha ao exportar CSV: ${e.message}")
            }
        }
    }
    /**
     * [AUTO-RESTART WATCHDOG]
     * Configura um "Homem-Morto" (Dead Man's Switch) no Sistema Operacional.
     * Se o ExoPlayer travar a Main Thread ou a TV Box matar o app por falta de RAM,
     * este alarme do Android recriará a MainActivity daqui a exatos 60 segundos,
     * garantindo o Playback Eterno e a Recuperação Desassistida (Zero-Touch).
     */
    private fun startWatchdog(timeoutMs: Long = 60000L) {
        // [MAINTENANCE P0] Nao ressuscitar o Player no meio da janela de manutencao.
        // O loop de playback reagenda este alarme naturalmente apos o retorno.
        if (!isKioskEnforced) return
        val intent = Intent(this, MainActivity::class.java)
        val pendingIntent = PendingIntent.getActivity(
            this, 0, intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val alarmManager = getSystemService(Context.ALARM_SERVICE) as AlarmManager
        
        // Se o loop de mídia não rodar a tempo de cancelar e remarcar esse alarme (ex: engasgou total),
        // o Android acorda e invoca essa PendingIntent, ressuscitando o Player.
        alarmManager.set(
            AlarmManager.RTC_WAKEUP,
            System.currentTimeMillis() + timeoutMs, 
            pendingIntent
        )
    }

    /**
     * [MAINTENANCE P0] Cancela o alarme do Dead Man's Switch (mesmo requestCode 0
     * usado por startWatchdog) para que ele nao puxe o Player para frente durante
     * a janela de manutencao.
     */
    private fun cancelPlaybackWatchdogAlarm() {
        try {
            val intent = Intent(this, MainActivity::class.java)
            val pendingIntent = PendingIntent.getActivity(
                this, 0, intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            (getSystemService(Context.ALARM_SERVICE) as AlarmManager).cancel(pendingIntent)
        } catch (e: Exception) {}
    }
}

/**
 * [P0.4.8R-F01] Superfície aplicada por MainActivity.onNewIntent() na re-entrada com saved_screen_id.
 * onNewIntent também é disparado com mídia válida em reprodução (tecla HOME, watchdog AlarmManager,
 * relaunch do UserApplication, retorno de manutenção). Retorna null quando nenhuma superfície deve ser
 * aplicada: nesse caso não há efeito visual.
 */
internal fun resolveReentrySurface(
    runtimeState: PlayerRuntimeState,
    rendererScreenId: String?,
    savedScreenId: String
): SurfaceState? {
    val isSameScreenPlaying = rendererScreenId == savedScreenId &&
        com.antigravity.core.domain.state.projection.SurfaceProjectionEngine.project(runtimeState) == SurfaceState.MEDIA_ONLY
    return if (isSameScreenPlaying) null else SurfaceState.SYNC_GUARD
}
