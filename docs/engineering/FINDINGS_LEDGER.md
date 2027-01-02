# FINDINGS LEDGER — Micro-Gate 0 (2026-09-23)

> Achados da auditoria read-only. **Nada foi corrigido.** Cada item exige o seu próprio Micro-Gate (AGENTS.md §3).
> Confiança: CONFIRMED · PARTIALLY_CONFIRMED · UNCONFIRMED · CONTRADICTED · UNKNOWN.
> Evidência: STATIC_CODE, salvo quando indicado. Este ledger não substitui `MASTER_ISSUE_LEDGER.md` nem `.agents/memory/master_ledger.md`; ver a questão aberta Q-05 no relatório.

| ID | Sev | Status |
|---|---|---|
| F-01 | CRITICAL | OPEN |
| F-02 | HIGH | OPEN |
| F-03 | HIGH | OPEN |
| F-04 | MEDIUM | OPEN |
| F-05 | MEDIUM | OPEN |
| F-06 | MEDIUM | OPEN |
| F-07 | LOW | OPEN |
| F-08 | MEDIUM | OPEN |
| F-09 | MEDIUM | OPEN |
| F-10 | MEDIUM | OPEN |
| F-11 | LOW | OPEN |
| F-12 | INFO | OPEN |
| F-13 | LOW | OPEN |
| F-14 | MEDIUM | OPEN |
| F-15 | LOW | OPEN (limitação conhecida) |
| F-16 | LOW | OPEN |
| F-17 | LOW | OPEN |
| F-18 | HIGH | FIXED (runtime emulador; hardware pendente) |
| F-19 | MEDIUM | OPEN |
| F-20 | HIGH | FIXED (unit; runtime/hardware pendente) |

---

### F-01 — Webhook PIX insere pagamento sem autenticação
- **Severity:** CRITICAL
- **Location:** `supabase/functions/inter-pix-engine/index.ts:414-550` (bloco `isPixWebhook`)
- **Observed reality:**
  - O branch de webhook é acionado por `action==='webhook'` **ou** por qualquer body que contenha `pix`, `txid` ou `endToEndId`.
  - Não há nenhuma verificação de token, HMAC, mTLS ou IP. Diferente do `inter-billing-engine`, **não existe checagem de `INTER_WEBHOOK_TOKEN`**.
  - O branch não consulta a API do Inter para confirmar a transação.
  - Com service role, ele insere em `pagamentos` usando o `valor` do payload, ou `cobranca.valor` quando o payload não traz o valor.
  - O trigger `trg_concilia_pagamento` então marca a cobrança como `PAGA`, e `trg_fn_regras_financeiras_operacionais` libera a operação.
- **Expected behavior:** "PAGA somente após confirmação real do pagamento". O webhook precisa autenticar o remetente ou confirmar a transação no Inter (GET `/pix/v2/cob/{txid}`) antes de inserir o pagamento.
- **Evidence:** as linhas 417 (condição), 505 (`pagamentos.insert`) e 35 do bloco (fallback `finalValor = cobranca.valor`), além de `20261230_anunciante_status_canonico_automacao_pagamento.sql:7-71`.
- **Impact:** quem souber um `txid` válido (ou o fizer por tentativa) e conseguir alcançar a função consegue baixar uma cobrança sem pagamento real, o que também desbloqueia telas suspensas (`SCREEN_SUSPENDED`).
- **Confidence:** PARTIALLY_CONFIRMED. A lógica está CONFIRMED no código. Já a alcançabilidade depende do flag `verify_jwt` usado no deploy, que é UNKNOWN: com `verify_jwt=true`, a anon key pública já basta; com `false`, a função fica totalmente aberta. Como o Inter não envia JWT, um webhook funcional em produção implica `false`.
- **Next investigation:** confirmar os flags de deploy (`supabase functions list`); conferir se o Inter está configurado com mTLS ou token; rever `pagamentos` com `metodo` PIX sem `inter_pix_status` remoto correspondente.

### F-02 — `contract-signature-flow` confia no body e ignora o token seguro
- **Severity:** HIGH
- **Location:** `supabase/functions/contract-signature-flow/index.ts:168, 425-585`
- **Observed reality:**
  - A função usa service role e lê `usuarioId`/`clienteId` do body.
  - Não chama `auth.getUser()`.
  - A action `sign` exige só `envelopeId` + `usuarioId` e **não valida** o `secure_token` gerado em `create`.
  - A action `download` exige só `envelopeId`.
  - O front não invoca essa função: usa a RPC `fn_assinar_contrato`.
- **Expected behavior:** a assinatura deve ficar ligada à identidade autenticada ou ao token entregue ao signatário.
- **Evidence:** a busca por consumidores em `src/` retorna vazio; `SignatureRequest` é desestruturado do `req.json()`.
- **Impact:** se a função estiver implantada, quem tiver um `envelopeId` consegue assinar ou baixar o contrato em nome de terceiros. Há também duplicação de fluxo de assinatura (ver F-10).
- **Confidence:** CONFIRMED no código; o deploy está UNKNOWN.
- **Next investigation:** verificar se a função está implantada; se estiver órfã, propor a remoção dela em um Micro-Gate próprio.

### F-03 — RPCs de frota chamadas pelo Android não existem nas migrations ativas
- **Severity:** HIGH
- **Location:** `native-android-player/app/.../util/DeviceFleetManager.kt:343, 397, 420`
- **Observed reality:** o player chama `fn_device_register_extended`, `fn_device_heartbeat_v2` e `fn_device_telemetry_batch`. Essas funções só estão definidas em `supabase/migrations_archive/20260825_device_fleet.sql` e não aparecem em `types.ts`.
- **Expected behavior:** todo contrato consumido pelo player deve estar em `supabase/migrations/` (AGENTS.md §13).
- **Impact:** se o banco vivo não tiver essas funções, heartbeat v2 e telemetria da frota falham em silêncio (o erro é capturado e logado). Um reset ou recriação do ambiente a partir de `migrations/` quebra esse consumidor.
- **Confidence:** PARTIALLY_CONFIRMED. A ausência no repositório está CONFIRMED; a presença no banco vivo é UNKNOWN.
- **Next investigation:** consultar `pg_proc` em produção (só leitura) e o logcat de um device canary.

### F-04 — Fallback proibido `role?.name` para perfil
- **Severity:** MEDIUM
- **Location:** `src/modules/crm/pages/ContratosListPage.tsx:321`; `src/core/identity/IdentityService.ts:83-85`
- **Observed reality:** `isAdmin` aceita `usuario?.role?.name === 'ADMIN'` como alternativa a `perfil?.nome`. O `IdentityService` deriva a visibilidade a partir de `role?.name`.
- **Expected behavior:** AGENTS.md §7 exige a fonte única `perfil?.nome || (is_owner ? 'OWNER' : null)`.
- **Impact:** pode haver promoção de UI (ações de admin em contratos) quando `role` e `perfil` divergirem. O RLS continua sendo a barreira final.
- **Confidence:** CONFIRMED (STATIC_CODE).

### F-05 — Room com `fallbackToDestructiveMigration` + `exportSchema=false`
- **Severity:** MEDIUM
- **Location:** `native-android-player/cache-manager/.../db/PlayerDatabase.kt:22, 81-82`
- **Observed reality:** a versão é 11 e só há as migrações 7→8→9→10→11. Qualquer gap de migração ou versão menor que 7 apaga o banco local, o que inclui a playlist em cache. Sem o schema exportado, não dá para testar as migrações.
- **Impact:** perda do cache offline em um OTA que pule versões, o que conflita com a regra de "atualização atômica de playlist" (AGENTS.md §14.2).
- **Confidence:** CONFIRMED no código; o impacto em campo depende das versões instaladas (UNKNOWN).

### F-06 — Webhook de boleto não gera `pagamentos`
- **Severity:** MEDIUM
- **Location:** `supabase/functions/inter-billing-engine/index.ts:186-298`
- **Observed reality:** o evento é deduplicado em `inter_webhook_events` e a função só faz `contas_receber.inter_status = situacao`. Nenhum trigger lendo `inter_status` foi encontrado nas migrations; a única outra referência a ele fica em `fn_excluir_contrato_atomo`.
- **Impact:** um boleto pago pode não virar `PAGA` de forma automática.
- **Confidence:** UNCONFIRMED. Pode haver conciliação em `billing-worker` ou em um processo manual.
- **Next investigation:** ler `billing-worker/index.ts` inteiro e conferir, em produção, se há `contas_receber` com `inter_status='RECEBIDO'` e `status<>'PAGA'`.

### F-07 — Edge functions sem consumidor no repositório
- **Severity:** LOW
- **Observed reality:** 10 das 27 funções não são invocadas por `src/`: `contract-signature-flow`, `generate-contract-pdf`, `billing-worker`, `check-offline-screens`, `communication-core`, `fetch-rss`, `maintenance`, `payment-webhook`, `public-billing-og` e `upload-audit-log`. Algumas são chamadas por cron, webhook ou pelo Android; isso não foi verificado.
- **Additional reality:** `deploy-functions.yml` só implanta `inter-billing-engine`.
- **Confidence:** PARTIALLY_CONFIRMED.

### F-08 — Tabelas sem `ENABLE ROW LEVEL SECURITY` nas migrations
- **Severity:** MEDIUM
- **Observed reality:** 11 tabelas estão nessa situação: `assinaturas_digitais`, `feature_flags`, `feature_flags_empresa`, `historico_financeiro`, `pedidos_insercao_versoes`, `perfis`, `planos`, `roles_permissoes`, `sequencias_numeracao`, `storage_migration_map` e `visita_checkins`.
- **Evidence gap:** `remote_schema.sql` tem 0 bytes.
- **Impact:** se o RLS também estiver desligado no banco vivo, `authenticated` e `anon` poderiam ler e escrever essas tabelas via PostgREST, dependendo dos GRANTs.
- **Confidence:** PARTIALLY_CONFIRMED. A análise foi textual e não detecta habilitação feita por bloco `DO`.
- **Next investigation:** `select relname, relrowsecurity from pg_class …` em produção (só leitura).

### F-09 — `types.ts` desatualizado em relação ao schema
- **Severity:** MEDIUM
- **Observed reality:** o último commit de `src/integrations/supabase/types.ts` é de 2026-08-29. Faltam 34 tabelas criadas depois (lista em ENGINEERING_BASELINE §6) e as RPCs de frota. Há 36 arquivos com `as any` fora dos testes.
- **Impact:** o `tsc --noEmit` passa sem validar o contrato real, então a paridade entre UI e banco não é verificada em tempo de build.
- **Confidence:** CONFIRMED.

### F-10 — Múltiplas fontes de verdade (duplicação de modelo)
- **Severity:** MEDIUM
- **Observed reality (tabelas coexistentes no mesmo domínio):**
  - Mídia: `media`, `medias`, `midias`, `biblioteca_midias`.
  - Tela: `screens`, `telas`, `players`, `operacao_players`, `equipamentos`, `devices`.
  - Playlist: `playlists`/`playlist_items` e `playlists_cliente`/`cliente_playlist_itens`.
  - Cobrança: `contas_receber`, `cobrancas`, `pix_cobrancas`, `boletos`, `parcelas`.
  - Eventos de webhook: `inter_webhook_events`, `inter_pix_webhook_events`, `webhook_pagamentos`.
  - RBAC: `roles`, `user_roles`, `role_permissions`, `roles_permissoes`, `permissions`, `permissoes_usuarios`, `perfis`.
  - Usuário: `usuarios`, `profiles`.
  - Assinatura: `assinaturas`, `assinaturas_digitais`.
  - Feature flags: `feature_flags`, `feature_flags_empresa`.
  - Assinatura de contrato: 2 fluxos (RPC × edge function).
- **Confidence:** CONFIRMED que as tabelas existem; qual delas é canônica em cada domínio está PARTIALLY_CONFIRMED (ENGINEERING_BASELINE §14).

### F-11 — Código duplicado e órfão no player Android
- **Severity:** LOW
- **Observed reality:**
  - `sync-network/.../repository/PlayerRepositoryImpl.kt` não tem nenhum consumidor; o `ServiceLocator` usa o de `app/data`.
  - Há três abstrações de cache, dois `MaintenanceWorker` e quatro emissores de heartbeat (`device_health` recebe upsert de dois lugares).
- **Impact:** confusão ao fazer correções, com risco de corrigir a cópia morta.
- **Confidence:** CONFIRMED (por grep de referências).

### F-12 — Pipeline Retail Media / ERP inexistente
- **Severity:** INFO
- **Observed reality:** não existe Product Master, Price Sync, Offer Engine nem integração com ERP. `produtos`, `produto_precos`, `ofertas` e `encartes` são CRUD usados por um único service cada. As telas de "IA"/"BI" (`AIDashboard`, `ai_predicoes`) não chamam nenhum provedor de LLM.
- **Confidence:** CONFIRMED (ausência em STATIC_CODE).

### F-13 — Variável `VITE_R2_SECRET_KEY` ainda documentada
- **Severity:** LOW
- **Location:** `.env.example:7-8`; `.env` local define o valor.
- **Observed reality:** nenhum código lê essa variável hoje, então ela não é embutida no bundle. Mas o prefixo `VITE_` torna trivial reintroduzir o vazamento.
- **Confidence:** CONFIRMED.

### F-14 — Arquivos de credenciais não ignorados pelo git
- **Severity:** MEDIUM
- **Observed reality:** `CREDENCIAIS_FINAIS.md`, `CREDENCIAIS_RELATORIO.md` e `_restore_creds.ps1` estão não rastreados e **fora** do `.gitignore`. Um `git add -A` (proibido pela governança, mas possível) os incluiria. O conteúdo deles não foi lido.
- **Confidence:** CONFIRMED (`git check-ignore`).

### F-15 — Semântica de `dirty_shutdown`
- **Severity:** LOW (limitação de telemetria)
- **Location:** `app/.../data/PlayerRepositoryImpl.kt:681-694`
- **Observed reality:** a flag é marcada `true` a cada início e nunca é resetada. O comentário afirma que a MainActivity limpa a flag no `onStop`, mas isso é **falso**. O resultado é que todo boot, exceto o primeiro, reporta `REBOOT_BY_POWER_LOSS`.
- **Decision:** **não corrigir** com `onStop`/`onDestroy`, conforme a instrução do proprietário. Classificação: limitação semântica conhecida, acrescida de comentário enganoso.
- **Confidence:** CONFIRMED.

### F-16 — APK local ≠ HEAD
- **Severity:** LOW
- **Observed reality:** `app/build/outputs/apk/debug/app-debug.apk` foi gerado em 2026-09-23 09:39, com 28 arquivos do player modificados e não commitados. Não serve como evidência de HEAD nem de produção.
- **Confidence:** CONFIRMED.

### F-17 — Numeração de migrations e drift documental
- **Severity:** LOW
- **Observed reality:**
  - Os prefixos das migrations não são datas: `20261039_*` é inválido e `2026-10..12` está no futuro. Três esquemas de numeração convivem.
  - `README.md` e `package.json#name` ainda são do template Lovable.
  - O CI usa Node 22 e a Vercel usa Node 24.x.
  - `MASTER_ISSUE_LEDGER.md` tem contagens inconsistentes.
- **Confidence:** CONFIRMED.

---

## Acréscimos da reconciliação do handoff (2026-09-23, Micro-Gate 0 v2)

### F-18 — Adoção de playlist no Room sem transação real
- **Severity:** HIGH
- **Location:** `native-android-player/cache-manager/src/main/java/com/antigravity/cache/dao/PlayerDao.kt:14-24`; código gerado em `cache-manager/build/generated/ksp/debug/java/com/antigravity/cache/dao/PlayerDao_Impl.java:526-528`
- **Observed:**
  - `insertPlaylistWithItems` é um método *default* de interface, anotado com `@Transaction` **e** com `@Insert`.
  - O corpo faz `deleteAllPlaylists()`, `deleteAllMediaItems()`, `insertPlaylist()` e `insertItems()`.
  - A implementação gerada pelo Room 2.6.1/KSP apenas chama `PlayerDao.DefaultImpls.insertPlaylistWithItems(...)`, **sem `withTransaction`**, e o arquivo gerado não contém nenhum `withTransaction`.
- **Expected:** a troca da playlist deve ser atômica (AGENTS.md §14.2; handoff §23; finding histórico "P0.4.8R-F02", citado como CLOSED no relatório colado).
- **Root cause (hipótese):** a combinação de `@Insert` com um método que tem corpo faz o processador não gerar o wrapper transacional. Isso ainda **não foi confirmado com um teste Room real** (instrumentado ou Robolectric).
- **Evidence:** STATIC_CODE do artefato gerado a partir do worktree atual (`PlayerDao.kt` não tem modificações em relação ao HEAD). O teste JVM `BackgroundSyncAtomicAdoptionTest` usa `MockRoomDatabase` e **não cobre** o DAO real.
- **Impact:** um crash, kill ou queda de energia entre o delete e o insert deixa o Room vazio, e no próximo boot offline não há playlist local. Um sync concorrente pode ler um estado intermediário.
- **Confidence:** PARTIALLY_CONFIRMED (confirmado no código gerado; falta prova em runtime).
- **Recommendation:** criar um Micro-Gate de player com um teste Room in-memory (Robolectric) que injete falha entre o delete e o insert, **antes** de qualquer correção.

### F-19 — Findings históricos citados no handoff não existem no repositório
- **Severity:** MEDIUM (governança/rastreabilidade)
- **Observed:**
  - Nenhum arquivo do repositório (`.md`, `.json`, `.jsonl`, `.kt`, `.mjs`, `.txt`) contém `P0.3-001`, `P0.4.6R`, `P0.4.8R`, `C3.2`, `P0.5` ou "READY FOR HARDWARE". Os 5654 JSONs de `.agents/memory/executions` também não têm nada sobre C3.
  - `P0.4.8` só aparece como comentário em `MainActivity.kt` e em `CanonicalSurfaceConsumerUnificationTest.kt`.
  - `.agents/memory/master_ledger.md` diz "zero pendências" e não registra nenhum desses IDs.
- **Impact:** os status informados no relatório colado (CLOSED, ARCHITECTURAL_LIMITATION) **não são verificáveis** no repositório. Pela regra do handoff §49 ("consulte o ledger real"), eles ficam como UNCONFIRMED.
- **Recommendation:** se existir um ledger do Antigravity fora do repositório, importá-lo para `.agents/memory/master_ledger.md`, com autorização.

---

## Forensic Repair — Android Player (2026-09-24)

### F-20 (= P0.4.8R-F01 atual) — `onNewIntent` forçava SYNC_GUARD sobre mídia em reprodução
- **Severity:** HIGH
- **Location:** `native-android-player/app/src/main/java/com/antigravity/player/MainActivity.kt`, em `onNewIntent`. O bloco de re-entrada RC2 faz parte do trabalho **não commitado** da v5.2.3.
- **Actual (antes da correção):**
  - `applySurface(SurfaceState.SYNC_GUARD, …)` era chamado de forma incondicional sempre que existia `saved_screen_id`. Esse era o único bypass da projeção canônica que restava.
  - Com a `MainActivity` viva (`singleInstance`, filtro HOME), `onNewIntent` também é disparado por: tecla HOME, watchdog `AlarmManager` (`startWatchdog`), relaunch do `UserApplication` e retorno de manutenção do `SelfHealingService`.
  - Resultado: overlay "Sincronizando mídias..." e os dois `PlayerView` invisíveis por cima do playback válido. `startPlaybackLoop()` retorna cedo (o loop já está ativo), então só o watchdog de 25 s do `SyncGuard` ou o próximo swap desfazem o estado.
- **Root cause:** a decisão de superfície na re-entrada não consultava o `PlayerRuntimeState`.
- **Proof before:** `OnNewIntentReentrySurfaceTest.f01_playingSameScreen_onNewIntent_appliesNoSurface`, falhando com `expected null, but was:<SYNC_GUARD>` (UNIT, função de produção + `SurfaceProjectionEngine` real).
- **Fix:** função `resolveReentrySurface()` em `MainActivity.kt` (+20/−1 linhas). Quando a mesma tela já projeta `MEDIA_ONLY`, nenhuma superfície é aplicada. Nos demais casos (idle, renderer não inicializado, tela diferente), o `SYNC_GUARD` do RC2 é mantido.
  - Não se usa `showMediaOnlySurface()` nesse ponto porque ela força `playerView1` VISIBLE, o que é arriscado com o A/B renderer quando o ativo é o `playerView2`.
- **Proof after:** 4/4 testes passando; regressão JVM 101/101.
- **Pendente:** RUNTIME (tecla HOME ou watchdog em device) e HARDWARE.

### F-18 — fechamento
- **Proof before (RUNTIME, emulador Pixel_API28 / Android 9):** `PlaylistAdoptionAtomicityTest.f18_failureDuringAdoption_keepsPreviousPlaylistIntact` falhou com `expected:<[A]> but was:<[B]>`: a playlist anterior foi apagada e a nova ficou gravada parcialmente.
- **Root cause (confirmada):** `@Insert` junto com `@Transaction` no mesmo método com corpo fazia o Room gerar só a delegação para `DefaultImpls`, sem `withTransaction`.
- **Fix:** remoção da anotação `@Insert` desse método (`PlayerDao.kt`). O Room passou a gerar `RoomDatabaseKt.withTransaction(__db, … DefaultImpls.insertPlaylistWithItems …)`. Foram adicionadas também duas dependências `androidTestImplementation` no `cache-manager`, apenas para teste.
- **Proof after:** 2/2 testes no emulador; regressão JVM 101/101; `assembleRelease` OK.
- **Pendente:** HARDWARE (durabilidade física após power loss).

---

## Fluxo do cliente + painel (2026-09-24) — v5.2.5

> Correções de afirmações minhas anteriores: (1) eu havia dito que não existia sync periódico de reserva; **existe**: `syncInBackground` agenda a si mesmo a cada 60 s. (2) Suspeitei que o `PixelCopy` da janela não captaria o vídeo por ser SurfaceView; o `PlayerView` usa `texture_view`, mas mesmo assim o teste no emulador mostrou o vídeo **transparente** no `PixelCopy` (F-26).
> Nível de prova: UNIT = JVM; EMULADOR = Android 9 real (Pixel_API28); NÃO VERIFICADO = precisa de login real / aparelho.

### F-21 — Player voltava ao Login e se fechava logo após escolher a tela (HIGH) — FIXED (UNIT)
- **Local:** `MainActivity.sampleRuntimeState()` → `SessionStateAdapter` → `SurfaceProjectionEngine` → `showLoginSurface()` (que faz `finish()`).
- **Causa:** o `SessionManager` só sai de `UNKNOWN` no 1º sync bem-sucedido, e o token em memória some se o processo renasce (watchdog/OS). `UNKNOWN`/`INITIALIZING`/`AUTHENTICATING` ou token vazio projetavam "não autenticado" → LOGIN. O 1º `syncSurfaceWithCanonicalProjection()` (início de `startSyncAndPlay`, sem cache = logo após escolher a tela) fechava a `MainActivity`. Os testes existentes montavam o estado sempre como `AUTHORIZED`, então não pegavam.
- **Prova antes:** `SessionSurfaceAtBootTest` — 3 dos 7 cenários falhavam (LOGIN em vez de SYNC_GUARD). **Depois:** 7/7.
- **Correção:** `PlayerFlowPolicy.effectiveSessionInputs()`: com tela já escolhida neste aparelho (`saved_screen_id`), a sessão local é válida. Deslogado de verdade, sem tela, suspensa e revogada mantêm o comportamento.
- **NÃO VERIFICADO:** o fluxo real de login → seleção → sync (exige credenciais e aparelho).

### F-22 — Sync periódico reiniciava a reprodução a cada 60 s (MEDIUM) — FIXED (UNIT)
- `syncInBackground` chamava `startPlaybackLoop()` após TODO sync com sucesso, mesmo sem mudança na playlist (o repositório devolve `success` também em "config inalterada"), cortando a mídia em exibição. Além disso, cada nudge/execução acumulava mais uma cadeia paralela de timers de 60 s.
- **Correção:** reinicia só se a assinatura da playlist mudou (`shouldRestartPlaybackLoop`); um único timer (`scheduleNextBackgroundSync`). Testes: 4 dos 13 iniciais falhavam antes; 15/15 depois.

### F-23 — Erros passageiros expulsavam o usuário (MEDIUM) — FIXED (UNIT)
- Qualquer texto com "404" (ex.: arquivo de mídia) limpava `saved_screen_id` e mandava à seleção de tela; qualquer número contendo "401" era tratado como sessão expirada; uma exceção no boot mostrava "ERRO CRÍTICO: Reiniciando em 5s..." e ia ao Login soltando o kiosk.
- **Correção:** `PlayerFlowPolicy.classifySyncError` (só `[PERMANENT]`/"Tela não encontrada" vai à seleção; só `JWT expired`/HTTP 401 isolado reautentica); o erro de boot agora tenta de novo em silêncio.

### F-24 — Mensagens ao cliente no fluxo de login/seleção/sync (MEDIUM) — FIXED (UNIT p/ textos; UI não verificada)
- Removidos: Toasts "Login realizado com sucesso!" e "Conectado com Sucesso!", o "Sessão Expirada" (a volta ao Login já comunica) e o "Erro ao buscar telas: <exceção>" (agora tenta de novo sozinho, com o indicador de carregamento).
- A tela de sincronização só mostra "Sincronizando mídias..." ou o contador "Sincronizando: X de Y" (`sanitizeSyncProgress`). Mantidas, por serem ação do usuário que falhou: validação de email/senha, credenciais inválidas (agora sem texto técnico), falha ao transferir tela e "Nenhuma tela disponível".

### F-25 — Toque longo na tela de sincronização desvinculava a tela sem proteção (MEDIUM) — FIXED (código; UI não testada)
- `statusTextView`/overlay: toque longo executava `unpairScreen` no backend e ia à seleção. Agora é consumido com o kiosk ativo; só funciona na janela de manutenção. A troca de tela pelo cliente passa a ser feita pelo painel (Desvincular).

### F-26 — Screenshot: vídeo preto e comandos sem plano B (HIGH) — FIXED
- **Captura (EMULADOR 3/3):** o teste `ScreenCaptureTest` mostrou que o `PixelCopy` da janela devolve o `TextureView` transparente. Nova `media-engine/ScreenCapture`: PixelCopy (API 26+) + sobreposição do frame de cada `TextureView` visível; abaixo do Android 8 ou com PixelCopy falhando, desenho da hierarquia + TextureViews (antes: erro "Screenshot não suportado"). Imagem reduzida (lado maior ≤ 1280 px), poupando RAM/upload de TV Box fraca.
- **Comandos:** só chegavam por WebSocket e só passavam a ser escutados após um sync bem-sucedido (sem playlist ou offline no boot = nunca). Agora ligam assim que a tela é conhecida e há polling de reserva a cada 10 s (`screenshot`/`reload` com até 2 min de idade, mesma deduplicação). **NÃO VERIFICADO em runtime** (precisa de tela pareada real).

### F-27 — Tela de sincronização sumia antes da mídia e ficava sobre a mídia (MEDIUM) — FIXED (UNIT p/ política; UI não verificada)
- O timer de segurança de 25 s soltava a tela aos 25 s mesmo sem mídia (aparecia o logo sobre preto no meio do download), e nenhum código a soltava quando o `ViewModel` entrava em `PLAYING`: o overlay ficava sobre a mídia até o timer (o comentário no código afirmava o contrário).
- **Correção:** o timer só solta quando já há mídia (`keepSyncScreenLocked`) e `PLAYING` libera o overlay imediatamente (sem forçar PlayerView).

### Verificações de produção (SOMENTE LEITURA, chave anon pública)
- Realtime aceita `postgres_changes` em `screens`, `devices`, `playlists`, `playlist_items` e `remote_commands` (as 5 que o player escuta) — **confirmado**.
- Bucket `screenshots` existe e é **público** (o painel lê por URL pública) — **confirmado**.
- RPCs de frota (`fn_device_register_extended`, `fn_device_heartbeat_v2`, `fn_device_telemetry_batch`, F-03): **não verificável sem credencial** (o anon não enxerga nenhuma RPC). Seguem OPEN. O heartbeat que alimenta o painel usa `devices`/`device_health` diretamente e não depende delas.

### Regras do proprietário (2026-09-24) — v5.2.6
- **Avisos de sucesso restaurados:** "Login realizado com sucesso!" (Login) e "Conectado com Sucesso!" (seleção de tela) voltam a aparecer, por decisão do proprietário. Continuam removidos o "Sessão Expirada" e o "Erro ao buscar telas: <exceção>" (F-24).
- **Tela de sincronização:** nome "Sincronizando Mídias" + contador ("2 de 5"); ao terminar, "Mídias sincronizadas" (visível por no mínimo 1,5 s) e então a mídia assume. Nenhum outro texto (aguarde/erro/bloqueio/etapas) é exibido. Depois disso nenhuma mensagem, Toast ou overlay é exibido sobre o player/mídia: o único overlay de texto é o de tela bloqueada (suspensão), que é estado do sistema. `PlayerFlowPolicy.sanitizeSyncProgress` / `remainingDoneVisibilityMs` — 18/18 testes; antes 4 falhavam.
- **Screenshot:** captura imediata (removidos `System.gc()` e a espera de 2 s); o print vive só em memória (bitmap reciclado logo após a compressão, nada gravado no aparelho); o upload sobrescreve `screenshots/<tela>.jpg` (upsert), então há **um único print por tela no painel** e o anterior deixa de existir. O print automático (checagem a cada 6 h) usa o mesmo arquivo e agora é marcado como `heartbeat` ("Check de Mídia" no painel; antes saía como `manual`). Verificado: nenhum código do player nativo, do player web ou do painel grava histórico de prints; a tabela `screenshots_logs` não tem escritor.
- **Web/Supabase:** nenhuma alteração necessária nesta entrega (o painel já lê o arquivo único e atualiza pelo ack do comando).

---

## Verificação de produção com credenciais + incidente de segredos (2026-09-24)

> Consultas SOMENTE LEITURA (Management API do Supabase e API da Vercel). Nenhuma escrita em produção.

### F-28 — Tokens pessoais (Supabase e Vercel) versionados em texto puro (HIGH) — FIXED antes de sair da máquina
- Estavam como texto de teste ("rawLeak") em `.agents/scripts/test_credential_runtime.mjs:67`, presentes nos 20 commits locais ainda não enviados. O push protection do GitHub bloqueou (GH013); **o bloqueio NÃO foi contornado**.
- **Correção:** os 20 commits locais foram reescritos (filter-branch) trocando os literais por valores falsos montados em tempo de execução (`'vcp_' + 'X'.repeat(56)`, `'sbp_' + '0'.repeat(40)`); o teste continua verificando o mascaramento. Varredura pós-reescrita: 0 segredos nos 20 commits; a única diferença de conteúdo é essa linha. Nada foi enviado ao GitHub com os tokens.
- Os tokens agora ficam fora de qualquer repositório, em `C:\Users\Jairan Santos\.sobremidia-secrets\tokens.env`. Como já estiveram em arquivo do projeto e na conversa, recomenda-se rotacioná-los.

### Estado real de produção
- **Vercel:** produção publicada em 2026-09-17 (commit `3904dea`); desde então só mudaram 8 arquivos de teste em `src/tests` (0 arquivos web de produção) → deploy de produção NÃO necessário. O push da branch gerou um deploy de preview (READY, commit `2e1edbc`).
- **Supabase:** 14 migrations locais não constam em `supabase_migrations.schema_migrations`, mas os objetos que elas criam (funções/tabelas/colunas/triggers) **já existem** no banco (0 ausentes) → foram aplicadas fora do controle de versões; nada a aplicar. Esta entrega não altera `supabase/`.
- **F-03 CONFIRMADO:** `fn_device_register_extended`, `fn_device_heartbeat_v2` e `fn_device_telemetry_batch` **não existem** em produção (só em `migrations_archive/20260825_device_fleet.sql`). As demais RPCs do player existem (`get_player_playlist_for_screen`, `get_authorized_screens_for_player`, `fn_device_bind`, `fn_device_attest`, `player_unpair_screen`, `admin_unpair_screen`, `fn_player_report_telemetry`). O `DeviceFleetManager` falha em silêncio nessas 3 chamadas; heartbeat/telas usam as tabelas diretamente. **Decisão pendente:** promover a migration arquivada (revisar antes: é do período anterior ao hardening de RLS).
- **F-08 CONFIRMADO em produção:** RLS desligado em `perfis`, `planos`, `roles_permissoes`, `feature_flags`, `feature_flags_empresa`, `historico_financeiro`, `assinaturas_digitais`, `pedidos_insercao_versoes`, `sequencias_numeracao`, `storage_migration_map`, `visita_checkins`. Teste anônimo (chave pública): só `perfis` é legível (12 linhas, nomes de perfil); `planos`/`roles_permissoes`/`feature_flags*` legíveis porém vazias; as demais retornam 401. Exposição real baixa hoje, mas depende de GRANTs — endurecer é um Micro-Gate próprio (habilitar RLS + políticas sem quebrar o `AuthContext`).
- **Confirmado:** o `CHECK` de `remote_commands` aceita `reload`, `reboot`, `screenshot`, `take_screenshot`, `sync`…; bucket `screenshots` público com as 4 políticas `scr_shot_*`; Realtime publica as 5 tabelas do player.

### F-29 — Player fechava no celular logo após escolher a tela (CRITICAL) — FIXED (RUNTIME emulador Android 16)
- **Sintoma:** ~10 s depois de o player abrir numa 1ª sincronização (sem cache), o app sumia e o celular voltava à tela inicial.
- **Causa raiz (tombstone):** `SIGSEGV — null pointer dereference` em `libGLESv1_CM.so (glGetString)` ← `DeviceInfoCollector.getGpu()` ← `DeviceInfoCollector.collect` ← `DeviceFleetManager` (iniciado após o 1º sync ok). `GLES20.glGetString` era chamado em thread de fundo SEM contexto OpenGL; crash nativo não é capturável por try/catch nem pelo handler "anti-crash" do `UserApplication`. Só ocorria sem cache (1ª conexão), porque com cache a frota já estava iniciada/o caminho era outro.
- **Prova antes:** Pixel_5 / Android 16, cache apagado, abertura pelo ícone → processo morto em 11 s (`Process ... has died`, `Force finishing activity MainActivity`).
- **Correção:** `getGpu()` usa `Build.SOC_MANUFACTURER/SOC_MODEL` (API 31+) ou `Build.HARDWARE`, sem OpenGL. Teste de regressão `NoOffThreadGlCallsTest` impede nova chamada de `glGetString` no app.
- **Prova depois:** mesmo cenário, 120 s aberto, mesmo PID, 0 crashes nativos, mídia tocando; reconexão da mesma tela e seleção com player vivo/não vivo também 60 s abertos. JVM 127/127.
- **Achado paralelo (não corrigido):** exceções do supabase-kt no `DeviceFleetManager` imprimem o cabeçalho `Authorization: Bearer <JWT da sessão>` no logcat. Recomenda-se não logar `e.message` dessas exceções.

### F-30 — Player no celular girava com o sensor em vez de respeitar a orientação da playlist (HIGH) — FIXED (RUNTIME emulador Android 16)
- **Causa:** `MainActivity` é `screenOrientation="fullSensor"` e `applyScreenRotation()` só travava a orientação física quando chegava o comando remoto `rotate_*` (`forcePhysicalLock`). A orientação da playlist (16x9/9x16) só ajustava o enquadramento; o celular girava junto com a mão.
- **Correção:** `PlayerFlowPolicy.physicalOrientationLock()` — celular/tablet travam SEMPRE na orientação da playlist (`SCREEN_ORIENTATION_LANDSCAPE`/`PORTRAIT`); TV mantém o comportamento anterior (só trava por comando do painel). Aplicado em todos os pontos que já chamavam `applyScreenRotation` (boot com orientação salva, sync, troca de playlist, Realtime).
- **Prova:** `OrientationLockPolicyTest` — 2 de 5 falhavam antes (celular), 5/5 depois; JVM 132/132. Emulador Pixel_5 (Android 16), playlist 16x9: 5 giros físicos do aparelho → tela permanece `ROTATION_90` (paisagem); controle: o app Configurações gira normalmente (0 → 270) com o mesmo comando. 0 crashes.
- **Não verificado em runtime:** playlist 9x16 no celular (coberta só pelo teste unitário) e TV Box física.

### F-31 — TV Box / Smart TV não respeitavam a orientação da playlist (HIGH) — FIXED (RUNTIME emulador com perfil TV)
- **Regra definida pelo proprietário (padrão permanente):** 16x9 = mídia deitada (TV normal / tela cheia no celular); 9x16 = mídia em pé (totem com a TV virada / stories no celular). Vale para celular, tablet, TV Box e Smart TV.
- **Antes:** na TV nada girava; mídia 9x16 aparecia pequena no centro de uma TV deitada (RESIZE_MODE_FIT) e, com a TV virada em pé, aparecia de lado. O `PresentationResolver` só registrava log, não aplicava nada.
- **Correção:** TV ignora pedido de orientação do app, então o player gira o PRÓPRIO canvas (raiz do layout: vídeo, imagem, widget, sync e bloqueio) 90° quando a playlist não casa com o painel físico: `PlayerFlowPolicy.tvCanvasTransform()` + `MainActivity.applyTvCanvasOrientation()` (aplicado na troca de orientação da playlist, no boot e em mudanças de configuração). Se a TV Box obedecer ao pedido de orientação, não há giro duplo (compara com o painel real). Celular/tablet seguem com a trava do sistema (F-30).
- **Prova:** `TvCanvasRotationTest` — 3 de 6 falhavam antes, 6/6 depois; JVM 138/138. Emulador Android 16 com perfil TELEVISION forçado, painel em pé e playlist 16x9 → log `TV canvas: playlist=landscape panel=1080x2204 -> 2204x1080 rot=90.0`, vídeo ocupando o painel inteiro girado; 0 crashes.
- **Montagem do totem:** o canvas gira 90° no sentido horário; a TV deve ser virada de modo que a lateral DIREITA dela fique para cima. Se instalada ao contrário, a imagem fica de cabeça para baixo (não há opção de inverter ainda).
- **Não verificado:** TV Box/Smart TV física e playlist 9x16 em runtime (só teste unitário + simulação simétrica).

### F-32 — Timestamps do Player 3 h atrasados ("último print 09:12" para um print de 12:12) (HIGH) — FIXED (JVM)
- **Causa:** `TimeManager.currentTimeMillis()` soma o fuso de Brasília (-3 h) ao UTC (é "hora local" para agenda/exibição) e `RemoteDataSource.getIsoTimestamp()` rotulava esse valor com "Z". Evidência em produção: `last_screenshot_at = 12:12:05Z` para um upload feito às 15:12:05Z no Storage.
- **Correção:** `TimeManager.utcMillis()` (UTC real) usado só em `getIsoTimestamp()` e no corte do polling de comandos. Agenda/exibição (`currentTimeMillis`) intocados. `TimeManagerUtcTest`.
- **Aberto (não alterado de propósito):** `PlayerRepositoryImpl.registerPlayProof` usa `getSyncedDate()` com o mesmo desvio (played_at). Consumidores/relatórios de prova de exibição não foram auditados; alterar exige análise própria.

### F-33 — Heartbeat pausado pelo screenshot sem prazo → dispositivo OFFLINE / botão carregando (HIGH) — FIXED (JVM); reprodução física não obtida
- **Causa provável:** `ScreenshotCoordinator.isHeartbeatPaused` era liberado só no callback da captura/`finally` do upload. Sem callback (Activity destruída, PixelCopy travado) o `PersistentHeartbeatService` ficava em espera para sempre → `last_ping_at` velho → painel OFFLINE (janela de 3 min) e comando sem ack.
- **Correção:** a pausa expira sozinha em 20 s (`MAX_PAUSE_MS`); vigia de 15 s na captura envia ack `failed`; ack do comando com até 3 tentativas. `ScreenshotHeartbeatPauseTest`.

### F-34 — Fleet RPCs nunca aplicadas + checagem `"ok":true` nunca casava (HIGH) — FIXED no código; MIGRAÇÃO PENDENTE DE APLICAÇÃO EM PRODUÇÃO
- **Causa:** `20260825_device_fleet.sql` ficou em `migrations_archive` (nunca aplicada). O Player chamava `fn_device_register_extended`/`fn_device_heartbeat_v2`/`fn_device_telemetry_batch` (inexistentes) e o painel lia colunas inexistentes de `devices`/`device_health`. Além disso o Postgres devolve `{"ok": true}` (com espaço) e o Player checava a substring sem espaço.
- **Correção:** migração aditiva `supabase/migrations/20261231_device_fleet_dashboard_info.sql` (colunas, `device_telemetry`, 3 RPCs SECURITY DEFINER validando `fn_player_can_access_screen`, espelho em `screens`); `rpcResponseOk()` no Player. `FleetRpcOkTest`.

### F-35 — Painel: cartão "Dispositivo Vinculado" vazio e screenshot preso (HIGH) — FIXED (vitest)
- **Causa:** `device_health` era consultada por `screens.bound_device_id` (hash), mas `device_health.device_id` é o UUID de `devices.id` (erro de UUID inválido → sempre vazio). O card de screenshot só concluía pelo ack do comando e o rodapé dizia "enviada automaticamente" mesmo para print manual.
- **Correção:** consulta de saúde por `devices.id`; conclusão da captura quando `last_screenshot_at` muda (polling 3 s enquanto espera); rodapé manual/automático; bloco "Último Heartbeat da Tela" (dados de `screens`) como fallback. `screenshotStatus.test.ts`.

### F-36…F-41 — Controle Remoto do Dashboard (Atualizar Player / Reiniciar Player / Tela Ativa) (HIGH) — FIXED (JVM 104/104 + EMULADOR contra o banco real)
Emulador Pixel_5 (Android 16) logado na tela de homologação `a3ee35da`, comandos inseridos em `remote_commands` exatamente como o painel faz; logcat como prova.
- **F-39 (RAIZ de todo comando ficar `pending` para sempre):** `acknowledgeCommand` montava o corpo com `Map<String, Any>`; o supabase-kt não serializa `Any` (`Serializer for class 'Any' is not found`). O ack SEMPRE falhava (antes e depois da minha correção de retry). Agora `JsonObject`. Prova: `executed_at` gravado em UTC correto.
- **F-41 (Realtime nunca funcionou para o Player):** o WebSocket do Realtime não passava pelo interceptor de JWT das chamadas HTTP e entrava como `anon`: filtro em `screens` falhava (`invalid column for filter id`, anon sem SELECT) e a RLS descartava todo evento; comandos e Tela Ativa dependiam só de polling (10 s / 60 s). Correção: `ensureRealtimeAuth()` importa o JWT do Player no Auth (antes de assinar e a cada ciclo do polling). Prova: `Screen Update Detected via CDC` e `COMMAND PACKET RECEIVED` pela primeira vez.
- **F-40:** o canal único pedia `playlists` e `devices`, fora da publicação `supabase_realtime`; o servidor recusa o canal inteiro. Canal próprio para `screens` (`yeloo_screens_channel`); assinatura de `devices` removida (cada heartbeat geraria evento/sync e a tabela tem `screen_token`); `playlists` publicada (migração `20261232`); nudge de sync só em MUDANÇA real de playlist (todo heartbeat atualiza `screens`).
- **F-36 Reiniciar Player:** só tentava reiniciar o APARELHO (Device Owner) e respondia "unsupported" em celular/TV Box comum. Agora `restartPlayerApp`: ack → `PlayerRestartActivity` (processo `:restart`, padrão ProcessPhoenix) encerra o processo e reabre pela Splash (mesmo fluxo do primeiro acesso: Sincronizando Mídias). Idempotente entre processos (`last_restart_command_id`); `reboot` entra no polling de segurança. Reinício físico continua como `reboot_device`. Prova: PID 4275→4478, ack `executed`, comando reentregue foi ignorado (sem laço).
- **F-37 Atualizar Player:** confirmava `executed` antes de sincronizar. Agora `updatePlayerNow`: sincroniza de fato (delta por hash, restart do laço só se a sequência mudou) e responde `executed`/`failed` pelo resultado real.
- **F-38 Tela Ativa:** ao bloquear, o laço de reprodução NÃO era cancelado (seguia tocando por baixo do aviso e o overlay era 90% preto, com a mídia visível). Agora o laço é cancelado, o overlay é opaco e a reativação retoma a reprodução. Prova: bloqueio 0,7 s após o UPDATE (antes ~35 s via polling), sem `PLAYBACK_LOOP` depois do bloqueio, tela de suporte opaca, reativação retomou a mídia.
- **Não alterado (achado):** `reportDownloadProgress`/`upsertDeviceHealth` também usam mapas heterogêneos (`Map<String, Any>`) e falham em silêncio no mesmo ponto; fora do escopo desta rodada.

### F-42 — `reportDownloadProgress` e `upsertDeviceHealth` nunca gravavam (mesma causa do ack, F-39) (MEDIUM) — FIXED (JVM + EMULADOR)
- **Causa:** as duas funções enviavam mapas heterogêneos (`Map<String, Any>` com `Int` e `String`; `buildMap<String, Any?>`) ao supabase-kt, que não serializa `Any`; o `catch` engolia o erro. `download_status` ficou com **0 linhas** mesmo com dezenas de downloads.
- **Prova RED (emulador Pixel_5):** mídia apagada do cache + comando `reload` → "Download complete, verified and persisted" e `download_status` continuou com 0 linhas. **GREEN:** mesma sequência com o APK novo → 1 linha (`progress=100`, `updated_at` em UTC correto). O `device_id` gravado é o `custom_id` da tela (a policy `fn_player_can_access_screen_text` aceita UUID ou custom_id).
- **Correção:** `JsonObject` nas duas; a falha de `reportDownloadProgress` agora vai para o log (`DOWNLOAD_STATUS`). `HeterogeneousMapSerializationTest` (3 testes; falhavam antes). JVM app 107/107, core-player 59/59.
- **Auditoria dos demais escritores:** todo `insert/update/upsert` restante do Player usa mapas só de String ou `@Serializable` (ok). `RealtimeManager.kt` é código morto.
- **Notas:** `upsertDeviceHealth` não tem chamador (o fallback foi substituído pelas RPCs `fn_device_heartbeat_v2`); a correção o deixa correto caso volte a ser usado. `download_status` não tem leitor no painel hoje (só o tipo gerado): os dados agora existem, a exibição no Dashboard é uma feature à parte.

### F-43 — Reativar a Tela Ativa não voltava a reproduzir (tablet físico: "Sincronizando" → logo sobre preto) (HIGH) — FIXED (JVM 110/110 + EMULADOR)
- **Sintoma (tablet):** desativar mostra o aviso (ok); reativar vai para "Sincronizando Mídias", fica um tempo e cai numa tela preta com o logo, sem reproduzir.
- **Causa:** o bloqueio (F-38) cancela o laço de reprodução e, pelo servidor (`SCREEN_SUSPENDED`), o Player apaga o cache local (`deleteAllPlaylists`/`deleteAllMediaItems`) mantendo `SessionManager.lastConfigHash`. A reativação só executava um sync silencioso, que reinicia o laço apenas se a playlist MUDAR; o próximo sync respondia "Config Unchanged and Cache Valid" e re-emitia de um banco vazio. Nada iniciava a reprodução até o timeout de 25 s do SyncGuard liberar a tela (logo sobre preto). Reproduzido no emulador esperando >60 s bloqueado: PLAYING só ~40 s depois. O teste anterior de F-38 reativou em 9 s (antes do apagamento) e por isso passou.
- **Correção:** (1) `resumeAfterReactivation()`: sincroniza, e com playlist pronta reinicia o laço explicitamente (`prepararPrimeiraMidia` + `startPlaybackLoop`); sem playlist cai no fluxo visível completo (`startSyncAndPlay`, com retry). (2) `PlayerRepositoryImpl`: ao apagar o cache por suspensão também zera `lastConfigHash`, forçando o re-download/re-salvamento no próximo sync. `ReactivationResumesPlaybackTest` (3, falhavam antes).
- **Prova (emulador, após >90 s bloqueado com 2 confirmações do servidor):** reativação → PLAYING em 0,5 s, SyncGuard liberado em 1,8 s, mídia na tela aos 4 s; ciclos curtos (8 s) → PLAYING em ~0,1 s.

### F-44 — Tela preta com o logo (e quadro preto) piscando antes da "Sincronizando Mídias" após escolher a tela (HIGH) — FIXED (JVM 116/116 + EMULADOR)
- **Regra do produto:** depois de escolher a tela o usuário vê SÓ a "Sincronizando Mídias"; nada antes, nada piscando por cima.
- **Causa (provada por `dumpsys activity top` na abertura a frio):** `standbyImage` (logo sobre preto, `padding=64dp`) nascia `visible` no layout e o `onCreate` ainda a mostrava de propósito ("Show Standby initially"); o overlay de sincronização nascia `gone` e só era travado depois. Sequência observada: `standby=V sync=G` (logo) → `standby=G sync=G` (~1,5 s de preto puro) → `sync=V`. Cadeia: `ScreenSelectionActivity → MainActivity` direto (a Splash não participa).
- **Correção:** (1) `standbyImage` sem logo (`@drawable/logo` removido) e `gone` por padrão — a tela preta com logo deixou de existir (fallbacks de falha mostram preto puro); (2) `sync_guard_overlay` nasce `visible`; (3) `onCreate` deixa de mostrar o standby e chama `syncGuard.lockScreen()` já no 1º quadro (arma o timer de segurança); (4) tema `Theme.Player.Main` (janela `#0F172A`, mesma cor da tela de sincronização) para não haver quadro preto antes do 1º desenho. `SyncScreenOnlyAfterSelectionTest` (6, falhavam antes).
- **Prova (emulador, abertura a frio):** `standby` = G em TODAS as amostras e `sync` = V desde a primeira até a mídia assumir; nenhuma amostra com as duas ocultas antes. Regressão Tela Ativa: bloqueio mostra o aviso, reativação volta a tocar em ~0,1 s.
- **Não alterado:** a `SplashActivity` de boot do aparelho (logo do app ao ligar) é outro fluxo e continua igual.

### F-45…F-53 — Auditoria forense da PLAYLIST (Painel → Banco → RPC → Player) + duração/agendamento por item (HIGH) — FIXED (JVM core 71 + app 133, vitest 32 novos, EMULADOR contra o banco real)
Cadeia auditada: `ScreenDetails` (Lista de Reprodução) e `PlaylistItemsDialog` (editor) → `playlist_items` (RLS) → RPC `get_player_playlist_for_screen` → DTO/`RemoteDataSource` → Room (`media_item`) → `QueueManager`/`SchedulingEngine` → motores de vídeo/imagem. Dado real: 35 itens de playlist, **0 com agendamento**; 2 playlists de produção com mídia repetida (7 itens, 6 mídias).
- **F-47 (a edição não chegava ao Player):** `calculateConfigSignature` só via `id:hash:ordem`. Mudar duração/horário/dias respondia "Config Unchanged and Cache Valid". Provado: banco 30→12 s + 08:00–23:00, Room seguiu com 30 s e sem horário. Agora `PlayerFlowPolicy.configSignature` (SHA-256 de tudo que o painel edita, incl. duração, horário, dias, áudio, resolução).
- **F-49 (agendamento com dias derrubava a sincronização inteira):** o RPC devolvia `days_of_week` como array JSON (`days integer[]`), o DTO lia String → "Expected beginning of the string, but got [" e o Player caía no cache offline sem receber mais nada. Provado no emulador. Correção dupla e retrocompatível: RPC entrega texto (`array_to_string`, migração `20261233`, vale para todos os Players já instalados) e o DTO aceita texto OU array (`FlexibleDaysSerializer`).
- **F-48 (mídia repetida corrompia a playlist):** `media_item.id` (PK) = id da mídia → a 2ª ocorrência sobrescrevia a 1ª (servidor A30,B15,A5 → Room B,A5) e `QueueManager` (cursor por id) nunca passava da repetida (A,B,A,C tocava A,B,A,B…). Linhas do Room com id único (`id`, `id~1`… só na persistência; domínio/arquivos/logs seguem com o id da mídia) e fila com cursor por posição. Prova: A,B,A → 3 linhas e ordem real `A B A A B A A B A`.
- **F-45 (fuso do agendamento):** `SchedulingEngine` usava `Calendar.getInstance()` (fuso do aparelho) sobre um relógio que já soma o fuso de Brasília; só acertava com o aparelho em UTC (emulador). Num tablet em America/Sao_Paulo a janela valia 3 h antes. `TimeManager.getSyncedCalendar()` agora entrega a hora local do Brasil em qualquer fuso do aparelho (testes com Sao_Paulo/UTC/Tokyo/Auckland).
- **F-46:** duração 0/negativa (o painel permitia `min=0`) gerava imagem/widget de 0 s; `PlaybackDuration` (imagem/widget ≥ 10 s padrão; vídeo 0 = vídeo inteiro).
- **F-50 (painel: salvar destrutivo e sem agendamento):** `ScreenDetails.handleSavePlaylist` e `PlaylistItemsDialog.handleSave` faziam DELETE de tudo + INSERT em chamadas separadas (o editor nem checava o erro do DELETE) e o INSERT omitia `start_time/end_time/days`: agendamento nunca gravado e cada "Salvar" da tela apagava o existente; falha no INSERT deixava a playlist VAZIA. Nova RPC `fn_save_playlist_items` (migração `20261234`, SECURITY INVOKER = mesmas RLS): uma transação, valida tudo antes de apagar, normaliza (duração 1 s–24 h, dias 0–6, horários), mantém a mesma mídia repetida e avisa o Player. Testado em transação revertida: válido, item inválido (nada muda), dia/hora inválidos, usuário sem permissão.
- **F-51 (editar mídia sempre falhava):** `MediaUploadDialog` enviava `duration` para `media` (coluna inexistente → PGRST204, provado por chamada real) e, se funcionasse, sobrescreveria a duração de todos os itens dessa mídia em todas as playlists. Removido; só propaga se o usuário alterou o campo.
- **F-52 (painel):** edições não salvas eram descartadas em silêncio quando a tela recarregava (heartbeat/foco); duração de widget travada no editor; lixeira só aparecia com hover (invisível no celular); reordenar só por arrastar (não funciona no toque, agora há setas); vídeo entrava com 10 s e o Player usa a duração do item como TETO (vídeo cortado) — agora a duração é lida dos metadados do vídeo.
- **Feature pedida:** na Lista de Reprodução da tela cada item tem **duração + agendamento (horário e dias) + lixeira**, os mesmos controles do editor (`PlaylistItemControls`), tudo salvo pelo caminho atômico. Prova de ponta a ponta no emulador (gravação no formato do painel, chegada só por Realtime): durações 12/20 s aplicadas, agenda com dias como texto sem quebrar a sync, janela fora/dentro do horário, janela que atravessa a meia-noite (23:04–00:04) e dia da semana certo/errado filtrando corretamente.
- **Achados NÃO alterados (ficam para decisão):** (a) links externos não chegam ao Player (o RPC não envia `external_link` e o mapeamento os trata como widget); nenhum dado real usa links; (b) `get_player_playlist_for_screen` é executável por `anon` (a checagem de dono só roda com usuário autenticado); (c) `publicar_playlist_cliente` (portal do cliente) espelha a playlist apagando e recriando os itens (por desenho, apaga agendamentos ao republicar); (d) `registerPlayProof` segue com o desvio de 3 h (F-32); (e) o fuso do agendamento é fixo em GMT-3 (não há tela para mudar `TimeManager.setTimeZoneOffset`); (f) 1 teste do front (dimensão do `logo.png` do Android, 1024×277) já falhava e não tem relação.

### F-54 — Upload de Mídias: "Tempo de Mídia" não mostrava o tempo da mídia adicionada (MEDIUM) — FIXED (vitest 46, incl. teste de tela)
- **Pedido do proprietário:** toda mídia adicionada na tela de Upload deve entrar JÁ com o tempo dela no campo "Tempo de Mídia".
- **Antes:** o campo nascia em 10 s para qualquer arquivo (a tabela `media` não guarda duração), aceitava no máximo 120 s (vídeo/áudio de 3 min nem cabia) e o mesmo valor ia para todos os arquivos do lote — e, como o Player usa a duração do item como TETO, um vídeo de 60 s entrava na playlist cortado em 10 s.
- **Agora:** ao adicionar o arquivo, `probeFileDuration` lê a duração real dos metadados do ARQUIVO LOCAL (nada é enviado) e preenche o campo: vídeo/áudio = duração real; imagem (sem duração própria) = 10 s; leitura impossível = 10 s (nunca 0). O campo acompanha a última mídia adicionada, aceita até 24 h e mostra o equivalente ("= 3m 5s"); a linha de cada arquivo mostra o tempo dele. Cada arquivo do lote entra na playlist com o SEU tempo, a menos que o usuário digite outro valor (vale para todos). Ao substituir o arquivo de uma mídia existente, o tempo novo é o que será salvo; ao abrir a edição de uma mídia existente (vídeo/áudio) o campo mostra o tempo real dela sem contar como alteração. `defaultDurationForFile`/`durationForUpload`/`probeFileDuration` + `uploadDialogDuration.render.test.tsx`.

### F-55 — Botão "Duplicar mídia" na Lista de Reprodução e no editor da playlist (FEATURE) — DONE (vitest 43 + EMULADOR)
- **Pedido do proprietário:** ao lado de duração, agendamento e lixeira, um botão de duplicar a mídia, conectado e funcional com o sistema.
- **Comportamento:** `duplicateItem` (lib pura, imutável) insere a cópia logo depois do original, com a MESMA mídia/widget/link, duração e agendamento (id provisório único; dias clonados: a cópia é independente). O botão (`ItemDuplicateButton`, ícone de cópia, "Duplicar mídia") fica entre o agendamento e a lixeira, nas duas telas (Lista de Reprodução da tela e editor da playlist). A cópia vale ao clicar em "Salvar Alterações" (gravação atômica).
- **Conexão com o sistema (cadeia provada):** o RPC `fn_save_playlist_items` aceita a mesma mídia repetida e grava duração/agenda da cópia; o Player (5.3.5, F-48) mantém uma linha por item (`id`, `id~1`) e a fila avança por posição. Emulador: banco com A, A(cópia), B → Room com 3 linhas (cópia com a mesma agenda) chegando só por Realtime → ordem real em regime `A A B | A A B | A A B`. Sem mudança de banco nem de Player.

### F-56 — Motor de reprodução profissional do Player: tempo exato + transições sem buraco preto (5.4.0) — DONE (JVM 22 testes + EMULADOR nos dois perfis de hardware)
- **Pedido do proprietário:** cada mídia tocar SEMPRE no tempo em que foi adicionada e transições iguais ou melhores que as de um player de sinalização comercial.
- **Referências de mercado:** Xibo (transição de entrada dentro da duração, a de saída SOMA à duração: inconsistência reconhecida); Yodeck (25+ transições, só entre imagens e não em 4K); BrightSign (crossfade de imagens, sem transição vídeo→vídeo); Screenly/Anthias (flash preto de 100-200 ms entre ativos). Meta do SOBRE MÍDIA: cruzamento em TODOS os pares, dentro da janela do item que entra, sem quadro preto e com o tempo exato.
- **Linha de base (motor 5.3.5, emulador):** vídeo de 6 s durava 7,06-7,32 s (+18-22%), 3 buracos pretos de 713-864 ms em ~72 s, todas as viradas eram corte seco, imagem→imagem piscava (Glide limpava a view), imagem ~+1 s quando seguida de vídeo.
- **Causa raiz:** cada item media o tempo a partir do início do PREPARO (o preparo do decoder entrava na conta); o próximo item só era preparado depois de o anterior acabar; a virada era troca instantânea de visibilidade.
- **Correção (novo `playback/PlaybackStage` + `PlaybackTimeline` + `TransitionPolicy` + `VideoFillPlan` + `LayerCrossfader`; `MainActivity` só delega):** (1) prazos ABSOLUTOS por item (janela [início, fim] = duração exata; sem deriva; item pronto antes do prazo espera, muito atrasado começa na hora com o tempo completo); (2) pré-carga do próximo item (imagem em camada ociosa; vídeo no outro decodificador) antes do fim do atual; (3) cruzamento de 500 ms (máx. 1/4 do item, "corte" respeitado) só depois de a nova mídia estar opaca e com o 1º quadro pronto; (4) vídeo maior que o tempo configurado é cortado no prazo; menor é repetido para preencher; (5) TV Box de decodificador único (perfil LEGACY): próximo vídeo ANEXADO à playlist do player atual (`ExoPlayerRenderer.appendNext/adoptCurrent/removeAppended`), virada gapless forçada no prazo; com imagem na tela o vídeo seguinte é pré-carregado normalmente.
- **Medição (emulador; playlist I 4s, I 4s, V 6s, V 6s, I 4s; 18 itens):** LEGADO (decodificador único) erro médio 5 ms / pior 101 ms, 0 buracos pretos; DECODIFICADOR DUPLO (forçado por `files/force_dual_decoder`, só depuração) erro médio 4 ms / pior 65 ms, 0 buracos, cruzamento também vídeo→vídeo. Vídeo repetido para preencher 20 s: 20,003 s; cortado em 3 s: 3,001 s. Antes: +700 ms a +1,2 s e 3 buracos pretos.
- **Instrumentação de depuração (desligada por padrão):** `PlaybackProbe` (só com `files/probe_enabled`) mede a luminância da janela ~25×/s e loga `PROBE_BLACK`; logs `PLAYBACK_SLOT show/end` dão o tempo real de cada item.
- **Limites conhecidos:** medição feita no emulador (Pixel_5); o ganho no TV Box físico deve ser homologado em Canary antes de distribuir à frota (AGENTS.md §14).

### F-57 — "Estatísticas de Exibição" paravam de contar desde 22-23/09 (BUG) — DONE (DB + painel + Player; vitest + JVM + EMULADOR)
- **Sintoma:** o Player exibia as mídias e o gráfico do painel não refletia (zerado/incompleto a partir de 23-24/09).
- **Causa raiz 1 (painel):** o gráfico baixava TODAS as linhas de `playback_logs` do período e contava no navegador; o PostgREST corta em 1000 linhas. Telas reais (`Mídia indoor`) passaram de 1000 exibições/dia (22/09: 1032; 23/09: 1228). Prova: consulta de 7 dias devolvia 1000 de 2875 linhas (o mesmo em Analytics e no Portal do Anunciante, `customerPortalData`).
- **Causa raiz 2 (Player):** o cofre `analytics_vault.json` só era enviado à meia-noite (troca de dia) ou no boot. "Hoje" ficava vazio o dia todo e uma queda do aparelho adiava tudo (tela `ACADEMIA TELA 1`: 8 logs no dia; `Mídia indoor` só recebia o lote às 00:00). Havia ainda uma corrida (gravar durante o envio + `file.delete()` apagava exibições novas) e o carimbo `played_at` saía em hora LOCAL com sufixo "Z" (3 h errado; à noite caía no dia errado). Ids duplicados (`abc~1`) iam como mídia inexistente.
- **Correção:** migração `20261235` — `fn_playback_stats` (agrega por hora/dia no banco, fuso do navegador) e `fn_playback_totals` (total + última exibição por tela), ambas SECURITY INVOKER (a RLS de `pbl_select_own` continua valendo), `anon` negado; índice `(screen_id, started_at desc)`. Painel: `src/lib/playbackStats.ts` usado por ScreenDetails, Analytics e Portal do Anunciante. Player 5.5.0: envio a cada exibição (máx. 1 por 30 s) + a cada batimento de 60 s; lote em arquivo `.sending` (só apagado com a confirmação do servidor; falha mantém tudo); timestamp UTC; id sem `~N`.
- **Prova:** RPC devolve 2875/2875 (antigo: 1000/2875), soma igual ao SQL direto; `anon` → 401; gráfico do painel na tela de homologação mostra 1093 em 24/09. Testes: `playbackStats.test.ts` (5), `AnalyticsFormatTest` (2).

### F-58 — Widgets: fundos não salvavam/apareciam e o Player ignorava o fundo (BUG) — DONE (Edge Function + painel + Player; EMULADOR com 3 widgets)
- **Pedido:** cada widget (Relógio, Clima, Notícias RSS) com a imagem de fundo escolhida pelo cliente, reproduzida no Player Android; várias imagens/vários widgets.
- **Causas raiz:** (1) a Edge Function `list-media-objects` nunca foi publicada (404) — a Galeria de Fundo não listava nenhuma imagem enviada; (2) mesmo publicada, a assinatura SigV4 ordenava os parâmetros com `localeCompare` (o R2 exige ordem por byte) → 502 — corrigido no fonte; (3) RSS exigia imagem de fundo e a prévia do RSS era um texto fixo (não lia o feed); a prévia do Clima só buscava dados com cidade injetada pelo Android; (4) **Player:** `NativeWidgetEngine` só desenhava Relógio e Clima, **ignorava o fundo e as opções do painel** (lia chaves inexistentes `formato24h`/`text_color`, clima vinha da cidade por IP e não da latitude/longitude) e o RSS caía em "Widget não suportado"; (5) editar um widget não avisava o Player (só `playlists` está no Realtime).
- **Correção:** `list-media-objects` publicada e corrigida. Painel: upload comprime (1920 px, JPG), RSS sem fundo obrigatório mas com URL https validada, campo "Nome do local" (Clima), "Faixa compacta" (RSS), prévias reais (fetch-rss; clima imediato). Player 5.5.0: `WidgetSpec` (lê exatamente o que o painel grava; escolhe fundo Horizontal/Vertical pela orientação da tela, com fallback para a outra), Relógio (saudação, hora, segundos, data em pt-BR, fuso regional), Clima (Open-Meteo pela lat/long, sensação/umidade/vento, nome do local), Notícias (RSS/Atom, rotação por `scrollSpeed`, barra de tempo, modo compacto) — tudo com cache offline (fundo no Glide, dados em `WidgetDataCache`) e aquecimento do próximo widget pelo `PlaybackStage` (tempo exato). Migração `20261235`: gatilho `tr_widgets_touch_playlists` — editar widget "toca" as playlists que o usam e o Player ressincroniza pelo Realtime.
- **Prova (emulador, playlist imagem + Relógio azul + Clima vermelho + Notícias verde + imagem):** cada widget aparece com o SEU fundo (screenshots), notícias reais do g1, clima real; tempo exato (erro médio 3 ms, pior 128 ms, cache frio). Painel: envio de foto 3000×1688 → JPG comprimido → widget salvo com `config.backgroundImageLandscape`/`thumbnail_url`; galeria lista as imagens novas. Gatilho testado por rollback. Testes: `WidgetLogicTest` (13).
- **Pendências conhecidas (não alteradas):** a RPC do Player não filtra `widgets.is_active`; links externos ainda não chegam ao Player (F-48).

### F-59 — Galeria de Fundo: imagens quebradas ("undefined/…") em produção (BUG) — DONE (Edge Function + painel; provado com o build sem a variável)
- **Sintoma (print do proprietário):** ao escolher a imagem na Galeria do widget, todas as miniaturas apareciam pretas com o texto alternativo e a escolhida não aparecia no fundo do widget.
- **Causa raiz:** a galeria montava a URL com `getCdnUrl` = `VITE_R2_PUBLIC_DOMAIN`/`VITE_R2_CDN_DOMAIN` do BUILD, e a Vercel não tem essa variável (só as do Supabase) → `undefined/<chave>`. No ambiente local a variável existia, por isso F-58 não acusou.
- **Correção:** `list-media-objects` devolve `url` pública de cada objeto (calculada no servidor com o `R2_PUBLIC_DOMAIN` da própria função); `WidgetAssetsGallery` e `SocialAssetsGallery` usam `file.url` (com `getCdnUrl` só como reserva). Nenhuma dependência de variável de build.
- **Prova:** painel local iniciado com `VITE_R2_PUBLIC_DOMAIN` e `VITE_R2_CDN_DOMAIN` vazios (como na Vercel): 8/8 imagens da galeria carregam; ao selecionar, o fundo aparece na miniatura e na prévia do widget. URLs devolvidas → HTTP 200 image/jpeg|png.

### F-60 — Vídeo repetia o começo, cortava após poucos segundos e saía distorcido/borrado na repetição (REGRESSÃO 5.4.0) — DONE (JVM + EMULADOR com o vídeo real)
- **Sintoma (proprietário, tablet Multilaser M10 4G PRO / Unisoc SC9863a, ACADEMIA TELA 1):** o vídeo toca inteiro, volta ao início, toca 3-5 s e corta; na volta a imagem sai distorcida/borrada.
- **Causa raiz:** regra "repetir para preencher" que eu introduzi na 5.4.0 (`VideoFillPlan`, F-56): vídeo mais curto que o "Tempo de Mídia" ganhava `REPEAT_MODE_ONE` até o fim do tempo. Na playlist real, ACADEMIA 3 tem 17,7 s e está configurado em 23 s (repete 5,3 s) e ACADEMIA 6 tem 11,1 s configurado em 12 s. A volta ao início reinicia o decodificador no mesmo vídeo; no decodificador de hardware do Unisoc isso produziu a imagem distorcida (não reproduzível no emulador, que decodifica por software). Prova no emulador com o próprio arquivo ACADEMIA 3: 5.5.0 ocupou 23,02 s.
- **Correção (5.5.1, mínima):** vídeo mais curto que o tempo configurado toca INTEIRO uma única vez e a playlist segue (padrão BrightSign/Yodeck/Xibo e comportamento anterior à 5.4.0); mais longo continua cortado no tempo configurado. `REPEAT_MODE_OFF` sempre; imagens e widgets inalterados.
- **Prova:** emulador 5.5.1 com a mesma playlist: ACADEMIA 3 ocupa 17,76 s (a duração real), sem repetição; trecho escuro de ~1,5 s aos 9,7 s é conteúdo do próprio vídeo (mesma posição em todos os ciclos). JVM: `PlaybackEngineRulesTest` atualizado (vídeo curto nunca repete) + suítes core/sync/app verdes.

### F-61 — Tempo de Mídia dos vídeos diferente da duração real; painel sem milésimos (DADO + FEATURE) — DONE (migração + painel; vitest + navegador)
- **Pedido do proprietário:** revisar todos os vídeos; o Tempo de Mídia tem que ser exatamente o tamanho da mídia original, mostrando milésimos; decidir entre tempo real ou segundos cheios.
- **Auditoria (17 vídeos, 27 itens em playlists):** nenhum item tinha o tempo exato. A tabela `media` não guardava duração; o painel estimava pelo `<video>` (inteiro arredondado; MP4 fragmentado não é lido -> 10 s padrão). Itens das playlists reais antes x depois (s): HOTEL MAXSUEL #0 HORIZONTAL 3 58->45 (real 44,587), #3 HORIZONTAL 1 63->64 (64,000; cortava 1 s), #4 HORIZONTAL 3 10->45 (cortava 34,5 s), #5 HORIZONTAL 2 15->10 (10,000), #6 PARATESTE 10->31 (30,601), #7 PARATESTEUIYH 10->31 (30,080); Mídia indoor #0 ACADENIA 1 10->7 (6,928), #1 PARATESTEUIYH 20->31, #2 PARATESTE 10->31, #3 ACADEMIA 2 16 (15,180), #4 ACADEMIA 3 18 (17,764), #5 ACADEMIA 4 14->15 (14,116); MODELO ACADEMIA FITNESS #0 ACADENIA 1 7 (6,928), #1 ACADEMIA 2 15->16 (15,180), #2 ACADEMIA 3 23->18 (17,764), #4 ACADEMIA 4 13->15 (14,116; cortava 1,1 s), #5 ACADEMIA 5 15 (14,907), #6 ACADEMIA 6 12 (11,171), #7 ACADEMIA 7 15 (14,997). Playlists de teste (F17/Homolog) mantidas.
- **Decisão:** tocar pelo tempo REAL (com milésimos), sem mudar o contrato do Player. `playlist_items.duration` segue inteiro em segundos (Players 1.0/5.3.x da frota continuam lendo), e recebe o segundo cheio para cima; o Player 5.5.1 toca min(configurado, real) = exatamente a duração real (nem corta o final, nem sobra tela parada). A duração exata fica em `media.duration_ms` (coluna nova, aditiva) — mesma régua do ExoPlayer (maior entre `mvhd` e trilhas; ACADEMIA 3 = 17764 ms, igual ao medido no Player).
- **Correção:** migração `20261236` (coluna + preenchimento dos 17 vídeos + itens das playlists reais). Painel: `mp4Duration.ts` lê a duração exata das caixas do MP4 no próprio navegador (inclusive fragmentado); Upload mostra "Duração real: 17,764 s — a tela toca o vídeo inteiro" (ou avisa o corte) e grava `duration_ms`; Lista de Reprodução (tela e editor da playlist) mostra ao lado do tempo o que a tela toca com milésimos (verde = inteiro, amarelo = "corta"); vídeo novo na lista entra com o segundo cheio da duração real.
- **Prova:** leitor TS conferido nos 17 arquivos reais (mesmos valores do parser de referência); banco pós-migração com os 19 itens reais = ceil(real); navegador: itens de teste em 6 s mostram "corta · 30,080 s", ao digitar 31 vira "30,080 s" (toca inteiro), nada salvo. Testes: `mp4Duration.test.ts` (6), `uploadDialogDuration.render.test.tsx` (8), `uploadMediaDuration.test.ts`.

### F-62 — Teste da logo do Android falhando: o teste exigia um print do Android Studio (TESTE ERRADO) — DONE
- **Sintoma:** `visual-identity-assets.test.ts` #10 falhava (`expected 383 to be 1024`), única falha da suíte.
- **Causa raiz:** o teste (2026-09-17) fixou 1024x277 como "logo canônica", mas o arquivo com essas medidas (commit 9cb9bd3, 2026-02) era um PRINT da tela de erro de build do Android Studio salvo como `res/drawable/logo.png`. Em 2026-09-23 (d3c1a0c, 5.2.4) ele foi trocado pela logo oficial SOBRE MÍDIA (383x207), correta, e o teste ficou apontando para o print.
- **Correção:** o teste passa a exigir a logo oficial (383x207) e bloqueia o print (hash `60ada7fa40…`). Nenhuma imagem mudou.
- **Prova:** com a logo oficial: 11/11; recolocando o print temporariamente: o teste #10 falha (depois restaurado, sem diff).

### F-63 — Painel espremido no tablet: menu lateral fixo sem opção de fechar (BUG de responsividade) — DONE (Fase 1 do plano de Dashboards)
- **Sintoma (foto do proprietário, tablet 800 px):** botões e cards espremidos, títulos quebrados no meio da palavra, botões cortados.
- **Causa raiz (medida no navegador a 800 px):** os 4 layouts (Workspace Owner/Admin, CRM Representante, Gestor, Portal do Anunciante) mostravam o menu fixo a partir de 768/1024 px sem botão de fechar: 256 px de menu, 544 px de painel, e as grades das páginas usam o tamanho da TELA (md/lg), não o do painel -> cards de 149 px com títulos em 3-4 linhas.
- **Correção:** menu fixo só a partir de 1280 px, recolhível para barra de ícones (72/64 px, com dica e bolinha de não lidas) e lembrado por navegador (`useSidebarCollapsed`, chave por layout); abaixo de 1280 px o botão ☰ abre o menu por cima do conteúdo (gaveta), sem espremer o painel. `Logo iconOnly`. Nenhuma rota, guarda ou permissão alterada.
- **Prova:** painel a 800 px: 544 -> 800 px; gaveta abre e fecha ao navegar; 1440 px: recolher 256 -> 72 px (painel 1176 -> 1360) e continua recolhido após recarregar; sem rolagem lateral em 360/390/768/1024/1280/1920 (Workspace e Gestor). Portal validado por teste de renderização (conta de anunciante de teste exige troca de senha). Testes: `collapsibleSidebar.render.test.tsx` (3); regressão `centro-controle` atualizada (o teste congelava o texto `w-64 bg-slate-950`; agora verifica o menu próprio do Portal com 256/72 px). Suíte completa: 1490/1490.

### F-64 — "Central do Dia" do Owner/Admin substitui a tela inicial estática (FEATURE, Fase 2) — DONE
- **Antes:** Corporate Command Center 100% estático (Zero Trust, Cloudflare R2, Tenant) — nenhuma informação de trabalho.
- **Agora:** faixa de alertas (telas offline > 10 min, cobranças vencidas, vencendo em 7 dias, aprovações pendentes, mensagens não lidas — cada uma leva à tela onde se resolve) + 9 cards com "Expandir" e "Ver tudo": Financeiro do mês (recebido x previsto, a receber, vencido, recebimentos 30 dias), Cobranças (vencidas e a vencer, clicáveis até a cobrança), Telas (online/offline/sem playlist, offline clicáveis), Representantes (ranking do mês pela mesma RPC da tela Desempenho), Comercial (funil e contratos a terminar em 30 dias), Exibições (hoje e 7 dias), Agenda de hoje, Aprovações e mensagens, Atividade recente. Atualiza a cada 60 s. Grade `auto-fill minmax(19rem)`: 1 coluna no celular, 2 no tablet, 3 no notebook, 5 em 1920. Cards técnicos movidos para Configurações (OWNER/ADMIN).
- **Dados:** migração `20261237` — `fn_dashboard_resumo_owner` (SECURITY INVOKER: RLS de cada tabela vale; trava `is_central_privileged()`; anon negado). Prova de isolamento: Owner real -> 10 telas do seu tenant; Owner/Admin de homologação -> só o próprio tenant (3 / 0 telas); Representante e Anunciante -> `SEM_PERMISSAO` (sem a trava recebiam o resumo inteiro — por isso ela existe).
- **Testes:** `centralDoDia.test.tsx` (5: alertas, formatação, card expande/leva à tela, tela inteira com destinos de todos os cards); navegador: todos os cards com dados reais, clique na tela offline abre a tela.

### F-65 — "Central do Dia" dos demais perfis (FEATURE, Fase 3) + números fixos em 0 no painel do Gestor (BUG §6) — DONE
- **Representante (/representantes):** bloco "Seu dia" no topo (o conteúdo antigo continua igual): alertas (cobranças vencidas da carteira, contratos aguardando assinatura/pagamento, propostas em rascunho, cobranças vencendo, mensagens) + cards Minhas propostas, Meus contratos, Cobranças da carteira, Minha carteira, Agenda de hoje. Migração `20261238` `fn_dashboard_resumo_representante` (SECURITY INVOKER + filtro pelo representante de auth.uid(); sem representante -> SEM_PERMISSAO). Conferido com o banco: e2e-rep 20 propostas / 21 clientes = contagem direta; anunciante bloqueado. Abas do painel antigo passam a quebrar linha no celular (cortavam a 390 px).
- **Gestor de Mídias (/dashboard):** os 4 números do topo (Telas Ativas, Playlists, Mídias, Agendamentos) estavam FIXOS em "0" no código (violação AGENTS.md §6). Substituídos pela Central do Dia com dados reais: alertas (telas offline, sem playlist, dia sem exibição, mensagens) + cards Minhas telas, Exibições (hoje/7 dias das SUAS telas), Playlists (em uso e itens com agendamento), Mídias (com a duração exata F-61). Migração `20261239` `fn_dashboard_resumo_gestor` (mesmo recorte das telas completas: user_id = auth.uid()). Conferido: 4 telas / 3 playlists / 14 mídias = contagem direta. Resumo da frota e comandos remotos preservados.
- **Anunciante (/portal):** "Seu dia" acima das ações rápidas: alertas de faturas vencidas/a vencer e mensagens + cards Faturas e Minhas campanhas. Migração `20261240` `fn_dashboard_resumo_anunciante` (só o cliente de auth.uid()). A RLS de `contratos` não libera leitura ao anunciante (o portal usa `get_kpis_portal_anunciante`): contratos ficaram fora do resumo e a política NÃO foi alterada. Conferido: dois anunciantes veem só as próprias faturas (R$ 300 / R$ 450); representante bloqueado.
- **Financeiro e Supervisor:** na Central do Dia do Workspace veem só os cards e alertas da própria área (`cardsDoPerfil`, fonte oficial do perfil `perfil.nome || is_owner`); Owner/Admin/Gerente/Gestor veem tudo.
- **Testes:** `centralDoDiaPerfis.test.tsx` (7: visão por perfil, alertas de cada perfil, destinos dos cards dos 3 painéis); navegador: Representante e Gestor com dados reais a 390/800/1440 px sem nada fora da tela.

### F-66 — Widget Engine W1: correções de produção (relógio fora de Brasília, Links Externos sem salvar, widget desativado tocando) — DONE (Player 5.5.2 + migração 20261241)
- **Preflight forense (read-only)** do Widget Engine concluído em 2026-09-25 (matriz completa no relatório ao proprietário). Achados QUEBRADO/AJUSTE priorizados neste micro-gate.
- **Relógio (invariantes 11/12):** o Player usava o fuso descoberto por IP ou o do aparelho (`zone()`) e a hora do sistema (`TextClock`); a web usava o fuso/relógio do navegador. Agora: `BrasiliaTime` (Android) e `brasiliaTime.ts` (web) calculam sempre em `America/Sao_Paulo` a partir do instante UTC corrigido — Android `TimeManager.utcMillis()` (NTP), web `fn_server_now()` (hora do servidor, compensando metade da ida-e-volta). Atualização agendada na virada exata do segundo/minuto (sem deriva). Selo "HORÁRIO DE BRASÍLIA" no widget.
  - Prova automatizada: instante UTC fixo 17:37:52Z -> "14:37:52 / SEXTA-FEIRA · 25 DE SETEMBRO DE 2026" com o aparelho em UTC, Tóquio, Nova York, Lisboa, Manaus e São Paulo; virada do dia 02:59:59Z -> 23:59:59 do dia 25 e 00:00:00 de SÁBADO 26; virada de segundo/minuto (`BrasiliaTimeTest` 4, `brasiliaTime.test.ts` 4, rodado com TZ do processo em Asia/Tokyo e UTC).
  - Prova no emulador: aparelho em Asia/Tokyo marcando 03:41:03 -> widget exibindo 15:41:03 (Brasília). Sem ANR do app e sem quadros pulados com o relógio na tela (um ANR "onStopJob" do WorkManager ocorreu só na abertura a frio logo após a troca de fuso do emulador, antes do widget; na segunda abertura, 0 ANR do app).
- **Links Externos:** a tela grava `external_links.embed_code`, coluna inexistente -> `42703` e nenhum link salvava (tabela vazia). Coluna criada (aditiva). Prova: inserção igual à da tela -> 201 (registro de teste apagado).
- **Widget desativado:** `get_player_playlist_for_screen` enviava widgets com `is_active = false`. Agora o item não é enviado (contrato do payload inalterado). Prova em transação desfeita: ativo -> enviado (1), desativado -> 0, demais 5 itens intactos. Permissões da função preservadas.

### F-67 — Widget Engine W2: fundação (Galeria de Widgets, Meus Widgets completo, fundo referenciado e protegido) — DONE (painel; sem mudança de banco/Player)
- **Galeria de Widgets ≠ Meus Widgets:** nova aba "Galeria de Widgets" = catálogo de MODELOS (`src/lib/widgetCatalog.ts`, 11 modelos: Relógio, Clima, RSS, Clima Futurista, Relógio Futurista, Institucional, Oferta, Publicidade, Social, YouTube, Instagram). Só os 3 que o Android Player já desenha podem ser criados; os demais aparecem "Em breve"/"Em construção" (nada dado como pronto só por existir na tela). "Usar este modelo" abre o formulário já no tipo; o modelo fica em `widgets.config.template` (mesma tabela, sem estrutura paralela; widgets antigos = modelo clássico do tipo).
- **Meus Widgets:** prévia (horizontal/vertical), editar, duplicar (mesma configuração e referência de fundo, sem copiar o arquivo), ativar/desativar direto no card (desativado sai das telas — W1), excluir; card mostra tipo, modelo e fundo.
- **Fundo como asset referenciado:** a identidade do fundo é o arquivo no R2 (`chaveDoFundo`: um arquivo, vários widgets). A Galeria de Fundo bloqueia excluir imagem em uso e lista os widgets que a usam (antes a exclusão quebrava esses widgets em silêncio). Sem tabela nova de assets (decisão: não criar um segundo sistema de assets; a pasta do R2 continua sendo a Galeria).
- **Prova (navegador, owner de homologação):** catálogo 11 modelos / 3 disponíveis; widget criado pelo modelo aparece em Meus Widgets com "Relógio + Data"; duplicar cria "(cópia)"; switch desativa; prévia mostra fundo e "HORÁRIO DE BRASÍLIA"; excluir o fundo em uso é bloqueado com "Esta imagem é o fundo de: W2 Relógio teste (cópia), W2 Relógio teste" e a imagem permanece. Dados de teste removidos. Testes: `widgetFoundation.test.tsx` (6).

### F-68 — Widget Engine W3: Clima Futurista (painel + Player 5.5.3) — DONE
- **Dados separados do visual:** web `src/lib/weatherData.ts` e Android `WeatherText.parseForecast` leem a mesma resposta da Open-Meteo (atual + bloco `daily`: máxima, mínima e 6 dias, fuso America/Sao_Paulo); local com UF ("Recife — PE", BigDataCloud, ignora "Região Metropolitana"). Os modelos só apresentam.
- **Modelo "Clima Futurista":** identidade SOBRE MÍDIA (#22004A/#5D1BFF/#8A2EFF, brilho #B04DFF, selo amarelo #FFD400 "CLIMA AGORA"), cidade, ícone, temperatura com glow, chips MÁX/SENSAÇÃO/MÍN e 5 dias em painéis de vidro ("HOJE" destacado). Com foto da Galeria, véu roxo em gradiente garante a leitura. Estados: carregando / pronto / indisponível ("Clima indisponível no momento" — nunca tela vazia). Web: `WeatherFuturista.tsx` (prévia e player web; medidas relativas ao contêiner — `container-type: size`). Android: `buildWeatherFuturista` (+ `fundoMarca`/`cabecalhoMarca` reutilizáveis). Catálogo marca o modelo como disponível; o formulário tem seletor de Modelo.
- **Achados no teste:** (1) o cache de clima do aparelho guardava respostas da versão anterior, sem previsão, por 15 min -> chave `weather2:` (respostas antigas não são reaproveitadas); (2) o brilho da temperatura era recortado e desenhava um retângulo -> raio menor + padding igual ao raio.
- **Prova:** prévia no painel (horizontal e vertical com foto) com dados reais de Recife; widget salvo com `config.template = weather-futurista`, latitude e fundo; no emulador (Player 5.5.3) cidade, 27 °C, chips e 5 dias corretos, 0 ANR. Testes: `WidgetLogicTest` +4 (previsão, ausência de previsão, rótulo dos dias, modelo), `weatherData.test.ts` (3). Dados de teste removidos.

### F-69 — Widget Engine W4: Relógio Futurista (painel + Player) — DONE
- Modelo "Relógio Futurista" sobre a base do W1 (sempre Horário de Brasília, relógio sincronizado): fundo e cabeçalho da identidade (reuso de `fundoMarca`/`cabecalhoMarca` do W3), selo amarelo "HORÁRIO DE BRASÍLIA", saudação, hora grande com glow (sem recorte), data longa em pílula; aceita foto da Galeria com véu roxo. Web `ClockFuturista.tsx` (prévia e player web) e Android `buildClockFuturista`; catálogo marca como disponível.
- **Prova:** prévia no painel = 16:09 com Brasília 16:09; emulador (aparelho em UTC) 19:10:56 -> widget 16:10:56 e, 16 s depois, 19:11:12 -> 16:11:12 (andando e virando o minuto), 0 ANR. Dados de teste removidos.

### F-70 — Widget Engine W5: QR Code gerado na hora (painel + Player) — DONE
- **Uma regra de conteúdo nos dois lados:** web `src/lib/qrCode.ts` e Android `widget/QrCode.kt` aceitam só `https://`/`http://`, `tel:`, `mailto:` e domínio sem esquema (vira `https://`), até 1000 caracteres; qualquer outra coisa (ex.: `javascript:`) não gera QR — o widget simplesmente não mostra o bloco, nunca quebra.
- **Sem imagem salva:** o QR é desenhado a partir de `widgets.config.qrConteudo` (web: pacote `qrcode`, SVG; Android: `com.google.zxing:core` 3.5.3, bitmap), correção de erro M, margem 1, módulos #22004A sobre branco. Não cria asset nem tabela.
- **Testes:** `qrCode.test.ts` (3: conteúdos aceitos/recusados, SVG gerado), `QrCodeTest` (4, inclusive ida-e-volta: o QR gerado é LIDO de volta pelo decodificador do zxing com o mesmo texto).

### F-71 — Widget Engine W6: modelo Institucional / Aviso (painel + Player 5.5.4) — DONE
- Novo tipo `institutional` na MESMA tabela `widgets` (tipo + `config`; sem estrutura paralela): selo, título, texto, até 6 linhas "rótulo — valor" (horários, preços de serviço, avisos), contato, endereço, site, chamada (botão) e QR com legenda. Formulário valida título obrigatório e QR permitido (F-70). Aceita foto da Galeria com véu roxo.
- Visual da identidade SOBRE MÍDIA (reuso de `fundoMarca`/`cabecalhoMarca`/`vidro`/`pill`); horizontal = texto + QR lado a lado, vertical = empilhado. Web `InstitutionalWidget.tsx` (prévia e player web); Android `buildInstitutional` + `WidgetKind.INSTITUTIONAL` (widgets antigos inalterados).
- **Prova:** widget "Horário de funcionamento" criado pelo painel (owner de homologação), prévia horizontal e vertical com QR; na tela de homologação o Player desenhou título, texto, 2 linhas de horário, contato/site, chamada "Matricule-se já" e QR com legenda; 0 ANR. Testes: `WidgetLogicTest` +1 (leitura do modelo), `widgetFoundation.test.tsx` (catálogo com Institucional disponível). Playlist de homologação restaurada e widget de teste apagado.

### F-72 — Widget Engine W7: widget de Oferta a partir do cadastro de ofertas (painel + Player 5.5.5 + migração 20261242) — DONE
- **Sem duplicar preço/produto:** o widget guarda só `config.ofertaId`. Produtos, preços, desconto e validade vêm de `ofertas`/`oferta_itens`/`produtos` (o mesmo cadastro da tela Ofertas do Portal). Painel: `src/lib/ofertaWidget.ts` lê a oferta com a permissão de quem está logado (RLS); o formulário lista as ofertas visíveis e avisa quando a escolhida não está no ar.
- **Até a tela:** `get_player_playlist_for_screen` passa a enviar `config` resolvido (`fn_widget_config_resolvido`: gravado + `oferta` atual de `fn_widget_oferta_dados`, até 6 itens, só produtos ativos) — NUNCA gravado no widget. Como o Player monta o hash do item pela URL do config, preço novo = item novo, sem mudar o sync. Players antigos ignoram a chave (`ignoreUnknownKeys`).
- **Nunca preço vencido:** oferta fora do ar (status fora de APPROVED/SCHEDULED/PUBLISHED — a regra da tela Ofertas — fora das datas no dia de Brasília, ou sem itens) não vai para a tela (`fn_widget_pode_exibir`); o Player também confere a data (Brasília) para o caso offline e mostra "Novas ofertas em breve" sem preço. O sync de 60 s do Player pega as viradas de data.
- **Atualização automática:** gatilhos em `ofertas`, `oferta_itens` e `produtos` tocam só as playlists com widget daquela oferta (Realtime -> Player ressincroniza, mesmo caminho do F-58).
- **Visual:** identidade SOBRE MÍDIA; 1 produto = destaque (foto, selo -%, nome, marca/unidade, "DE R$ X POR", preço de varejo com centavos no alto); 2 a 6 = grade (3 colunas na horizontal, 2 na vertical); QR opcional; "Válido até dd/mm". Web `OfferWidget.tsx`; Android `buildOffer` + `widget/Oferta.kt` (regras testáveis).
- **Prova:**
  - Banco (transações desfeitas): oferta vigente enviada com título e preço atual e nada gravado no widget; preço alterado chega; vencida, rascunho e sem itens NÃO são enviadas; demais 5 itens intactos. Gatilhos: item/produto/oferta tocam a playlist, outra oferta não. Payload das 8 telas idêntico antes/depois da migração.
  - Painel: widget criado pela Galeria com a oferta real; prévia horizontal e vertical com dados do cadastro; `widgets.config` = só `ofertaId`/QR.
  - Emulador (5.5.5): oferta desenhada com R$ 14,90; preço mudado no cadastro para 12,90 + 3 produtos novos -> em ~2 s o Player recebeu o aviso do Realtime, ressincronizou e mostrou a grade com 12,90 (-35%); 0 ANR.
  - Testes: `ofertaWidget.test.tsx` (4), `OfertaWidgetTest` (3). Dados de teste apagados, playlist restaurada.

### F-73 — Widgets nativos montados na orientação errada (BUG, Player) — FIXED (5.5.5)
- **Sintoma:** no teste do W7, a oferta em tela deitada saiu empilhada e o preço ficou fora da tela; revendo o W6, o Institucional também tinha saído empilhado (não percebido na homologação do F-71).
- **Causa raiz (log):** `render OFFER 1080x2138 (container 0x0)` — o widget é montado antes do contêiner ser medido e `sizeOf` caía no tamanho do DISPLAY, que não é o do canvas do Player quando ele está girado (celular, totem na TV Box). Efeito em todos os widgets: modelo na orientação errada e fundo vertical escolhido em tela deitada.
- **Correção mínima (só no motor de widgets):** usa o ancestral já medido mais próximo (medidas no próprio canvas); display só em último caso. Log de diagnóstico do tamanho mantido.
- **Prova:** depois: `render OFFER 2204x1080`; Institucional refeito na tela = texto à esquerda e QR à direita (igual à prévia do painel); relógio/clima usam o menor lado (inalterado). 0 ANR.

### OPEN FINDINGS registrados no W7 (fora do escopo, não alterados)
- **OF-W7-1 — Encarte nunca lista ofertas:** `customerCommerce.service.ts > listarOfertasParaEncarte` filtra `status = 'ATIVA'`, valor que a constraint `ofertas_status_check` não permite -> sempre vazio. Correção sugerida: usar os status no ar (APPROVED/SCHEDULED/PUBLISHED). Requer validar a tela Encarte do Portal.
- **OF-W7-2 — `tsc --noEmit` com 185 erros pré-existentes** (tipos gerados do Supabase desatualizados: CRM, MediaUploadDialog, ExternalLinks, testes CRM). Nenhum nos arquivos dos widgets; o build do Vercel (vite) não depende disso. Correção: regenerar `types.ts` e ajustar os usos, em micro-gate próprio.

### F-74 — Widget Engine W8: widget de Publicidade a partir da campanha (painel + Player 5.5.6 + migração 20261243) — DONE
- **Sem duplicar criativo:** o widget guarda só `config.campanhaId` (+ chamada e QR próprios do widget). Título, datas, status e criativos vêm de `campanhas`/`campanha_midias` (o mesmo cadastro do Portal; arquivos no bucket público `campanhas_midia`). Painel: `src/lib/campanhaWidget.ts` (RLS de campanhas); formulário lista as campanhas e avisa quando a escolhida não está no ar ou não tem criativo em imagem.
- **Até a tela:** `fn_widget_config_resolvido` ganhou o ramo `advertising` (`fn_widget_campanha_dados`: até 6 criativos em IMAGEM, URL pública igual à do painel). `get_player_playlist_for_screen` NÃO mudou (já usa os helpers do W7). Vídeos da campanha ficam fora do widget (vão como mídia comum).
- **Só no ar:** status APPROVED/ACTIVE, não excluída (`deleted_at`), dentro das datas no dia de Brasília e com ao menos 1 criativo; senão o item não vai para a tela. Player confere de novo (offline) e mostra "Anuncie aqui" sem criativo.
- **Atualização automática:** gatilhos em `campanhas` e `campanha_midias` tocam só as playlists com widget daquela campanha.
- **Visual:** identidade SOBRE MÍDIA; criativo inteiro (sem corte) + coluna com título, chamada e QR (horizontal) ou faixa abaixo (vertical); 2+ criativos alternam a cada 8 s com fade (mesmo tempo no painel e no Player).
- **Prova:**
  - Banco (transações desfeitas): ativa enviada só com a imagem (vídeo fora), URL pública correta, chamada, nada gravado no widget, oferta do W7 continua indo no mesmo payload; novo criativo toca a playlist, outra campanha não; pausada, vencida, excluída e só-vídeo NÃO vão. O primeiro teste usou `current_date` (UTC, 01:34 do dia 26) e a regra respondeu pelo dia de Brasília (25) — prova acidental da virada de data correta. Payload das 8 telas idêntico antes/depois da migração.
  - Ponta a ponta com campanha REAL (linha + 2 criativos enviados ao bucket como o Portal faz): widget criado pela Galeria, prévia com os criativos alternando; `widgets.config` = só referência; emulador (5.5.6) com criativo + título + "Compre já" + QR e, 9 s depois, o 2º criativo; campanha pausada no cadastro -> aviso do Realtime em ~1 s e a publicidade saiu da tela (60 s só com as 5 mídias). 0 ANR do app.
  - Observação: um criativo de 5,5 MB passou do limite de 4 s na primeira carga (emulador recém-ligado); o widget mostrou o que tinha e, na volta seguinte, os dois vieram do cache (Glide continua o download). Recomendação (não bloqueante): comprimir criativos no envio do Portal, como a Galeria de Fundo faz.
  - Testes: `campanhaWidget.test.tsx` (3), `CampanhaWidgetTest` (2). Dados de teste (campanha, criativos no bucket, widget) apagados; playlist restaurada.

### F-75 — Widget Engine W9: YouTube (player oficial), Instagram e Conteúdo Social (painel + Player 5.5.7) — DONE
- **YouTube só pelo player OFICIAL:** o widget guarda o link; `src/lib/youtube.ts` e `widget/Social.kt > YoutubeLink` (mesmas regras, testadas dos dois lados) aceitam vídeo, Shorts, live, embed, playlist e id de canal "UC..." (vira a playlist de envios); recusam @handle (exige API), outros sites e domínios falsos. Toca pelo embed `youtube-nocookie.com` mudo, sem controles e em loop — nada é baixado ou raspado.
  - Web: iframe (prévia e player web) com estados carregando / link inválido / sem internet.
  - Player: WebView criado SÓ para o item, com página de origem https (o YouTube recusa embed sem origem), sem navegação para fora do player, sem acesso a arquivo; destruído quando o item sai da tela (TV Box fraca não acumula vídeo/memória). Sem internet ou erro da página principal: cartão "Vídeo indisponível…" (nunca tela preta).
- **Instagram e Conteúdo Social com o que o usuário envia:** imagem do post (upload ou Galeria de Fundo), perfil (@), autor, título, texto e QR; rede escolhida no Social (Instagram, Facebook, TikTok, LinkedIn, X, geral), Instagram sempre Instagram. A tela não busca nada na rede social. A imagem do post entra na proteção da Galeria de Fundo (não pode ser apagada em uso — W2).
- **Galeria de Widgets completa:** os 11 modelos agora são desenhados pelo Player (nenhum "Em breve").
- **Prova:** painel — YouTube reconhecido e tocando na prévia pelo player oficial; Instagram com imagem da Galeria, perfil, título, texto e QR; `widgets.config` só com o que o usuário informou. Emulador (5.5.7): Big Buck Bunny tocando no player oficial (mudo) dentro do widget; post do Instagram com imagem, avatar no degradê do Instagram, @perfil, título, texto e QR; rede do aparelho desligada -> "Vídeo indisponível sem internet" e religada depois. 0 ANR / 0 crash. Testes: `youtubeSocialWidget.test.tsx` (6), `SocialYoutubeWidgetTest` (2), catálogo atualizado. Widgets de teste apagados; playlist restaurada.
- **Nota de teste (W8, registrada por transparência):** numa execução completa concorrente (emulador + Vite + Gradle + edições em `src`), o teste "nenhum token administrativo (sbp_) exposto em código frontend" falhou 1 vez. Investigado: nenhum `sbp_` em código de runtime, nas alterações (staged/working), em arquivos novos nem nos commits do dia; o teste passa isolado e as suítes de regressão+segurança passaram (272/272). Tratado como leitura concorrente transitória; a suíte completa final confirma.

### OPEN FINDINGS registrados no W9 (fora do escopo, não alterados)
- **OF-W9-1 — Links Externos não chegam à tela:** `playlist_items.external_link_id` existe e o Player tem o ramo de link, mas `get_player_playlist_for_screen` não envia `external_link` e o motor nativo mostra "Widget não suportado" para páginas web. Hoje 0 links cadastrados (sem impacto). Correção exige decidir quais páginas podem abrir na TV (WebView com lista de domínios permitidos) + RPC aditiva; para vídeo do YouTube usar o widget YouTube (W9).
- **OF-W9-2 — Instagram oficial automático (oEmbed/Graph API)** exige app e token da Meta (não existem no projeto). Entregue o modelo por imagem enviada (sem raspagem). Automatizar requer o proprietário criar o app Meta e aprovar as permissões.

### F-76 — Widget Engine W10: reauditoria final (2026-09-26) — DONE
| Modelo | Fonte dos dados (sem duplicar) | Painel | Player nativo | Prova |
|---|---|---|---|---|
| Relógio clássico / Futurista | Horário de Brasília (NTP no Player, `fn_server_now` na web) | ✔ | ✔ | F-66, F-69 |
| Clima clássico / Futurista | Open-Meteo + local com UF (cache offline) | ✔ | ✔ | F-68 |
| Notícias (RSS) | feed do usuário (cache offline) | ✔ | ✔ | pré-existente |
| Institucional / Aviso | `widgets.config` | ✔ | ✔ | F-71 (+F-73) |
| Oferta em destaque | `ofertas`/`oferta_itens`/`produtos` resolvidos no servidor | ✔ | ✔ | F-72 |
| Publicidade | `campanhas`/`campanha_midias` resolvidos no servidor | ✔ | ✔ | F-74 |
| Conteúdo Social / Instagram | post enviado pelo usuário (imagem da Galeria) | ✔ | ✔ | F-75 |
| YouTube | player oficial (embed) | ✔ | ✔ (WebView do item) | F-75 |
| QR Code (todos os modelos) | gerado na hora | ✔ | ✔ | F-70 |
- **Invariantes conferidas:** relógio sempre em America/Sao_Paulo; nenhuma cópia de produto, preço, campanha ou criativo (widget guarda só referência — conferido em `widgets.config`); oferta/campanha fora do ar nunca vai para a tela (servidor) e o Player confere a data de Brasília offline; mudança no cadastro ressincroniza as telas via Realtime (provado ~1-2 s); Galeria de Widgets ≠ Meus Widgets; fundo/imagem em uso protegidos; sem raspagem de rede social.
- **Banco:** helpers `fn_widget_*` só executáveis pelo dono (API pública: 401 permission denied); funções de gatilho não publicadas pela API (404); 6 gatilhos de ressincronização ativos; `get_player_playlist_for_screen` com permissões preservadas; payload das 6 telas de produção idêntico do início ao fim dos micro-gates (as 2 telas de homologação só mudaram os ids dos itens ao restaurar a playlist de teste).
- **Resíduos:** 0 ofertas/produtos/campanhas/criativos/widgets de teste; playlist de homologação restaurada (5 mídias); sessões temporárias apagadas.
- **Suítes:** web 1531/1531; Player JVM 190/190; APK debug 5.5.7 (versionCode 544) em `native-android-player/app/build/outputs/apk/debug/`.
- **Pendências (OPEN FINDINGS, não bloqueiam o Widget Engine):** OF-W7-1 (Encarte filtra status inexistente), OF-W7-2 (185 erros de tipo pré-existentes), OF-W9-1 (Links Externos não chegam à tela), OF-W9-2 (Instagram automático exige app Meta).
- **Ação do proprietário:** instalar/distribuir o APK 5.5.7 nas telas (widgets novos e a correção de orientação F-73 só valem nas telas com 5.5.4+; os modelos Oferta/Publicidade/Social/YouTube exigem 5.5.5–5.5.7). Recomendado validar em 1 TV Box canário antes da frota (AGENTS.md §14).

### F-77 — Biblioteca de Mídias (acervo oficial) + Minhas Mídias separada, integrada a Playlist/Tela/Player — DONE (migração 20261244, Player 5.5.8)
- **Auditoria (baseline 894c98a):** a única cadeia até o Player é `media -> playlist_items -> playlists -> screens`. O portal do Anunciante tem cadeia própria (`cliente_assets -> playlists_cliente -> cliente_playlist_itens -> publicar_playlist_cliente` que espelha em `media/playlist_items` -> telas do ponto contratado). `biblioteca_midias` existia vazia, sem pastas/Lixeira e sem ligação com playlists: NÃO usada nem alterada. O menu do portal chamava de "Biblioteca de Mídias" a mídia PRÓPRIA (`/portal/assets`).
- **Decisão:** o arquivo da Biblioteca é uma linha de `media` com `biblioteca = true` (Player inalterado; 1 arquivo, N referências). Novas: `biblioteca_pastas` (por empresa, Lixeira `deleted_at/deleted_by`) e `biblioteca_itens` (pasta <-> mídia; duplicar pasta = novas referências, sem copiar arquivo, numa transação). `cliente_playlist_itens` ganhou `biblioteca_media_id` (exatamente UMA origem: própria OU Biblioteca) e `publicar_playlist_cliente` entrega a MESMA mídia ao Player (sem espelho).
- **Segurança no banco:** administrar = OWNER/ADMIN do próprio tenant (`fn_biblioteca_admin`), por RLS + RPCs com checagem explícita; consumo = qualquer usuário do tenant, só nas playlists/telas que já pode alterar (painel: playlists/telas próprias — Owner/ADM: do tenant; portal: playlists do cliente e telas onde ele já publicou). Mídia da Biblioteca em uso numa playlist nunca é apagada de verdade (gatilho `tr_media_biblioteca_protege`; a Lixeira preserva e avisa). Conteúdo oficial NÃO gera a cobrança de "vídeo adicional" do portal (decisão registrada; 1 linha na RPC se o proprietário quiser cobrar).
- **Painel:** `/dashboard/biblioteca` (menu "Biblioteca de Mídias" abaixo de "Minhas Mídias") e `/portal/biblioteca` (portal: "Minhas Mídias" -> /portal/assets, "Biblioteca de Mídias" -> /portal/biblioteca). Mesma página: pastas com capa e contagem, busca global (nome, pasta, tags, descrição, tipo) mostrando a pasta de origem, filtros Todos/Vídeos/Imagens/Áudios, cartão com Preview / Adicionar à Playlist / Adicionar à Tela; Owner/ADM: Nova Pasta, Renomear, Duplicar, Excluir, Lixeira (restaurar / excluir de vez), Adicionar mídia (o MESMO uploader: R2 por URL assinada, thumbnail, duração exata), Editar (título/descrição/tags), Mover, Duplicar em outra pasta. Seletores de Playlist/Tela com busca no servidor (debounce) e seleção múltipla. "Minhas Mídias", editor de playlist, detalhe da tela e Analytics filtram `biblioteca = false` (não misturam).
- **Prova:**
  - Payload do Player idêntico nas 8 telas antes/depois da migração.
  - RLS como cada usuário real (transações desfeitas): Owner cria (duplicado/inválido/vazio recusados), envia, busca, duplica (só referência), Lixeira e restauração; ADM (não dono) edita; Anunciante e Gestor LEEM e todas as escritas diretas/RPCs de administração são negadas (INSERT 42501; UPDATE/DELETE 0 linhas); outro tenant não vê nem usa; purga preserva mídia em uso; DELETE direto bloqueado; 0 mídias duplicadas.
  - Anunciante: adiciona à playlist do portal (sem cobrança), publica e o Player recebe a MESMA mídia; "Adicionar à Tela" só lista a tela com publicação dele, recusa a alheia, republica e a tela recebe a mesma mídia (0 cópias). Mídia própria + Biblioteca na mesma playlist = origens distintas.
  - Painel real (Owner de homologação): pasta "Esporte Vídeos" criada (validação "a/b" recusada), vídeo enviado ao R2 com thumbnail e 14,997 s, "Adicionar à Tela" -> Tela Homolog A -> Realtime ~1 s -> Player 5.5.7 exibiu "Gol de Placa - Esporte 01" (14 840 ms de 14 837 planejados), proof-of-play COMPLETED; Duplicar, busca global com origem, Excluir -> Lixeira -> Restaurar -> Excluir de vez (mídia preservada: ainda na pasta original e na playlist). 0 ANR.
  - Testes: `biblioteca.test.tsx` (9), `uploadDialogDuration.render.test.tsx` (+2).
- **Limite do teste de interface do portal:** as contas de Anunciante disponíveis exigem troca de senha, cadastro PENDING ou onboarding pendente (regras existentes, não contornadas); o portal foi validado por renderização + provas no banco com o Anunciante de homologação.

### OPEN FINDINGS registrados na Biblioteca (fora do escopo, não alterados)
- **OF-BIB-1 — RLS de `screens` ampla demais:** `scr_select_own`/`scr_update_own` (`fn_player_can_access_screen`) liberam ler e ALTERAR qualquer tela do tenant para qualquer usuário do tenant, inclusive Anunciante (AGENTS.md §7). A Biblioteca não depende disso (restringe às telas próprias / publicações do anunciante). Correção exige revisão de RLS de telas com regressão de todos os perfis.
- **OF-BIB-2 — `biblioteca_midias` (tabela antiga, vazia) e `midia_versoes`** seguem sem uso; remover só com decisão do proprietário.
- **Fechamento da Biblioteca (F-77, 2026-09-26):**
  - Deploy: commit `c7712f6` na Vercel (READY; `/dashboard/biblioteca` e `/portal/biblioteca` 200; bundle com a Biblioteca). Migração 20261244 aplicada (2 tabelas com RLS, 9 políticas, 36 funções sem acesso anônimo, 8 índices, gatilho `tr_media_biblioteca_protege`, restrição `cpi_origem_unica`, 8 pastas iniciais por empresa).
  - APK Debug 5.5.8 (545), commit `fed1fff`, `native-android-player/app/build/outputs/apk/debug/app-debug.apk`, 15 755 651 bytes, SHA-256 `955aeb107f708acdd46490672f2adbd49bfeb6309c3330900cbc5e2615a45ee6`. Validado: SUPABASE_URL do projeto de produção, anon key = a atual (hash), papel anon, 0 ocorrência de service_role. JVM 190/190; web 1542/1542; build de produção OK.
  - Emulador (5.5.8): vídeo da Biblioteca exibido (14 842 ms de 14 837). 1 ANR no PRIMEIRO início logo após instalar (SplashActivity, "input dispatching timed out", carga do host 8,0 / CPU 54 % com Gradle+Vite+navegador); reproduzido com 3 inícios a frio seguidos: 0 ANR, 0 crash. Código do Player idêntico ao 5.5.7 (só versionCode). Ambiental.
  - Limpeza pelo fluxo real (Owner: Lixeira -> excluir de vez): o banco liberou vídeo + thumbnail (sem uso), Edge Function apagou do R2 (200; URLs públicas agora 404); 0 mídias/itens/pastas de teste; playlist de homologação restaurada.
  - **Observação operacional (não é regressão):** a tela real "ACADEMIA TELA 1" ficou sem aparelho vinculado: o aparelho que a exibia até 03:55 UTC passou a pedir "HOTEL MAXSUEL" às ~04:00 UTC (00:58–01:00 Brasília) e o Player o revinculou (regra existente da função do Player). A migração não altera aparelhos/vínculos e todos os testes que chamaram a função do Player foram desfeitos com o aparelho da própria tela. Conferir com o proprietário se a troca foi intencional.

### F-78 — Relógio e Clima: modelo único Futurista, cores à escolha, fundo opcional e capa viva (painel + Player 5.5.9 + migração 20261250) — DONE
- **Pedido do proprietário (2026-09-26):** "O Relógio Futurista tem que ser o único tema"; o Clima segue o mesmo comportamento; o usuário escolhe a cor na lateral direita da prévia e continua podendo usar imagem de fundo; a capa do widget é a imagem de fundo ou, sem ela, o próprio relógio/clima.
- **Catálogo:** "Relógio + Data" e "Clima" clássicos saíram; Relógio Futurista e Clima Futurista são os únicos modelos (a seção "Modelo" some sozinha). Widgets antigos aparecem e tocam como Futurista.
- **Cores:** `src/lib/widgetPaletas.ts` — 9 paletas prontas (Roxo SOBRE MÍDIA padrão, Azul Oceano, Turquesa, Verde Esmeralda, Pôr do Sol, Vermelho Rubi, Rosa Magenta, Dourado, Grafite) + Personalizada (qualquer cor; os tons são escurecidos até o texto branco ter contraste ≥ 4,5:1 no meio e ≥ 3,5:1 no fim). O widget grava `paleta`, `corBase` e as `cores` resolvidas; o Player lê `config.cores` (nova paleta não exige APK). Seletor `PaletaPicker` em 2 colunas à direita da prévia (só no formulário e só para Relógio/Clima).
- **Capa:** `CapaWidget` — imagem de fundo; sem ela, o próprio widget ao vivo nas cores escolhidas (Meus Widgets e Galeria de Widgets). Card mostra "Fundo: Cor: <paleta>".
- **Player:** `CoresWidget` (cores inválidas/ausentes -> padrão); `fundoMarca`/`cabecalhoMarca` aceitam as cores (demais widgets inalterados); Relógio/Clima sempre Futurista; renderizadores clássicos `buildClock`/`buildWeather` removidos (não eram mais chamados).
- **Migração 20261250:** 4 widgets passaram ao Futurista na paleta padrão mantendo o fundo (lista e rollback no arquivo); só as 2 telas com "HORA HOTEL" mudaram de payload (HOTEL MAXSUEL, com Player 5.5.7 que já desenha o Futurista, e Mídia indoor).
- **Prova:** painel — Galeria com 1 relógio/1 clima e capas vivas; Verde Esmeralda, amarelo personalizado (tom fechado, texto legível, selo branco), Azul Oceano salvo com capa viva; Clima em Pôr do Sol com dados reais. Emulador 5.5.9: relógio azul e clima Pôr do Sol idênticos à prévia; 0 ANR do app. Testes: `widgetPaletas.test.tsx` (7), `widgetFoundation.test.tsx` atualizado, `CoresWidgetTest` (3). JVM 193/193. APK 5.5.9 (546) SHA-256 `5da4dfd9c7fa073206e118affb7e9727ed0eeab5358b8a5a378044807dee251a` (15754724 bytes). Dados de teste apagados; playlist restaurada.

### F-79 — Conteúdo irregular no banco de produção: 11 jogos inventados + 30 notícias G1/GE — REMOVIDO com preservação forense
- **Origem:** um agente local fora do Claude Code, sem commit e sem transcrição, deixou rascunhos não versionados:
  - `supabase/functions/sports-engine-sync`, que tinha a lista fixa `BASELINE_FIXTURES`;
  - `supabase/functions/news-engine-sync`, com feeds da Globo;
  - `supabase/migrations/20261245`–`20261247` e `src/lib/contentEngine.ts`.
  Ele criou as tabelas `content_*` sem registro de migração e, em 26/09 entre 06:24 e 06:26 UTC, gravou 30 notícias e 11 jogos.
- **Classificação:**
  - Jogos: **FABRICATED**. `source = 'baseline'`, e nenhum confronto existe na data gravada, conforme cruzamento com openfootball CC0 e Wikipédia.
  - Notícias: **UNAUTHORIZED_SOURCE_FOR_CURRENT_CONTENT_PIPELINE**. São artigos reais da Globo, sem licença de reuso; 10 deles de 2018 a 2023.
- **Publicação:** nunca foram distribuídos nem exibidos: 0 exibições, 0 referências, nenhum código versionado lê as tabelas e as Edge Functions não foram publicadas.
- **Remoção:** transação atômica apenas sobre os 41 IDs inventariados, com o pós-commit em 0 + 0; as outras 187 tabelas ficaram com contagem idêntica.
- **Evidências:** `docs/engineering/evidence/F-79_limpeza_forense_conteudo/` (snapshots, manifesto, hashes, SQL executado, contagens antes e depois).
- **Mantidos e não alterados:** as tabelas e a estrutura `content_*` (4 competições, 10 categorias), que serão reavaliadas no Sports/News Engine. Os rascunhos da outra sessão seguem no disco, sem commit, e não são publicados enquanto não passarem por revisão.

### F-80 — SOBRE MÍDIA Sports Engine + Notícias de Esportes, a custo zero (migrações 20261251/20261252, Edge Functions, painel e Player 5.6.0) — DONE
- **Fontes:** as 4 oficiais (CBF, UEFA, LALIGA, Premier League) proíbem uso comercial ou coleta automática e não são usadas. As fontes adotadas são:
  - **openfootball** (CC0): Brasileirão 2026, Premier e La Liga 2026/27;
  - **Wikipédia** (CC BY-SA 4.0): validação das 3 ligas e fonte única da Champions, com cobertura PARTIAL e confirmação por 2 revisões com pelo menos 30 min de diferença;
  - **Agência Brasil** (CC BY 4.0): notícias de esportes, só texto, porque o feed não traz o crédito das fotos.
- **Contrato e regras:** `docs/engineering/SPORTS_ENGINE_CONTRATO.md`.
  - Resultado só é publicado quando as 2 fontes dão o mesmo placar.
  - Próximo jogo exige 2 commits iguais do openfootball e o confronto na Wikipédia.
  - Mudanças de horário, conflitos, goleadas, placar implausível e jogo em andamento não são publicados.
  - Sem placar ao vivo; UTC internamente e horário de Brasília na exibição.
  - O próprio banco recusa jogo publicado que seja LIVE/UNKNOWN ou FINISHED sem placar (`ck_csf_publicacao`).
- **Código:**
  - `supabase/functions/_shared/sports/*` e `_shared/noticias/rss.ts` (puros, testados);
  - Edge Functions `sports-engine-sync` e `news-engine-sync`, que substituíram os rascunhos com dados inventados e com feeds da Globo (os originais estão guardados em `evidence/F-79.../rascunhos_originais`);
  - pg_cron (15 min para esportes, 2x/h para notícias) → pg_net, autenticado por segredo no Vault.
- **Banco:** as tabelas `content_*` foram reaproveitadas como dado global (empresa NULL) e ganharam 4 tabelas de observabilidade: runs, saúde por fonte, snapshots (10 por fonte) e eventos. Escrita só por service_role. Os widgets são resolvidos no servidor, como Ofertas e Publicidade.
- **Linha W11 em `get_player_playlist_for_screen`:** o widget `sports` só vai para Player ≥ 5.6.0; aparelho antigo não recebe e não mostra "Widget não suportado".
  - Correção na 20261252: a versão vem de `screens.version` (heartbeat), porque `devices.app_version` fica parado — `initializeDeviceFleet` nunca é chamado (OF-F80-1).
  - Payload das telas antes/depois: 7/7 idêntico.
- **Painel:**
  - Galeria com Resultados do Futebol, Próximos Jogos, Jogos de Hoje e Notícias de Esportes, com capa viva;
  - formulário com competições, quantidade, filtro por time e cores (paleta);
  - Biblioteca de Mídias com a seção "Conteúdo automático", que abre o widget no modelo certo e segue o fluxo normal Playlist → Tela → Player; não aparece no portal do Anunciante.
- **Player 5.6.0 (547):**
  - `Esportes.kt` (sem java.time, pois o minSdk é 23), tipo SPORTS e `buildSports`: 4 jogos por página na horizontal, 6 na vertical, girando a cada 8 s; jogo já iniciado sai de "próximos" mesmo com cache antigo;
  - o widget de Notícias usa as manchetes prontas quando `origem = agencia-brasil`.
  - APK Debug SHA-256 `e416f6ac77fe23e8821106f6cf598dddf3387f6c49b04058c5cc0cb4fdbe5a9c` (15 765 748 bytes).
- **Prova real (26/09/2026):**
  - Coleta forçada em 28 s:

    | Competição | Jogos | Publicados | Pendentes |
    |---|---|---|---|
    | Brasileirão | 380 | 360 | 20 |
    | Premier League | 380 | 375 | 5 |
    | La Liga | 380 | 374 | 6 |
    | Champions | 144 | 144 | 0 |

    Nenhum conflito. Os pendentes são jogos passados sem resultado nas 2 fontes, mais 3 remarcações (29/07 → 02/10 e 03/10; 16/09 → 21/10) aguardando confirmação.
  - Exemplo: Flamengo 2×1 Bragantino (20/09, 18:30 de Brasília), commit `e674442` + revisão 73056133.
  - Notícias: 10 da Agência Brasil. Chamadas sem segredo recebem 401.
  - Cron automático: 200/SKIPPED (NORMAL) e notícias SEM_MUDANCA (ETag).
  - Emulador 5.6.0: Resultados (Athletico-PR 2×1 Bahia, Flamengo 2×1 Bragantino, Corinthians 1×3 Fluminense, Vitória 1×3 Cruzeiro) e Notícias de Esportes. 0 ANR/crash do app. Capturas em `evidence/F-80_sports_engine/`.
  - Dados de teste removidos; playlist de homologação idêntica à original.
- **Testes:** web `sportsEngine` (20), `noticiasRss` (5), `esportesWidget` (6), Biblioteca (+1); JVM `EsportesWidgetTest` (5), JVM total 198/198.

### OPEN FINDINGS do F-80
- **OF-F80-1:** `MainActivity.initializeDeviceFleet` nunca é chamado, então `devices.app_version`/`player_version` ficam desatualizados (ex.: o emulador aparece como 5.5.1 rodando 5.6.0). Não foi alterado (estrutura do Player). A trava W11 usa `screens.version`, que o heartbeat mantém.
- **OF-F80-2:** o openfootball atualiza de 2 a 3 vezes por semana, então resultados chegam com atraso de até ~4 dias. É o limite da fonte gratuita; não há dado inventado para compensar.
- **OF-F80-3:** o widget "Notícias (RSS)" comum ainda vem com o feed do G1 como padrão (`WidgetForm.getDefaultConfig`), e o usuário pode trocar. Recomenda-se decisão do proprietário sobre trocar o padrão pela Agência Brasil.
- **OF-F80-4:** os rascunhos `20261245`–`20261247`, `src/lib/contentEngine.ts` e a alteração em `src/lib/biblioteca.ts` são da outra sessão e continuam sem commit. Não devem ser aplicados: a 20261246 recriaria políticas por empresa e RPCs do modelo antigo.

### F-81 — "VIDEOS EM PE PARA MIDIA INDOR VARIADOS" transferidos para a Biblioteca de Mídias (empresa 7d62aaec) — DONE
- **Pastas criadas** com o nome exato de origem, pela RPC do botão "Nova Pasta":

  | Pasta | Arquivos |
  |---|---|
  | VIDEOS EM PE ACADEMIA | 9 |
  | VIDEOS EM PE HAMBURGUERIA | 10 |
  | VIDEOS EM PE LOJA VARIEDADES | 9 |
  | VIDEOS EM PE MERCADO | 6 |
  | VIDEOS EM PE PARA AÇAITERIA | 1 |
  | VIDEOS EM PE PARA AÇOUGUE E FRIGORIFICO | 9 vídeos + 2 imagens |
  | VIDEOS EM PE PARA PIZARARIA | 7 |
  | **Total** | **53 arquivos, 374,5 MB** |

- **Fluxo oficial:** diálogo "Adicionar mídia" da Biblioteca, com hash, duração exata, miniatura, URL assinada do R2 e `process-media`, seguido de `biblioteca_vincular_midias`. Feito no painel com a conta de TESTE `dbg.adm@sobremidia.test` (ADM da empresa, sessão por link mágico de admin, sem senha); a conta pessoal do proprietário não foi usada. Os arquivos chegaram à página por um servidor local temporário, encerrado ao final. A sessão foi apagada do disco e do navegador.
- **Títulos:** o diálogo exige um único nome para envio múltiplo, então cada item foi renomeado com `biblioteca_editar_item` para "<Segmento> NN" (Academia 01…, Hamburgueria 01…, Loja de Variedades…, Mercado…, Açaiteria…, Açougue e Frigorífico…, Pizzaria…), com descrição e tags do segmento. A numeração segue a ordem de gravação.
- **Proporção:**
  - As dimensões reais foram medidas em todos os arquivos: 576×1024, 720×1280, 1080×1920, 2160×3840 e imagens 608×1080 e 735×1041, todos verticais.
  - A Hamburgueria entrou como 16×9 porque o clique automático no "9x16" falhou. Foi corrigida por SQL pontual nos 10 IDs da pasta: a tabela `media` não tem política de UPDATE para o cliente, por projeto.
- **Miniaturas:** 11 vídeos ficaram sem miniatura, porque o navegador interno não desenhou o quadro durante o envio. Foram geradas do próprio vídeo publicado, enviadas por `get-upload-url` e gravadas em `thumbnail_url` (só onde era nulo).
- **Prova:**
  - 53/53 itens, com contagem por pasta igual à do disco; 53/53 em 9x16; 53 hashes distintos (0 duplicatas); 51/51 vídeos com duração exata; 53/53 com miniatura ou imagem; 53/53 URLs públicas com resposta 200; `biblioteca = true` em todos, sem aparecer em "Minhas Mídias".
  - A página da Biblioteca lista as 7 pastas com as contagens.
  - Player 5.6.0 no emulador reproduziu "Academia 01" (`show item=Academia 01 kind=VIDEO`), com 0 ANR/crash. Playlist de homologação restaurada, 7/7 telas iguais à linha de base. Evidência em `evidence/F-81_biblioteca_videos_em_pe/`.

### OPEN FINDINGS do F-81
- **OF-F81-1 (direitos de uso):** vários arquivos têm nome de baixadores de redes sociais (`ssstik.io_*` = TikTok, `PinDown.io_@Rezeptfood147_*` = Pinterest), o que indica conteúdo de terceiros. O uso comercial na Biblioteca oficial exige licença ou autorização dos autores; a decisão é do proprietário.
- **OF-F81-2 (compressão parada):** o workflow `compress-video` (repository_dispatch `novo_video`) não tem execuções, e todos os vídeos desde 25/09 ficam em `temp/`, inclusive os 7 anteriores a esta transferência. Eles tocam normalmente, mas "Açougue e Frigorífico 06" é 4K vertical (2160×3840, 174 MB), pesado para TV Box.
- **OF-F81-3 (pastas vazias):** 11 pastas vazias (Datas Comemorativas, Loterias, Sorteios, Apostas Esportivas, SOBREMÍDIA NEWS, Esportes, Futebol, Brasileirão, Champions League, La Liga, Premier League) foram criadas na empresa pela outra sessão. Não foram alteradas; o proprietário decide se ficam.
- **OF-F81-4 (diálogo de upload):** no envio múltiplo, todos os arquivos recebem o mesmo "Nome da Mídia", e as validações de nome, empresa e seguimento falham sem aviso visível. Registrado; a correção fica para a frente de UI, se o proprietário quiser.

### F-82 — Seletores "Selecionar Mídia / Widget / Link Externo / Playlist" (detalhe da tela) sem rolagem e gigantes — FIXED
- **Reprodução (1366×612):** a janela ficava com 1233 px de largura e as miniaturas com 382×215 px. O conteúdo tinha 958 px, mas só 406 px eram visíveis, com `overflow: hidden`, então não era possível rolar.
- **Causas:**
  1. a regra global `.flex, .grid { max-width: 100% }` em `src/index.css` anula `max-w-2xl`. Ela não foi alterada, porque é global;
  2. o `ScrollArea` com `flex-1` e sem `min-h-0` crescia até o tamanho do conteúdo em vez de rolar.
- **Correção mínima:** `src/components/screens/SeletorGrade.tsx`, com largura e altura por `style` inline, rolagem nativa (toque, roda do mouse e barra) e colunas automáticas. Os 4 diálogos de `ScreenDetails.tsx` passaram a usá-lo, com as mesmas ações de clique e avisos de lista vazia.
- **Prova no navegador:**

  | Tamanho | Colunas | Miniatura | Janela dentro da tela |
  |---|---|---|---|
  | PC 1366×612 | 5 | 175×99 | sim |
  | Tablet 768×1024 | 4 | 152×85 | sim |
  | Celular 375×812 | 2 | 145×82 | sim |

  Em 740×360, o conteúdo tem 499 px e a área visível 226 px; a lista rolou 273 px e a última mídia ficou visível. Widget e Link sem itens mostram aviso de lista vazia.

### F-83 — Capa em todos os widgets + imagem de fundo em todos (inclusive YouTube) — painel e Player 5.6.1 — DONE
- **Antes:**
  - Meus Widgets só tinha capa viva no Relógio, Clima e Esportes; os outros tipos sem fundo mostravam só um ícone apagado.
  - A Galeria só tinha capa nesses 3 tipos.
  - O YouTube não aceitava imagem de fundo (`suportaFundo: false`, e o Player não desenhava).
- **Capa (`CapaWidget`):**
  - usa a imagem de fundo quando existe;
  - senão, desenha o próprio widget (Relógio, Clima, Esportes, Notícias, Institucional, Oferta, Publicidade, Social, Instagram);
  - YouTube usa a miniatura oficial `i.ytimg.com/vi/<id>/hqdefault.jpg`, sem abrir o player;
  - Publicidade sem campanha mostra o estado real "Anuncie aqui";
  - Notícias, que usa texto de tamanho fixo, é desenhado em 640×360 e reduzido.
- **Galeria:** todos os 13 modelos têm capa (`src/lib/widgetExemplos.ts`). São dados reais quando existem sem configuração (relógio, clima, jogos confirmados, manchetes da Agência Brasil). Oferta, Institucional, Social e Instagram usam conteúdo de exemplo com o selo "EXEMPLO", que nunca vai para tela nenhuma.
- **Fundo no YouTube:**
  - Painel: formulário, prévia e Player web.
  - Player Android 5.6.1 (548), com `YoutubeLink.caixaSobreFundo`: com imagem, o vídeo 16:9 fica centralizado (até 94% da largura e 82% da altura) sobre o fundo da marca; sem imagem, tela cheia como antes. Players anteriores mostram o vídeo em tela cheia.
- **Prova:**
  - Galeria no navegador com os 13 modelos com capa.
  - Emulador 5.6.1 com o widget de teste "YouTube com fundo" (Big Buck Bunny, CC): fundo com véu da marca e vídeo centralizado, 0 ANR/crash. Widget de teste removido; playlist de homologação idêntica e 7/7 telas iguais à linha de base.
  - Testes: `widgetCapas` (5), JVM `YoutubeFundoTest` (2), JVM total 200/200.
  - APK 5.6.1: SHA-256 `6d20cea9657bf696f8ff9b5f0b78bb66d7cd4e77105f4941146fa63d163aa1e0` (15 765 980 bytes).
  - Evidência em `evidence/F-83_capas_widgets/`.

### F-84 — Dashboard do Owner/ADM na área Gestor de Mídias + dashboards que "só ficam carregando" — DONE
- **Antes:**
  - A área Gestor de Mídias (`/dashboard`) não tinha item "Dashboard" no menu.
  - O Owner/ADM via o painel do Gestor, que é por usuário, e não o da empresa.
  - Havia um aviso de chave duplicada no menu: Central e Mensagens usam `/dashboard/central`.
- **Dashboard do Owner/ADM:**
  - Nova RPC `fn_dashboard_resumo_midias_owner` (migração `20261253`, SECURITY DEFINER), restrita a `fn_biblioteca_admin()`; os demais recebem `SEM_PERMISSAO`.
  - Mostra dados reais da empresa inteira:
    - telas online/offline/sem playlist e versão do Player, lida de `screens.version` (heartbeat);
    - exibições de 7 dias, vindas de `playback_logs`;
    - playlists, mídias, Biblioteca e widgets;
    - saúde do conteúdo automático (esportes e notícias).
  - Componente `CentralDoDiaMidiasOwner`, com alertas e cards; o Gestor continua com o `CentralDoDiaGestor`.
  - Item "Dashboard" é o primeiro do menu; a chave do menu passou a ser `path-label`.
- **Carregamento eterno, causa raiz reproduzida em teste:**
  1. `AuthContext`: o `getSession()` inicial não tratava falha nem demora sem fim. Com o renovador de token falhando ou a rede travada, `loading` ficava `true` para sempre.
  2. `RequireApproval`: a checagem da sessão real não tinha prazo.
- **Correção mínima:**
  - `AuthContext`: `catch` + `finally` e vigia de 15 s (`TEMPO_MAX_VERIFICACAO_MS`, em `src/lib/tempoLimites.ts`).
  - `RequireApproval`: `Promise.race` com o mesmo prazo, **fail-closed**: sem sessão confirmada vai para o login, nunca libera o acesso.
  - O caminho normal não mudou: `loading` só é liberado depois de `fetchUserData`.
- **Prova:**
  - `authCarregamento` (3) e `guardaCarregamento` (2) falhavam antes e passam depois; `dashboardMidiasOwner` (3).
  - RPC por perfil:
    - Owner real e ADM → mesmos dados da empresa;
    - Owner de teste → só a própria empresa;
    - Anunciante e Gestor → `SEM_PERMISSAO`;
    - anon → permissão negada.
  - Navegador, dev, carga até o conteúdo:

    | Perfil | Rota | Tempo |
    |---|---|---|
    | Owner | `/dashboard` | 3,5 s, dashboard da empresa com 7 cards |
    | Owner | `/workspace` | 3,3 s |
    | Representante | `/representantes/dashboard` | 4,7 s |
    | Anunciante | `/portal` | 1,6 s → troca de senha obrigatória, bloqueio respeitado |

    Recarga com token vencido: 2,3 s.
- **Achados de dados de teste, sem relação com a alteração e sem correção:**
  - `e2e-t1-fluxob` tem 2 linhas em `solicitacoes_acesso`. O `.maybeSingle()` falha e a conta vê "Acesso Não Liberado". Nenhum usuário real tem duplicata (consulta: 0).
  - As contas `e2e-anunciante-corp-*` não têm `cliente_id`, e o `CustomerPortalLayout` as manda para `/auth`.
  - Não existe conta de Anunciante de teste completa, com cliente e sem troca de senha pendente.

### F-85 — Pendências abertas dos F-80/F-81/F-84 — DONE, com 2 decisões do proprietário registradas
- **OF-F81-1 (direitos de uso TikTok/Pinterest):** o proprietário declarou em 26/09/2026 que tem autorização de uso. Nada alterado.
- **OF-F81-3 (11 pastas vazias):** o proprietário decidiu manter. Nada alterado.
- **OF-F80-1 (`initializeDeviceFleet`) — REFUTADO:**
  - O método é chamado após o sync bem-sucedido (`MainActivity`).
  - Na tela real (ACADEMIA TELA 1), `devices.app_version`, `device_health` e `screens.version` batem (5.5.9). A divergência era do emulador, reinstalado várias vezes no dia.
- **Versão da tela alternando (novo, achado ao validar o release 5.6.1):**
  - `PlayerRepositoryImpl.sendHeartbeat` enviava a constante `PlayerConfig.APP_VERSION = "1.0.0"`; o `PersistentHeartbeatService` envia a versão real. `screens.version` alternava entre as duas.
  - Com isso a trava W11 (`fn_widget_suportado_no_aparelho`) liberaria o widget Esportes só em parte do tempo num aparelho 5.6.x.
  - Correção no servidor, para a frota atual: migração `20261254`, gatilho que mantém a versão real quando chega a constante "1.0.0" do mesmo aparelho. A troca de aparelho continua gravando.
  - Correção no Player (próximo APK): o batimento passa a enviar a versão instalada.
  - Prova: transação desfeita com 4 casos; depois de aplicado, 8 leituras em 160 s de batimentos reais do emulador → 5.6.1 estável.
- **Feed padrão da Globo:** o widget Notícias novo passa a usar a Agência Brasil (`/rss/ultimasnoticias/feed.xml`, CC BY 4.0). Nenhum widget existente usava a Globo.
- **Solicitação de acesso duplicada:**
  - Com 2 linhas em `solicitacoes_acesso`, o `.maybeSingle()` falhava e a conta aprovada via "Acesso Não Liberado".
  - O `AuthContext` passa a ler a mais recente (`order created_at desc` + `limit 1`).
  - Teste `pendenciasF85`: falha sem a correção e passa com ela. Nenhum usuário real tem duplicata.
- **OF-F81-4 (diálogo de upload):**
  - No envio múltiplo, o nome digitado vira prefixo numerado ("Academia 01", "Academia 02"…), com dica no formulário.
  - Campos obrigatórios vazios ficam marcados em vermelho com mensagem, além do aviso passageiro.
- **OF-F81-2 (compressão parada) — pipeline refeito:**
  - Causas:
    - a coluna `processing_status` não existia;
    - o retorno chamava uma função `process-media-webhook` inexistente, com um segredo inexistente no GitHub;
    - o workflow convertia para H.265 (muitas TV Boxes não decodificam) e apagava o original;
    - o hash não era atualizado. O Player compara o MD5 do arquivo com `media.file_hash` e rebaixaria o vídeo a cada sincronização.
  - **Falha de segurança:** a `process-media` usava o `file_path` enviado pelo navegador, sem conferir dono. Qualquer usuário logado podia fazer o workflow baixar, sobrescrever e **apagar** qualquer objeto do R2.
  - Correção:
    - migração `20261255` (coluna aditiva; a RPC do Player monta a mídia campo a campo);
    - `process-media` lê o caminho do banco e valida o escopo com `fn_r2_validate_object_scope`;
    - o retorno é autenticado por `MEDIA_PIPELINE_SECRET` e grava arquivo, URL, MD5 e tamanho novos só se a mídia ainda aponta para o original;
    - workflow em H.264 High 4.1, lado maior até 1920 px, faststart; só comprime quando vale a pena, confere a duração (±0,5 s) e o tamanho, e mantém o original.
  - Prova:
    - sem JWT → 401; segredo errado → 401; vídeo de outro usuário → 403;
    - vídeo próprio → disparo aceito pelo GitHub (o token salvo funciona).
  - **Proteção aplicada:** o workflow antigo "Compress Video" foi **desativado** no GitHub. Com o token válido, um disparo rodaria a versão antiga da `main` (H.265 + apagar original).
  - **Pendente de decisão:** o `repository_dispatch` só roda workflows da branch padrão (`main`), que também é a branch de produção da Vercel e está 60 commits atrás da release.

### F-86 — Widget Esportes v2: resultados e próximos jogos por campeonato, janela de 3 dias, 3 + 3 por página, continuação entre exibições e escudos oficiais — DONE (Player 5.6.2)
- **Pedido (26/09/2026):**
  - separado por campeonato, com o nome no topo ("Brasileirão Série A") e "Resultados e próximos jogos" embaixo;
  - resultados dos 3 dias anteriores e próximos jogos de hoje até 2 dias à frente (sábado → resultados de qua/qui/sex, próximos de sáb/dom/seg);
  - 3 resultados + 3 próximos por página, 8 s cada, 3 páginas por exibição;
  - na exibição seguinte continua de onde parou, até passar todos os jogos;
  - só as competições marcadas;
  - nome do time sempre com o escudo oficial do próprio time.
- **Servidor (migração `20261256`, aditiva):**
  - `config.esportes` ganha `layout=2`, `referencia` e `janela` (D-3..D+9, com `escudoMandante`/`escudoVisitante` e a ordem da competição). A lista antiga `jogos` continua igual para os Players 5.6.0/5.6.1.
  - Regra de exibição: o widget só entra na playlist se houver resultado em D-3..D-1 ou jogo de hoje a D+2 ainda não começado. Sem isso (ex.: Data FIFA combinada de 21/09 a 06/10), ele sai da reprodução em vez de ocupar a tela vazio.
  - Cron `esportes-virada-do-dia` (00:05 de Brasília) faz as telas ressincronizarem quando a janela anda.
  - Prévia do painel (`content_esportes_preview(p_config, p_referencia)`): com a janela de hoje vazia, mostra um EXEMPLO, marcado como tal, com a última rodada real. Nunca vai para as telas.
- **Escudos:**
  - Tabela `content_sports_teams` e bucket público `escudos-times`.
  - Edge Function `sports-escudos-sync` (cron semanal): nome gravado nos jogos → artigo do clube na Wikipédia, pelo mesmo vínculo que o Sports Engine usa para reconciliar → imagem principal do artigo (o escudo do infobox) → PNG 256 px no Storage.
  - **Conferência visual 96/96** (20 Brasileirão, 20 Premier, 20 La Liga, 36 Champions = 86 times únicos): cada escudo é do time do nome. `verificado_em` gravado só onde o arquivo copiado é idêntico ao conferido (86/86).
  - Escudo conferido nunca é trocado sozinho: se a Wikipédia mudar o arquivo, o conferido continua e a linha fica `pendente_revisao`.
  - Time sem escudo conferido mostra as iniciais, nunca o escudo de outro time.
- **Painel e Player web:**
  - `src/lib/esportesPaginas.ts` (regra única) e `SportsWidget` v2.
  - Catálogo com um só modelo ("Resultados e Próximos Jogos"); modelos antigos salvos caem nele.
  - O formulário explica como o widget passa na tela.
  - Duração padrão do item de Esportes na playlist: 24 s (3 × 8 s).
- **Player Android 5.6.2 (549):**
  - `EsportesPaginas.kt` (mesma regra, sem `java.time`) e `buildSportsV2`.
  - Escudos carregados antes de o widget entrar (prazo de 10 s), e os demais da janela aquecidos no cache de disco para funcionar offline.
  - Cursor por widget no aparelho (`esportes_cursor`), gravado a cada página mostrada.
  - Nomes longos em até 2 linhas com fonte ajustável.
- **Defeitos achados e corrigidos na validação:**
  1. A prévia derrubava a página (`somarDias` lançava erro com data vazia). As funções de data não lançam mais; teste acrescentado.
  2. Escudos com cache vazio estouravam o prazo de 4 s do fundo (Botafogo, Atlético-MG e Mirassol saíam com iniciais). Prazo próprio de 10 s e aquecimento; com dados limpos, todos carregaram.
  3. Nomes longos cortados na vertical.
- **Prova:**
  - Testes web: `esportesPaginas` (9, inclusive o exemplo do sábado), `esportesWidget` (v2, 8), `escudosTimes` (3).
  - JVM: `EsportesPaginasTest` (5), total 205/205.
  - Teste instrumentado `EsportesRenderTest` no emulador: o widget desenhado pelo Player com a janela real de 19/09 e os escudos do Storage, 8 páginas em 16:9 e 9:16 (evidência em `evidence/F-86_esportes_v2/`).
  - Na prévia do painel, com dados reais: 8 páginas; Brasileirão → Premier → La Liga.
  - Release 5.6.2: SHA-256 `4e09679bacdd49d6677031bd42aa983543ae8f86f8ba10cc82e474e01f23a89f` (5 736 035 bytes), certificado de produção.
- **Limites registrados:**
  - O emulador de homologação ficou na tela de login depois da limpeza de dados do teste de cache frio. Entrar exige a senha da conta de teste, que não é digitada por agente.
  - Escudos de clubes são marcas registradas: o uso comercial em telas de mídia é decisão e risco do proprietário.
  - Hoje (Data FIFA) não há jogos na janela: o widget volta a aparecer nas telas em 07/10, na virada do dia.

### F-85 (continuação) — decisões do proprietário aplicadas
- **`main` atualizada** (autorizada em 26/09/2026): avanço simples `d906c87..c74dc70`, sem perda (a `main` era ancestral da release).
  - A Vercel publicou a `main` (`dpl_Hyndu9…`), o mesmo código da produção.
  - O workflow "Deploy Supabase Edge Functions" disparou pela `main` e falhou por falta de token no GitHub. Nada foi publicado: `inter-billing-engine` segue na v39, de 30/08.
- **Compressão ligada:**
  - Workflow novo reativado.
  - Causa adicional de "0 execuções desde sempre": o segredo `GITHUB_REPO` da função apontava para outro repositório, sem o workflow. O GitHub aceitava o disparo sem efeito. Corrigido para `daiamestre/sitesobremidia`; só a `process-media` usa a variável.
- **OTA 5.6.2: NÃO publicado.**
  - A criação da release pública no GitHub, para hospedar o APK, foi bloqueada pelas permissões da sessão de agente.
  - O APK release 5.6.2 (SHA-256 `4e09679b…a89f`) está pronto.
  - Falta o proprietário publicar a release (ou autorizar), rodar o workflow `publish-player-apk` para copiar ao R2 e registrar em `app_releases`.
- **Compressão provada de ponta a ponta** (execução 36267796115):
  - "Açougue e Frigorífico 06": 2160×3840 H.264 a 40,7 Mbps, 182,8 MB → 28,5 MB, com a mesma duração (35,92 s).
  - A mídia passou a apontar para o arquivo novo com o MD5 novo (`f1cb9fd9…`, conferido no arquivo publicado), `processing_status = ready`.
  - O original em `temp/` continua disponível.
  - Não estava em playlist nenhuma, então nenhuma tela precisou baixar de novo.
  - Os demais vídeos não foram reprocessados em massa: já são leves, e os que estão em playlist fariam as telas baixarem tudo de novo. Os envios novos passam pelo pipeline automaticamente.

### F-87 — Esportes: tudo aparece junto, fundos temáticos por campeonato, Copa do Brasil e escudo só conferido — DONE (Player 5.6.3)
- **Escudos aparecendo aos poucos (painel e Player web):**
  - Causa: cada escudo era um `<img>` carregado na hora em que a linha aparecia.
  - Correção: ao chegar os dados, todos os escudos da janela e os fundos são baixados e decodificados antes da 1ª página (cache em memória; limite de segurança de 8 s). A troca de página não carrega mais nada e os 8 s só contam depois disso.
  - Teste `esportesWidget` "tudo aparece junto": com imagens de teste lentas, nenhuma linha aparece antes; depois, todas de uma vez com o fundo do campeonato.
  - No Android, o widget já era montado depois de carregar os escudos da exibição; agora também espera os fundos, e aquece no cache de disco os escudos e fundos da janela inteira para funcionar sem internet.
- **Fundos temáticos:**
  - Arte própria por campeonato (Brasileirão, Copa do Brasil, Premier League, La Liga, Champions): estádio à noite com refletores, arquibancada com torcida desfocada, gramado com as linhas, bola e a taça estilizada de cada competição.
  - Em 16:9 e 9:16, ~45 KB cada, servidos pelo site (`public/esportes/fundos`; gerador em `evidence/F-86_esportes_v2/gerador_fundos.mjs`).
  - Sem logotipos oficiais: os do Brasileirão e da La Liga levam patrocinador, inclusive de apostas.
  - O widget troca o fundo a cada campeonato; uma imagem de fundo escolhida no widget continua tendo prioridade.
  - Migração `20261257`: colunas `fundo_h_url`/`fundo_v_url` e `competicoes[].fundoH/fundoV` no payload (aditivo).
- **Copa do Brasil (masculino):**
  - A Wikipédia em português só tem as chaves, sem data nem horário por jogo; o openfootball 2026 não tem a Copa.
  - A página "2026 Copa do Brasil" em inglês tem uma caixa por jogo, com data e horário.
  - Configuração PARTIAL, como a Champions: publica o que duas revisões (≥ 30 min) confirmam.
  - Parser novo `parseCaixasClassicas`, só para essa competição: horário tratado como de Brasília; jogos em cidade de outro fuso (MT, MS, RO, AM, RR, AC) ou com outro UTC declarado ficam de fora, para nunca mostrar horário errado.
  - Nomes padronizados com o Brasileirão (Atlético-MG, Athletico-PR, Vasco, Bragantino).
  - Execução real: 133 jogos lidos (17 fora por fuso), **132 publicados**, 1 pendente (Grêmio × Internacional da volta, sem placar na fonte). Quartas conferem com a imagem de referência do proprietário.
  - As semifinais (1º e 8/11) já têm confrontos sorteados, mas ainda sem caixa com data e horário na fonte: entram assim que a fonte publicar.
- **Escudo só conferido:**
  - O payload só leva o escudo com `verificado_em`; sem conferência, as iniciais.
  - Conferência visual dos 93 escudos novos da Copa (5 páginas): todos corretos. **179/179 conferidos**; Maranhão fica sem escudo (a fonte só tem GIF).
- **Sincronização de escudos:** a Wikimedia recusava rajadas (429). Agora um download por vez, com intervalo, nova tentativa e aceite de JPG.
- **Prova:**
  - Testes web 160 arquivos / 1618; `copaDoBrasil` (5, com uma caixa real da página).
  - JVM 205/205, inclusive a leitura dos fundos (só https).
- **Validação visual:**
  - Painel com os fundos de produção: no instante em que a 1ª linha apareceu, 9/9 imagens (8 escudos + fundo) já estavam carregadas, com 0 pendentes.
  - Player 5.6.3 (`EsportesRenderTest`, cache limpo): fundo do campeonato e todos os escudos na mesma exibição, em 16:9 e 9:16.
  - Arte revisada (sem a caixa do refletor atrás do cabeçalho), com `?v=2` nas URLs para renovar o cache dos aparelhos.
- **Release 5.6.3 (550):** SHA-256 `6e91e20b36d9b4d3454e35328af027d42214e9e030ac61153009bad54467fbc2` (5 738 128 bytes), certificado de produção. Substitui a 5.6.2 no OTA, que continua aguardando a publicação do APK pelo proprietário.

### F-88 — Fundos do widget Esportes no estilo da referência do proprietário (taça original + nome da competição) — DONE (Player 5.6.4)
- **Pedido:** fundo "igual à terceira imagem" (estádio iluminado, taça original e nome da competição no alto), usando as fotos das taças enviadas pelo proprietário (Copa do Brasil e Brasileirão).
- **Montagem** (gerador `evidence/F-86_esportes_v2/gerador_fundos_v2.html`, canvas no navegador, 1920×1080 e 1080×1920):
  - o estádio é a própria faixa da referência (metade dourada = Copa, metade azul = Brasileirão), desfocado para esconder a baixa resolução;
  - brilho dos refletores e partículas iguais aos da referência (confete dourado na Copa, estrelas azuis no Brasileirão);
  - as taças das fotos do proprietário foram recortadas localmente, no navegador, sem enviar a imagem a nenhum serviço;
  - nome em letreiro Montserrat 900: dourado na Copa, prateado no Brasileirão, com "SÉRIE A".
- **Removido da referência:** a marca "NC NEWS" e os textos de terceiros ("Grandes competições…", "Viva o futebol brasileiro!", "Brasileirão é paixão!"). Não se publica marca de outra empresa nas telas.
- **Premier League, La Liga e Champions:** mesmo estilo com a cor de cada uma, só com o nome, até o proprietário enviar as taças.
- **Widget** (migração `20261258`, aditiva; `competicoes[].fundoComTitulo`):
  - quando a arte traz o nome, o título escrito sai (sem nome duplicado) e o conteúdo começa abaixo do cabeçalho da arte;
  - "Resultados e próximos jogos" continua visível;
  - na horizontal, as linhas ficam 14% menores para caber abaixo do cabeçalho;
  - vale para painel, Player web e Player 5.6.4 (551); os Players 5.6.3 ignoram o campo.
- **Direitos:** as fotos das taças e a arte de referência foram fornecidas pelo proprietário, que responde pelo direito de uso comercial.
- **Prova:** web 160/1620 (+2 testes do título na arte); JVM 205/205 (leitura de `fundoComTitulo`).
- **Encaixe validado no Player** (`EsportesRenderTest`, dados reais de 19/09):
  - O 1º desenho mostrou o subtítulo sobre o letreiro da arte. O espaço reservado passou a 25% da altura na horizontal (linhas a 80%) e 30% na vertical, com o subtítulo centralizado na vertical.
  - Resultado: taça + nome da arte, depois "RESULTADOS E PRÓXIMOS JOGOS" e os jogos, sem sobreposição (evidência `player564_*_arte.png`).
- **Release 5.6.4 (551):** SHA-256 `2d0ca099d6f9d20486d115e74dbbf0fb4b46ade64ebfbf1c9ab70114f50db04b`, certificado de produção. Substitui a 5.6.3 no OTA pendente (aguarda a publicação do APK pelo proprietário).

### F-89 — Esportes: taças da Premier, Champions e La Liga; textos centralizados; sem rodapé — DONE (Player 5.6.5)
- **Taças:** as três foram recortadas localmente da imagem enviada pelo proprietário e colocadas nos fundos 16:9 e 9:16, no mesmo padrão da Copa do Brasil e do Brasileirão. O letreiro se ajusta à largura disponível (CHAMPIONS LEAGUE / PREMIER LEAGUE). URLs `?v=4` (migração `20261259`).
- **Textos:**
  - "RESULTADOS E PRÓXIMOS JOGOS" centralizado e maior (4,4% da menor dimensão, proporcional em 16:9 e 9:16).
  - "RESULTADOS" e "PRÓXIMOS JOGOS" (amarelo) centralizados, com linha dos dois lados.
- **Rodapé removido da tela** (pedido do proprietário): sem "Horário de Brasília", sem a fonte dos dados e sem o contador de páginas.
  - A posição da página fica só para leitores de tela (`sr-only`).
  - As fontes continuam registradas no banco (`creditos`) e nesta documentação.
  - Nota: os fatos de jogo (placares, datas) vêm do openfootball (CC0) e da Wikipédia; não há texto da Wikipédia reproduzido na tela.
- **Prova:** web 160/1622 (+2 testes: sem rodapé visível; rótulos centralizados); JVM 205/205.
- **Validação no Player 5.6.5** (`EsportesRenderTest`, dados reais de 19/09): Premier League (16:9) e La Liga (9:16) com a taça na arte, subtítulo e rótulos centralizados, sem rodapé.
- **Release 5.6.5 (552):** SHA-256 `de9d47537106656bce28bb013fe303715242f4afb076c3e50a8c30147fc52399`, certificado de produção. Substitui a 5.6.4 no OTA pendente.

### F-90 — Widget "Esportes News" separado de "Notícias (RSS)", sempre com a imagem da notícia — DONE (Player 5.6.6)
- **Pedido do proprietário:**
  - notícias de esportes em uma opção própria, ao lado de "Notícias (RSS)";
  - toda notícia de esporte com a imagem de referência da notícia;
  - se a fonte não fornecer imagem, buscar outra fonte.
- **Auditoria de fontes (27/09):**
  - **Agência Brasil (CC BY 4.0).** Das últimas 45 matérias de esportes, só 3 têm imagem própria, e as três são artes de divulgação da TV Brasil ("Arte/Agência Brasil", "Arte/EBC"). As demais têm foto de terceiros (CBF, clubes, CBV, CBDV, "Divulgação"), ou "Direitos Reservados", ou Reuters "Proibida reprodução". A licença CC BY da Agência Brasil não cobre conteúdo de terceiros.
  - **Rádio Agência Nacional (EBC).** 0 de 10 fotos próprias.
  - **Feeds comerciais com foto.** ge/globo.com, Gazeta Esportiva, Trivela, Metrópoles e Estadão trazem imagem em 80–100% dos itens, mas não licenciam reuso comercial. A Globo já tinha sido classificada como não autorizada no F-79.
  - **gov.br Ministério do Esporte.** Bloqueia leitura automática (401).
  - **Conclusão:** hoje não existe fonte de notícias de esporte com licença aberta e foto em volume. Ativar uma fonte comercial é decisão do proprietário (autorização ou contrato de licenciamento). Depois disso, basta cadastrar a fonte com `imagem = 'feed'`, sem mudar código.
- **Banco (migração 20261260, aditiva):**
  - Coluna `content_news_sources.imagem` (`nenhuma` | `feed` | `artigo_propria`). A Agência Brasil fica com `artigo_propria`.
  - Colunas `content_news_items.image_credit` e `image_checked_at`.
  - Nova função `fn_widget_esportes_news_dados`: só entrega itens com imagem https.
  - `fn_widget_pode_exibir`: widget sem nenhuma notícia com imagem sai da reprodução.
  - `fn_widget_suportado_no_aparelho`: `sports_news` só vai para Player ≥ 5.6.6, porque a 5.6.5 trataria o tipo como RSS.
  - `content_touch_widgets('noticias')` também atualiza o novo widget.
  - `fn_widget_noticias_dados` (RSS legado) passa a ler só a Agência Brasil, que é o crédito fixo que ele devolve.
  - Nova prévia `content_esportes_news_preview`, só para authenticated.
  - `get_player_playlist_for_screen` não foi alterada.
  - Payload das 7 telas idêntico antes e depois (hash).
- **Motor (`news-engine-sync` + `_shared/noticias/fotos.ts`):**
  - Fonte `feed`: usa a imagem do item (media:content, enclosure ou `<img>`), ignorando logo, SVG e pixel de rastreio.
  - Fonte `artigo_propria`: abre a matéria e aceita a foto principal (1170x700) só com crédito do próprio veículo (Agência Brasil, EBC, TV Brasil, Rádio Nacional, sem "Proibida"/"Direitos reservados").
  - Até 12 matérias por execução; falha de rede tenta de novo na próxima execução.
  - Em produção: 12 matérias verificadas, 1 imagem própria aceita e 11 recusadas (terceiros ou sem foto).
- **Painel:**
  - Tipo "Esportes News" ao lado de "Notícias (RSS)".
  - Modelo `esportes-news` na Galeria e no Conteúdo Automático da Biblioteca; o modelo `rss-esportes` saiu do tipo RSS (nenhum widget o usava).
  - `SportsNewsWidget`:
    - horizontal: foto em tela cheia com a manchete por cima;
    - vertical: foto no alto sobre a mesma foto desfocada, texto abaixo;
    - na tela: horário (Brasília), manchete, resumo e crédito da foto sempre visível;
    - 3 notícias de 8 s por exibição (24 s), continuando da seguinte;
    - notícia cuja imagem não carrega é pulada.
- **Player 5.6.6 (553):**
  - `WidgetKind.SPORTS_NEWS`, avaliado antes de "news" para não cair em RSS.
  - `EsportesNews.kt` (parser e regras) e `buildSportsNews` com a mesma composição do painel.
  - Imagens pré-carregadas pelo Glide, as demais aquecidas no cache de disco; cursor em `esportes_news_cursor`.
- **Prova:**
  - Web: suíte completa 1196/1196 (125 arquivos), com `esportesNews.test.tsx` (10) e `noticiasFotos.test.ts` (9) novos; testes do catálogo atualizados (Esportes News é o único modelo sem imagem de fundo, porque a imagem é a da notícia).
  - JVM: 209/209, sendo 4 do `EsportesNewsTest`.
  - `EsportesNewsRenderTest` no emulador: 16:9 e 9:16 com a notícia real, crédito "Arte/Agência Brasil"; notícia com imagem inexistente não aparece.
  - Painel local: botão ao lado de RSS, capa ao vivo, prévia 16:9 e 9:16.
  - Banco: telas com 5.5.9, 5.6.1 e 1.0.0 não recebem o widget; 5.6.6 e 5.6.10 recebem.
- **Publicação:**
  - Vercel produção: `dpl_ExVp4oPUa7W5DW4YHj2SuWLXsffh` (commit `cf9d94e`), READY; os chunks de produção contêm `sports_news` e `content_esportes_news_preview`.
  - Edge Function `news-engine-sync` publicada; migração 20261260 aplicada.
  - **Release 5.6.6 (553):** SHA-256 `99e06350ffbc4e1f1dacf32e5396d3a3167952a4153bc6e8041210dab672482f` (5.743.552 bytes), certificado de produção `95a973c3…`, não depurável. GitHub `player-v5.6.6` → R2 `releases/sobremidia-player-v553.apk` (hash público conferido) → `app_releases` 553. Substitui a 5.6.5 no OTA.
  - APK debug 5.6.6: SHA-256 `bf892e00726afe40399f05319783c2e499962e324ab5f0ead0d1a4f5e8bfdfca`.

### F-91 — Esportes News girando várias notícias com a foto da notícia; RSS sempre com imagem; Resultados sem avisos — DONE (Player 5.6.7)
- **Problema relatado pelo proprietário (27/09):**
  - O Esportes News mostrava uma só notícia, parada. Causa: com a regra do F-90, só havia 1 notícia com imagem própria da Agência Brasil.
  - O widget Resultados mostrava um aviso amarelo ("EXEMPLO com a última rodada real…") e mensagens de "sem jogos" ou de erro.
- **Decisão do proprietário (por escrito, 27/09):**
  - Reproduzir a foto da própria notícia mesmo sem autorização do dono (CBF, clubes, agências, ge/Globo), assumindo o risco de direito autoral.
  - Toda notícia de esporte e toda notícia RSS com imagem.
  - **Não atendido:** "alterar ou disfarçar a imagem para não ter direito autoral". Editar a foto não remove o direito do autor e tiraria o crédito. A foto é exibida sem alteração e com o crédito original.
- **Motor de notícias:**
  - Modo `artigo` (foto principal da matéria, qualquer crédito): a Agência Brasil passou a ele.
  - Nova fonte `ge-esportes` (imagem do feed; sem ela, a imagem da página da matéria).
  - Filtro `naoENoticia`: páginas de jogo ao vivo "… - globoesporte.com", enquetes e link da página inicial; o emoji ▶️ sai do título.
  - Migrações 20261261 e 20261262.
  - `fn_widget_esportes_news_dados` intercala as fontes (1ª da Agência Brasil, 1ª do ge…), para que as notícias da Agência Brasil (CBF, Seleção) não sumam atrás do volume do ge.
  - Produção: 35 notícias ativas, 35 com foto (antes: 1). Payload das 7 telas idêntico.
- **Notícias (RSS):**
  - `fetch-rss` usa a mesma regra de imagem do motor (sem logo, SVG ou pixel). Sem imagem no feed, usa a foto da página da matéria (foto principal da Agência Brasil ou og:image, nunca a genérica do site; com guarda SSRF). Notícia sem imagem não vai para a tela. Os títulos têm as entidades decodificadas.
  - Painel: `RssWidget` usa o mesmo desenho do Esportes News, com o selo "NOTÍCIAS" e a fonte na tela; o RSS não tem mais fundo nem faixa compacta.
  - Player: `ImagemDaNoticia.kt` (mesma regra), `RssFeedParser` com link e imagem, imagem da página em cache por link, `buildRssComImagem`.
  - Teste real: Agência Brasil, g1 e CNN retornaram 5 de 5 notícias com imagem.
- **Resultados e Próximos Jogos:**
  - Saíram da tela o aviso amarelo de EXEMPLO e as mensagens "Sem jogos…" e "Não foi possível carregar…", no painel e no Player.
  - Na prévia com a última rodada real, as linhas mostram as datas de verdade (HOJE/ONTEM pelo dia real).
- **Prova:**
  - JVM 212/212 (+3 `ImagemDaNoticiaTest`).
  - Web: suíte completa 1201/1201 (125 arquivos), incluindo esportesNews (11), noticiasFotos (12), esportesWidget (14) e widgetCapas.
  - `EsportesNewsRenderTest` no emulador: 3 exibições seguidas com 3 notícias diferentes (Agência Brasil e ge, 16:9 e 9:16), e Notícias (RSS) da Agência Brasil com a foto da matéria.
- **Publicação:**
  - Vercel produção `dpl_9Zt91Jfu9StrzHBbnCYenMdQKudA` (commit `1dd75e6`); os bundles não contêm mais "EXEMPLO…" nem "Não foi possível carregar os jogos".
  - Edge Functions `news-engine-sync` e `fetch-rss` publicadas; migrações 20261261 e 20261262 aplicadas.
  - **Release 5.6.7 (554):** SHA-256 `72060371d79810950b977e8ff61a6bb0a3365735e3cc3cac853f32a46a6ecac7`, certificado `95a973c3…`. GitHub `player-v5.6.7` → R2 (hash público conferido) → `app_releases` 554.
  - APK debug 5.6.7: SHA-256 `6f5c29326d97e1ef932649003b3de631ccc0f49ce3d29d630322f11b58731ee7`.

### F-92 — Prévia dos widgets igual ao Player (Clima Futurista cortado na prévia) — DONE (só web)
- **Relato do proprietário (foto):**
  - Na prévia do Clima, a etiqueta "MÍN." quebrava de linha e ficava cortada.
  - A previsão dos 5 dias não aparecia.
  - A cidade encostava no selo "CLIMA AGORA".
- **Causa raiz:** os widgets web usavam `clamp(Npx, X cqmin, Mpx)`, ou seja, tamanho mínimo e máximo em pixels, e espaçamento `p-[5%]` (% da largura). O Android Player desenha tudo só em proporção ao menor lado (`base * fator`). Numa prévia pequena (302×169 px) os mínimos deixavam o texto maior que o quadro. Na TV (Android) o layout já era proporcional e correto. A prévia não representava a tela.
- **Correção:**
  - Em 8 widgets (Clima, Relógio, Institucional, Oferta, Publicidade, Social, QR e YouTube) e na capa do YouTube da Galeria, os limites em pixels saíram e ficou só a proporção, com os mesmos fatores do Android.
  - O espaçamento interno virou `cqmin` (5% ou 4,5% do menor lado, como no Player).
  - As etiquetas do clima ficam numa linha só, como o `LinearLayout` horizontal do Player.
- **Prova:**
  - Prévia 302×169 px no painel local: nenhum elemento fora do quadro, com cidade, temperatura, 3 etiquetas e 5 dias visíveis.
  - Web 1201/1201, mais o `widgetProporcao.test.ts` (10), que proíbe limite em pixels ou espaçamento em % nos widgets.

### F-93 — Pasta inteira da Biblioteca na playlist, com rodízio no Player — SERVIDOR/PAINEL DONE; Player 5.6.8 aguardando canário
- **Pedido do proprietário:** adicionar uma pasta completa (ex.: Memes) à playlist; a cada volta o Player toca um conteúdo diferente da pasta, do 1º ao último, e recomeça.
- **Desenho (mínima mudança no Player):** o servidor manda todas as mídias da pasta como itens comuns, marcadas com `grupo` (o id do item). Com isso download, cache offline, integridade, troca atômica e limpeza continuam iguais. O Player toca um item por grupo em cada volta, com cursor gravado no aparelho (`pasta_cursor`, igual ao cursor do Esportes).
- **Banco (20261263):**
  - `playlist_items.biblioteca_pasta_id`; `valid_item_source` passa a exigir exatamente uma origem entre mídia, widget, link ou pasta.
  - `fn_save_playlist_items` passa a gravar a pasta.
  - `get_player_playlist_for_screen` passo 7: os itens comuns mantêm o mesmo objeto; o item de pasta vira as mídias com `grupo`, na orientação da tela quando a pasta tem as duas.
  - W12: só Player ≥ 5.6.8 recebe itens de pasta.
  - Nova `biblioteca_adicionar_pasta_playlists`.
  - Gatilhos avisam as playlists (Realtime) quando o conteúdo da pasta muda.
  - Definições anteriores em `evidence/F-93_pasta_na_playlist/`.
- **Prova do banco:**
  - A resposta real da RPC para as 5 telas vinculadas ficou idêntica antes e depois (md5, chamada dentro de transação desfeita).
  - Simulação desfeita: pasta "VIDEOS EM PE ACADEMIA" (9 vídeos) na playlist de teste. O Player 5.6.8 recebe 9 itens com o mesmo grupo; o 5.6.7 não recebe nenhum.
- **Painel:**
  - Biblioteca, menu da pasta: "Adicionar pasta à playlist".
  - O editor da playlist e os detalhes da tela mostram e preservam o item "Pasta: …".
  - `playlistItems` grava `biblioteca_pasta_id`.
- **Player 5.6.8 (555):**
  - DTO, `MediaItem` e cache com `grupo`.
  - Room 11 → 12 (`ALTER TABLE media_item ADD COLUMN grupo`), provado no emulador: versão 12, coluna criada e linha existente preservada.
  - `RodizioDePastas` e `CursorDePastas`; o laço avança o cursor quando o conteúdo toca ou falha (conteúdo com defeito não prende a pasta).
  - Assinatura de configuração inclui o grupo.
- **Testes:** JVM app 218/218 (`RodizioDePastasTest` 6: pasta sozinha, pasta entre itens, duas pastas, conteúdo removido, sem grupo, pasta de 1) e core 71/71. Web 1222/1222.
- **Canário:** o proprietário testou o APK 5.6.8 no aparelho (27/09) e autorizou a distribuição.
- **Release 5.6.8 (555):** SHA-256 `2d5280d4df1e26734daab1f6e3920c7d6632b4e654f34ce4b1593fa3dbe01935`, certificado `95a973c3…`. GitHub `player-v5.6.8` → R2 (hash público conferido) → `app_releases` 555.

### F-94 — Pastas automáticas: Loterias e Sorteios com dados reais da CAIXA — DONE
- **Decisões do proprietário (27/09):** começar por Loterias + pasta na playlist; Memes/Humor com conteúdo próprio (sem Reddit); Apostas Esportivas com jogos da rodada, sem odds.
- **Fontes:**
  - API pública do portal de loterias da CAIXA, acessível pelo GitHub Actions. Ela bloqueia o servidor do Supabase (403).
  - Reserva: espelho público loteriascaixa-api (mesmos dados oficiais; pode atrasar 1 concurso). Vale o concurso mais novo.
  - 9 modalidades: Mega-Sena, Lotofácil, Quina, Lotomania, Timemania, Dupla Sena, Dia de Sorte, Super Sete e +Milionária.
- **Banco (20261264):** `biblioteca_pastas.conteudo_automatico` (pastas "Loterias" e "Sorteios" marcadas) e `conteudo_auto_publicar`, só para service_role.
  - Item novo vira mídia da Biblioteca com a tag `auto:<chave>`.
  - Arte nova substitui o arquivo na mesma mídia; a pasta na playlist continua válida e o Player baixa pelo hash.
  - Chave que sumiu vai para a Lixeira.
  - Itens colocados à mão nunca são tocados.
- **Edge Function `conteudo-automatico`:** segredo próprio `CONTENT_FACTORY_SECRET` (Supabase e GitHub), aceita só URLs do próprio bucket em `conteudo/`, recusa sem chave (401).
- **Robô** (`scripts/conteudo/*`, workflow `conteudo-automatico.yml`, 22:20 e 10:20 de Brasília e sob demanda):
  - Artes SOBRE MÍDIA em 16:9 e 9:16 com a cor de cada modalidade: dezenas, 2º sorteio, trevos, time do coração, mês da sorte, "ACUMULOU!" ou ganhadores, próximo concurso com estimativa, e aviso "Jogue com responsabilidade · Proibido para menores de 18 anos".
  - A identidade da arte é o conteúdo (hash do HTML), então sem sorteio novo nada muda nas telas.
  - Arquivos substituídos são apagados do R2.
- **Prova:**
  - 1ª execução: 18 itens em Loterias e 18 em Sorteios, dados da CAIXA.
  - Execução seguinte, sem sorteio novo: 18 + 18 "iguais", 0 alterações.
  - Imagem real publicada conferida (Dia de Sorte, concurso 1307).
  - `loteriasConteudo.test.ts` (9) com amostras reais das 9 modalidades nas duas fontes.
- **Próximas etapas pedidas:**
  - Datas Comemorativas (BrasilAPI e calendário), Cinema e Turismo (g1/CinePOP/Viagem e Turismo com foto), SOBREMÍDIA NEWS, Esportes e Futebol (motor de notícias).
  - Charadas, Humor e Memes (conteúdo próprio).
  - Apostas Esportivas (jogos da rodada, sem odds).
  - Pastas de vídeo: dependem de uma chave gratuita Pixabay/Pexels do proprietário.

### F-95 — Todas as pastas automáticas da Biblioteca preenchidas e atualizadas sozinhas — DONE
- **Pastas marcadas (20261265, só na empresa do proprietário):**
  - Datas Comemorativas, SOBREMÍDIA NEWS, Esportes, Futebol.
  - Vídeos Cinema, Vídeos Turismo, Charadas, Memes, Vídeos Humor, Vídeos Incrível (curiosidades), Vídeos Nostalgia.
  - Brasileirão, Premier League, La Liga, Champions League.
  - Apostas Esportivas: jogos da rodada, sem odds.
  - "Vídeos Esporte" aguarda uma fonte de vídeo: chave Pixabay/Pexels, que a conta do proprietário precisa criar.
- **Banco:**
  - `conteudo_esportes_dados()` (só service_role): últimos 6 resultados e próximos 6 jogos publicados, só escudos conferidos.
  - `conteudo_auto_estado()`: o robô não redesenha o que não mudou.
  - 20261266: item automático que sai da pasta (notícia velha) é apagado de vez, junto com a mídia e o arquivo no R2, se não estiver em uso. Não lota a Lixeira.
  - A Edge Function `conteudo-automatico` lê esses dados com o segredo do robô.
- **Robô (`scripts/conteudo/robo.mjs` + `produtores/*`, a cada 3 h e sob demanda):**
  - Notícias com a foto da própria notícia e crédito, 10 por pasta, fontes intercaladas: Agência Brasil e g1; g1 Cinema e CinePOP; g1 Turismo e Viagem e Turismo. Esportes e Futebol vêm do motor de notícias. Jogo ao vivo e enquete ficam de fora.
  - Campeonatos: arte oficial do campeonato com taça, 6 jogos (2 colunas na horizontal), escudos conferidos ou as iniciais.
  - Datas: as próximas 10 datas nacionais, com as móveis pela regra oficial (Páscoa por Meeus).
  - Conteúdo próprio (bancos escritos para a SOBRE MÍDIA, próprios para comércio), troca semanal: charada com pergunta e depois resposta, piada, meme em texto, curiosidade com fato consolidado, nostalgia "Quem lembra?".
  - Arte que não carrega uma foto ou escudo não é publicada.
- **Prova:**
  - 1ª execução: 346 mídias em 18 pastas (16x9 e 9x16), 0 falhas.
  - 2ª execução: tudo "iguais", 0 desenhadas.
  - Imagens reais conferidas: Futebol vertical, Memes horizontal, Brasileirão.
  - Testes `conteudoPastas.test.ts` (11) e `loteriasConteudo.test.ts` (9).

### F-96 — Conteúdo próprio troca a cada 3 dias, bancos ampliados — DONE
- **Pedido do proprietário:** charadas sem repetir tão cedo; Memes, Vídeos Incrível, Nostalgia e demais com troca a cada 3 dias (antes era semanal).
- **Bancos** (`bancos.mjs` + `bancos-ampliacao.mjs`, 0 duplicados): 118 charadas, 71 piadas, 88 memes, 86 curiosidades e 75 de nostalgia.
- **Por troca** (período de 3 dias, Brasília): 8 charadas (16 cartões: pergunta e resposta), 8 piadas, 10 memes, 10 curiosidades e 10 de nostalgia.
- **Sem repetir:**
  - charadas por 14 trocas (42 dias);
  - piadas por cerca de 26 dias;
  - memes e curiosidades por cerca de 25 dias;
  - nostalgia por cerca de 21 dias.
- **Prova:** teste de 14 trocas sem repetição e execução real (Charadas 32 itens, Memes 20, Curiosidades 20, Nostalgia 20, Humor 16).

### F-97 — Vídeos (Pexels) nas pastas de vídeo — DONE
- **Chave:** a chave da API do Pexels (conta do proprietário) foi validada (HTTP 200) e guardada em `~/.sobremidia-secrets/tokens.env` e no segredo `PEXELS_API_KEY` do GitHub. O proprietário a enviou pelo chat; ele pode trocá-la no Pexels quando quiser.
- **Migração 20261267:** `conteudo_auto_publicar` grava `duration_ms` e a miniatura do vídeo, e o Player toca o vídeo inteiro via `fn_media_duracao_item`. A pasta "Vídeos Esporte" fica marcada como `videos-esporte`.
- **Robô:** `produtores/videos.mjs`.
  - MP4 HD de 5 a 30 s, até 30 MB, horizontais para 16:9 e verticais para 9:16, troca semanal.
  - Vídeos Esporte: 6+6. Turismo, Incrível e Humor: 4+4 somados às artes.
  - Vídeo que não mudou não é baixado de novo.
  - Erro temporário do Pexels: nova tentativa e troca de termo. Pexels fora do ar: as pastas de vídeo e as mistas ficam como estão (provado com um HTTP 500 real).
- **Resultado:** 32 vídeos (Esporte 11, Humor 8, Incrível 7, Turismo 6), todos com duração, média de 8,5 a 11,5 MB; arquivo público conferido (HTTP 200, video/mp4).

### F-98 — Vídeos do Pixabay somados ao Pexels (também em Vídeos Cinema e Vídeos Nostalgia) — DONE
- **Chave:** a chave da API do Pixabay (conta do proprietário, enviada no chat) foi validada (HTTP 200) e guardada no arquivo de segredos e no segredo `PIXABAY_API_KEY` do GitHub.
- **Robô:** `produtores/videos.mjs` com as duas fontes.
  - Pixabay com busca segura (`safesearch`) e só filmagens, na versão até Full HD e até 30 MB, baixada e hospedada no R2 (sem link direto para o Pixabay).
  - Por pasta e orientação:
    - Vídeos Esporte: 6 Pexels + 3 Pixabay;
    - Turismo, Incrível e Humor: 4 + 2;
    - Cinema e Nostalgia: 3 Pixabay, somados às artes.
  - A identidade dos vídeos do Pexels não mudou (os 32 já publicados foram reaproveitados, sem novo download).
  - As duas fontes fora do ar: as pastas de vídeo ficam como estão.
- **Prova:** execução real com 28 vídeos novos do Pixabay, 0 falha de publicação; `conteudoPastas.test.ts` com 14 testes.

### F-99 — Atalhos de operação e mapa do projeto (economia de tokens) — DONE
- **Motivo:** o proprietário pediu para gastar menos e achar os pedidos mais rápido. Antes, cada sessão redescobria a estrutura e recriava na hora os mesmos scripts (SQL, deploy, conferência).
- **Mudança** (só documentação e ferramentas; o site, o banco e o Player não mudaram):
  - `scripts/ops/`, com os comandos reutilizáveis:
    - `sql.mjs`, `deploy-vercel.mjs`, `conferir-site.mjs`;
    - `comparar-telas.mjs` (antes/depois de todas as telas, numa transação desfeita);
    - `sessao-teste.mjs`, `publicar-player.mjs`;
    - `segredos.mjs` (lê `~/.sobremidia-secrets/tokens.env` sem imprimir).
  - `.claude/skills/`, com 5 receitas curtas que só carregam quando o assunto aparece: `deploy-producao`, `release-player`, `migracao-segura`, `conteudo-automatico`, `conferir-painel`.
  - `docs/MAPA_DO_PROJETO.md`: tabela "pedido → onde mexer".
  - `docs/PLAYER_REFERENCIA.md`: o que era útil de `.agents/memory/player_architecture_baseline.md`, mais as lições do ledger. Os ADR-001/002 do `.agents` falam só da própria estrutura `.agents` e não foram trazidos.
  - `CLAUDE.md`: 6 linhas de atalhos, curto porque carrega em toda mensagem.
- **Prova:**
  - `sql.mjs` devolveu as 5 telas vinculadas;
  - `comparar-telas.mjs antes/depois` deu 5 telas idênticas, saída 0;
  - `conferir-site.mjs` achou "Adicionar pasta à playlist" no ar;
  - todos os `.mjs` passaram na checagem de sintaxe (`node --check`);
  - todos os caminhos citados no mapa e nas receitas foram conferidos (dois corrigidos: `rss.mjs`/`bancos*.mjs` ficam em `scripts/conteudo/`, e `PlayerDatabase.kt` fica no `cache-manager`).

### F-100 — Portal do Anunciante mandava todo anunciante para a tela de "escolha a modalidade" — DONE
- **Sintoma:** o anunciante logado caía em `/portal/onboarding` ("Escolha a modalidade") em vez do painel, e o painel ficava sem o nome da empresa.
- **Causa raiz** (reproduzida com a regra de acesso do próprio anunciante, `alfa_…@homolog-sobremidias.com.br`):
  - a migração 20261207 (reforço de segurança, lote 4A) removeu a regra ampla de leitura de `clientes`;
  - a `cli_select_policy`, que ficou, só cobre equipe interna e representante;
  - com isso, o anunciante via 0 linha em `clientes` e `empresas` → `useClienteModalidade` devolvia modalidade nula → `CustomerPortalLayout` redirecionava para o onboarding.
- **Correção:**
  - Migração 20261268, aditiva e só de leitura: `cli_select_proprio_cliente` e `emp_select_proprio_cliente` deixam o usuário ler **apenas** a própria linha (`get_user_cliente_id()`, dentro do próprio tenant). A regra ampla não voltou.
  - Painel: título "Bem-vindo(a), <empresa>!" em `CustomerPortalDashboard.tsx`.
- **Prova:**
  - Isolamento, antes → depois:
    - Alfa: 0 → 1 (a própria);
    - Beta: 0 → 1, e não vê a Alfa;
    - Dono: 119 → 119;
    - Representante: 1 → 1.
  - `comparar-telas`: todas as telas idênticas.
  - 48 testes do portal passaram.
  - No navegador, com `usuario1anunciante@sobremidia.com.br`: `/portal` abre direto o painel com "Bem-vindo(a), Restaurante Alpha Premium!" e o menu completo do anunciante; `/portal/encarte` abre.
- **Pendente (fora do escopo):** `ctr_select_policy` de `contratos` só reconhece o papel `CLIENTE`, então o anunciante (papel `ANUNCIANTE`) não vê os próprios contratos.

### F-101 — Portal do Anunciante: primeira vista de pontos e campanhas, cabeçalho novo, faturas e contratos visíveis — DONE
- **Pedido do proprietário:**
  - faturas fora da primeira vista (só no menu);
  - cards grandes com pontos parceiros, exibições por ponto e campanhas rodando com seus pontos;
  - menu à esquerda, com foto em círculo + SOBRE MÍDIA + Anunciante; nome do cliente à direita;
  - Sair só no fim do menu; "Mais" vira "Perfil";
  - sem Brand Kit e sem Minha Equipe para o anunciante.
- **Causas encontradas:**
  - "Contratos e Faturas" vazio: a página pedia `contas_receber.valor_original`, coluna que não existe (o nome é `valor`). A consulta falhava inteira. Correção: `valor_original:valor`.
  - Contrato invisível: `ctr_select_policy` só reconhece o papel legado `CLIENTE`. Nova policy aditiva `ctr_select_proprio_cliente` (só leitura, só a própria linha).
  - Rodapé do menu mostrava "Anunciante / Anunciante": o código lia `user.name` e `usuario.cargo`, que não existem. Passou a usar o nome e a foto do usuário.
  - Menu do celular ficava atrás do cabeçalho e da barra inferior, escondendo o "Sair do Portal": o menu passou para a camada de cima (`z-[60]`).
- **Migração 20261269:** `fn_portal_anunciante_vitrine()` (só leitura, SECURITY DEFINER, escopo `get_user_cliente_id()`).
  - Pontos = contrato ∪ playlists publicadas ∪ telas das campanhas ∪ telas que exibiram o anúncio.
  - Exibições = `playback_logs` do contrato, da campanha ou de mídia do cliente.
  - Campanhas = `agendamentos` com a lista de pontos.
- **Observação de dados (sem inventar número):** hoje nenhum cliente tem pontos no contrato, playlist publicada ou tela ligada a ponto parceiro (`screens.ponto_id` vazio em todas), e nenhuma exibição está atribuída a contrato ou campanha. Os cards mostram zero e o convite para anunciar até essas ligações existirem.
- **Prova:**
  - isolamento por cliente na simulação desfeita; `comparar-telas`: telas idênticas;
  - 55 testes do portal/Central do Dia passaram;
  - navegador 800x1280 com `usuario1anunciante@sobremidia.com.br`: cabeçalho, menu à esquerda com Sair no fim, Perfil no rodapé, Contratos e Faturas com contrato CTR-8001 e histórico.

### F-102 — Central do Anunciante só com avisos + suporte com triagem (OWNER/ADMIN atendem) — DONE
- **Antes:** o anunciante usava a mesma Central da equipe interna (Receita Faturada, Inteligência, Solicitações, chat livre e criação de grupo). O `portal_chamados` legado (vazio) tem leitura para o tenant inteiro e não foi usado.
- **Regra do proprietário:**
  - o anunciante só recebe avisos (faturas a pagar/atrasadas, ativação de mídia) e fala só com o suporte;
  - ao abrir, escolhe o motivo (triagem);
  - a mensagem chega ao OWNER e a todos os ADMIN;
  - só eles respondem e encerram como resolvido;
  - depois de resolvido, abre-se um novo suporte;
  - o gestor de mídias mantém grupos e usa o mesmo suporte.
- **Migração 20261270 (aditiva):**
  - tabelas `suporte_chamados` e `suporte_mensagens`, com RLS só de leitura (quem abriu vê os seus; OWNER/ADMIN do tenant veem todos);
  - escrita só pelas RPCs `suporte_abrir_chamado` (motivo obrigatório, um aberto por usuário), `suporte_enviar_mensagem` e `suporte_resolver` (só OWNER/ADMIN);
  - avisos em `notificacoes_central` (tipo `SUPORTE`).
- **Telas:**
  - `/portal/central` → `CentralAnunciantePage`, com abas Avisos e Suporte;
  - Central da equipe ganhou a aba "Suporte": OWNER/ADMIN veem a fila de atendimento; os outros perfis (ex.: GESTOR) veem "Falar com o suporte";
  - `?aba=suporte` abre direto nessa aba.
- **Prova:**
  - simulação desfeita: anunciante abre; abrir de novo devolve o mesmo; outro anunciante e dono de outro tenant veem 0; os 3 atendentes do tenant recebem o aviso; admin responde e encerra; anunciante vê RESOLVIDO;
  - `suporteTriagem.test.tsx` (4 testes) + regressão/isolamento do portal (100 testes);
  - navegador: Central do anunciante e formulário de triagem (sem enviar, para não avisar o dono real); fila do admin `dbg.adm` sem erro.

### F-103 — Brand Kit do Gestor de Mídias ("Minha Marca") e marca dele no Player pelo login — DONE (site/banco) · Player 5.6.9 aguardando canário
- **Regra do proprietário:** Brand Kit não é do anunciante (saiu do portal no F-101). É do Gestor de Mídias, que trabalha como afiliado. Quando ele faz login no Player Android, o aparelho mostra o logo e as cores da empresa dele.
- **Migração 20261271 (aditiva):**
  - tabela `gestor_marcas` (1 por usuário; RLS: o próprio lê e grava; OWNER/ADMIN do tenant leem);
  - RPC `fn_player_minha_marca()` → `{status: OK|PADRAO, nome_marca, logo_url, cor_primaria, cor_secundaria, slogan}`;
  - o Player antigo não chama esta RPC (sem impacto na frota).
- **Site:** `/dashboard/marca` "Minha Marca" no menu do gestor: logo no R2 em `{usuario}/marca/`, nome, frase, cores, liga/desliga e prévia de como fica no Player.
- **Player 5.6.9 (556):**
  - `MarcaDoGestor` busca a marca na escolha de tela (logo após o login) e guarda no aparelho (vale offline e após reiniciar);
  - o logo do gestor substitui o SOBRE MÍDIA na abertura, na escolha da tela, no "Sincronizando Mídias" (com a cor de fundo da marca) e no aviso de suspensão; a tela de espera preta continua sem logo;
  - falha ao buscar ou baixar mantém o que já estava; sem marca → SOBRE MÍDIA.
- **Prova:**
  - simulação desfeita: gestor 1 recebe "Mídia Norte"; gestor 2 não vê nem altera e recebe PADRAO; dono do tenant lê; anunciante de outro tenant vê 0;
  - Gradle: 292 testes, 0 falhas (3 novos em `MarcaDoGestorTest`);
  - navegador: "Minha Marca" no menu e prévia ao vivo (sem salvar).
- **APK (saída padrão):**
  - release 5.6.9 (556) sha256 `81c9143853952bb21e48417dea41b275d5f688dc1ad66a1599b39502e754304f`;
  - debug sha256 `0380b6e0db2474e2d77d7d6f91bc25a9e4a6d45a857b62c319ed1445706164e7`.
- **Pendente:** canário no aparelho do proprietário (login de gestor com marca) → depois `node scripts/ops/publicar-player.mjs`.
- **Observação:** as contas de teste `gestor_*@sobremidia.com.pe` falham no login por magic link ("Database error finding user" no Supabase Auth). É um problema antigo, fora deste escopo. `sessao-teste.mjs` agora mostra o motivo da falha.

### F-104 — Senha do primeiro acesso "não salva" (cliente não consegue voltar a entrar) — DONE
- **Evidência (`security_logs`, conta anunciante `daiamestrsfgdse9@…`):**
  - 02:08 login com a senha temporária → troca obrigatória;
  - a troca terminou (`must_change_password=false`, o que só acontece depois do `updateUser` sem erro);
  - 02:15 duas tentativas com "Invalid login credentials";
  - 28/09 14:31 login OK.
  - A configuração do Supabase Auth está normal: sem hooks, sem reautenticação, mínimo 6. Nenhuma função do servidor regrava a senha sozinha: `authorize-password-reset` só age com autorização do administrador.
- **Causas no navegador:**
  - (1) na troca, o botão "mostrar senha" vira o campo em texto comum e o teclado do Android põe maiúscula ou corrige automaticamente; a senha salva fica diferente da que o cliente acha que digitou;
  - (2) sem o campo de conta (username), o gerenciador de senhas do navegador continua preenchendo a senha temporária antiga no login.
- **Correção:**
  - campos de senha com `autoCapitalize=none`, `autoCorrect=off`, `spellCheck=false` (troca, login, Meu Perfil);
  - campo `username` escondido na troca; `username`/`current-password` no login;
  - e-mail do login com `trim` e minúsculas;
  - **prova real:** depois do `updateUser`, entra com a senha nova (`signInWithPassword`); só então conclui. Se não conferir, avisa na hora e mantém a troca pendente.
- **Prova:** `senhaPrimeiroAcesso.test.ts` (4) + fluxos de senha e perfil (33).

### F-105 — Cobranças: pagamento do Inter sempre registrado, edição que vale no link, bloqueio automático por atraso — DONE
- **Causa raiz (Hotel Maxsuel, REC-2026-834997):**
  - a edição 622→618 manteve o PIX de 622 guardado (txid fixo por cobrança; o link mostrava o PIX antigo);
  - o cliente pagou 622; o webhook chegou em 23/09 13:03 e o registro foi recusado por `trg_valida_integridade_pagamento` (ERR_VALOR_EXCEDENTE 622 > saldo 618). Reproduzido no banco.
- **Achados extras:**
  - o webhook de PIX aceitava aviso falso sem consultar o banco (txid previsível);
  - o webhook de boleto só anotava a situação e nunca quitava a cobrança;
  - `inter-pix-engine` chamava `generatePixPayload`, que não existia nela;
  - a edição podia "salvar" sem gravar (update sem linhas não dá erro).
- **Correção:**
  - Migrações 20261272–20261274:
    - histórico de PIX/boleto aposentados;
    - gatilho que aposenta a emissão ao editar valor, vencimento ou formas;
    - `fn_registrar_pagamento_inter` (valor recebido pelo banco; aplica até o saldo e anota o excedente; idempotente);
    - `screens.cliente_id` + bloqueio a partir de 4 dias de atraso e reativação imediata ao pagar (controle manual preservado);
    - cron do bloqueio (de hora em hora) e da conciliação com o Inter (15 em 15 min);
    - `rpc_get_public_billing` + `valor_recebido_banco`.
  - Funções: txid único por emissão; aviso só vale depois de confirmado no próprio Inter (`/pix/v2/pix/{e2e}` ou `/cob/{txid}`; boleto `/cobrancas/{codigo}`); ação `reconciliar`; boleto reemitido com referência nova.
  - Telas:
    - edição de cobrança com mês, situação, valor já pago e valor recebido pelo Inter; mudar o mês cria uma cobrança nova e mantém a original;
    - página da fatura com "Cobrança em aberto", "Cobrança em atraso há N dias" e "Fatura paga" com o valor recebido;
    - portal do anunciante com Visualizar e Pagar em cada fatura;
    - campo "Cliente desta tela".
- **Prova:**
  - simulações desfeitas: edição aposenta o PIX; pagamento de 622 → PAGA (618 aplicados, 4 de excedente); repetir o aviso não duplica; atraso bloqueia; pagar reativa; liberação e desligamento manuais respeitados;
  - execução real: o Inter confirmou o PIX (e2e E0000000020260923130321413165624) → REC-2026-834997 PAGA;
  - navegador: página da fatura "FATURA PAGA / Valor recebido pelo Banco Inter: R$ 622,00".
- **Pendente do proprietário:**
  - o Hotel Maxsuel tem outra cobrança igual, REC-2026-338368 (618, vencida 22/09), aparentemente duplicada;
  - nenhuma tela está vinculada a cliente ainda: é preciso escolher o cliente em cada tela para o bloqueio automático valer.

### F-106 — Avisos vistos, avisos de fatura na Central do cliente, suporte e painel — DONE
- **Contador que não zerava:**
  - o aviso só saía ao ser tocado; agora aviso exibido = aviso visto;
  - no dono/ADM o sino somava avisos de clientes (visíveis por RLS); agora conta só os avisos do próprio usuário;
  - a marcação automática só vale para avisos do próprio usuário, para abrir a Central do dono não contar como "o cliente viu".
- **Migração 20261275:**
  - `notificacoes_central.lida_em`;
  - a régua de cobrança (jobs COLECTION_*) gera aviso na Central do cliente: vence em N dias, vence hoje, em atraso há N dias, pagamento confirmado;
  - o bloqueio avisa "Sua mídia foi pausada" e "Sua mídia voltou ao ar".
- **Telas:**
  - OWNER/ADMIN: "Avisos enviados aos clientes — quem já viu", com data e hora;
  - suporte com o texto "Envie para o suporte o que está acontecendo.";
  - a "Central de atendimento" antiga saiu do painel do anunciante;
  - cards "Onde seu anúncio passa" e "Suas campanhas" lado a lado e mais compactos.
- **Prova:**
  - simulação desfeita (aviso de atraso gerado, `lida_em` gravado, "Sua mídia foi pausada");
  - 123 testes;
  - navegador: o contador do anunciante zerou depois de abrir a Central (`lida_em` gravado no banco); cards lado a lado; painel do administrador mostrando "Hotel Maxsuel — Ainda não viu".

### F-107 — Pontos parceiros de Caruaru no portal + "Anunciar aqui" direto para o Player — DONE
- **Limpeza (pedido do proprietário):** Hotel Maxsuel ficou só com a fatura paga REC-2026-834997.
  - REC-2026-338368 (duplicada) e COB-2026-001329/-001330 (recorrência do contrato CTR-2026-10013) foram CANCELADAS, com `public_enabled=false`, nota e auditoria, em vez de apagadas: apagar faria a recorrência recriar outubro e novembro no dia seguinte (índice único contrato+competência).
  - `gerar_cobrancas_recorrentes` rodado em seguida: 0 geradas.
- **Migração 20261276 (aditiva):**
  - `pontos` + latitude, longitude, horario_funcionamento e publico_estimado_dia;
  - tabela `ponto_anuncios` (RLS de leitura: o cliente vê os seus, a equipe interna vê todos);
  - RPCs `portal_pontos_parceiros`, `portal_ponto_parceiro`, `anunciar_no_ponto` (só imagem ou vídeo do próprio cliente; espelho em `media` como em `publicar_playlist_cliente`) e `pausar_anuncio_no_ponto`;
  - `get_player_playlist_for_screen`: tela com `ponto_id` recebe os anúncios ATIVOS do ponto ao final, no mesmo formato de mídia;
  - vitrine: o ponto com anúncio entra em "Onde seu anúncio passa".
  - Definições anteriores guardadas em `docs/engineering/evidence/F-107/`.
- **Dados:** 5 pontos na empresa real (7d62…): Farmácia Capital do Agreste, Academia Forró Fit, Padaria Pátio do Forró, Mercadinho Feira de Caruaru e Clínica Saúde do Agreste.
  - Nomes inspirados em Caruaru, não de empresas reais, para não apresentar empresas sem vínculo como parceiras a anunciantes reais.
  - Ruas e bairros de Caruaru com coordenadas aproximadas; capas do Pexels hospedadas no R2 com crédito; horário, público por dia e valor.
- **Portal:**
  - `/portal/pontos-parceiros` (cards com capa) e `/portal/pontos-parceiros/:id` (capa, endereço, mapa OpenStreetMap, link para o Google Maps, informações e "Anunciar aqui");
  - sem mídia: "Você ainda não tem mídias para anúncios criadas" + "Crie sua primeira mídia" → `/portal/criar-midia` (em construção: por enquanto "Enviar mídia pronta");
  - o menu "Pontos para Anunciar" e os atalhos passam a apontar para os pontos parceiros.
- **Painel:** o campo "Ponto parceiro desta tela" na página da tela.
- **Prova:**
  - simulação desfeita: ponto + mídia + tela ligada → `anunciar_no_ponto` OK → o Player da tela recebe o anúncio no fim da playlist (posição 100001);
  - `comparar-telas`: as 5 telas atuais idênticas;
  - navegador 800x1280 com o anunciante de teste: 5 cards com capa, ficha com mapa, aviso sem mídia e botão para `/portal/criar-midia`;
  - 111 testes (4 novos).
- **Para tocar de verdade:** ligar uma tela a um ponto (campo "Ponto parceiro desta tela") e o anunciante ter uma imagem ou vídeo em Minhas Mídias.
- **Ainda sem cobrança:** o valor do ponto aparece, mas "Anunciar aqui" ainda não gera fatura.

### F-108 — "Ver ponto para anunciar" na página antiga + galeria e "Onde as telas estão" — DONE
- **Relato (foto do tablet):** em `/portal/expansao` (página antiga "Pontos para Anunciar"), o botão "Anunciar neste ponto" abria a "Seleção Comercial" (sem preço cadastrado) e nunca a ficha com localização.
- **Correção:**
  - na página antiga, o card inteiro (capa, nome) e o botão, agora "Ver ponto para anunciar", abrem `/portal/pontos-parceiros/:id`;
  - a lista nova ganhou o mesmo botão.
- **Migração 20261277:** `pontos.onde_ficam_as_telas` (jsonb), devolvido por `portal_ponto_parceiro`.
- **Dados:** cada um dos 5 pontos com 4 fotos na galeria (capa + 3 locais, Pexels → R2, com legenda e crédito) e a posição de cada tela (ex.: "Tela 1 · Balcão de atendimento").
- **Ficha:** galeria de miniaturas com rolagem lateral (deslizar ou setas) e foto ampliada ao tocar; seção "Onde as telas estão".
- **Prova:**
  - navegador 800x1280: em `/portal/expansao`, 5 cards com "Ver ponto para anunciar"; tocar na foto da clínica abre a ficha com 4 fotos, "Tela 1 · Sala de espera", mapa e "Anunciar aqui";
  - 105 testes.

### F-109 — Telas de pontos parceiros: cadastro de cada tela e criação automática; página só para OWNER/ADMIN — DONE (etapas 1 e 2)
- **Decisões do proprietário:**
  - representante, OWNER, ADMIN e gestor de mídia cadastram o ponto, cada tela (local, foto, orientação, tamanho, valor para anunciar) e o contrato de parceria assinado;
  - ao terminar, o sistema cria as telas parceiras "Aguardando grade"; tela criada por gestor leva identificação;
  - a página "Telas de pontos parceiros" é só de OWNER/ADMIN; anunciantes e gestores apenas consomem;
  - anúncio pago antes de ir ao ar, entrando depois do último anúncio que já toca (etapa 3);
  - diretrizes de conteúdo + robô de análise (etapa 3; precisa de chave de IA do proprietário).
- **Migrações:**
  - 20261278:
    - `screens` + tipo_tela, local_instalacao, foto_local_url, tamanho_polegadas, valor_anuncio, status_grade, cadastrada_por e cadastrada_por_papel;
    - gatilho: só OWNER/ADMIN alteram a configuração de tela PARCEIRA, e a telemetria do Player continua livre;
    - policy RESTRICTIVE de exclusão;
    - `fn_criar_telas_do_ponto` (idempotente; a tela pertence ao dono do tenant; atualiza quantidade, onde ficam as telas, valor "a partir de" e galeria do ponto).
  - 20261279: `fn_atualizar_valor_tela` (OWNER/ADMIN; recalcula o "a partir de" do ponto).
- **Telas:**
  - etapa 4 do assistente com `TelasDoPontoEditor` (foto obrigatória, local e valor);
  - ao finalizar, cria as telas;
  - gestor acessa o assistente em `/dashboard/prospeccao/ponto-parceiro` (menu "Cadastrar ponto parceiro");
  - `/dashboard/telas-parceiras` (menu e botão na página Telas, só OWNER/ADMIN): telas agrupadas por ponto com foto, local, grade, instalação e online, marca "Criada pelo gestor", valor editável e "Montar grade".
- **Dados:** 8 telas parceiras criadas para os 5 pontos de Caruaru.
- **Prova:**
  - simulação desfeita: cria 2 telas, repetir não duplica, anunciante barrado ao mudar o valor, telemetria ok;
  - `comparar-telas`: telas atuais idênticas;
  - navegador (dbg.adm): página com 8 telas em 5 pontos, menu, etapa 4 com a trava "Tela 1: informe onde a tela fica";
  - testes `telasParceiras` (4) + `pontosParceirosAnunciar` (5) + CRM/prospecção (14).
- **Observação para depois:** a policy de UPDATE de `screens` (`fn_player_can_access_screen`) deixou o anunciante chegar ao gatilho. Nas telas parceiras ele é barrado; nas telas próprias, auditar em outro item.

### F-110 — Anúncio em ponto parceiro: diretrizes, análise da mídia, escolha de telas e pagamento antes de ir ao ar — DONE (etapa 3)
- **Decisões do proprietário:**
  - paga antes; o anúncio entra no ar sozinho quando o Inter confirma o pagamento;
  - 4 dias de atraso → sai do ar;
  - diretrizes formais (vídeo até 30 s, sem conteúdo sexual explícito, sem racismo ou discriminação);
  - robô de análise recusa mídia imprópria;
  - o anunciante escolhe as telas (preço por tela);
  - o anúncio novo entra depois do último que já toca.
- **Causa raiz achada no caminho:** o envio de mídia do portal nunca funcionou. A tela esperava `uploadUrl`, mas `get-upload-url` devolve `signedUrl`, e havia 0 mídias de anunciante no banco. Corrigido em `AssetLibraryPage`.
- **Migrações:**
  - 20261280:
    - `cliente_assets` + moderação (PENDENTE, EM_ANALISE_MANUAL, APROVADA, RECUSADA, NAO_SE_APLICA), com gatilho: vídeo > 30 s é recusado, e só o sistema ou OWNER/ADMIN mudam a moderação;
    - `ponto_anuncios` + telas, valor_mensal, cobrança, validade e motivo; novos estados EM_ANALISE, AGUARDANDO_PAGAMENTO, SUSPENSO e RECUSADO;
    - `anunciar_no_ponto(p_ponto, p_asset, p_telas)` cria a cobrança (PIX/boleto, vence em 3 dias);
    - gatilhos: pagamento → ATIVO por 1 mês; mídia aprovada → cobrança; mídia recusada → aviso com motivo;
    - `fn_moderar_midia` e `fn_midias_em_analise` (OWNER/ADMIN);
    - `fn_renovar_anuncios_ponto` (renova 5 dias antes; suspende 4 dias após a validade), rodando diariamente às 06h25;
    - Player: filtra pelas telas escolhidas e ordena por `ativado_em`.
  - 20261281: agendamento `analisar-midias-pendentes` a cada 10 min.
- **Função `analisar-midia`:**
  - com `ANTHROPIC_API_KEY`, o Claude analisa a imagem ou até 4 quadros do vídeo;
  - sem a chave, em dúvida ou em erro → análise manual, com aviso para OWNER/ADMIN.
- **Telas:**
  - `DiretrizesConteudo` em Minhas Mídias, Criar mídia e Anunciar;
  - Minhas Mídias checa duração e extrai 3 quadros do vídeo;
  - diálogo "Anunciar aqui" em 2 passos (mídia → telas com valor e total → "Reservar e pagar" → "Pagar agora");
  - "Seus anúncios aqui" com Pagar, Pausar e Reativar;
  - fila "Mídias aguardando análise" em `/dashboard/telas-parceiras`.
- **Correção extra (reproduzida com teste):** a fatura pública (`PaginaCobranca`) lia datas "AAAA-MM-DD" como UTC. No Brasil, mostrava o vencimento um dia antes e a competência do mês anterior, e marcava "atrasada" desde as 21h da véspera. Agora usa `parseISO` com comparação por dia.
- **Prova (navegador, contas de teste):**
  - anunciante envia `promo-teste.jpg` pelo caminho real → "Em análise";
  - dbg.adm aprova na fila;
  - anunciante reserva 1 tela da Farmácia → anúncio AGUARDANDO_PAGAMENTO + cobrança COB-2026-002487 (149,90, PIX/boleto) → "Pagar agora" abre a fatura;
  - dados de teste desfeitos: cobrança CANCELADA e anúncio PAUSADO.
  - Testes: `pontosParceirosAnunciar`, `anuncioPontoAnalise`, `telasParceiras`, `paginaCobrancaDatas` (falhava antes da correção) e as regressões de cobrança (50).
- **Pendente do proprietário:** criar a chave da API da Anthropic para o robô analisar sozinho; até lá, a análise é manual na fila.

### F-111 — Analisador PRÓPRIO de mídia (imagem, vídeo e áudio, sem IA externa); anunciante até 20 s, gestor até 30 s — DONE
- **Decisão do proprietário:** nada de chave de IA de terceiros; o sistema analisa e aprova sozinho.
- **Vercel:**
  - `api/analise-visao` — duração real (ffmpeg), nudez por quadro a cada 2 s (NSFWJS MobileNetV2) e textos da imagem (Tesseract, português);
  - `api/analise-audio` — fala transcrita em português (Whisper base via transformers.js/onnxruntime);
  - segredo compartilhado `ANALISE_MIDIA_SEGREDO` (Vercel + Supabase); só baixa de `*.r2.dev` / `*.supabase.co`.
- **Tamanho das funções (limite de 250 MB):** `vercel-build` roda `scripts/ops/podar-analisadores.mjs`, que remove os binários de Mac, Windows, ARM e GPU (CUDA 343 MB). O ffmpeg é copiado para /tmp com permissão de execução, porque a Vercel não roda o "chmod" do pacote.
- **Política** (`supabase/functions/_shared/politicaConteudo.ts`):
  - termos proibidos (sexual, palavrão, discriminação e frases de exclusão como "proibido negros", drogas);
  - palavras coladas ("por no") e termos ambíguos → revisão;
  - nudez ≥ 70% recusa; ≥ 35% ou sensual ≥ 75% → revisão;
  - vídeo > 20 s recusa;
  - qualquer falha → equipe (nunca aprova sem análise).
- **`analisar-midia`:** chama os dois analisadores em paralelo, grava `moderacao_detalhes` (fala, textos, notas) e reserva a mídia contra análise dupla. A fila da equipe mostra o relatório.
- **Migração 20261282:**
  - limite de 20 s no banco (cliente_assets);
  - `trg_media_limite_gestor` (gestor: vídeo/áudio > 30 s barrado no envio);
  - `moderacao_detalhes`.
- **Prova:**
  - local: vídeo limpo transcrito; fala "vídeo pornô" transcrita; cartaz racista lido; 25 s medido; fotos de biquíni → revisão;
  - no ar pelo portal real: `limpo.mp4` → APROVADA sozinha; `audio_proibido.mp4` → revisão com "porno (palavras coladas)"; 25 s barrado no envio;
  - gestor 45 s barrado e 25 s aceito (simulação desfeita);
  - testes `politicaConteudo` (9).

### F-112 — Página Telas: 2 cartões (Pontos Parceiros em pastas / Anunciantes), botões organizados — DONE
- **Botões do topo:** em grade (2 por linha no celular), sem sobreposição. "Telas de parceiros" tem o mesmo estilo de "Nova Tela". "Nova Tela (R$ 22,99)" aparece só para o GESTOR (OWNER/ADMIN não pagam).
- **Cartões:**
  - **Telas Pontos Parceiros:** uma pasta por estabelecimento; dentro, cada tela separada (número do nome oficial) abre `/dashboard/screens/:codigo`, onde a grade e as mídias são só daquela tela;
  - **Telas Anunciantes:** a lista anterior, sem as telas parceiras.
- **Prova:**
  - navegador 390 px (dbg.adm): 5 pastas / 8 telas; a Academia abre as 2 telas; tocar abre TEL-2026-000061;
  - teste `pastasPontosParceiros` (2).

### F-113 — Representante vende telas de pontos parceiros no cadastro do anunciante; valor calculado e editável — DONE
- **Etapa 3 do assistente:** para cada ponto escolhido, as telas com foto, tamanho e valor (todas marcadas), com subtotal e total.
- **Etapa 4:** "Valor Mensal" e "Qtd. Telas" vêm preenchidos pelo total; representante, OWNER ou ADMIN podem digitar outro valor ("Valor ajustado manualmente · Usar o calculado").
- **Migração 20261283:**
  - `cliente_pontos.telas` e `valor_calculado`;
  - `fn_registrar_telas_anunciante` (só representante dono do cliente ou papel interno);
  - `portal_telas_contratadas`;
  - `ponto_anuncios.origem` (PORTAL/CONTRATO): nas telas do contrato não há cobrança avulsa; vai ao ar com mídia aprovada e contrato em dia (fatura paga e nada com 4+ dias de atraso); pagamento de fatura do contrato ativa; atraso de 4 dias suspende.
- **Causa raiz achada na homologação:** o gatilho `trg_cp_updated_at` (handle_updated_at) fazia `NEW.version = OLD.version + 1`, mas `cliente_pontos` não tinha a coluna `version`, então TODO UPDATE falhava (inclusive refazer a seleção de pontos de um cliente existente). Corrigido com a coluna, sem mexer no gatilho compartilhado por 8 tabelas.
- **Segundo defeito pego na simulação:** o tipo do aviso passava de 80 caracteres e travaria a baixa do pagamento. Corrigido antes de publicar.
- **Portal:** as telas do contrato aparecem "No seu contrato", com total R$ 0 e o botão "Colocar no ar".
- **Prova:**
  - simulação desfeita: venda de 1 tela (calculado 149,90, negociado 120); tela de outro ponto barrada; anunciante barrado ao mexer no valor; anúncio CONTRATO sem cobrança; com fatura em atraso fica aguardando (correto); fatura paga e contrato em dia → ATIVO só na Tela 2;
  - navegador (dbg.adm): Farmácia + Academia = R$ 559,60; ao desmarcar uma tela → 409,70; etapa 4 com o valor preenchido e a edição manual respeitada; cadastro não concluído, para não criar cliente;
  - testes `telasParaVender` (4) e `pontosParceirosAnunciar` (6).

### F-114 — Cartão "Telas Anunciantes" com as telas já existentes da empresa; limite de duração por perfil — DONE
- **Relato do proprietário:** as telas que já existiam não apareciam no cartão "Telas Anunciantes".
- **Causa:** a página só buscava telas cujo dono é o usuário logado. As 3 telas da empresa sem dono (LED Shopping Avenida, LED Restaurante Alpha, LED Academia Beta) nunca apareciam, e o ADMIN via 0 telas.
- **Correção (só na página):** para OWNER e ADMIN, o cartão junta as telas da conta com as telas da empresa, sem as parceiras. A leitura continua limitada pela regra do banco (própria conta ou mesma empresa). O total do cartão conta só as telas de anunciantes.
- **Não alterado de propósito:** as 4 telas do dono (Mídia indoor, HOTEL MAXSUEL, ACADEMIA TELA 1) estão sem `empresa_operadora_id`. O Player usa esse campo no bloqueio por fatura atrasada, então preencher o dado pode mudar a reprodução de clientes pagantes. Fica para decidir com teste em aparelho.
- **Limite por perfil no envio do painel** (migração 20261284 + `limiteDoPerfil` no MediaUploadDialog): ANUNCIANTE/CLIENTE 20 s, GESTOR 30 s, OWNER/ADMIN livre. O portal já limitava 20 s.
- **Prova:**
  - simulação desfeita: anunciante 25 s barrado e 15 s aceito; gestor 45 s barrado e 25 s aceito; dono e admin 90 s aceitos;
  - simulação da conta do dono: o cartão passa de 4 para 7 telas;
  - navegador (dbg.adm): cartão com 3 telas LED e total 3;
  - testes `limiteDuracaoPerfil` (2), `uploadDialogDuration` e `pastasPontosParceiros`.

### F-115 — ADMIN vê e edita as telas e a programação da empresa (autorizado pelo proprietário) — DONE
- **Autorização explícita (29/09/2026):** "Autorizo o ADMIN a ver e editar as playlists e mídias da empresa". Neste assunto o ADMIN tem as mesmas permissões do OWNER.
- **Causa 1:** telas antigas sem `empresa_operadora_id` (4 do dono e 3 de teste de outra empresa), que só o próprio dono enxergava.
- **Causa 2:** playlists, itens, mídias, widgets e links só "do próprio usuário".
- **Migração 20261285 (aditiva):**
  - preenche a empresa das 7 telas pela empresa do dono, com o gatilho de sinal desligado durante o UPDATE para não marcar "online"; último sinal preservado;
  - `trg_screens_empresa_padrao`: tela nova nasce com a empresa do dono;
  - `fn_admin_da_empresa_do_usuario` e políticas `empresa_admin_*`: playlists (ver/editar), playlist_items (tudo), media/widgets/external_links (ver), só para OWNER/ADMIN da mesma empresa.
- **Risco criado e fechado na mesma entrega** (migração 20261286): `scr_update_own`/`scr_delete_own` liberam qualquer usuário da empresa. Com a empresa preenchida, anunciante, representante e gestor poderiam alterar ou apagar as telas do dono; as telas LED sem dono já estavam expostas. A política RESTRICTIVE `scr_update_so_gestao`/`scr_delete_so_gestao` limita ANUNCIANTE, CLIENTE, PARCEIRO, REPRESENTANTE e GESTOR às telas deles mesmos.
- **Painel da tela:** listas de playlists, mídias, widgets e links = conteúdo de quem está logado + do dono da tela.
- **Player:** `get_player_playlist_for_screen` só usa a empresa da tela na trava de expansão (telas com ponto; as 7 não têm) e na checagem de dono (mesma empresa). `comparar-telas` = idêntico.
- **Prova** (`docs/engineering/evidence/F-115/isolamento.md`):
  - matriz dono / ADMIN / gestor / representante / anunciante / ADMIN de outra empresa;
  - ADMIN salva a programação do HOTEL MAXSUEL via `fn_save_playlist_items`; gestor e anunciante barrados;
  - gestor ainda edita a própria tela;
  - navegador (dbg.adm): cartão com 7 telas; HOTEL MAXSUEL com os 8 itens e a lista de mídias do dono;
  - testes do painel (21) e da página Telas (18).

### F-116 — Sistema responsivo no celular (sem palavras partidas, sem arrastar para o lado); pontos parceiros escondidos do gestor — DONE
- **Pontos parceiros:**
  - "Cadastrar ponto parceiro" e "Telas de pontos parceiros" aparecem no menu só para OWNER/ADMIN;
  - o item "Telas de pontos parceiros" abre `/dashboard/screens?secao=parceiros` (página nova com os cartões); a página antiga, com preço e fila de análise, segue pelo botão "Telas de parceiros";
  - para o gestor, a página Telas vai direto às telas dele, sem cartões nem busca das telas parceiras;
  - a rota `/dashboard/prospeccao/ponto-parceiro` passou a exigir OWNER/ADMIN.
- **Causa raiz das palavras "em pé"** ("ACADE MIA", "OFF LIN E", "A C T I V E"): regras globais em `src/index.css`.
  - `.flex > *, .grid > * { overflow-wrap: anywhere; word-break: break-word; min-width: 0 }` e `td, th { overflow-wrap: anywhere }` deixavam o navegador partir qualquer palavra em qualquer letra e encolher itens até ~8 px.
  - Corrigido: `overflow-wrap: break-word; word-break: normal` (só quebra a palavra que não cabe sozinha na linha).
  - Itens de linhas `flex-wrap`, `whitespace-nowrap` e `shrink-0` não encolhem abaixo do texto.
  - Etiqueta padrão (Badge) com `whitespace-nowrap`.
  - No celular, linhas "título ··· botões" (`flex justify-between`) quebram linha em vez de espremer o título.
- **Tabelas no celular:** o componente `ui/table` agora empilha cada linha em bloco, com o nome da coluna (`data-label` copiado do cabeçalho). Vale para todas as tabelas do sistema; no computador nada muda (`empilharNoCelular={false}` desliga). A tabela manual do Centro de Controle de Pontos usa a mesma regra.
- **Telas refeitas para celular:**
  - cabeçalho do painel da tela (nome em linha própria);
  - Clientes em cartões (tudo à vista, situação em português, 4 botões em grade);
  - Central de Cobranças em cartões (cliente, código, valor, situação, vencimento, forma e todas as ações);
  - situação das propostas em português.
- **Prova:**
  - checagem automática (palavras partidas, conteúdo vazando, tabela mais larga que a tela) em ~110 páginas a 390 px: painel do gestor/dono, Workspace, financeiro, Representante (ADMIN de teste) e Portal do Anunciante (anunciante de teste) → sem problemas (restaram só códigos/e-mails longos quebrando no hífen, aceitável);
  - a 1366 px, tabelas normais e cartões escondidos.
- **Testes:** `menuPontosParceirosGestor` (3); suíte unitária completa: 1.272 passavam e 7 falhavam. As 7 foram corrigidas:
  - 4 do assistente, montados sem o provedor de dados após a F-113 (o site tem);
  - 1 da F-109, que verificava o endereço antigo do menu;
  - 2 da Central, com simulação sem "usuário logado" após a F-106.

### F-117 — Celular: abas sobrepostas, cartões esticados/cortados e faixas de ícone (Central e outras partes) — DONE
- **Relato do proprietário (print da Central):** "Caixa de Entrada" e "Solicitações" uma em cima da outra; a mensagem com o sininho amarelo esticada e desorganizada; "está assim em várias partes".
- **Causas:**
  1. A área de rolagem (Radix ScrollArea) envolve o conteúdo em `display: table; min-width: 100%`, que cresce até caber a palavra mais longa (nome de arquivo). Os cartões ficavam com 812 px numa tela de 326 e eram cortados. Usada em várias telas.
  2. As abas em grade tinham `whitespace-nowrap` e o texto invadia a aba vizinha.
  3. Nos blocos "ícone + conteúdo" `flex-col sm:flex-row` (96 no sistema), o ícone esticava em faixa no celular.
  4. Linhas com etiquetas/botões que não quebram passavam da borda.
- **Correções:**
  - CSS global: a ScrollArea vertical usa bloco na largura da tela (a horizontal proposital não muda);
  - abas em grade quebram o texto dentro da aba; abas em linha quebram em mais de uma linha no celular;
  - o ícone não estica (`align-self: flex-start`) nos blocos `flex-col sm:flex-row`;
  - linhas `flex` com etiqueta/botão `whitespace-nowrap` quebram quando não cabem;
  - Central: abas 2 por linha no celular e ícone ao lado da mensagem;
  - pontuais: botões de "Telas de parceiros", card "Saúde da Rede", cabeçalho do NOC, botão de atualizar em Contratos e códigos de fatura sem quebra.
- **Checagem automática reforçada** (conteúdo cortado por caixa com overflow escondido, texto maior que a própria caixa, ícone esticado, além de palavras partidas e rolagem lateral), rodada a 390 px em painel, Workspace, financeiro, Representante (ADMIN de teste) e Portal (anunciante de teste): sem pendências. Único item restante: o quadro de "carregando" de Analytics, que não é defeito.
- **Testes:** suíte unitária 1.280/1.280.

### F-118 — Celular: campos de data/mês invadindo o vizinho, formulários de 3 colunas e botões colados nas janelas — DONE
- **Relato do proprietário (Nova cobrança):** "Periodicidade" em cima de "Competência", "Vencimento" passando da borda, "Criar cobrança" colado em "Cancelar"; "acontece em várias partes".
- **Causas e correções (globais):**
  - Campos `date`/`month`/`time`: no Safari do iPhone têm largura mínima própria e ignoram a coluna. Agora `appearance: none; min-width: 0; max-width: 100%; display: block; min-height: 2.5rem`.
  - Grades fixas `grid-cols-3`/`grid-cols-4` com campos: no celular viram 1 e 2 colunas (quem ocupava várias colunas passa a ocupar a linha toda).
  - Rodapés de `Dialog`, `AlertDialog` e `Sheet`: no celular os botões empilhados ficam com 12 px de espaço (antes colados); no computador o mesmo espaço de antes.
  - A regra de linhas com etiquetas/botões (F-117) reduzia o espaço de blocos com `gap-*` e de colunas `flex-col-reverse`; agora não se aplica a eles.
- **Nova cobrança:** Competência/Periodicidade/Método 1 por linha no celular; "○" repetido removido das opções de pagamento.
- **Acentos corrompidos** ("Novo Cliente â€” Cadastro Completo", "ENDEREÃ‡O", "â€œEsqueci minha senhaâ€", "vazia â€” envie"): 24 trechos em IntelligentCommercialWizard, PlaylistsClientePage e corporateUsers.service convertidos de volta ao texto original.
- **Prova:** varredura automática que abre as janelas "Nova/Novo/Adicionar/Criar/Cadastrar" de ~25 páginas (painel, Workspace, financeiro, Representante) a 390 px e mede campos/botões sobrepostos, passando da borda ou colados → sem pendências. Nova cobrança: botões com 12 px. Suíte unitária 1.280/1.280.
- **Limite:** o navegador de teste é Chromium; o comportamento do campo de data no iPhone foi corrigido pela regra conhecida do Safari, mas só pode ser confirmado no aparelho.

### F-119 — Sala de pontos parceiros: cartões, cadastro único (7 etapas), edição completa, telas novas e tela grátis — DONE
- **Pedido do proprietário:** a tela de Pontos Parceiros como sala de criação e edição igual aos cartões do portal; "Novo Ponto Parceiro" = o MESMO cadastro completo do representante; edição de tudo (capa, fotos dos locais, especificações, endereço, estrutura e público); adicionar telas a um ponto existente; editar cada tela (foto do local, local, valor); valor R$ 0,00 = tela grátis; tela nova vai para a pasta do ponto nas Telas do OWNER/ADMIN.
- **Sala** (`corporate/PontosParceirosPage`, `/workspace/pontos-parceiros` e `/dashboard/pontos-parceiros`): cartões clicáveis (foto, categoria, nome, local, telas, "a partir de"/"Grátis"). A janela simples de criar/editar saiu; "Novo Ponto Parceiro" abre `/…/prospeccao/ponto-parceiro` (cadastro de 7 etapas), que volta para a sala.
- **Edição** (`PontoParceiroEdicaoPage`, `/…/pontos-parceiros/:id`, OWNER/ADMIN):
  - trocar a capa; fotos dos locais (adicionar, remover, legenda);
  - ativo/disponibilidade; Identificação, Responsável, Endereço (com mapa), Estrutura & Público, Comercial;
  - telas do ponto com "Adicionar tela" e edição de cada tela (`TelaParceiraDialog`: foto, local, posição, polegadas, valor, botão "Grátis", link para a grade da tela).
- **Migração 20261287:**
  - `pontos.dados_cadastro` (formulário completo) + `fn_gravar_dados_cadastro_ponto` (o cadastro grava ao terminar);
  - `fn_atualizar_ponto_parceiro` (OWNER/ADMIN; leva nome/endereço às telas);
  - `fn_salvar_tela_parceira` (OWNER/ADMIN; cria UMA tela nova — Tela N+1 — ou edita; foto nova entra na galeria);
  - `fn_recalcular_ponto`;
  - `fn_atualizar_valor_tela` aceita 0;
  - `anunciar_no_ponto`: só telas R$ 0 → origem GRATUITO (sem cobrança; ATIVO se a mídia está aprovada, senão no ar ao aprovar); reativar/mídia aprovada tratam GRATUITO.
- **Pontos antigos:** a edição preenche a partir de descrição/regras ("Razao social:", "Responsavel:", "Contato:"…).
- **Portal:** "Grátis"/"Tem tela grátis"; total "Grátis" e botão "Colocar no ar".
- **Menu do painel (OWNER/ADMIN):** "Cadastrar ponto parceiro" virou "Pontos parceiros" (a sala); a pasta do ponto em Telas tem "Editar ponto e telas".
- **Prova:**
  - simulação desfeita: tela nova grátis "Tela 3 · Vitrine da entrada"; ficha 3 telas / a partir de 0; edição de tela e de ponto; representante barrado; anúncio só na grátis = GRATUITO ATIVO sem cobrança; grátis + paga = cobrança 149,90;
  - `comparar-telas` idêntico;
  - navegador (ADMIN de teste, 390 px): 5 cartões com foto; edição da Farmácia carregou tudo; salvar sem mudança = mesma assinatura MD5 dos dados + formulário guardado; janelas de tela ok; "Novo Ponto Parceiro" abriu o cadastro de 7 etapas com "Voltar aos pontos";
  - checagem de celular nas páginas novas sem pendências;
  - testes `salaPontosParceiros` (5).

### F-120 — Editor de modelos de contrato no celular — DONE
- **Causa:** painel lateral fixo de 320 px ("Campos Disponíveis") ao lado do documento; no celular o documento ficava com poucos pixels e o texto virava uma coluna de letras. Barra de formatação e cabeçalho (Cancelar/Salvar, código) sem quebra.
- **Correção** (`ReadableContractEditor` + `ContratosAdminPage`):
  - no celular o documento ocupa a tela toda;
  - "Campos" abre a lista por cima (tocar insere onde estava o cursor, que fica guardado pelo `selectionchange`, e fecha);
  - "Formatar" abre Negrito/Itálico/Sublinhado;
  - abas "Editor"/"Prévia"; cabeçalho quebra em linhas.
  - No computador (≥768 px) igual a antes (painel fixo à direita).
- **Prova:** navegador 390 px: documento 358 px, painel escondido até "Campos", inserção de "Nome Fantasia" (27→28 campos) e fechamento; 1366 px: painel estático 320 px, documento 896 px, botões de formatação visíveis.
- **Testes:** suíte unitária 1.285 (1 teste da F-109 atualizado para o novo item de menu).

### F-121 — Tablet (Multilaser M10) igual ao celular — DONE
- **Causa:** as regras de responsividade (F-116 a F-118) só valiam até 767 px. O M10 tem 800 px em pé e 1280 px deitado: entre 768 e 1280 px o sistema usava a estrutura de computador num espaço que não comporta (tabelas espremidas, botões em 3 linhas, palavras partidas, cartões com valor de 6 casas decimais estourando).
- **Correção:**
  - `index.css`: empilhamento de tabelas, campos de data e formulários passam a valer até 1023 px; quebras de linha de "título ··· botões", abas e grupos de botões valem até 1280 px; tabela que não cabe na área dela (classe `sem-espaco`, posta pelo `ui/table` via `ResizeObserver`) empilha até 1280 px. Acima de 1280 px nada muda.
  - `ui/table`: mede a tabela; a medição é protegida (se o navegador não deixar observar, a página segue normal).
  - Cobranças e Clientes: cartões até 1023 px, tabela a partir de 1024 px; na tabela de cobranças os botões ficam numa linha (não cabendo, a tabela empilha).
  - Valores em reais com no máximo 2 casas (27 arquivos); cartões de indicadores mais compactos abaixo de 1280 px; grades de 4 colunas viram 2 no tablet.
  - Seletor `.flex-col.sm\:flex-row` da F-117 estava sem escape e nunca funcionou — corrigido.
- **Prova:** varredura automática (palavra partida, texto cortado, texto invadindo o vizinho, tabela larga, rolagem lateral) em 800×1280, 1280×800, 600×960 e 960×600: painel (≈45 rotas, sessão ADMIN de teste) e portal do anunciante (≈28 rotas) sem achados reais (2 avisos eram etiquetas desenhadas por cima da foto, de propósito). Computador 1440/1920 px: tabela de cobranças continua tabela, uma linha por cobrança.
- **Testes:** `tabletResponsivo.test.tsx` (6) + suíte unitária completa.
- **Limite honesto:** conferido por emulação de tamanho no navegador; o toque e o navegador do próprio M10 só se confirmam no aparelho.

### F-122 — Recebimento pronto para venda: boleto com cadastro real e conciliação em rodízio — DONE
- **Achados (validação global do recebimento):**
  1. **Boleto com pagador fixo de teste.** Os dois caminhos de emissão (`issue` no painel e emissão automática na página pública) registravam o boleto no Banco Inter com nome/CPF/endereço fixos de teste, e valor de R$ 10,00 se a cobrança viesse sem valor. O PIX não tinha o problema.
  2. **Conciliação com teto fixo.** A rodada de 15 em 15 min pegava "até 150" cobranças em aberto sem ordem: passando de 150 boletos (ou PIX) em aberto, as mesmas eram consultadas sempre e as demais nunca. Códigos que o banco não reconhece (404) eram reconsultados em toda rodada, para sempre (20 de 34 consultas eram isso).
  3. **Aviso de "pago" gravado sem confirmação.** O aviso (webhook) de boleto gravava `inter_status = PAGO` antes de o Inter confirmar — o dinheiro nunca era baixado sem confirmação (correto), mas a etiqueta ficava "paga" numa cobrança em atraso (9 casos, todos de avisos de teste).
  4. Página pública oferecia "Baixar Boleto em PDF" mesmo sem boleto emitido.
- **Correção:**
  - `_shared/pagadorBoleto.ts` (puro): monta o pagador com o cadastro real (`empresas`), valida CPF/CNPJ (dígitos verificadores), CEP, rua, cidade, UF e respeita os limites do banco. Faltando dado, não emite e devolve a lista do que completar (`CADASTRO_INCOMPLETO`, HTTP 422) — conferido **antes** de travar a cobrança. Cobrança sem valor não emite (`VALOR_INVALIDO`).
  - Migração `20261288`: tabela `inter_conciliacao_fila` (só servidor), `fn_inter_proximos_conciliar` (rodízio: nunca consultado → consultado há mais tempo; aviso de pagamento na frente no máximo 1 vez/hora; inválido volta 1 vez/dia) e `fn_inter_marcar_conciliado`. Motores de boleto e PIX usam a fila, com limite de 95 s por rodada.
  - Webhook de boleto: situação de pago só é gravada depois que o Inter confirma.
  - Página pública: `disponivel` verdadeiro só com boleto existente; sem boleto mostra "Boleto indisponível no momento" e orienta PIX/atendimento.
- **Mantido de propósito:** emissão que cai no meio (tempo esgotado) continua em `PROCESSING` sem reemissão automática — reemitir às cegas pode criar boleto duplicado no banco e pagamento órfão (§6 do motor).
- **Prova (produção):** fila devolve os mesmos 34 boletos e 18 PIX do motor antigo; após a 1ª rodada os 20 códigos inválidos saíram do ciclo (rodada seguinte: 14 consultados, 0 erro); usuário comum não acessa fila nem funções; emissão com cadastro sem CEP/UF → 422 "Complete: CEP, estado (UF)", cobrança sem trava e sem código; consulta pública → `disponivel:false, motivo:CADASTRO_INCOMPLETO`; resposta do Player idêntica (5 telas).
- **Testes:** `pagadorBoleto.test.ts` (11).
- **Limite honesto:** nenhum boleto real foi emitido no teste (geraria cobrança de verdade no banco). A emissão com cadastro completo usa o mesmo envio que já funcionava, trocando só o bloco do pagador; a primeira emissão real deve ser conferida pelo proprietário. Dos 193 clientes, 113 têm CEP e 92 têm endereço completo — os demais precisam completar o cadastro para ter boleto (PIX funciona para todos).

### F-123 — Comprovante de exibição permanente e históricos técnicos com prazo — DONE
- **Achados:** `playback_logs` (uma linha por exibição) era apagada após 20 dias sem guardar resumo — o comprovante do anunciante sumia e os totais do painel encolhiam sozinhos. `player_heartbeats` (~860 linhas/tela/dia) e o histórico das rotinas agendadas nunca eram limpos (com 100 telas, ~8 GB/ano só de sinal de vida). `playback_logs` tinha 10 índices, 5 repetidos.
- **Correção (migração `20261289`):** tabela `exibicoes_diarias` (dia, tela, mídia, exibições, segundos); a faxina diária resume **na mesma operação** em que apaga (`DELETE … RETURNING` → soma com `ON CONFLICT`), então não perde nem conta em dobro; `fn_playback_totals` e `fn_playback_stats` somam linhas recentes + resumo (por hora usa só as recentes). Prazos: sinal de vida 15 dias, telemetria 30, registros do aparelho 90, monitoramento 180, histórico das rotinas 14. Auditoria e segurança não são apagadas. 5 índices repetidos removidos. Faxina só pelo servidor.
- **Prova:** simulação com rollback — 907 exibições envelhecidas viram 20 linhas de resumo; total antes/depois = 907/907; relatório por dia idêntico; segunda faxina não altera; ADMIN lê e não grava; usuário comum não roda a faxina. Em produção: totais iguais, 5 índices, resposta do Player idêntica (5 telas).
- **Mantido de propósito:** a leitura do resumo segue a mesma regra das exibições (o portal do anunciante usa esses totais para "última exibição" das telas contratadas).
- **Testes:** `historicoExibicoes.test.ts` (5).

### F-124 — Quebras em uso real achadas na validação global — DONE
- **Cadastro de gestor:** `GestorMidiiasProspeccaoPage` usava os ícones `FileText` e `PenTool` sem importar — a tela de sucesso/contrato quebrava. Importados.
- **Cancelar cobrança (`ReceivableDetails`):** chamava `financeiroService.updateContaReceber`, que não existe — o botão sempre respondia "não foi possível cancelar". Passa a usar `cancelarCobranca` e mostra o erro real.
- **Pagamento em cobrança cancelada (migração `20261290`):** cancelar no sistema não cancela o boleto/PIX no banco; o pagamento que chegava depois era descartado sem registro. A cobrança continua cancelada, mas o recebimento fica anotado nela e em `financeiro_auditoria` (`PAGAMENTO_EM_COBRANCA_CANCELADA`), uma vez por transação. Simulado com rollback (1 registro em 2 chamadas; caminho normal segue quitando).
- **NOC:** a lista de exibições pedia uma ligação inexistente (`playback_logs` → `screens`) e filtrava por empresa, campo que o Player não grava (erro 400); os indicadores contavam no navegador e, em caso de erro, mostravam **números inventados** (3 players, 66,7 %…). Agora conta no banco as últimas 24 h, busca o nome da tela à parte e, em erro, mostra zero.
- **Testes:** `validacaoGlobalF124.test.ts` (4).

### F-125 — Tabelas abertas a visitante anônimo — DONE
- **Achados (segurança):**
  - `perfis` sem proteção por linha e com permissão de alterar/apagar para qualquer pessoa com a chave pública do site (renomear um perfil daria poderes de administrador a todos daquele perfil; apagar derrubaria o sistema).
  - `contrato_versoes` com leitura e gravação liberadas a todos (`USING (true)`): 44 versões com o texto completo dos contratos e dados dos clientes.
  - 13 tabelas antigas, vazias e sem uso, abertas para gravação anônima.
- **Correção (migração `20261291`, só restringe):** `perfis` — logado lê, ninguém altera pela API; `contrato_versoes` — lê e grava quem enxerga o contrato; tabelas antigas — proteção ligada e acesso só do servidor.
- **Prova:** antes, visitante anônimo lia 44 versões e 12 perfis; depois, API pública responde 401 em `contrato_versoes` e `timeline` e lista vazia em `perfis`. ADMIN lê 12 perfis, vê 34 versões (só as da empresa), grava versão de contrato da empresa e é negado em contrato alheio; anunciante não grava; outra empresa vê só as dela (10). Painel conferido no navegador (usuários com nome do perfil, clientes, contratos, cadastros) e Player idêntico.
- **Testes:** `tabelasFechadasF125.test.ts` (4).
- **Anotado, sem alterar (precisa de teste no aparelho):** `fn_player_report_telemetry` aceita chamada sem conferir quem chama (quem souber o identificador de uma tela consegue marcá-la como online). Fechar isso muda o caminho do sinal de vida do Player e deve passar pelo canário.

### F-126 — Visões que ignoravam a proteção por empresa — DONE
- **Achado (consultor de segurança do Supabase, nível ERRO):** 9 visões rodavam com os direitos do dono do banco. Medido: visitante **anônimo** lia 1.960 linhas de `vw_cobranca_completa` (todas as empresas), `v_dre_consolidado`, `vw_industrial_monitoring`, `vw_media_popularity`, `vw_daily_stats`, `dw_dim_player`, `dw_dim_campanha`, `dw_fact_exibicao`.
- **Correção (migração `20261292`):** `security_invoker = true` nas 9; anônimo sem acesso às visões de gestão; `mv_daily_stats` só para o servidor.
- **Prova:** depois, anônimo = negado em todas; outra empresa vê só as próprias linhas (408 de 1.960 cobranças); ADMIN 1.520. Consultor: 0 erros.

### F-127 — Perfis externos (anunciante, cliente, parceiro) isolados dos dados internos — DONE
- **Achado:** muitas tabelas liberavam leitura **e escrita** a "qualquer usuário da mesma empresa"; o anunciante é usuário da operadora. Simulado antes da correção: anunciante apagava 6 agendamentos e 854 linhas da auditoria financeira, mandava comando remoto para tela alheia, lia 55 usuários, dados bancários de 5 representantes, fluxo de caixa, tarefas e alertas. ADMIN/GESTOR/GERENTE/FINANCEIRO de uma empresa liam os usuários de **todas** as empresas (152). `contrato_auditoria` tinha regra `true`.
- **Já protegido (conferido):** virar ADMIN/dono, alterar o próprio status, marcar cobrança como paga, alterar telas, mídias, clientes e contratos alheios — tudo bloqueado.
- **Correção (migração `20261293`, só regras restritivas):** `fn_perfil_cliente_externo()`; tabelas internas sem acesso para externo; agendamentos, campanhas, pedidos de inserção e produções só do próprio cliente (agendamentos e pedidos só leitura); usuários só da própria empresa (externo: só a própria equipe); auditoria de contratos segue a visibilidade do contrato; comando remoto só para tela própria quando o perfil não administra as telas; tabelas de auditoria só de acréscimo.
- **Prova:** simulação com 6 perfis antes/depois — equipe interna idêntica; anunciante 854→0 (auditoria financeira), 55→21 (usuários), 5→0 (representantes); ataques bloqueados. Portal do anunciante percorrido no navegador (13 telas) sem nenhuma negação. Player idêntico.
- **PENDENTE DE DECISÃO DO PROPRIETÁRIO — perfil GESTOR:** 28 regras e `is_central_privileged()` tratam GESTOR como equipe (lê e grava clientes, contratos, empresas, contatos, comissões, regras de cobrança, notas fiscais). Se "Gestor de Mídias" é cliente pagante, ele precisa virar perfil externo com acesso só ao que é dele. Não alterado: muda o modelo de acesso e não há sessão de gestor para conferir as telas.

### F-128 — Consultas quebradas no portal — DONE
- Histórico do "Meu perfil" pedia `created_at` em `auditoria_logs` (a coluna é `data_hora`) → erro 400, histórico sempre vazio. "Meus pontos" consultava pedidos com contrato `undefined` quando o cliente não tem contrato vigente → erro 400. Corrigidos; navegação conferida sem falhas.

### F-129 — Funções executáveis por visitante anônimo sem conferência — DONE
- **Achado:** 44 funções `SECURITY DEFINER` executáveis por anônimo sem conferir quem chama. Com a chave pública do site dava para criar cobrança e tela para qualquer empresa, enfileirar tarefas, rodar a régua de cobrança de todas as empresas, gerar cobranças recorrentes, apagar registros de exibição e ler cobrança/tela pelo código.
- **Correção (migração `20261294`):** 18 funções do painel perdem o anônimo; 10 de uso só do servidor perdem também o usuário logado; `processar_regua_cobranca`, `criar_cobranca_tela` e `criar_tela_gestor` ganham conferência (logado, própria empresa, em nome próprio; régua só equipe). Ficam públicas de propósito: pareamento, cobrança pública e as do Player.
- **Prova:** anônimo negado nas 7 testadas; pareamento, cobrança pública e playlist do Player seguem abertas; gestor cria cobrança de tela própria; ADMIN roda a régua só da própria empresa; rotina agendada roda a de todas.
- **Anotado:** `enfileirar_job` continua chamável por usuário logado (é usada por fluxos internos disparados por clientes; restringir exige rever esses fluxos).

### F-130 — Arquivos e caminho de busca — DONE
- Balde `media`: qualquer logado alterava/apagava qualquer arquivo → agora só quem enviou ou dono/administrador. `proof_of_play`: anônimo podia enviar arquivos → removido. `audit_logs`: listagem só dono/administrador. Caminho de busca fixo em todas as funções que não tinham (migração `20261295`).

### F-131 — Chaves de acesso e configuração de login — DONE (com pendências do proprietário)
- **Varredura:** arquivos rastreados só têm a chave pública do site (normal). **Histórico do GitHub (repositório PÚBLICO)** contém 2 chaves de gestão do Supabase (mortas — conferido, HTTP 401) e **a chave de equipe da Vercel em uso (ainda válida)**, no commit `e89e416` (15/09). 39 rascunhos locais em `scratch/` tinham chaves coladas (pasta não era ignorada).
- **Feito:** chaves removidas dos 39 rascunhos; `scratch/`, `.agents/evidence/`, `.agents/memory/` e `tokens.env` no `.gitignore`; `scripts/ops/segredos.mjs` passa a dar prioridade ao cofre (uma variável antiga do Windows com a chave morta do Supabase estava vencendo o arquivo — causa do "não autorizado"); teste automático impede chave em arquivo rastreado.
- **Login:** senha nova com no mínimo 8 caracteres (telas, função de redefinição e Supabase); cabeçalhos de segurança no site (`X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`).
- **PENDENTE DO PROPRIETÁRIO:** (1) trocar a chave da Vercel (a atual está pública no histórico); (2) decidir tornar o repositório privado; (3) apagar as variáveis antigas de chave do Windows; (4) proteção contra senha vazada do Supabase exige plano pago.
- **Testes:** `segurancaGlobal.test.ts` (15).

### F-132 — Editor de contrato no celular e no tablet: folha original e painel de campos que abre e fecha — DONE
- **Pedido:** contrato ocupando toda a vista, no tamanho original mostrado no computador, com "Campos Disponíveis" podendo abrir e fechar — em celular e tablet.
- **Antes (F-120):** no celular a folha era reorganizada (margens e altura menores), ficando diferente do computador; no tablet o painel de campos ficava fixo ao lado, tirando 320 px do contrato.
- **Correção (`ReadableContractEditor`):**
  - a folha tem sempre o formato do computador (896 px, margem interna e altura originais); até 1280 px ela é mostrada **inteira, ajustada à largura** (zoom automático) e o usuário aproxima com −/+ e volta com "Ajustar"; aproximada, a área rola nos dois sentidos;
  - "Campos Disponíveis" abre e fecha por botão em qualquer tela (botão "Campos/Fechar campos", X do painel e toque fora); em celular/tablet abre por cima e fecha ao inserir um campo; no computador (> 1280 px) começa aberto ao lado, como sempre, e agora também pode ser fechado;
  - computador inalterado: folha a 100 % com o painel aberto (784 px em 1440) e 896 px com ele fechado;
  - corrigido texto invisível na barra (aba ativa e controles claros sobre fundo branco no tema escuro).
- **Prova (navegador, sessão ADMIN de teste, "Novo Modelo"):** 390 px — folha inteira a 41 %, painel 343 px abre/fecha, inserção de campo (27→28) fecha o painel, zoom 61 % rola dentro da área e "Ajustar" volta; 800 px — 81 %; 1280 px — 100 % (896 px), painel 384 px por cima; 1440 px — igual ao que era. Sem rolagem lateral da página em nenhum tamanho.
- **Testes:** `editorContratoFolha.test.ts` (6).
- **Limite honesto:** conferido por emulação de tamanho; o gesto de pinça e o teclado do aparelho só se confirmam no celular/tablet real.

### F-133 — Tela de representantes (e toda tabela "crua") sem responsividade — DONE
- **Causa:** 14 tabelas em 9 páginas usavam `<table>` direto, fora do componente `ui/table` que empilha no celular/tablet (representantes, desempenho, detalhe do representante, portal, BI). A lista de representantes tinha 971 px. **Por que escapou das varreduras:** a conta ADMIN de teste não tinha a permissão `representantes.view`, então a página mostrava "sem permissão" e a tabela real nunca foi desenhada nos testes.
- **Correção:** `src/lib/tabelasResponsivas.ts` — ao iniciar o app, toda `<table>` com cabeçalho recebe a mesma classe e os mesmos rótulos do componente (observador de mudanças na página). Ficam de fora tabelas de documento (contrato) e `data-tabela-fixa`; nas rotas do Player nada é ativado. A conta de teste ganhou as permissões de representantes.
- **Prova:** 390 e 800 px empilhada, sem rolagem lateral; 1280 px empilha por falta de espaço; 1440 px continua tabela.

### F-134 — Foto de perfil e foto de capa (dono e administrador) — DONE
- Coluna `usuarios.capa_url` (migração `20261296`); envio/remoção da capa no balde `avatars`, pasta do próprio usuário. Página "Meu Perfil" com capa e foto sobreposta; a capa só aparece no perfil e só para dono/administrador.
- Círculo do perfil (`AvatarCabecalho`) mostra a foto (ou iniciais), abre o perfil e fica **logo depois do botão de menu, à esquerda** — saiu do lado do "Novo Cliente". Também no cabeçalho do painel (celular/tablet) e no topo do menu lateral.
- **Prova:** envio de capa (1600×400) e foto na conta de teste aceitos pelo armazenamento, foto no círculo, remoção das duas; 390 px e 1440 px.

### F-135 — Exclusões que existiam e não funcionavam — DONE
- **Achados:** `screen_schedules` sem nenhuma regra (agenda da tela nunca funcionou); ADMIN não apagava mídia/playlist/widget/link da empresa; o painel dizia "excluído" com 0 linhas apagadas; vínculos travavam (playlist em uso num aparelho, tela citada em pedido, produto em oferta).
- **Correção:** migração `20261297` (regra da agenda, `empresa_admin_delete/update`, vínculos `SET NULL`/`CASCADE`); `src/lib/excluir.ts` — toda exclusão direta confere quantas linhas saíram e traduz o erro (14 pontos do código).
- **Prova (simulação com rollback):** ADMIN apaga mídia, playlist em uso, widget e tela com pedido/aparelho, cria e apaga horário; anunciante e outra empresa: 0 linhas / negado. Player idêntico.

### F-136 — Tudo que se cria pode ser excluído — DONE (primeira leva)
- **Achado:** propostas, pedidos de inserção, produções, agendamentos, campanhas, representantes, pontos parceiros, cobranças e contatos não tinham exclusão.
- **Correção:** `fn_excluir_registro(tipo, id)` (migração `20261298`) com regra por tipo: confere empresa e perfil; recusa com motivo quando há pagamento, boleto/PIX emitido, anúncio no ar, aparelho pareado, pedido/contrato derivado ou carteira de clientes; arquiva (exclusão lógica) representante com histórico e ponto parceiro; registra na auditoria. Componente `BotaoExcluir` (confirmação + motivo da recusa) ligado em 8 telas.
- **Prova:** 42 casos simulados (anunciante, outra empresa, ADMIN); no navegador, recusa com motivo ao excluir representante com carteira.
- **Ainda sem excluir (próxima leva):** usuários (envolve a conta de login), notas fiscais, comissões, chamados do portal, membros da equipe do anunciante, regras de comissão.

### F-137 — Cadastro de ponto parceiro criava dois pontos — DONE
- **Causa:** ver/baixar/assinar o contrato numa etapa do cadastro já criava o ponto; o "Finalizar" criava outro. O primeiro ficava sem tela e sem valor ("Sob consulta"). Nova tentativa após erro também duplicava.
- **Correção:** o cadastro guarda o ponto criado e o reaproveita (atualiza com `fn_atualizar_ponto_parceiro`). O órfão "Boi e Brasa Churrascaria" (sem tela) foi arquivado.

### F-138 — Esteira do GitHub sempre falhando — DONE
- **Causas:** (1) `npm ci` quebrava no início: a esteira usava Node 22 (npm 10) e o `package-lock.json` é gerado no Node 24 (npm 11, o mesmo da Vercel) — os dois leem o arquivo de formas diferentes; como a 1ª etapa falhava, todas as outras eram canceladas. (2) "Deploy Supabase Edge Functions" falhava por não haver a chave cadastrada no GitHub.
- **Correção:** esteira no Node 24; 3 erros de lint corrigidos; testes ajustados; publicação de funções pula com aviso quando a chave não está cadastrada (as funções são publicadas manualmente).

### F-139 — Assinatura da Sobre Mídia (dono/administrador) nos contratos — DONE
- **Pedido:** dono/administrador assinar pela empresa na criação de anunciante, gestor de mídias ou ponto parceiro — ou deixar para depois; na Central de Assinatura, uma fila "Aguardando assinatura Sobre Mídia", como já existe para o cliente.
- **Correção:**
  - migração `20261299`: `contratos.empresa_assinado_em/por/signatario_nome`; tabela `contrato_assinatura_empresa` (imagem da assinatura; só o servidor grava); `fn_assinar_contrato_pela_empresa` (dono/administrador da própria empresa, uma vez por contrato, registra na auditoria `CONTRATO_ASSINADO_EMPRESA`); `fn_contratos_aguardando_empresa` (fila).
  - `AssinaturaEmpresa` (bloco com estado + "Assinar pela Sobre Mídia", usando o mesmo modal de desenho/digitação do cliente) nos três cadastros; `AguardandoSobreMidia` (fila + contador) na Central; a lista antiga passa a se chamar "Aguardando assinatura do cliente".
  - o campo `ASSINATURA_SOBRE_MIDIA` do modelo de contrato passa a mostrar "Assinado digitalmente por … em …" nos documentos gerados depois da assinatura.
- **Prova:** simulação com rollback (anunciante e outra empresa recusados; ADMIN assina, segunda tentativa recusada, fila 69→68; gravação direta na tabela negada). Navegador (800 px): fila com 69 contratos, contador, modal abre com o nome do signatário. Nenhum contrato real foi assinado no teste.
- **Limites honestos:** (1) o PDF que o cliente já assinou não é regerado (mudaria o documento assinado); nele a assinatura da empresa fica registrada no sistema e na auditoria, não dentro do arquivo. (2) Os 69 contratos antigos aparecem todos na fila, porque nenhum tinha assinatura da empresa.
- **Corrigido junto:** "Cadastrar outro ponto" zerava o formulário mas reaproveitaria o ponto/contrato do cadastro anterior (efeito colateral da F-137).
- **Testes:** `assinaturaEmpresa.test.tsx` (8).

### F-140 — Exclusão de usuário (gestor de mídias, equipe do anunciante), nota fiscal, comissão, chamado e contato — DONE
- **Pedido:** fechar o que ainda estava sem excluir (lista da F-136).
- **Correção:**
  - migração `20261300`: `fn_excluir_usuario` — dono/administrador excluem usuários da própria empresa (administrador não exclui administrador; ninguém exclui o dono nem a si mesmo); o titular da conta do cliente exclui membros da própria equipe. Recusa representante com carteira e usuário com tela pareada. Não apaga fisicamente: arquiva, desativa, tira permissões, pausa as telas e troca o e-mail por um marcador. `fn_excluir_registro` ganha `NOTA_FISCAL` (não emitida), `COMISSAO` (não paga) e `CHAMADO`.
  - função de borda `excluir-usuario`: chama o banco com a sessão de quem pediu e só então encerra a conta de login (exclusão lógica — libera o e-mail).
  - `BotaoExcluir` com os novos tipos, ligado em: Central de Usuários, contas antigas do painel, equipe do anunciante, notas fiscais, comissões (lista e painel) e contatos do cliente. Gestor de mídias e funcionários são excluídos pela Central de Usuários; representante já tinha (F-136).
- **Prova:** simulação com rollback (anunciante exclui só membro da própria equipe; ADMIN exclui gestor e é recusado para o dono, para si e para outra empresa; gestor some da lista). **Ponta a ponta em produção** com um usuário descartável de teste (`p0.ui…@sobremidia.test`): cadastro arquivado e inativo, login encerrado, e-mail livre para novo cadastro; segunda tentativa → "não encontrado"; dono e a própria conta → recusados.
- **Limite honesto:** chamados do portal não têm tela de lista no sistema — a exclusão existe no banco, mas não há onde pôr o botão.
- **Testes:** `exclusaoUsuarioEMaisTipos.test.tsx` (6).

### F-141 — Central de Alertas Operacionais: "Limpar" não apagava e a lista mostrava aparelhos antigos — DONE
- **Relato:** na tela do gestor, clicar em "Limpar" no alerta não apaga o aviso.
- **Causa:** (1) o botão "Limpar" mandava ao aparelho um comando de limpar cache — nunca dispensava o alerta; (2) a lista vinha direto da tabela `devices`: todo registro antigo de pareamento (aparelho trocado, tela apagada) aparecia como "CRÍTICO" para sempre — 32 alertas para 5 aparelhos realmente pareados; (3) quem não administra as telas da empresa via os aparelhos de todas as telas.
- **Correção:** migração `20261301` — `devices.alerta_dispensado_em`; `fn_alertas_dispositivos` (só o aparelho pareado hoje a cada tela, não revogado, não dispensado, e só telas que o usuário gere; gestor só as próprias); `fn_dispensar_alerta_dispositivo` (um ou todos). Tela: "Limpar" dispensa o alerta, novo "Limpar todos", cartão com o nome da tela e data/hora do último sinal. O alerta volta sozinho se o aparelho der sinal de novo e cair outra vez.
- **Prova:** simulação com rollback (ADMIN 32→2 alertas reais; dispensa 1→1, todos→0; alerta volta após novo sinal; gestor sem telas e anunciante: 0). Navegador (800 px): 2 alertas, "Limpar" remove o cartão ("Alerta limpo."); a dispensa do teste foi desfeita no banco. Resposta do Player idêntica (5 telas).
- **Testes:** em `exclusaoUsuarioEMaisTipos.test.tsx` (+2).

### F-142 — "Ações Rápidas" do painel não levavam a lugar nenhum — DONE
- **Causa:** as quatro ações (upload de mídia, nova playlist, nova tela, agendar conteúdo) eram blocos de texto com aparência de botão, sem destino nem ação de clique.
- **Correção:** viraram links: mídias e playlists abrem a tela já com o "criar novo" aberto (`?novo=1`, removido do endereço depois); nova tela abre a página de Telas; agendar abre a Agenda.
- **Prova (navegador, sessão ADMIN de teste):** upload → `/dashboard/medias` com "Upload de Mídias" aberto; playlist → `/dashboard/playlists` com "Nova Playlist" aberto; tela → `/dashboard/screens?secao=anunciantes`; agendar → `/dashboard/schedule`.

### F-143 — Widget de esportes sem resultados atualizados — DONE
- **Causa:** o motor só publicava resultado quando o openfootball E a Wikipédia traziam o placar. (1) O openfootball grava o empate sem gols como `score: [0,0]` sem `ft`, que o leitor tratava como "sem resultado": todo 0x0 ficava preso para sempre (16 no Brasileirão, 5 na La Liga, 5 na Premier League, desde março). (2) O openfootball não é atualizado desde 22/09/2026; os jogos de 02 e 03/10 só existiam na Wikipédia e ficavam em "aguardando confirmação". Como o widget mostra resultados dos últimos 3 dias, aparecia só "Próximos jogos".
- **Correção (só no motor, `_shared/sports` + `sports-engine-sync`; Player e banco intocados):** (a) `[0,0]` sem `ft` + Wikipédia 0–0 + jogo já passado → publica 0x0 (`DUAL_SOURCE`); (b) resultado só na Wikipédia, com o jogo já passado → publica (`DOUBLE_READ`) quando duas revisões da página (≥ 30 min) repetem o placar, ou quando ele está na revisão atual há 6 h sem correção; goleada (≥ 7 gols de diferença) continua esperando o openfootball. Se o openfootball chegar depois com outro placar, o jogo sai do ar (regra já existente).
- **Prova (produção, sincronização forçada):** 28 resultados liberados (26 empates sem gols, São Paulo 1×2 Santos e Atlético-MG 1×0 Bragantino); pendentes 32 → 4 (todos legítimos: sem placar em nenhuma fonte ou horário alterado). `fn_widget_esportes_dados` passou a entregar os dois resultados da janela D-3..D-1.
- **Testes:** `sportsEngine.test.ts` (+6).

### F-144 — Minha Marca com foto de capa e imagem da marca no Player depois do login — DONE (site/banco) · Player 5.6.9 aguardando canário
- **Pedido do proprietário:** em "Minha Marca" vale o que já foi definido no perfil: logo e foto de capa; a capa só aparece no perfil e em Minha Marca; a imagem da marca aparece no Player depois que o usuário entra no aplicativo com o mesmo login do sistema.
- **Correção:** (site) Minha Marca ganhou o cabeçalho com foto de capa (adicionar/trocar/remover) e a imagem da marca; a capa é a mesma do perfil (`usuarios.capa_url`, mesmo serviço do F-134 — sem coluna nova) e o gestor de mídias passou a vê-la também em "Meu Perfil". (banco, migração 20261302, aditiva) `fn_player_minha_marca` devolve o logo da marca e, quando não há logo, a foto de perfil do usuário; a capa nunca vai para o Player. Contrato do Player 5.6.9 inalterado (mesmos campos).
- **Prova:** simulação com reversão (gestor): sem marca → PADRAO; marca sem logo e com foto → `logo_url` = foto de perfil; com logo → logo; desligada → PADRAO; o gestor grava a própria foto e capa. Navegador (800 px, ADMIN de teste): cabeçalho com capa e imagem, sem rolagem lateral.
- **Testes:** `minhaMarcaCapa.test.ts` (4).
- **Pendente (igual ao F-103):** a marca só aparece nos aparelhos com o Player 5.6.9, que aguarda o teste no aparelho do proprietário antes de ser publicado; a frota está na 5.6.8.

### F-145 — Tela de erro logo depois do login ("history.replaceState() more than 100 times per 10 seconds") — DONE
- **Sintoma:** ao entrar (celular, tablet e computador) aparecia "O Player encontrou um problema"; tocando em "Tentar agora" o painel abria normalmente.
- **Causa:** `fetchUserData` (AuthContext) gravava o cadastro (`setUsuario`) antes das outras duas consultas e só no fim gravava a situação (`solicitacaoStatus`). Nesse intervalo o dono/administrador já contava como aprovado (pelo perfil) com a situação ainda `NOT_FOUND`: a tela de login (`user && isApproved`) mandava para o painel e o guarda `RequireApproval` (que exige a situação aprovada) mandava de volta para o login, em laço, até o navegador bloquear. Rede lenta alonga o intervalo; ao recarregar não acontece porque a tela espera a carga inteira.
- **Correção:** (1) cadastro, representante e situação entram juntos, depois das três consultas — o estado contraditório deixa de existir; (2) a tela de login só redireciona com a mesma condição que o guarda exige (situação aprovada), então os dois não podem mais discordar.
- **Prova:** teste com consultas lentas falha sem a correção (`carregando|aprovado|NOT_FOUND`) e passa com ela; navegador (ADMIN de teste, sessão ativa em `/auth`): 1 troca de endereço, direto para o painel, sem tela de erro.
- **Testes:** `loginSemLaco.test.tsx` (2).

### F-146 — Tela inicial: conteúdo passava por cima do cabeçalho e só "Área Corporativa" parecia selecionada — DONE
- **Causa:** (1) o cabeçalho e o conteúdo tinham a mesma camada (`z-10`) e o conteúdo vem depois na página, então ao rolar os títulos e as opções eram desenhados por cima do cabeçalho (que ainda era 20% transparente); (2) só a opção "Área Corporativa" tinha borda e sombra azuis fixas (`highlight`), parecendo sempre selecionada.
- **Correção (`src/pages/Index.tsx`):** cabeçalho em camada acima (`z-40`) e com fundo fechado; as quatro opções de acesso com a mesma borda e sombra azuladas; ao tocar, a opção escolhida fica verde (borda, sombra e ícone) por um instante e então abre o acesso. Abrir em outra aba (Ctrl/Cmd + clique) continua normal.
- **Prova (navegador, 800 px):** rolando a página, o ponto no topo pertence ao cabeçalho; quatro opções com a mesma borda/sombra azul; ao tocar em "Anunciantes" ela fica verde, as outras continuam azuis, e abre `/auth?tab=login&role=anunciantes`.
- **Testes:** `telaInicialAcessos.test.tsx` (3).

### F-147 — Divisão da tela em zonas (Screen Layout & Zone Engine): dados, contrato, editor e Player web — DONE (banco + painel + Player web) · Player Android pendente
- **Descoberta:** `docs/engineering/SCREEN_LAYOUT_ZONE_ENGINE_DISCOVERY.md` (MG-SLZ-00). Decisões do proprietário (05/10/2026): layout por tela; zonas à vontade, criadas por números ou clicando e arrastando, com as medidas ao lado; cada zona com a sua playlist e o seu ciclo; anúncio pago em todas as zonas, sem repetir a mesma mídia em duas zonas ao mesmo tempo; prova de exibição por zona; Player web com zonas.
- **Banco (migração 20261303, aditiva):** `screen_layouts` (uma por tela) e `layout_zones` (pixels da tela lógica; a zona principal usa a playlist da própria tela); gravação só por `fn_salvar_layout_da_tela` / `fn_excluir_layout_da_tela`, com a mesma autoridade de quem já altera a tela (tela parceira: dono/administrador); `playback_logs.zona_id` e `zona_numero`.
- **Contrato do Player:** `get_player_playlist_for_screen` **não foi alterada**. Função nova `get_player_layout_for_screen` (só o aparelho vinculado à tela; tela bloqueada não recebe) devolve as zonas com a playlist de cada uma; `fn_player_itens_da_playlist` monta os itens com a mesma regra da função principal.
- **Painel:** cartão "Divisão da tela (zonas)" na página da tela → editor (`EditorDeZonas.tsx`): criar zona arrastando ou por números, mover, redimensionar, medidas ao vivo em px e %, divisões prontas (75% + 25% etc.), tamanho de tela sob medida, playlist por zona, busca de mídia pelo nome e arrastar a mídia para a zona.
- **Player web:** `ZonasDoPlayer.tsx` — cada zona com o seu ciclo; a mesma mídia nunca em duas zonas ao mesmo tempo; sem avisos sobre a área de exibição; tela sem divisão segue no caminho antigo.
- **Achado corrigido (migração 20261304):** o Player web nunca gravava prova de exibição (enviava sem login para uma tabela que só aceita usuário autenticado). Agora grava por `fn_player_registrar_exibicoes`, que só aceita o aparelho vinculado à tela; a tabela continua fechada.
- **Prova:** resposta das 5 telas pareadas idêntica antes/depois (`comparar-telas`); itens da função nova iguais aos da principal nas 4 telas com playlist; simulações com reversão (salvar, regravar mantendo ids, limites, número repetido, gravação direta negada, anunciante/outra empresa/anônimo sem acesso); navegador com tela de teste: 2 zonas criadas arrastando, mídia buscada pelo nome e colocada na zona, divisão salva, Player web tocando a zona de 25% e 21 exibições gravadas na zona 2. Dados do teste removidos.
- **Testes:** `layoutDeTela.test.ts` (25).
- **Pendente:** Player Android com zonas (depende do teste em aparelho da 5.6.9 e de aparelho para medir vídeo simultâneo); relatórios e cobrança por zona; anunciante comprar zona em ponto parceiro; widgets dentro de zona no Player web (hoje ele só toca imagem e vídeo, como já era em tela cheia); painel da rede, mapa e "Nossos Clientes".

### F-148 — Zonas: relatório por zona, widgets e anúncio por zona no Player web, painel da rede, "Nossos Clientes" e mapa — DONE (banco + painel + Player web)
- **Banco (migração 20261305, aditiva; `get_player_playlist_for_screen` segue sem alteração):**
  - `exibicoes_diarias.zona_numero` (0 = tela cheia) na chave do resumo permanente; `delete_old_logs` resume por zona; `fn_playback_por_zona` (registros recentes + resumo);
  - `ponto_anuncios.zona_numero` e `anunciar_no_ponto_na_zona` (mesmo fluxo de moderação, valor e cobrança de `anunciar_no_ponto`, exige zona disponível); `portal_ponto_parceiro` passa a informar as zonas de cada tela;
  - `fn_player_itens_da_playlist` sabe em que zona está (anúncio geral → zonas que recebem anúncios; anúncio fixado → só na zona dele; zona sem playlist ainda toca os anúncios dela); a zona principal recebe `excluir_itens`;
  - `fn_rede_por_estabelecimento` e `fn_rede_por_uf` (leitura com as regras de quem chama; sem acesso anônimo);
  - `clientes.exibir_publicamente` (padrão falso), `fn_definir_cliente_publico` (dono/administrador) e `fn_rede_publica` (sem login; só nome, logo, cidade e UF dos autorizados).
- **Player web:** widgets dentro da zona (`WidgetNaTela.tsx`, mesmos componentes da página de widget em tela cheia); anúncio de outra zona não se repete na principal.
- **Painel:** "Exibições por zona — últimos 7 dias" no cartão da tela; "Rede por estabelecimento" no painel inicial (totais, online/offline, mídias, zonas, último sinal, telas por estado); chave "Mostrar em Nossos Clientes" na página do cliente; escolha da área da tela ao anunciar num ponto parceiro (portal).
- **Página inicial:** "Nossos Clientes" e "Rede SOBRE MÍDIA" (mapa esquemático por estado), só quando há cliente autorizado.
- **Prova:** resposta das 5 telas pareadas idêntica; estatísticas antigas idênticas (mesmo resultado antes/depois); simulações com reversão (faxina por zona 0=1 | 2=2; rede 17 telas em 7 estabelecimentos; anônimo sem acesso à rede interna; anunciante não autoriza cliente; zona inexistente recusada); navegador: painel da rede, chave do cliente e seção pública (autorização de teste desfeita — 0 clientes públicos).
- **Testes:** `zonasRedeEClientes.test.tsx` (14).
- **Não verificado em tela:** escolha de zona no portal do anunciante e widget tocando dentro de zona (cobertos por teste automático e simulação, sem tela parceira dividida para ver ao vivo).
- **Decisão comercial em aberto:** o anúncio numa zona custa o mesmo que na tela inteira; preço por zona depende de definição do proprietário.

### F-149 — Player Android com a tela dividida em zonas (5.7.0) — CÓDIGO PRONTO E TESTADO NO EMULADOR · aguardando teste em aparelho para publicar
- **Desenho de menor risco:** o motor existente (sincronização, cache, banco local, `PlaybackStage`) **não mudou**. Ele continua tocando a playlist da tela, agora dentro do retângulo da zona principal. As outras zonas são tocadas por um controlador novo (`app/.../zone/ZoneController.kt`), com ciclo, reprodutor e pasta de arquivos próprios (`zonas_media`, fora do alcance da limpeza de cache do motor principal). Sem mudança no banco local (Room).
- **Arquivos:** `zone/ZoneModel.kt` (leitura do contrato, geometria, regra de não repetir mídia — código puro), `zone/ZoneController.kt`; duas chamadas novas em `RemoteDataSource` (`getLayoutForScreenRaw`, `registrarExibicoesDasZonas`); quatro ligações em `MainActivity` (criar/iniciar, filtrar anúncio de outra zona, avisar a mídia que começou, encerrar).
- **Comportamento:** pergunta pelo layout a cada 60 s; guarda a última divisão para ligar sem rede; tela sem divisão, bloqueada ou de outro aparelho → volta à tela cheia; falha de rede → mantém o que está no ar; a mesma mídia nunca fica em duas zonas (quando o motor principal começa uma mídia, a zona que a mostrava troca na hora); vídeo fora da zona principal: um por vez, e se o aparelho não conseguir decodificar a zona segue só com imagens e widgets; widgets pelo mesmo `NativeWidgetEngine`; prova de exibição por zona pela função segura; nenhuma mensagem sobre a área de exibição.
- **Prova:** JVM — 301 testes, 0 falhas (9 novos em `ZoneLayoutTest`: contrato, respostas inválidas, geometria com bordas compartilhadas, regra de não repetir). Emulador Android 9 (Pixel_API28), sem login — `ZonasRenderTest`: principal com 3/4 da largura, zona lateral com 1/4 mostrando a imagem baixada, troca imediata quando a principal pega a mesma mídia, prova com a zona na fila, volta à tela cheia sem divisão; retrato conferido. A tela principal abre no emulador sem falha (segue para o login).
- **NÃO verificado:** a tela principal com sessão real (exige login no aparelho), vídeo simultâneo em TV Box, comportamento em TV com rotação. Por isso **não foi publicado para as telas**.
- **APK (saída padrão):** release 5.7.0 (557) sha256 `d6de5c0c72c6a7fae76c052b675c2366797736abfb8cb2b4b11057bdf10883a8`; debug sha256 `a0773fd1f61a4b830df72890eea604e9cf06681fde3fe442110d46397aafb5dd`. Inclui o que estava na 5.6.9 (marca do gestor), que também aguardava canário.
- **Pendente:** canário no aparelho do proprietário (entrar, tocar uma tela sem divisão, depois uma tela dividida) → `node scripts/ops/publicar-player.mjs`.
- **Limitações conhecidas:** se a zona com som não for a principal, o motor principal não é silenciado automaticamente; a prova de exibição das zonas fica em memória até o envio (perde-se o que não foi enviado se o aplicativo for fechado antes).

### F-150 — Preço por zona, som só na mídia principal, Rádio Comércio, gráfico por zona e mapa automático da rede — DONE (banco + painel + Player web) · Player Android 5.7.0 aguardando teste em aparelho
- **Pedido do proprietário (06/10/2026):** valor de cada zona definido na criação; mapa automático a partir do cadastro (anunciantes, gestores, pontos parceiros), com total por estado e, ao aproximar, quantidade por cidade; zonas sem som (só a mídia principal, e a tela nasce com o som desligado); estrutura da Rádio Comércio com playlists de áudio; exibições por zona no gráfico, sem perder nenhuma.
- **Banco (migração 20261306):**
  - `layout_zones.valor_anuncio`; `fn_salvar_layout_da_tela` grava o valor e nunca grava som em zona; `anunciar_no_ponto_na_zona` cobra o valor da zona quando todas as zonas escolhidas têm valor (ajuste na mesma transação, com a cobrança ainda pendente); `portal_ponto_parceiro` informa o valor de cada zona;
  - `fn_playback_stats_zona` (tela inteira / tela principal / zona N, com registros recentes e resumo permanente);
  - `fn_rede_presenca` (sem login; só números por cidade/UF — anunciantes pelo endereço da empresa, pontos pelo endereço do ponto, gestores pela cidade/UF do cadastro);
  - `radio_playlists`, `radio_playlist_itens` (mesma regra de acesso das playlists; só áudio entra), `screens.radio_ativa/radio_playlist_id/radio_volume`, `fn_definir_som_da_tela` (MUDO | MIDIAS | RADIO) e `get_player_radio_for_screen`;
  - **única mudança no que o Player atual recebe:** `audio_enabled` passa a obedecer a chave de som DA TELA (antes obedecia a playlist) e fica falso com a rádio ligada. Mudaram só as duas telas de homologação, cuja playlist tinha som ligado com a chave da tela desligada; as demais ficaram idênticas.
- **Painel:** campo "Valor para anunciar nesta zona" no painel da zona; a opção de som da zona foi removida; cartão "Som da tela" (sem áudio / som das mídias / Rádio Comércio, com playlist, volume e "adicionar áudio nesta tela") no lugar do antigo "Áudio Dinâmico"; página e menu "Rádio Comércio" (criar playlist de áudio, adicionar áudios da galeria com busca, ordenar, ordem aleatória, ligar em qualquer tela); seletor "Tela inteira / Tela principal / Zona N" no gráfico de exibições da tela; cadastro de gestor passa a gravar cidade e estado separados.
- **Mapa:** `MapaDaRede.tsx` — contorno real dos estados (malha do IBGE) e os 5.571 municípios em arquivos próprios (`public/geo`), sem serviço externo; de longe mostra o total por estado; ao tocar no estado ou aproximar (botões, roda do mouse, dois dedos) aparecem as cidades com a quantidade; lista ao lado com estados e cidades. Substituiu o mapa em blocos na página inicial e no painel. Grafias diferentes da mesma cidade se somam; cidade sem UF só é localizada quando o nome é único no Brasil.
- **Player web:** zonas sempre mudas (só a principal segue a chave de som da tela); `RadioDoPlayer` toca a rádio em segundo plano.
- **Player Android (mesma versão 5.7.0, ainda não publicada):** zonas mudas; prova de exibição das zonas gravada no aparelho até o servidor confirmar; `RadioController` (reprodutor, arquivos e ciclo próprios).
- **Prova:** simulações com reversão (presença; rádio; som comandado pela tela; valor da zona 149,90 e som da zona ignorado; gráfico 5 / 2 / 3; vídeo recusado na rádio; aparelho estranho sem acesso). Navegador: mapa na página inicial (192 cadastros, 5 cidades, 7 estados; Pernambuco → Caruaru 44, Recife 37, Cachoeirinha 1), cartão de som alternando os três modos, campo de valor no editor, página da rádio criando playlist. Player: 305 testes JVM, 0 falhas; `ZonasRenderTest` no emulador OK.
- **Testes:** `precoSomRadioEMapa.test.ts` (20).
- **APK 5.7.0 (557):** release sha256 `f813346c04d8607d04e43d50fc4d7a7ab24a0a2a79ff2b93e5e9f23f62574e87`; debug sha256 `fbe25da050077aa4741f73cd76063fd971987a87e6a3dffe6dd6d581040cc1c5` (substitui os hashes do F-149).
- **Não verificado:** rádio tocando de verdade (não há nenhum áudio na galeria ainda) no Player web e no Android; tela principal do Android com sessão real.
- **Limites dos dados atuais:** os 18 gestores já cadastrados não têm cidade/UF aproveitável no cadastro e não aparecem no mapa (os novos aparecem); 27 cadastros de "São Paulo" e 8 de "Caruaru" sem UF foram localizados pelo nome; "Cachoeirinha" sem UF não é localizada (existe em vários estados).

### F-151 — Falso "online": a tela aparecia online só porque alguém mexeu nela no painel — DONE
- **Causa:** o gatilho `tr_screens_universal_heartbeat` (`handle_universal_heartbeat`) gravava `last_ping_at = now()` em **qualquer** alteração da linha da tela — trocar playlist, ligar/desligar, som, valor, etc. O painel considera online quem deu sinal nos últimos 3 minutos; logo, editar a tela a deixava "online".
- **Correção (migração 20261307):** o gatilho só carimba o horário do servidor quando a própria atualização traz um sinal (`last_ping_at` alterado). É o que fazem o Player Android (`updateScreenStatus`), o Player web (`usePlayerHeartbeat`) e as funções `pulse_screen`, `fn_device_heartbeat_v2`, `fn_player_report_telemetry` e `get_player_playlist_for_screen`. Alteração do painel mantém o último sinal como estava. No painel, tela sem aparelho pareado nunca aparece online (`ScreenDetails`, `useScreens`).
- **Prova:** simulação com reversão — editar descrição e som pelo painel não muda o sinal; sinal do aparelho com relógio de 2020 vira o "agora" do servidor. Chamadas separadas numa tela de homologação: o pedido de playlist do aparelho atualizou o sinal e a alteração do painel logo depois não mudou nada. Resposta das 5 telas pareadas idêntica.
- **Testes:** em `adicionarMidiaEOnline.test.tsx`.

### F-152 — "Adicionar mídia" dentro de cada zona e na criação de tela: Mídias da galeria ou Playlist — DONE
- **Pedido do proprietário:** assim que a zona é criada, um botão dentro dela para adicionar mídia, com duas opções — "Mídias da galeria" (abre todas as mídias) e "Playlist" (abre as playlists já criadas); vale para todas as zonas, inclusive a principal, e também na criação de telas.
- **Correção:** `SeletorDeConteudo.tsx` (janela com as duas opções, busca pelo nome, várias mídias); botão "+ Adicionar mídia" dentro de cada zona no editor e os botões "Mídias da galeria" / "Playlist" no painel da zona. Zona comum: a mídia entra na playlist da zona (criada na primeira vez) ou a zona passa a usar a playlist escolhida. Zona principal: a mídia entra na playlist da própria tela (criada se não existir) ou a tela passa a tocar a playlist escolhida — na hora, como na "Lista de Reprodução". No formulário de criação/edição de tela: "Mídias da galeria" (escolhe várias; ao salvar viram a playlist da tela) ou "Playlist".
- **Prova (navegador, tela de teste):** botão nas duas zonas; janela "Adicionar mídia na zona 2" com as duas opções; galeria com 60 mídias; mídia colocada na zona 2; na zona principal, a opção Playlist lista as playlists criadas. Dados do teste removidos.
- **Testes:** `adicionarMidiaEOnline.test.tsx` (8).

### F-153 — Teste de SOM de verdade (Player web e Android) e três falhas achadas — DONE (web) · Android com teste no emulador
- **Pedido do proprietário:** testar o som com urgência, fazendo o login. Não foi feito login com senha no aplicativo (regra do projeto: o login no aparelho é do proprietário); o som foi testado sem login.
- **Player web (navegador, tela de homologação, áudio de teste temporário):**
  - Rádio Comércio: áudio tocando (tempo avançando 0,95 s → 3,96 s), volume 60% (o configurado), sem erro; com a rádio ligada o servidor manda `audio_enabled=false` e o vídeo fica **mudo** (provado com vídeo real);
  - som das mídias: vídeo com som depois do toque; zona principal com som e **zona secundária sempre muda** (provado com dois vídeos);
  - regra "a mesma mídia nunca em duas zonas" vista funcionando (a zona 2 esperou enquanto a principal mostrava o mesmo vídeo).
- **Falhas achadas e corrigidas:**
  1. **Rádio não tocava em tela sem playlist de mídias** (Player web) — uma tela só com rádio ficava muda. Agora o aparelho vinculado recebe a rádio mesmo sem mídias.
  2. **Navegador bloqueia vídeo com som antes de um toque** e o Player web ficava parado. Agora toca **mudo** (não congela) e ganha som no primeiro toque (tela inteira e zona principal).
  3. (mesma causa na zona principal do Player web, corrigida junto.)
- **Android (emulador Pixel_API28, sem login) — `RadioSomTest`:** a rádio tocou de verdade (`AudioManager.isMusicActive` verdadeiro), volume 55% igual ao do servidor, 2 faixas na fila, troca da 1ª para a 2ª faixa sem silêncio, recomeço ao fim, e o som **cessa** ao desligar. (Tons gerados no próprio teste.)
- **Não verificado:** som do vídeo da playlist principal no Android com sessão real (exige login no aparelho); saída de áudio física (alto-falante/TV) — o teste prova que o sistema está emitindo som, não que alguém ouviu.
- **APK 5.7.0 (557) regerado:** release sha256 `faedb04a48c227d0d4a9a459a96396276eb83f0e56b5d303c8fa7e173e7bb997`; debug sha256 `a46d3c4cd8fd4f88647d5f9df63490ebb02eb6c6e778a86e11d75a89b0c0971a` (substituem os do F-150).
- **Dados do teste removidos** (áudio, rádio, playlist, layout, vínculo e registros da tela de homologação); resposta das 5 telas reais idêntica.

### F-154 — Editor de zonas no estilo do modelo de referência (grade em células, %, fechar no canto, lista, giro) — DONE (web) · giro no Android pendente
- **Pedido do proprietário:** analisar as imagens do concorrente e aplicar no nosso sistema, na nossa identidade visual (sem marca de terceiros). Imagem 1 = editor de zonas.
- **Aplicado:** grade em células (colunas × linhas editáveis, padrão 24 × 24) desenhada sobre a tela e com encaixe ao arrastar/redimensionar (provado no navegador: 240/135/640/495 = múltiplos de 80 × 45); cada zona mostra nome e porcentagem ("33,3% × 45,8%"); botão × colorido no canto; alça de tamanho no canto inferior; lista lateral com quadrado colorido + nome + porcentagem; giro da mídia por zona (0/90/180/270°).
- **Contrato:** o banco já aceitava e entregava `rotacao`; o Player web gira a mídia dentro da zona (90/270 trocam largura e altura do quadro). Resposta das telas reais não mudou.
- **Não incluído:** giro no Player Android (o Player 5.7.0 ignora `rotacao` por ora); aviso mostrado no editor.
- Testes: `editorDeZonasGrade.test.tsx` (10).

### F-155 — Diálogo "Adicionar à playlist" (imagem 3 do modelo de referência) — DONE
- **Pedido do proprietário:** analisar as imagens do concorrente e aplicar no nosso sistema. Imagem 3 = escolher conteúdo para a playlist.
- **Aplicado (nossa identidade visual):** abas **Meu conteúdo | Conteúdo dinâmico | Conteúdo da plataforma**; em Meu conteúdo, sub-abas Vídeos / Imagens / Áudios / Playlists / Links (com contagem); em Conteúdo dinâmico, categorias Geral / Futebol / Notícias / Vídeo e redes / Comercial, com "Prontos para usar" e "Meus widgets" agrupados; em Conteúdo da plataforma, as pastas da Biblioteca; seleção **múltipla** com painel **Selecionados N** (tirar um, **Limpar**), escolha **Início / Final** e botão "Adicionar N itens à playlist". Busca pelo nome em todas as abas.
- **Prontos para usar (criados na hora, com o usuário logado):** Relógio e data, um modelo de Futebol por campeonato (Brasileirão, Copa do Brasil, Premier League, La Liga, Champions), Esportes News e Notícias da Agência Brasil. **Não** entram Clima (precisa de cidade), Oferta e Publicidade (precisam de cadastro): nada é inventado.
- **Playlist escolhida na aba Playlists:** entra como cópia dos itens dela (mídia, widget, link, pasta, duração, agendamento); a original não muda; a própria playlist não aparece na lista.
- **Onde vale:** editor de itens da playlist (substitui o seletor antigo) e Lista de Reprodução da tela (novo botão ao lado de Mídia/Widget/Link, que continuam). Nada é gravado até clicar em "Salvar Alterações"; vídeo entra com a duração real.
- **Provado no navegador (conta de teste):** 4 prontos + 1 pasta marcados, Início/Final, salvo → banco com posições 0..4, durações 24/24/10/15/10, modelos e config corretos (competicoes=[brasileirao], origem=agencia-brasil, pasta). Dados de teste removidos.
- Testes: `adicionarNaPlaylist.test.tsx` (18) + teste de ligação nas duas telas.

### F-156 — Painel completo (imagens 2 e 4 do modelo de referência) — DONE (painel) · Player Android pronto, NÃO publicado
- **Pedido do proprietário:** analisar as imagens do concorrente e aplicar no nosso sistema, em estilo próprio.
- **Aplicado na tela inicial (acima de "Rede por estabelecimento"):** Telas online (X/Y, %, barra); Espaço de disco (dos aparelhos que informaram + mídias enviadas); Exibições em 30 dias com variação contra os 30 anteriores; **Mapa da Sincronização** (um ponto por tela, cor por estado, legenda, +/−/roda/arrastar); rosca **Sincronização de mídia**; **Telas ligadas nos últimos 7 dias** (barras empilhadas, média diária, pico, semana anterior); rosca **Status das telas** (online/hoje/offline); **Conteúdo desatualizado** (pendentes/total); botões **Editar painel** (esconder cartões, lembrado só neste navegador) e **Ativar uma tela**.
- **Banco:** migração `20261308` — `fn_dashboard_completo(p_offline_min)`, só leitura, sem SECURITY DEFINER (cada perfil vê só as telas que já enxerga), fechada para anônimos. Contrato do Player intocado.
- **Honestidade dos números:** "Sincronização" vem do que o Player informa no heartbeat; hoje NENHUM aparelho informa, então tudo aparece como "Sem informação" e o painel avisa isso (não inventa). Sem espaço de disco informado, também avisa. "Telas ligadas" = telas com sinal ou exibição no dia.
- **Player Android (código pronto, NÃO publicado):** `SyncReport` traduz o progresso que o Player já tem ("Sincronizando: X de Y", "Mídias prontas") em sync_status/media_count/pending_media_count/last_sync_at no heartbeat; não muda download nem reprodução. Teste JVM `SyncReportTest` (8) passando. **Só publicar (OTA) depois do teste do proprietário em aparelho** — junto com o Player 5.7.0 (zonas) que também aguarda.
- **Provado no navegador (conta de teste):** painel com dados reais da rede (17 telas visíveis, 9.678 exibições, 17 pontos no mapa, 7 barras). Sessão de teste removida.
- Testes: `painelCompleto.test.tsx` (16).

### F-157 — "Enviar áudio" abria o envio de mídia comum (galeria e Rádio Comércio) — DONE
- **Relato do proprietário:** ao clicar para enviar áudio (na galeria ou na Rádio Comércio) abria o cartão de "enviar mídia", não de áudio.
- **Causa:** os dois caminhos usavam a mesma janela de upload de mídia (empresa, segmento, proporção de tela, agendamento, vídeo/imagem); o link da Rádio Comércio ia para `/dashboard/medias?novo=1`, que abria a janela comum.
- **Correção:** a janela de upload ganhou o modo **só áudio** (`somenteAudio`): título "Enviar áudio", campos "Nome do áudio" e "Duração do áudio", sem empresa/segmento/proporção/agendamento/playlist, seletor e arrastar-e-soltar só aceitam áudio (MP3, WAV, AAC, OGG, M4A; vídeo e imagem são recusados com aviso). Minhas Mídias: botão "Enviar áudio" ao lado de "Enviar", e dentro da pasta Áudios o botão principal já é "Enviar áudio"; `?novo=audio` abre direto. Rádio Comércio: botão "Enviar áudio" abre a janela na própria página e, ao terminar, o áudio aparece na lista para entrar na rádio.
- **Não mudou:** o envio de imagem/vídeo continua igual; o limite de duração por perfil (anunciante 20 s, gestor 30 s, OWNER/ADMIN sem limite) vale também para áudio, como já era.
- **Provado no navegador (conta de teste):** as 3 portas (?novo=audio, pasta Áudios, Rádio Comércio) abrem só áudio; "Enviar" comum segue com empresa/proporção/agendamento. Testes: `envioDeAudio.test.tsx` (6).

### F-158 — Painel compacto: cartões lado a lado e um mapa só por tela — DONE
- **Pedido do proprietário (com fotos do tablet):** os cartões do painel não podem ficar um em cima do outro em tablet, celular e PC; tela mais compacta; o painel do gestor tinha 2 mapas sem necessidade; o mapa de contagem fica só na tela inicial, abaixo das opções de acesso.
- **Correção:** no Painel da rede, as 3 fileiras (indicadores; mapa + sincronização; ligadas + status + desatualizado) usam colunas fixas e ficam lado a lado em qualquer largura; textos, rosca, barras e espaçamentos encolhem no celular (dias da semana com 1 letra até telas grandes, "Sem. ant.", legendas menores). Saúde da frota em 4 colunas e Ações rápidas ao lado de Atividade recente.
- **Mapas:** o mapa de contagem ("Onde a rede está") saiu de "Rede por estabelecimento" (painel logado); ele fica só na tela inicial pública (`RedePublica`), abaixo de "Escolha seu acesso". O painel do gestor/owner mantém apenas o Mapa da Sincronização.
- **Provado no navegador (conta de teste):** celular 375 px, tablet 800 px e PC 1280 px — cartões nas mesmas linhas (3 / 2 / 3 por fileira), sem rolagem horizontal, 0 mapas de contagem e 1 mapa de sincronização no painel. Testes: `painelCompacto.test.ts` (6).

### F-159 — "Adicionar mídia" na zona só mostrava a Biblioteca — DONE
- **Relato do proprietário:** ao adicionar mídia numa zona só apareciam as mídias da Biblioteca; faltavam as de "Minhas Mídias", as imagens da galeria de Minhas Mídias e os widgets.
- **Causa:** "Mídias da galeria" fazia UMA consulta (as 60 mais novas, sem separar origem). A Biblioteca tem centenas de mídias novas e tomava as 60 vagas; as de "Minhas Mídias" nem entravam, e widgets nem eram consultados.
- **Correção:** a galeria agora consulta cada origem separadamente e mostra tudo, em seções com filtro e contagem: **Minhas mídias** (vídeos e imagens, até 300, do usuário e do dono da tela), **Widgets** (ativos) e **Biblioteca** (60 mais novas; a busca pelo nome acha as outras). Widget escolhido entra na zona / na playlist da tela como item de widget (`widget_id`, duração padrão do tipo); mídia, como antes. Vale na zona (principal e secundárias) e na criação de tela.
- **Provado no navegador (conta de teste, dados temporários removidos):** editor de zonas mostrou Minhas mídias (1), Widgets (1) e Biblioteca (60); clicar no widget e na imagem gravou `widget_id` e `media_id` na playlist. Testes: `galeriaDoSeletor.test.tsx` (8).
- **Também:** a migração do painel completo foi renumerada de `20261307` para `20261308` (já havia outra `20261307`, do F-151); o conteúdo é o mesmo e já estava aplicado no banco.

### F-160 — Trava dos limites do plano grátis da Vercel (aviso de 75% do Armazenamento de Funções) — DONE (trava) · limpeza depende de chave nova
- **Aviso da Vercel (e-mail do proprietário):** a equipe gratuita usou 75% dos 10 GB de **Armazenamento de Funções**.
- **Causa (investigação):** o projeto tem 2 funções pesadas (`api/analise-visao.js` e `api/analise-audio.js`: ffmpeg, modelo de imagem, OCR, Whisper/ONNX, perto do limite de 250 MB cada) e **cada publicação guarda de novo essas funções**. O GitHub registra **510 publicações** (389 produção + 121 prévias); só nos últimos 15 dias (desde 24/09) foram ~220, até 54 num único dia. As prévias vinham de enviar o mesmo trabalho também para o ramo `release/player-5.2.4`; muitas produções vinham de commits que só mudam documentação, testes, Android ou banco, que não alteram o site. O site em si é pequeno (public 5 MB, dist 10 MB) e o repositório também (31 MB): **não há lixo versionado que pese na Vercel**; o gasto é de publicações acumuladas.
- **Trava criada (vale já):**
  1. `vercel.json` → `ignoreCommand: node scripts/vercel-ignore-build.mjs`: a Vercel **só publica o ramo main** (acaba a prévia por ramo) e **pula a publicação quando tudo o que mudou é documentação, testes, Android, banco/Supabase, scripts ou automações**. Na dúvida (sem como comparar), publica — nunca deixa o site velho. Simulado com o histórico real: dos 119 commits do main desde 24/09, 36 não precisariam de publicação, e as 121 prévias deixam de existir. Forçar: variável `VERCEL_FORCAR_BUILD=1`.
  2. `scripts/ops/publicar-main.mjs`: envia ramo + main com **teto de 12 publicações por 24 h** (aviso a partir de 8); `--ver` mostra o uso; `--forcar` para urgência. Hoje: 10 nas últimas 24 h, 25 em 7 dias. Várias correções enviadas juntas viram uma publicação só.
  3. `scripts/ops/limpar-deploys-vercel.mjs`: lista (e, com `--executar`, apaga) publicações antigas, **nunca** a que está no ar, as 5 produções mais recentes nem nada com menos de 7 dias. **Não pude rodar de verdade: a chave da Vercel segue revogada (HTTP 403).**
  4. Testes que travam o crescimento: só as 4 funções conhecidas em `api/` (função nova gasta espaço em toda publicação), nenhum arquivo de `public/` acima de 2 MB nem APK/vídeo na Vercel, o `vercel-build` continua podando binários de outros sistemas, e as funções só atendem quem tem o segredo (nenhum acesso público gasta invocações). Testes: `travaVercel.test.ts` (15).
- **Outros limites do plano grátis conferidos:** publicações por dia (100) — teto nosso é 12; minutos de build — publicações caem ~70–80%; transferência de dados — site 10 MB, sem APK/vídeo na Vercel (o Player baixa do R2/Supabase); chamadas de função — protegidas por segredo e só usadas na análise de mídia enviada; `cobranca-og` só responde a robôs de pré-visualização e tem cache de 5 min.
- **Depende do proprietário:** (a) na Vercel, Settings → General → *Deployment Retention*: reduzir para o mínimo (prévias 1 mês e produção 3 meses ou o menor permitido) — isso apaga sozinho o que já se acumulou; (b) criar uma chave nova em vercel.com/account/tokens e gravar em `~/.sobremidia-secrets/tokens.env` (`VERCEL_TOKEN`) para eu apagar as publicações antigas e medir o tamanho real das funções; (c) avaliar o plano Pro se o uso real do analisador crescer.

### F-160 (continuação, 08/10/2026) — Retenção ajustada e limpeza feita com a chave nova
- **Retenção na Vercel (feita pelo proprietário):** canceladas 1 dia, com erros 1 dia, pré-produção 1 semana, produção 1 semana.
- **Chave nova da Vercel** (gravada no cofre `~/.sobremidia-secrets/tokens.env`, fora do repositório; não aparece em nenhum arquivo versionado). Testada: lê o projeto e a equipe, lista e apaga publicações. A API de uso/custos não existe para este plano (`/v1/billing/charges` → "costs_not_found"): o percentual exato só aparece em **Uso** no painel.
- **Tamanho real medido** (publicação no ar, commit 5d11c3a): `api/analise-audio` 47,9 MB + `api/analise-visao` 43,9 MB + `api/cobranca-og` ~0 = ~92 MB por publicação.
- **Limpeza executada:** `limpar-deploys-vercel.mjs --executar` apagou 240 publicações (a API limitou a velocidade em parte das chamadas — HTTP 429 —; o script agora espera e repete). **De 304 para 64 publicações guardadas.** Protegidas: a que está no ar, as 5 produções mais recentes e tudo com menos de 7 dias. Site conferido antes e depois: HTTP 200, versões novas no ar.
- **Script corrigido:** usa a equipe (`VERCEL_TEAM_ID`) e o projeto (`VERCEL_PROJECT_ID`) do cofre; se não souber qual é a publicação no ar, não apaga nada.

### F-161 — Nome da mídia preenchido sozinho no envio (vídeo, imagem e áudio) — DONE
- **Pedido do proprietário:** no envio de vídeos, imagens e áudios o campo "Nome" tem que se preencher automaticamente com o nome da própria mídia.
- **Regra:** o campo acompanha o nome do arquivo **sem a extensão** (`Promoção de Verão 2026.mp4` → "Promoção de Verão 2026"); só a última extensão sai, o resto do nome fica como está, no máximo 120 caracteres. Vale na janela de envio compartilhada: Minhas Mídias (inclui a pasta de áudios e "Enviar áudio"), Biblioteca e Rádio Comércio.
- **Vários arquivos:** o campo mostra o 1º e avisa "cada um será salvo com o próprio nome"; cada arquivo é gravado com o seu nome. Se a pessoa digitar um nome, ele vale e, em envio de vários, vira prefixo numerado (como já era: "Nome 01", "Nome 02"…); apagar o campo volta ao automático.
- **Nome em branco não trava mais o envio** (cada arquivo usa o próprio nome). Na edição de uma mídia já salva o nome continua obrigatório e **não** é trocado pelo do arquivo novo.
- **Provado no navegador (conta de teste):** vídeo → "Promoção de Verão 2026"; 2 arquivos → aviso e 1º nome; áudio → "Jingle da loja". Testes: `nomeAutomaticoUpload.test.tsx` (13).

### F-162 — Prévia de áudio + Rádio Comércio dentro de cada tela (cartão com chaves rádio × som das mídias) — DONE
- **Pedido do proprietário:** (1) os áudios enviados precisam de prévia, com controle de som, play e pause; (2) tirar a Rádio Comércio do menu lateral do gestor e criar, **abaixo do cartão "Divisão da tela" da página de cada tela**, um cartão da rádio com botão que liga a rádio ou deixa a tela muda; clicar no cartão abre a tela de áudio da Rádio Comércio; a rádio é independente; com a rádio ligada o som das mídias desliga, e ligar o som das mídias desliga a rádio; o usuário pode deixar tudo mudo (as mídias seguem rodando em silêncio).
- **Prévia de áudio (`PreviaDeAudio`):** tocar/pausar, barra para avançar e voltar, tempo, volume e silenciar; só um áudio toca por vez. Aparece em: cada áudio escolhido na janela de envio (antes de enviar), na edição de áudio já salvo, na janela de prévia da mídia (substitui o `<audio>` solto) e, em versão mini (botão + tempo), nas listas da Rádio Comércio (faixas da rádio e áudios da galeria).
- **Cartão "Rádio Comércio" da tela (`RadioDaTela`):** logo abaixo de "Divisão da tela". Duas chaves — **Rádio Comércio** e **Som das mídias** — que nunca ficam ligadas juntas; as duas desligadas = tela em silêncio. Com a rádio ligada aparecem a escolha da playlist de áudio e o volume. Tocar no cartão (ou em "Abrir") abre uma janela com o painel da rádio (playlists de áudio, envio de áudio, prévia, e a lista de telas com a tela atual no topo). Sem nenhuma playlist de áudio, ligar a rádio abre a janela para criar uma. O antigo bloco "Som da tela" do Controle Remoto foi removido (era a mesma função, agora no cartão).
- **Menu lateral:** a opção "Rádio Comércio" saiu do menu; a rota `/dashboard/radio` continua (abre o mesmo painel).
- **Conexão com o resto do sistema (já existia, F-150/F-153, e foi conferida):** a exclusividade é gravada **no banco**, numa única atualização (`fn_definir_som_da_tela`: `audio_enabled = (modo = MIDIAS)`, `radio_ativa = (modo = RADIO)`); o Player web e o Android recebem a rádio por `get_player_radio_for_screen` e, com a rádio ligada, os vídeos chegam sem som. Nenhuma migração nova, contrato do Player intocado.
- **Provado no navegador (conta de teste):** cartão abaixo da divisão por zonas, menu sem a rádio; rádio ligada → mídias desligadas → mídias ligadas → rádio desligada → tudo desligado, com o banco confirmando cada passo; janela da rádio abre embutida com 2 prévias mini; envio de áudio (onda gerada) mostra prévia que toca 0:00→0:01 de 0:02 e pausa. Dados de teste desfeitos (nada enviado; tela voltou ao estado original). Testes: `previaDeAudio.test.tsx` (15), `radioDaTela.test.tsx` (12).

### F-163 — Pasta Vídeos Esporte acabou + fotos nas artes de humor, charadas, memes, curiosidades, nostalgia e datas — DONE
- **Pedido do proprietário:** (1) apagar a pasta "Vídeos Esporte" (16 mídias) e parar de pegar vídeos de esporte, sem mexer nas notícias esportivas nem na pasta Esportes; (2) as artes de Charadas, Memes, Nostalgia, Vídeos Incrível, Vídeos Humor e Datas Comemorativas precisam de imagem ligada ao texto (como as notícias têm a foto da notícia); piadas e charadas estavam "sem vida" e "simples".
- **Vídeos Esporte:** migração `20261309` (`conteudo_auto_aposentar`, só a lista de aposentados, só o robô executa), Edge Function `conteudo-automatico` ganhou `{ aposentar }`, e o robô tem `APOSENTADAS`. Executado pelo robô em produção: **pasta apagada (16 itens, 16 mídias, 16 arquivos removidos do R2)**; `PASTAS_VIDEO` não tem mais `videos-esporte` nem termos de esporte. Esportes e Futebol seguem com os 20 itens; campeonatos intactos. (Três pastas "Vídeos Esporte" vazias de empresas de teste não foram tocadas.)
- **Fotos de apoio (`fotos.mjs`):** cada item do banco traz um termo de busca em inglês; a foto vem do **Pexels** (primeiro) ou do **Pixabay** — uso comercial gratuito, crédito do autor na arte ("Foto: autor · Pexels"). Até 6 fotos verificadas por termo e orientação ficam guardadas em `conteudo/_cache/fotos-v1.json` no R2 (60 dias): a arte não troca de foto a cada rodada do robô e a cota gratuita não estoura. Sem foto (fonte fora do ar ou sem chave), a arte volta ao degradê de antes.
- **Artes (`arte-foto.mjs`):** estilo das notícias (foto em tela cheia, texto em cima, crédito no pé), 16:9 e 9:16, com fotos no formato certo de cada tela. Piada, nostalgia e charada em painel escuro translúcido; meme e curiosidade como legenda grande sobre a foto; datas com a foto da data (Natal, Páscoa, Dia das Mães…). **Pergunta da charada:** foto da resposta desfocada (sugere sem entregar) com "?" grande; a resposta mostra a foto nítida.
- **Conteúdo refeito (`bancos-humor.mjs`, `bancos-geral.mjs`):** 96 charadas, 76 piadas, 85 memes, 83 curiosidades e 58 itens de nostalgia, todos com termo de foto; as piadas e charadas fracas ou confusas foram trocadas por outras com punchline clara (inclui as pegadinhas "qual mês tem 28 dias? todos"). Rodízio a cada 3 dias; 12 trocas de charadas sem repetir. Testes barram palavrão, política, religião, bebida, aposta e preconceito.
- **Versão do desenho:** `conteudo-v2` — as telas recebem as artes novas. Prévia local verificada (foto carregada em 14 de 14 artes; texto cabe; marca em uma linha no formato vertical).
- **Limite honesto:** as artes de humor/charada são imagens (foto + texto), não vídeo com texto animado. Vídeo com legenda sobre cenas (Pexels/Pixabay + ffmpeg) fica como próxima etapa se o proprietário quiser.
- Testes: `conteudoComFoto.test.ts` (29), `aposentarPasta.test.ts` (7), `conteudoPastas.test.ts` (14, atualizado).

### F-164 — Portal do anunciante: boas-vindas só no 1º dia, cartões do painel funcionais, mapa nos pontos parceiros, menu reordenado — DONE
- **Boas-vindas:** migração `20261310` (tabela `portal_primeiro_acesso` + RPC `portal_registrar_primeiro_acesso`, só o próprio usuário; quem já tinha entrado antes não recebe de novo). Nas primeiras 24 h: "Bem-vindo(a), <estabelecimento>!"; depois: "Olá, <estabelecimento> — Bom dia/Boa tarde/Boa noite!" pelo horário de Brasília (`src/lib/boasVindas.ts`). O primeiro acesso fica no banco, então vale em qualquer aparelho. Não usei a tabela `usuarios` porque os gatilhos de proteção dela bloqueiam a gravação em conta OWNER inativa.
- **Cartões do painel:** os sete (Meus Pontos, Campanhas, Minhas Mídias, Playlists, Inserções, Pontos para Anunciar, Contratos) são links de verdade para a tela do assunto; "Criar Playlist" abre a criação (`?novo=1`). Verificado no navegador: nenhum redireciona nem fica em branco.
- **Pontos parceiros:** o mapa da rede (o mesmo da tela inicial) fecha a página; sem rolagem lateral no celular.
- **Menu lateral:** Início; Minhas Mídias; Publicidade; Meus Pontos; Comércio; (Rede Host); Mensagens e Contratos (Mensagens, Contratos e Faturas); Conta.
- Testes: `portalAnunciante164.test.tsx` (10).

### F-165 — Inserções do anunciante: uma fonte de verdade (exibições reais do Player), telas parceiras e tela própria — DONE
- **Achados (dados reais):** o Player grava cada exibição em `playback_logs` só com `screen_id` + `media_id` (0 de 29.120 linhas têm `contrato_id`/`agendamento_id`). Por isso o cartão "Inserções" do início (que só contava `contrato_id`) dava sempre 0; a tela "Inserções por Dia" nem olhava exibição — multiplicava os dias das agendas (daí "0 inserções em 0 dias"); o card "Onde seu anúncio passa" lia só as linhas dos últimos 20 dias e não via o resumo permanente.
- **Correção (migração `20261311`):** `fn_anunciante_exibicoes_base` (interna, sem acesso de fora) junta linhas recentes + resumo `exibicoes_diarias` e atribui ao anunciante pela mídia dele (campanha, enviada por ele, playlist dele, anúncio em ponto) ou por contrato/agendamento. `fn_portal_anunciante_insercoes(dias)` entrega total, hoje, 7 dias, por dia, por anúncio, por local (ponto parceiro × sua tela × tela da rede) e por campanha. O KPI do início e o card "Onde seu anúncio passa" usam a mesma base. Tela própria = `screens.cliente_id` do anunciante.
- **Telas:** "Inserções por Dia" refeita (período 7/30/90 dias, resumo, por anúncio, onde passou com etiqueta Ponto parceiro / Sua tela / Tela da rede, tabela por dia expansível); campanhas mostram as inserções reais; sem exibição a tela explica em vez de mostrar número inventado. Também corrigido: `formatDate('AAAA-MM-DD')` mostrava o dia anterior no Brasil.
- **Provas (transação desfeita):** KPI = soma por dia = soma por local = soma por anúncio = card (22.380 na conta de teste); Player simulado gravou 2 exibições via `fn_player_registrar_exibicoes` e elas apareceram para o anunciante em "Academia Forró Fit" (ponto parceiro, hoje); tela própria simulada apareceu como "Sua tela". `comparar-telas`: 5 telas do Player idênticas (nada do Player foi alterado). Navegador: página carrega com dados reais.
- **Ponto de atenção operacional (fora do código):** nenhum Player enviou exibição depois de 30/09 (última tela com exibição: Academia Forró Fit — Tela 3). Telas sem aparelho vinculado (`bound_device_id` vazio) não gravam exibição no Player web. Enquanto isso o anunciante vê "0 hoje", e é verdade.
- Testes: `insercoesDoAnunciante.test.tsx` (14), `formatters.test.ts` (+1).

### F-166 — Biblioteca fora do anunciante; mídia grátis só na 1ª playlist; valor da mídia e mídias grátis por anunciante (Owner/ADM) — DONE
- **Biblioteca de Mídias:** sai do menu, da lista de rotas e de `/portal/biblioteca` (vai para Minhas Mídias). No **banco**: `fn_usuario_eh_anunciante()` (perfil ANUNCIANTE/CLIENTE, exceto Owner/ADM) faz `fn_biblioteca_tenant()` devolver vazio — pastas, mídias e "adicionar à playlist/tela" da Biblioteca param de funcionar para o anunciante mesmo por fora da tela. Antes a Biblioteca também deixava o anunciante pôr mídia na playlist **sem cobrança**.
- **Regra comercial (migração `20261312`):** 1 mídia grátis, uma vez, só na **primeira playlist criada** (`cliente_midia_cota`); depois, mídias liberadas pelo Owner/ADM (cortesia); depois, toda mídia (vídeo **ou imagem**) custa o valor do anunciante (padrão R$ 19,99) por PIX e só entra após o pagamento. Trava por anunciante: duas abas não gastam a mesma mídia grátis.
- **Furos fechados:** uma cobrança paga liberava vários itens e podia ser de outro anunciante; agora 1 cobrança = 1 item, do próprio anunciante, daquela playlist/mídia (`ux_cpi_cobranca`, `confirmar_video_playlist_pago`); a política de inserção exige conta do próprio anunciante; o navegador não escolhe a origem do item nem troca cobrança/mídia depois (`tg_cpi_protege_origem`); publicar exige item grátis legítimo ou cobrança PAGA. O PIX da tela usava R$ 19,99 fixo — agora usa o valor real.
- **Owner/ADM — "Valor das Mídias"** (`/workspace/valor-midias`, menu + atalho no detalhe do cliente): escolhe o anunciante; define o valor dele (A = 19,99, B = 9,99; "voltar ao padrão"); define o valor padrão; **libera N mídias grátis** com motivo obrigatório (promoção / data comemorativa + qual / cortesia / outro com explicação) e explicação que o anunciante lê; prévia da mensagem já avisando o valor da próxima; histórico e cancelamento do que não foi usado. Tudo por RPC que confere Owner/ADM e a empresa; auditado (`auditoria_logs`).
- **Anunciante vê:** banner em Playlists com quantas mídias foram liberadas, o motivo, a explicação e "depois delas, cada mídia custa R$ X"; dica de custo antes de adicionar; etiqueta por item (grátis · 1ª playlist / grátis · liberada / pago).
- **Provas (transação desfeita):** 1ª mídia grátis → 2ª e playlist 2 pagas (R$ 19,99); valor do anunciante B = 9,99; liberação de 2 (Dia das Crianças) usadas antes de cobrar, depois cobra 9,99; anunciante não consegue mudar valor nem liberar; insert direto sem cobrança recusado; trocar origem recusado; confirmar sem pagar recusado; confirmar duas vezes não duplica; reaproveitar conta paga em outra mídia recusado; Biblioteca: 0 pastas para o anunciante, 25 para o ADM; `comparar-telas` idêntico.
- Testes: `valorMidiasPorAnunciante.test.tsx` (21); atualizado `portal-anunciante.regression.test.ts` (regra antiga trocada pela nova).

### F-167 — Avisos: respeitam o que o usuário já viu; "excluir" = lido e some da tela (nada é apagado) — DONE
- **Achados:** 205 avisos de cobrança estavam não lidos e nada os baixava ao pagar a fatura; dono/ADM enxergavam os avisos dos clientes e o "marcar todas como lidas" atualizava os de TODOS; os alertas da faixa do topo não podiam ser dispensados.
- **Migração `20261313`:** `notificacoes_central.dispensada_em`; RPCs `central_notificacoes_marcar_lidas` e `central_notificacoes_dispensar` (só do próprio usuário); gatilho: fatura paga/cancelada baixa os avisos de cobrança dela; tabela `aviso_visto` (usuário + assinatura do alerta) com `aviso_registrar_visto`/`aviso_listar_vistos`.
- **Telas:** sino do CRM mostra só o que não foi lido, com X em cada aviso e "Excluir todas (já li)"; Central ganhou X em cada aviso; Central do anunciante tem X em cada aviso e esconde os já lidos de visitas anteriores ("Ver N avisos já lidos"); a lista/contador do usuário passou a ser só dos avisos dele. Alertas da faixa do topo (faturas vencidas, mensagens…): X em cada um e **abrir a tela de destino conta como visto** (`VigiaDeAvisosVistos`); o alerta volta sozinho se a situação mudar (nova fatura vencida, outro número). "Tudo em dia" não tem X.
- **Provas (transação desfeita):** outro usuário não dispensa nem marca o aviso alheio (0); dono dispensa (fica gravado, lido, dispensado); fatura paga baixou 4 avisos de cobrança; visto é por usuário.
- Testes: `avisosVistos167.test.tsx` (11); `central.service.test.ts` atualizado.

### F-168 — Valor da mídia para anunciantes: seletor compacto com lupa e lista completa; funciona para qualquer anunciante — DONE
- **Tela:** o cartão "Escolher anunciante" ficou pequeno (barra de pesquisa com lupa + só 3 anunciantes). Clicar no cartão, na lupa, na barra ou em "Ver todos" abre o cartão com TODOS os anunciantes e busca por nome (sem acento) ou CNPJ; a lista mostra CNPJ e cidade para diferenciar nomes repetidos. Menu lateral e título: "Valor da Mídia para Anunciantes". Migração `20261314` (lista com CNPJ/cidade).
- **Garantia:** em transação desfeita, para os **96 anunciantes** da empresa: definir valor, liberar 2 mídias (data comemorativa), ler detalhe e conferir na lista — 96 de 96 funcionaram, 0 erros. Teste de tela confere que valor e liberação vão para o anunciante escolhido e que trocar de anunciante troca o alvo.
- Testes: `valorMidiasPorAnunciante.test.tsx` (24).

### F-169 — Meu Perfil: erro ao salvar o nome do Owner corrigido; todos mudam nome/telefone (telefone opcional); e-mail só com autorização do Owner/ADM — DONE
- **Causa do erro** ("Impossível suspender, bloquear ou inativar a conta OWNER"): o gatilho `prevent_owner_downgrade` comparava `usuarios.status` com 'ACTIVE', mas a conta guarda 'ATIVO' — qualquer edição na linha do Owner era recusada. Agora só recusa quando a edição realmente inativa/bloqueia a conta.
- **Migração `20261315`:** `perfil_atualizar_dados` (nome ≥ 3 letras; telefone opcional, em branco = sem telefone), `perfil_atualizar_nome_estabelecimento` (anunciante), troca de e-mail por pedido: `perfil_solicitar_troca_email` → aviso na Central de todo Owner/ADM + seção "Trocas de e-mail" com Autorizar/Recusar (`perfil_decidir_troca_email`: só Owner/ADM, nunca o próprio pedido; troca o e-mail do cadastro, do login e da identidade; o usuário recebe aviso); gatilho impede o usuário de trocar o e-mail "por fora". A função (perfil) continua intocável. Ações novas na auditoria (inclui `PERFIL_ATUALIZADO`, que antes era recusado pelo banco em silêncio).
- **Tela:** "Alterar nome" no topo do perfil (o nome das boas-vindas) junto da foto; telefone "(opcional)"; anunciante muda o nome do estabelecimento; cartão "Trocar e-mail (precisa de autorização)" com pedido pendente e cancelamento.
- **Provas (transação desfeita):** nome salvo com sucesso para os **152 usuários** de todos os perfis (Owner, ADMIN, GESTOR, REPRESENTANTE, ANUNCIANTE, CLIENTE, FINANCEIRO, GERENTE, PARCEIRO, FUNCIONARIO), 0 falhas; fluxo de e-mail completo (pedido, aviso aos 3 Owner/ADM, usuário comum não decide, troca direta barrada, autorização troca usuarios/auth/identidade, recusa não muda, decidir duas vezes barrado). Troca real numa conta de teste: o login gerou sessão com o e-mail novo; conta devolvida ao e-mail original. Navegador: salvar nome na conta de teste ADM funcionou.
- Testes: `perfil169.test.tsx` (12), `perfil.service.test.ts` atualizado.

### F-170 — Logins com olhinho da senha e "Lembrar acesso"; cartões de login pequenos de novo; menu do Owner/ADM não troca na Central de Cobranças; Painel Principal no Gestor de Mídias; código da empresa fora dos menus — DONE
- **Olhinho** (`CampoDeSenha`) mostra/oculta a senha em Entrar e Criar Conta (`/auth`), Área do Representante (entrar e solicitar cadastro) e Redefinir Senha. **Lembrar acesso** aparece em todos os cartões de entrada (padrão marcado) e vale de verdade: desmarcado, a sessão acaba quando o navegador fecha (`lembrarAcesso.ts` + `VigiaDeAcessoSemLembrar`); antes o botão do representante não fazia nada.
- **Cartões grandes demais:** a regra global `.flex > * { max-width: 100% }` (responsivo F-116/F-121) vencia o `max-w-md` do cartão, que é filho direto de um contêiner flex — o cartão ocupava a tela toda no tablet. Cada cartão de entrada/recuperação agora tem largura máxima própria (28 rem), como era.
- **Menu que trocava:** a Central de Cobranças (`/financeiro/cobrancas`) está fora de `/workspace`, e o menu escolhia o de representantes. Agora `areaDoCrm()`: Owner e ADM veem sempre o menu completo do painel principal (também o sino da Central), o representante continua com o dele. Gestor de Mídias ganhou "Painel Principal" (volta ao painel do login) acima do Dashboard, só para Owner/ADM.
- **Código 7d62aaec…:** era `empresa_operadora_id` usado como "nome da empresa" sob o nome do usuário no menu do Gestor de Mídias (e em Configurações); agora o menu mostra a função (ex.: Administrador Geral) e o perfil mostra o NOME da empresa operadora.
- Testes: `login170.test.tsx` (13). Navegador: logins 800 px com cartão pequeno, olhinho e Lembrar acesso; menu completo em /financeiro/cobrancas; Painel Principal no /dashboard do ADM.

### F-171 — Lentidão do sistema corrigida; financeiro conectado (cobranças, dívidas, pendências, pagamentos recebidos, comissões e Central de Cobranças) — DONE
- **Lentidão (causa medida no banco):** no F-166 a função que decide a empresa do usuário na Biblioteca (`fn_biblioteca_tenant`, chamada POR LINHA nas regras de acesso de media/biblioteca_itens) passou a consultar outra função a cada chamada. Como ADM, ler a lista de mídias (407 linhas) foi de ~38 ms para ~292 ms e biblioteca_itens de 10 para 133 ms — e quase toda tela lê isso. Migração `20261316`: uma única consulta (plpgsql) com a mesma regra; mídias voltam a ~30 ms, biblioteca_itens 13 ms (Biblioteca segue fechada ao anunciante: 0 pastas; ADM: 25). No navegador: a Central de Cobranças e o menu abriam outro painel (remontando menu, cabeçalho e consultas); os menus agora apontam para `/workspace/financeiro/cobrancas` (mesmo painel). A lista de avisos usava `getUser` (ida à rede a cada vez, que ainda trava as outras chamadas); agora usa a sessão local, e o "visto" dos alertas fica 60 s em cache.
- **Financeiro sem dados (causa):** (1) o código gravava o fluxo de caixa com colunas que não existem (`valor_previsto`, `valor_realizado`, `data_prevista`) e lia ordenando por `data_prevista`: toda gravação falhava em silêncio; `fluxo_caixa` tinha 1 linha de teste para 245 cobranças; (2) o "Dashboard Financeiro Executivo" do Owner/ADM era uma casca com zeros fixos (nunca lia nada); (3) as telas Fluxo de Caixa, Contas a Receber, Livro Razão, Notas e Centros de Custo só existiam no painel de representantes; (4) `v_dre_consolidado` somava todas as cobranças (pagas ou não) e multiplicava as comissões.
- **Migração `20261317`:** `fluxo_caixa` ganha previsto x realizado, origem, cliente e contrato; gatilho em `contas_receber` (criar/alterar/pagar/cancelar) => entrada (prevista até pagar; realizada ao pagar, limitada ao valor da cobrança); gatilho em `comissoes` => saída; `fluxo_caixa_lancar`/`fluxo_caixa_remover` (Owner/ADM/Financeiro/Gerente) para despesas e entradas avulsas; `fn_financeiro_resumo` (entradas, saídas, saldo, a receber, vencido por data — igual à Central de Cobranças —, a vencer, inadimplência, MRR/ticket, 6 meses, devedores por cliente, recebimentos recentes); DRE passa a vir do realizado. Reaproveitou o que já existia (245 cobranças, 2 comissões) e removeu 1 lançamento de teste duplicado. Não marca ninguém como atrasado nem bloqueia cliente.
- **Telas:** Dashboard Financeiro Executivo com MRR/ARR/ticket/inadimplência reais + visão geral (entradas, saídas, saldo, a receber, vencido, a vencer, quem está devendo -> abre a Central de Cobranças já filtrada no cliente, últimos recebimentos, 6 meses); Fluxo de Caixa novo (totais, previsto x realizado, filtros, origem, lançamento avulso); mesmas telas no painel principal (`/workspace/financeiro/...`); botões de Central de Cobranças, Fluxo de Caixa e Contas a Receber no painel executivo.
- **Conferência:** recebido total R$ 11.739,35 = Central de Cobranças (31 PAGA + 9 PAGO); a vencer R$ 24.511,48 (48) = "Em Aberto" da Central; vencido R$ 127.128,01 (98 cobranças, 38 clientes); a receber R$ 151.639,49. Ciclo simulado (desfeito): pagar cobrança cria entrada realizada, cancelar tira do caixa, comissão paga vira saída, despesa avulsa entra, anunciante não acessa.
- Testes: `financeiro171.test.tsx` (17).

### F-172 — Tabloide Digital (cartaz/encarte digital em que o cliente só digita produto e preço) — DONE
- **Pedido do dono:** ambiente de criação de tabloides digitais como o da QR Ofertas: o cliente escreve só o nome do produto e o preço e o sistema monta o cartaz já com a foto, com temas por segmento do comércio (mercado, restaurante, clínica, farmácia, padaria...).
- **Análise da QR Ofertas (modo visitante, sem criar conta):** lista "um produto por linha" (ex.: Picanha kg R$ 49,90) → busca automática da foto em catálogo próprio de embalagens recortadas → grade automática (≈45 layouts, destaques no topo) → temas por segmento e por data comemorativa → formatos (feed, story, TV, A4, vídeo-tabela) → baixar/imprimir/publicar na TV. O catálogo de fotos recortadas é o diferencial proprietário deles (não copiamos artes nem imagens).
- **O que foi feito:** `/portal/tabloide` (anunciante, menu Comércio) e `/dashboard/tabloide` (Owner/ADM/Gestor) usam a mesma tela `TabloideEditor`: digitar produtos (aceita "Arroz 5kg 25,90", "Picanha kg R$ 49,90", "Leite de 6,50 por 4,99", "Pão 12,90/kg"), foto automática, 13 segmentos com 1–2 temas cada + 6 datas (Mães, Pais, Crianças, Páscoa, Junina, Black Friday, Natal), 5 formatos (TV horizontal 1920×1080, TV vertical/story 1080×1920, feed 1080×1080, A4 vertical/horizontal), grade automática ou fixa (1×1 a 6×4), 0–2 destaques, várias páginas acima de 20 produtos, título/frase/validade/nome da loja/logo, rascunhos salvos, baixar PNG e enviar para as mídias (anunciante: `cliente_assets` com análise automática; equipe: `media`).
- **Foto do produto (honesto):** (1) catálogo próprio `tabloide_catalogo` (o que o anunciante/empresa já escolheu volta pronto); (2) Edge Function `produto-imagem` (exige login; chaves Pexels/Pixabay só no servidor) busca embalagens reais no Open Food Facts (CC BY-SA, crédito no rodapé) e fotos no Pexels/Pixabay, só aceitando foto cuja descrição cita o produto; (3) sem foto boa, desenha o emoji do produto; (4) o cliente troca a foto ou envia a sua. Produto fresco (carne, fruta, pão...) prefere foto de banco de imagens; produto de embalagem prefere a embalagem. Foto de reserva não fica guardada para tentar a embalagem de novo. **Não existe geração de imagem por IA e nem recorte de fundo** (etapa futura).
- **Migração `20261318`:** `tabloide_catalogo` (por anunciante ou da empresa) e `tabloides` (rascunhos), RLS pelo padrão de `cliente_assets`; provado em transação desfeita: anunciante A não grava no catálogo de B nem da empresa e B não vê foto/rascunho de A; telas dos players idênticas.
- **Conferido no navegador (contas de teste):** cartão de mercado e farmácia montados, formato vertical, exportação PNG 1920×1080 com fotos (CORS ok nas 3 fontes e no R2), rascunho salvo, mídia enviada e aprovada na análise; dados de teste removidos.
- Testes: `tabloide172.test.tsx` (21).

### F-173 — Tabloide Digital no estilo de encarte: selo 3D do título, produto real recortado e selo de preço — DONE
- **Pedido do dono:** trocar os emojis do cabeçalho por logos 3D ("Ofertas da Semana"), deixar a estrutura igual à do concorrente (faixa com o nome, produto recortado, selo de preço), usar sempre a foto verdadeira do produto pela marca, tirar o fundo e melhorar a imagem; queria copiar os selos do Magnific (Freepik) e do Designi.
- **Selos de terceiros (não copiados):** os selos do Magnific/Freepik e do Designi exigem conta para baixar e a licença deles não permite redistribuir a arte dentro de outro sistema para os clientes usarem. Em vez de copiar, o selo 3D é **desenho próprio** (`src/lib/tabloide/selo3d.ts`, canvas): placa com volume, aro dourado, letras com profundidade e faixa inclinada, gerado a partir de **qualquer título digitado** e nas cores de cada tema. Quem tem selo próprio licenciado pode enviar o PNG em Marca → "Enviar meu selo".
- **Cartão novo:** faixa com o nome em cima, produto solto (recortado) sobre o cartão, selo de preço com volume no canto, etiqueta "-22%" quando há "de/por", logo da loja em círculo no cabeçalho. Selo do título, selo de preço e emoji de reserva são desenhados em canvas: a imagem exportada sai idêntica à tela (o html2canvas deslocava o número do preço).
- **Foto verdadeira:** produto de marca/embalagem só recebe foto real (Open Food/Beauty/Pet Food/Products Facts); banco de imagens (Pexels/Pixabay) fica só para frescos e pratos. A busca passou para o serviço novo de pesquisa do Open Food Facts (menos de 1 s; a antiga travava) e ordena por semelhança com o digitado (palavra principal no começo do nome, demais palavras, medida "5kg/2l/500g"); quem só cita a palavra no meio do nome é descartado. Sem foto real → desenho de reserva e o cliente troca/envia a foto.
- **Recorte de fundo (sem API):** `src/lib/tabloide/recorte.ts` apaga o fundo liso a partir das bordas, suaviza o contorno, corta as sobras e guarda o PNG transparente no R2 (`tabloide_catalogo.recortada`, migração `20261319`). Entre as fotos reais achadas, fica a primeira que recorta bem. Não recorta foto com cenário nem produto branco em fundo branco (ficam emoldurados).
- **Prévia de exemplo:** antes de digitar, o cartaz mostra o exemplo do segmento (no tablet a prévia aparecia vazia).
- **Limites honestos:** recorte por IA (cenário complexo) e geração de imagem ainda não existem; a base aberta não tem todos os produtos (ex.: shampoo genérico, leite sem marca) — nesses casos o cliente escolhe/envia a foto, que fica guardada para as próximas vezes.
- **Conferido no navegador (conta de teste):** 8 produtos de mercado → 6 fotos reais recortadas (arroz Prato Fino, feijão, Coca-Cola 2L, óleo, café) + picanha (foto) + 1 sem foto; PNG 1920×1080 exportado igual à tela.
- Testes: `tabloide172.test.tsx` (27).

### F-174 — Tabloide Digital: imagem do produto criada por IA (Cloudflare) quando não existe foto real — DONE
- **Pedido do dono:** usar a Cloudflare (chaves entregues por ele) para criar as imagens que faltam; mandou seguir com o token como estava.
- **Como ficou:** produto sem foto real (e que não é fresco) recebe imagem criada por IA: objeto genérico, sem marca e sem texto, em fundo branco, depois recortado pelo nosso recorte e guardado no R2 e no catálogo (`fonte = IA`, crédito "criadas por IA" no rodapé). Botão **Criar com IA** na janela de trocar foto. Produto de marca continua só com foto real.
- **Arquitetura (segurança):** o token da Cloudflare do dono tem permissão total na conta e filtro de IP (só o endereço do escritório), então **não** foi para o Supabase nem para o site. A geração roda num Worker na conta dele (`cloudflare/tabloide-ia/worker.js`, Workers AI por ligação interna, sem token), publicado por `scripts/ops/publicar-worker-ia.mjs`; a Edge Function `produto-imagem` só conhece o endereço e um segredo próprio (`TABLOIDE_IA_URL`, `TABLOIDE_IA_SEGREDO`). Sem segredo o Worker responde 401.
- **Qualidade:** o nome em português era escrito na embalagem ("Vassoura" num pacote) e o tradutor simples errava ("sabonete" → outra coisa). Agora um modelo de linguagem (llama-3.2-3b) descreve o objeto em inglês ("household broom", "bar of soap", "box of painkiller tablets", "bag of dog food") e o gerador (flux-1-schnell) desenha o objeto sem letras. Medidas ("350ml") são retiradas do pedido.
- **Limite:** `tabloide_ia_registrar` (migração `20261320`): 25 imagens por pessoa/dia e 120 por empresa/dia; cota da Cloudflare esgotada vira aviso e o cartaz fica com o desenho de reserva.
- **Achados no caminho:** a internet do escritório sai por dois endereços (.104 e .105) e o token só aceita um — o script de publicação tenta de novo; a conta não tinha endereço `workers.dev` (criado: `sobremidia.workers.dev`); a conta não tem modelo de recorte de fundo (foto com cenário continua emoldurada); a trava do recorte barrava produto pequeno no quadro (caso das imagens de IA) — piso reduzido de 10% para 2% da imagem.
- **Cosmos Bluesoft:** chave guardada, mas a conta responde franquia 0/0 (sem consultas de API); não foi ligado.
- **Pendência do dono (segurança):** o token e as chaves S3 foram colados no chat; recomendado trocar por um token restrito e gerar chaves novas.
- **Conferido no navegador (conta de teste):** cartaz com 3 fotos reais recortadas (arroz, Coca-Cola 2L, detergente) + 3 imagens por IA; geração em 2–5 s pelo caminho Supabase → Worker.
- Testes: `tabloide172.test.tsx` (32).

### F-175 — Tabloide Digital: fim dos desenhos (emoji); só foto real do produto — DONE
- **Reclamação do dono:** as imagens do Tabloide eram desenhos (emoji) e fotos sem relação com o produto, não fotos reais.
- **Causa:** produto sem foto de catálogo caía no emoji (💊, 🥩…) e a foto de banco de imagens (Pexels/Pixabay) era aceita para qualquer item só porque a descrição citava a palavra (ex.: shampoo com foto de homem).
- **Correção:** (1) o emoji saiu do sistema (cartão sem foto mostra espaço neutro "FOTO DO PRODUTO" e a lista do editor mostra "sem foto"); (2) novas fontes de foto REAL na função `produto-imagem`: Wikimedia Commons e Openverse (Flickr etc.), além das 4 bases Open Facts; (3) banco de imagens (Pexels/Pixabay) só para produto fresco (carne, fruta, pão, pratos); (4) para embalagem e itens de casa, só catálogo de produtos e Wikimedia; (5) sem foto real, a IA cria a imagem (F-174) como último recurso.
- **Resultado no navegador (conta de teste):** vassoura, detergente Limpol, sabonete Francis, Coca-Cola 2L, arroz Prato Fino, caixa de dipirona e picanha com foto real; só a escova de dentes veio de IA (pequena no quadro).
- **Conferência por visão (pronta, desligada):** o Worker `cloudflare/tabloide-ia/worker.js` ganhou a ação `conferir` (modelo de visão llava olha cada foto e diz se é o produto) e a função só a chama com `TABLOIDE_IA_CONFERE=1`. NÃO foi publicada: o token da Cloudflare só aceita o IP 131.196.4.104 e a internet do escritório passou a sair por 186.235.188.240. Para ligar: publicar o Worker (`node scripts/ops/publicar-worker-ia.mjs`) com o acesso liberado e gravar o segredo `TABLOIDE_IA_CONFERE=1` na função.
- **Limites honestos:** Wikimedia pode trazer foto de marca diferente da digitada (ex.: vassoura "Yoma"); sem a conferência por visão não há como garantir a variante exata. O cliente troca a foto clicando nela.
- Testes: `tabloide172.test.tsx` (33).

### F-176 — Tabloide Digital: conferência da foto por IA de visão, validação de carregamento e imagem de IA aproximada — DONE
- **Contexto:** o dono liberou o token da Cloudflare para qualquer endereço de internet; o Worker `sobremidia-tabloide-ia` pôde ser republicado com a conferência por visão (F-175 deixara pronta e desligada).
- **Conferência por visão:** o Worker (`conferir`) pergunta ao modelo llava se a foto é um close limpo do produto (não ambiente, não desenho/logo) e devolve sim/não; a função `produto-imagem` só confere fotos de Wikimedia, Openverse e bancos de imagens (2 melhores de cada fonte, máximo 6, limite de 15 s) — embalagens dos catálogos Open Facts já casam pelo nome e não gastam conferência. Ligada pelo segredo `TABLOIDE_IA_CONFERE=1`. Duas perguntas por foto deixavam a busca lenta (130 s para 8 produtos) e o modelo erra para os dois lados (reprovou boa foto de vassoura, aprovou "mãos segurando frasco"); por isso é **uma** pergunta e a IA só confirma/reprova (Openverse e bancos só entram se confirmados; reprovada sai; embalagem e Wikimedia passam pelo filtro de nome).
- **Pessoas e mãos:** legendas com pessoa/mão/ação ("segurando", "varrendo", "monge", "hands", "holding"…) são descartadas antes de qualquer conferência (`temGente`).
- **Foto que não carrega:** a foto candidata agora precisa carregar de verdade no navegador (`fotoCarrega`, com CORS, que a exportação exige); se falhar, vale a próxima e por fim a IA. Antes uma foto quebrada virava "sem foto" direto.
- **IA mais robusta:** o filtro de conteúdo da Cloudflare dava falso alarme em objetos comuns (escova de dentes: "NSFW") — o Worker agora tenta 3 pedidos (completo, simples, doméstico); o cliente repete uma vez em falha momentânea (menos quando é limite/cota); lista de produtos sem foto vira aviso no editor ("Clique na foto do produto para escolher ou enviar a sua").
- **Imagem de IA aproximada:** quando o recorte de fundo não dá (sombra, objeto fino), `cortarMargens` corta o espaço vazio em volta (produto ocupando < 55% do quadro) — a escova de dentes passou de um risco pequeno no meio do cartão para o produto grande e nítido.
- **Resultado no navegador (conta de teste, 8 produtos, 54 s):** vassoura (Yoma), escova de dentes (IA aproximada), detergente Limpol, sabonete Francis, Coca-Cola 2L, picanha, arroz Prato Fino e dipirona Geolab, todos com foto; PNG 1920×1080 exportado igual à tela.
- **Limite honesto:** Wikimedia pode trazer a marca errada (a conferência confirma o tipo de produto, não a marca) e a IA de visão é imperfeita; o cliente troca a foto clicando nela. A cota gratuita da Cloudflare é diária; cada busca nova confere até 6 fotos.
- Testes: `tabloide172.test.tsx` (36).

### F-177 — Tabloide Digital: catálogo de fotos compartilhado, barra lateral como a QR Ofertas, biblioteca de selos 3D com camadas e datas comemorativas — DONE
- **Pedido do dono:** (1) botões laterais como os da QR Ofertas; (2) a foto do produto já salva para qualquer usuário (digitou "Feijão Carioca Camil", o sistema liga a imagem; produto que nunca viu, procura; nada de "procurando mídia" a toda hora); (3) biblioteca permanente de logos promocionais 3D em PNG transparente, dentro do editor, com 20 categorias; (4) copiar os temas da QR Ofertas; (5) relatório GATE 0 antes de mexer.
- **GATE 0 (somente leitura):** Git em `release/player-5.2.4` (a2c1117); editor `TabloideEditor.tsx`/`TabloideCanvas.tsx`; catálogo `tabloide_catalogo` já existia mas guardava a foto POR ANUNCIANTE (outro anunciante buscava de novo — causa do "procurando" constante); R2/`uploadToR2`, função `produto-imagem` e Worker de IA reaproveitados; biblioteca geral de mídia (`media`, `biblioteca_*`, `cliente_assets`) não recebe os selos (são coisas diferentes). Nenhuma tabela duplicada.
- **Catálogo compartilhado (migração `20261321`):** chave canônica do nome (`chave.ts`: sem acento, medidas padronizadas — "2 litros Coca Cola" = "Coca-Cola 2L" —, sem palavras de ligação, em ordem) e função `tabloide_catalogo_salvar` (SECURITY DEFINER): foto achada/escolhida vale para a EMPRESA toda; foto enviada pelo anunciante fica só dele; escolha de anunciante vira preferência dele sem mexer na dos outros; só a central troca a foto de todos; gravação direta na tabela foi fechada. O editor faz UMA consulta ao catálogo (resposta em ~0,3 s para 5 produtos, sem busca externa) e só mostra "Produto novo para o sistema: procurando a foto de…" para o que o sistema nunca viu; foto do catálogo ainda sem recorte é recortada uma única vez em segundo plano e a versão melhor passa a valer para todos. Semeadura inicial (`scripts/ops/semear-catalogo-tabloide.mjs`): 258 produtos populares pedidos, 90 com foto real da embalagem e nome+marca+medida conferidos (o catálogo aberto não cobre o resto; entram pelo uso) nas duas empresas (real e de testes). Exemplos dos segmentos mercado/padaria/lanchonete/bar usam nomes já fotografados.
- **Barra lateral:** Produtos, Temas, Datas, Selos 3D, Sua Logo, Empresa e Formato (coluna de botões à esquerda, painel ao lado, prévia à direita; no tablet a prévia desce); seletores Modelo e Grade acima da prévia; botões Baixar, Imprimir e Enviar para mídias.
- **Biblioteca de selos 3D (migração `20261322`):** tabela `tabloide_selos` (identificador estável, categoria, dimensões, `transparente` validado lendo o canal alfa, versão, estado APROVADO/REVISAO/REPROVADO, origem, licença), RLS por empresa e anunciante. 20 categorias iniciais (Ofertas do Dia… Novidade) desenhadas pelo próprio SOBRE MÍDIA em canvas (origem "desenho próprio", licença própria) com acabamento 3D: placa com volume, aro dourado, contorno dourado e brilho nas letras, bolha de %; os 20 saíram APROVADOS com transparência validada (cantos 100% transparentes) e ficaram no R2. A validação distingue transparência real de quadriculado desenhado. Selo enviado por usuário entra com origem/licença "declaradas pelo usuário" e vai para REVISAO se não tiver transparência real. Painel "Logos de ofertas 3D": pesquisa, categorias, pré-visualização com metadados, inserir com um clique.
- **Camadas livres no cartaz:** o selo inserido é uma instância (`tabloides.config.elementos`): arrasta no cartaz, tamanho, giro, duplicar, tirar do cartaz (não apaga o selo da biblioteca), "usar no cabeçalho", tecla Delete; posição/tamanho/giro persistem ao salvar e reabrir (conferido); a exportação não leva a borda de seleção.
- **Datas comemorativas:** calendário (Páscoa por Meeus, domingos de maio/agosto, Black Friday…) com a próxima ocorrência de cada data, "em N dias", e 10 temas novos próprios (Dia do Professor, do Pão, Halloween, Nordestino, Namorados, Independência, do Cliente, Ano Novo, Carnaval, da Mulher); tocar na data aplica tema, título e frase.
- **NÃO feito (e por quê):** copiar os temas e imagens da QR Ofertas e os selos do Magnific/Designi — são artes protegidas de terceiros (e exigem conta para baixar); em vez disso, temas e selos próprios no mesmo gênero. Os selos 3D desenhados em código não têm o realismo dos selos profissionais renderizados em 3D; quem tiver selo licenciado envia o PNG. Cobertura do catálogo: a base aberta cobre alimentos e parte da higiene; medicamentos e itens sem foto passam pela busca/IA.
- **Correções no caminho:** leitor de linha deixava "Arroz Camil 5 kg" virar nome "Arroz Camil 5" + unidade KG (quebrava a chave do catálogo); recorte de fundo comia o rótulo branco de uma Coca-Cola e gerava silhueta preta — agora recorte que apaga o MEIO do produto é recusado e a foto fica inteira; fontes WIKIMEDIA/OPENVERSE não estavam permitidas na tabela do catálogo (gravação falhava calada).
- **Prova no banco (transação desfeita):** anunciante não grava direto no catálogo, não cria SEMENTE, recusa endereço http; foto da empresa visível a outro anunciante; foto enviada e preferência de A invisíveis para B; correção da central chega em B; B não grava selo da empresa nem com estado forçado; selo de B invisível para A; selo da empresa em REVISAO invisível ao anunciante. Telas dos players idênticas após cada migração.
- Testes: `tabloide172.test.tsx` (50).

### F-178 — Tabloide Digital: galeria "Logo do Cabeçalho" com as logos PNG do proprietário (1ª logo cadastrada; 10 a caminho) — DONE
- **Pedido do dono:** o usuário escolhe, numa galeria dentro do editor, a logo do cabeçalho do tabloide; a 1ª logo ("Ofertas da Semana", PNG transparente criado por ele) já enviada e 10 outras a receber, sem reescrever a funcionalidade; escolha salva, reaberta e presente na exportação.
- **GATE 0 (somente leitura):** um único renderizador (`TabloideCanvas`, usado pela prévia, pelo PNG baixado, pelo envio às mídias e pela impressão); cabeçalho = selo automático por canvas **ou** imagem avulsa `seloUrl` (sem catálogo nem id estável); persistência em `tabloides.config` (JSON); não existe exportação em PDF nem "duplicar tabloide" (critérios marcados "não se aplica"); biblioteca `tabloide_selos` (R2 + RLS + estado + transparência validada) reaproveitável.
- **Migração `20261323` (sem tabela nova):** `tabloide_selos` ganha `tipo` (`SELO` | `LOGO_CABECALHO`), `miniatura_url` e `ordem`. O catálogo é o banco, não código: nenhuma condição por logo; a galeria desenha quantas houver (testado com 11 e 12).
- **1ª logo:** PNG RGBA 1403×1121 (1,6 MB), transparência validada lendo o canal alfa (cantos 100% transparentes, 33% vazio, 66% opaco); gravada no R2 sem alteração (conferido: HTTP 200, bytes idênticos ao original, CORS liberado) + miniatura de 480 px só para a galeria; registrada nas duas empresas. Origem/licença: "fornecida pelo proprietário; direitos não verificados pelo sistema".
- **Galeria (botão "Cabeçalho" na barra lateral):** só logos cadastradas, aprovadas, com transparência validada e da empresa; cartões com imagem, nome e estado "Selecionada/Escolher"; fundo quadriculado só na tela; grade que se reorganiza (celular/tablet/computador); cartão "Automático" (o selo pelo título que já existia) separado e rotulado, sem imagem de logo; escolher atualiza o cabeçalho na hora; barra "Confirmar escolha / Desfazer" (Desfazer devolve também um selo avulso antigo do rascunho).
- **Persistência:** `tabloides.config.logoCabecalhoId` (identificador estável do catálogo, não URL nem imagem). Logo inexistente/arquivada/sem aprovação → cabeçalho automático sem quebrar o editor (testado no navegador e nos testes); rascunhos antigos com `seloUrl` seguem iguais; salvar vale como confirmar.
- **Renderização:** imagem entra com `object-fit: contain`, largura automática, sem filtro nem corte (proporção 1,252 da caixa = 1,252 do arquivo); se o arquivo falhar, volta ao automático; a exportação resolve a logo pelo catálogo antes de fotografar e espera as imagens carregarem. Conferido: o PNG 1920×1080 exportado sai com a logo, transparência preservada sobre o fundo do tema.
- **Permissões:** escolher é livre; cadastrar/arquivar é só da central (botões escondidos + RLS). Provado no banco (transação desfeita): anunciante vê a logo aprovada, não cadastra logo da empresa, não altera nem apaga, e logo arquivada some para ele.
- **Como cadastrar as próximas 10:** `node scripts/ops/cadastrar-logo-cabecalho.mjs <arquivo.png> <identificador> "<Nome>" --ordem N` (ex.: `... logo-super-oferta.png logo-super-oferta "Super Oferta" --ordem 2`) ou, pela central, botão "Cadastrar logo (PNG)" na própria galeria. Recusa PNG sem transparência real, confere os bytes gravados e nunca altera o original; a galeria mostra a nova logo automaticamente.
- **Correção de passagem:** rascunho reaberto agora procura de novo a foto dos produtos que ficaram sem foto (antes ficavam "foto do produto" para sempre).
- **Não se aplica / pendências:** exportação em PDF e "duplicar tabloide" não existem no produto; as logos 2 a 11 aguardam os arquivos do proprietário (nada foi inventado nem substituído); os selos 3D desenhados em código (F-177) continuam como "Selos 3D" para camadas e não aparecem na galeria do cabeçalho.
- Testes: `logoCabecalho178.test.tsx` (25, incluindo fluxo selecionar → prévia → salvar → reabrir e mutação provando que os testes acusam persistência/proporção quebradas) e `tabloide172.test.tsx` (50).

### F-179 — Cartaz Digital: menu lateral no modelo dos criadores de encarte, um caminho só para as logos 3D, envio sem "em revisão", temas com seções prontas, vários modelos, Meus cartazes e portal de ofertas — DONE
- **Pedido do dono:** (1) logo do cabeçalho e logo 3D são a mesma coisa: um caminho só; (2) menu lateral igual ao do criador de encartes de referência (Produtos, Temas, Datas, Sua Logo, Empresa, Fontes, Postar, Encarte, Portal), cada opção abrindo o seu painel; (3) apagar os selos simples desenhados em código e deixar só a logo enviada por ele; (4) logo enviada pelo usuário tem de ser aceita e ficar salva na hora, nunca "em revisão"; (5) o nome é **Cartaz Digital**; (6) temas com a estrutura pronta e vazia para receber as artes dele, com "adicionar tema"; (7) vários tipos de cartaz (imprimir, telas, totens, stories e feed); (8) criar um cartaz, fazer outro, e depois escolher em "cartazes salvos" quais imprimir.
- **Só o funcionamento foi reproduzido:** nenhum texto, arte, tema ou imagem do produto de referência foi copiado; as seções de temas nascem vazias e só recebem o que o dono (ou cada usuário) enviar.
- **Banco (migração `20261324_cartaz_digital.sql`, telas idênticas antes/depois):** apagados os selos simples (`tipo = SELO`) (sobrou só a logo real, nas duas empresas); `tabloide_selos` vira a biblioteca única (`LOGO_CABECALHO`, `LOGO_MARCA`, `TEMA`), aceita JPG e ganha `dono_id` (imagem particular de quem enviou); tabela nova `tabloide_perfil` (dados da loja, fontes, logo, endereço do portal, CEP, até 3 segmentos, visível) com RLS só do próprio dono; `tabloides` ganha `publicado`, `imagens_publicadas`, `publicado_em`; função `tabloide_portal(slug)` (SECURITY DEFINER, liberada ao visitante) devolve só os campos que o dono mandou mostrar e os cartazes publicados e não vencidos.
- **Modelo único (`src/lib/tabloide/cartaz.ts`):** `ConfigCartaz` + `propsDasPaginas` desenham o cartaz para a prévia, a lista, o download, a impressão em lote e o portal (mesmo caminho, sem divergência). `normalizarConfig` lê rascunhos antigos (`subtitulo` vira a frase, `empresa` em texto vira o nome da loja, `validade` vai para as observações) e limpa valores inválidos.
- **Menu lateral (9 opções, nesta ordem):** Produtos (como antes); **Temas** = busca + galeria única de logos 3D (usar no cabeçalho, soltar no cartaz, enviar a minha, título em texto) + cores por tipo de comércio + seções "Meus temas", "Temas Grátis" e uma por data comemorativa (20), todas visíveis mesmo vazias; **Datas** = período da oferta, mostrar datas, enquanto durarem os estoques, imagens ilustrativas, advertência de medicamento e frase promocional; **Sua Logo** = enviar, escolher entre as salvas, fundo branco/escuro/sem fundo, mostrar; **Empresa** = 11 chaves liga/desliga com o campo (telefone, WhatsApp, legenda, nome, slogan, pagamento, observação, endereço, Instagram, Facebook, site); **Fontes** = 4 partes do cartaz, filtros por peso/estilo/nome e 14 fontes (Google Fonts, baixadas só quando usadas); **Postar** = texto pronto para as redes com produtos, preços, validade, contato e descrição da imagem; **Encarte** = nome, observações, categoria e salvar; **Portal** = endereço, CEP, segmentos, mostrar a loja e publicar este cartaz.
- **Envio aceito na hora:** `enviarParaBiblioteca` grava sempre `APROVADO`, guarda no R2 em `<usuário>/cartaz/<logo|marca|tema>/` e registra em `tabloide_selos` com `dono_id` de quem enviou; a central pode marcar "vale para todos os usuários da empresa". Origem e licença continuam registradas como "declaradas por quem enviou" (o sistema não as verifica). Só é recusado o que não é PNG/JPG/WebP, passa de 12 MB ou tem lado fora de 16–8000 px.
- **Rodapé:** uma linha para nome/slogan/validade, outra para o contato e uma só para a advertência de medicamento (texto longo ficava ilegível dividindo a linha); a área dos produtos encolhe junto, nada se sobrepõe (testado em todos os modelos).
- **Modelos:** TV horizontal, Totem/TV vertical, Story, Feed quadrado, Feed retrato (1080×1350, novo), A4 em pé e A4 deitado, agrupados por uso (telas e totens, redes sociais, imprimir) no seletor e na faixa "Modelos disponíveis".
- **Meus cartazes:** cada cartaz salvo aparece com miniatura desenhada pelo mesmo componente da prévia; caixas de seleção, "Marcar todos", **Imprimir marcados** e **Baixar marcados** (um, alguns ou todos de uma vez), Abrir, Duplicar e Excluir. "Novo cartaz" guarda sozinho o que estava sendo feito antes de abrir o próximo. A lista mostra só os cartazes do próprio usuário.
- **Portal público:** `/ofertas/<endereço>` (sem login) mostra a loja e os cartazes publicados; a imagem publicada é convertida para JPEG (o PNG de 1920×1080 do teste tinha 1,8 MB; o JPEG só é usado quando fica menor); cartaz com data final vencida, loja oculta e campo desligado não aparecem.
- **Verificação no navegador (conta de teste, empresa de testes):** as 9 opções abrem; logo 3D enviada entrou no cabeçalho na hora (nenhum texto "revisão" na tela); logo solta, arrasto e remoção; tema enviado virou fundo do cartaz; período + advertência no rodapé em 3 linhas; 5 dados da empresa no rodapé; fonte trocada no nome e no preço; 2 cartazes salvos, impressão dos 2 juntos (2 folhas) e download de 1 só; publicação e página pública com a imagem; endereço inexistente mostra "não encontrada". Dados de teste apagados ao final.
- **Prova de segurança no banco (transação desfeita):** visitante lê o portal só pela função e recebe apenas campos ligados; loja oculta e cartaz vencido somem; usuário comum não vê imagem particular, perfil nem cartaz de outro, não cadastra imagem "da empresa" nem em nome de outro, não arquiva a logo da empresa; endereço de portal repetido é recusado.
- **Removidos:** `PainelSelos.tsx`, `GaleriaLogoCabecalho.tsx`, o catálogo de 20 selos desenhados em código e o estado "em revisão" no envio. O painel "Datas" antigo (lista de datas comemorativas) virou as seções por data dentro de Temas.
- **Limites e pendências:** as seções de temas estão vazias até o dono enviar as artes (botão "Adicionar tema" em cada seção, só para a central; "Meus temas" para qualquer usuário); as outras 10 logos 3D seguem aguardando os arquivos; o portal não tem busca por CEP/segmento entre lojas (os dois campos ficam guardados para isso); as rotas continuam `/dashboard/tabloide` e `/portal/tabloide` para não quebrar atalhos.
- Testes: `cartazDigital179.test.tsx` (37) e `tabloide172.test.tsx` (50, 4 ajustados); `logoCabecalho178.test.tsx` saiu junto com a galeria que ele testava (os casos de logo do cabeçalho foram refeitos no arquivo novo).

### F-180 — Cartaz Digital: menu colado à esquerda com seta de recolher, barra de opções do cartaz, produtos em coluna, arte do tema na faixa do cabeçalho e capa — DONE
- **Pedido do dono (com 5 prints do criador de encartes de referência):** menu lateral colado na borda esquerda (estava afastado), com a seta que recolhe o painel de edição e volta; a barra de opções acima do cartaz (Modelo, Grade, Boxes de Produtos, Texto, Cores, Gerar Capa, Rodapé) "de uma forma mais completa"; a imagem do tema como fundo do cabeçalho; os produtos estruturados na grade como lá (nome em cima, foto, preço embaixo); os formatos oferecidos.
- **Menu e seta:** o editor anula o espaçamento da página (margens negativas) e passa a ter altura própria (`100dvh` menos o topo medido) com rolagem interna, então o menu fica colado à esquerda e sempre à vista no computador e no celular. A seta (`cartaz-recolher`) esconde o painel e a prévia ocupa a tela; tocar em qualquer opção do menu abre de novo. O texto digitado não se perde ao recolher.
- **Barra de opções (`cartaz-opcoes`, rola de lado no celular):** Modelo (agrupado por uso), Grade, **Boxes de produtos** (Inteligente / Em coluna / Com faixa / Lado a lado), **Texto** (pequeno, médio, grande), **Cores** (Inteligente / box branco / amarelo / escuro / cor do tema), Destaques, **Gerar capa**, **Rodapé** (faixa reta / redondo / redondo grande / sem rodapé) e **Zoom** (Auto, 50% a 200%, só na prévia). Tudo, menos o zoom, é salvo com o cartaz.
- **Box em coluna:** nome em cima (até 3 linhas, letra calculada para nunca passar da largura), foto num quadro quase quadrado no meio e o selo de preço na base, com o "de R$" logo acima; produto sem preço mostra "Consulte" (nunca "R$ 0,00"). O "Inteligente" escolhe por box: em pé usa coluna, muito largo usa lado a lado, o resto usa a faixa. A grade automática passou a considerar o estilo (4 produtos na TV ficam 4 × 1 em coluna).
- **Tema na faixa do cabeçalho:** a arte entra de ponta a ponta no topo e a altura acompanha a proporção dela (entre 10% e 38% do cartaz); os produtos vêm embaixo. Sem logo escolhida, nada é desenhado por cima da arte; escolhendo uma logo 3D, ela entra por cima. O painel Temas tem a troca "Na faixa do cabeçalho / No cartaz inteiro".
- **Capa:** primeira página só com a arte do tema (faixa inteira, sem cortar), a logo 3D ou título, a frase, a validade e a logo da loja; as páginas de produtos seguem e a numeração conta a capa. Sai no download, na impressão, em "Meus cartazes" e no portal pelo mesmo caminho.
- **Modelo novo:** Encarte grande (A3, 1754 × 2480).
- **Compatibilidade:** cartaz salvo antes desta entrega continua igual (box com faixa e tema no cartaz inteiro); cartaz novo nasce com "Inteligente" e tema na faixa.
- **Correção achada pelos testes:** o cálculo da letra do nome descia em degraus de 6% e, por isso, "texto grande" podia sair menor que "texto médio"; virou busca exata da maior letra que cabe.
- **Verificação no navegador (conta de teste):** menu em x = 0 da área de conteúdo no computador e no celular (375 px), sem rolagem lateral; seta recolhe e abre; story 3 × 1 em coluna com box amarelo e rodapé redondo; arte 1080 × 480 enviada virou faixa de 1080 de largura com os produtos começando logo abaixo; capa gerada e download de 2 imagens (capa + produtos). Dados de teste apagados.
- **Não feito:** "vídeo tabela" (rede social e TV) do produto de referência; a grade automática não força 3 × 1 em story com 3 produtos (fica 1 × 3; o usuário escolhe 3 × 1 na Grade se quiser as colunas em pé).
- Testes: `cartazDigital179.test.tsx` passa a ter 57 casos (20 novos do F-180).

### F-181 — Player Android 5.7.1: tela presa em "Sincronizando Mídias" (primeira sincronização cancelada em 30 s) e limpeza das 03:00 que apagava as mídias — DONE (OTA publicado)
- **Queixa do dono (10/10/2026):** telas de anunciantes não carregam nem sincronizam as mídias; tela preta.
- **O que foi conferido no servidor (tela TELA-D, a única ligada no dia):** `get_player_playlist_for_screen` devolve SUCCESS com 6 itens pela internet, com a chave pública, igual ao aparelho; os 5 vídeos abrem (HTTP 200) e o MD5 guardado confere com o arquivo real nos 4 que têm MD5; layout e rádio respondem SEM_LAYOUT/SEM_RADIO. Servidor e arquivos estão corretos.
- **O que o aparelho mostrou:** roda o Player 5.7.0 instalado à mão (o OTA publicado é o 5.6.8); captura das 14:44 em "Sincronizando Mídias — 0 de 5"; os 5 downloads chegaram a 100% às 14:45; o último sinal de vida foi 14:46 e depois parou (nenhuma exibição registrada). O aparelho não envia relatório de erro (device_logs sem linhas desde 24/09), então a causa dessa parada NÃO foi determinada daqui.
- **Defeito certo achado no código:** `cache-manager/.../MaintenanceWorker.kt` (agendado todo dia às 03:00) só reconhecia o arquivo "<id>.dat", mas o Player grava "<id>_<hash>.dat": todas as mídias eram apagadas como órfãs toda madrugada. Além disso, mídia sem MD5 no painel (23 de 44 itens de playlist, em 13 playlists) usa o id como identificador e seria apagada como "corrompida".
- **Correção:** regras extraídas para `CacheJanitorPolicy` (nome igual ao do `FileStorageManager`, MD5 só é conferido quando é MD5 de verdade, mídia repetida "id~N" aponta para o mesmo arquivo, download recente ou `.tmp` não é lixo, MD5 ilegível não condena o arquivo). Testes: `CacheJanitorPolicyTest` (8).
- **Causa da tela presa (reproduzida num emulador, com entrada de teste sem senha e a playlist exata da TELA-D):** `PlayerViewModel.iniciarFluxoDeMidia` dava 30 s para a sincronização INTEIRA da abertura (com os downloads dentro) e `syncContent` dava 60 s para os downloads. Os 5 vídeos da TELA-D (70 MB) levaram 50 s numa internet boa: logcat "Critical crash in syncWithRemote: Timed out waiting for 30000 ms" → a troca atômica não acontecia (nenhuma playlist guardada) → "modo de contingência" porque havia ARQUIVOS no disco, mas nada para tocar → tela parada em "Sincronizando Mídias"; e ninguém tentava de novo, porque a sincronização periódica só era armada por um aviso do painel.
- **Segundo defeito visto no emulador:** com a orientação da tela diferente da orientação da playlist, toda atualização da linha `screens` (inclusive o sinal de vida do próprio aparelho) pedia sincronização, e cada sincronização atualiza a linha: 48 pedidos em 28 s, sem parar.
- **Correção (5.7.1, código 558):** `SyncPatience` — sem playlist guardada o Player espera enquanto os downloads andam (desiste só após 10 min sem avanço ou 60 min no total); o limite de 30 s vale apenas quando já existe playlist guardada (a tela começa pelo que tem); contingência decidida por "tem playlist guardada", não por "tem arquivo"; sincronização periódica armada sempre após a abertura; a orientação é comparada com o último valor visto da própria coluna.
- **Prova:** mesmo emulador, app zerado, playlist da TELA-D: 5/5 mídias em 50 s → "Integridade do Cache 100% verificada" → "Sincronia concluída com sucesso" → reproduzindo (captura com o relógio da playlist), sem o laço de pedidos. Testes JVM do app: 256, 0 falhas (`SyncPatienceTest` 6, `CacheJanitorPolicyTest` 8). `EntradaDeTeste` (androidTest) grava sessão de conta de teste + tela no cofre do app para repetir esse ensaio sem digitar senha.
- **Publicação:** release `player-v5.7.1`, APK de produção 5.775.718 bytes, SHA-256 `f6c24bc753c24484c86cc438bd6497af9ae4339b673a56eba830705c3ddda1b7`; debug SHA-256 `976beb70171ef3ab8426b274342d99733da9760538d3b3c0bfc1f26c0afa85d3`; R2 conferido; `app_releases` version_code 558.
- **Limites:** o canário foi no emulador com o APK de teste (mesmo código); o APK de produção não foi exercitado em aparelho. O 5.7.1 leva junto o motor de zonas do 5.7.0, que não tinha sido validado em aparelho. A TELA-D precisa reabrir o app para receber a atualização (sem Device Owner o instalador pede um toque).

### F-182 — Login em vários aparelhos: o painel derrubava o login dos Players, o comando de desvincular ia ao aparelho errado e a tela ocupada não explicava nada — DONE (site + Player 5.7.2)
- **Pedido do dono (11/10/2026):** o mesmo login tem de valer em vários aparelhos; só não pode ligar a MESMA tela a mais de um aparelho. "Hoje, ao entrar em outros aparelhos para conectar as telas, o login é negado."
- **O que foi verificado e está certo:** o Supabase Auth aceita várias sessões por conta (`sessions_single_per_user = false`, sem gancho de bloqueio, sem limite de sessão); a conta dona da TELA-D tinha 12 sessões simultâneas (10 de aparelhos Android); nenhuma identidade de aparelho repetida entre as 33 já cadastradas. O servidor também já impõe "uma tela, um aparelho" em `get_player_playlist_for_screen`.
- **Defeito 1 (site):** `supabase.auth.signOut()` sem escopo encerra a sessão em TODOS os aparelhos (documentado na biblioteca: escopo padrão `global`). O botão "Sair" do painel, o vigia de "Lembrar acesso" (F-170, roda ao abrir o painel), as recusas de acesso (e-mail não confirmado, perfil sem permissão, status inativo) e o botão "Voltar / Entrar com outra conta" derrubavam o login de todos os Players da mesma conta. Agora são `scope: 'local'` (só o navegador). "Encerrar outras sessões" continua como ação manual do perfil.
- **Defeito 2 (Player):** o servidor grava no comando "desvincular" a IDENTIDADE (hash) do aparelho alvo, mas o Player comparava com o UUID do cadastro (`devices.id`): o aparelho certo IGNORAVA o comando e, por outro lado, um aparelho ainda sem UUID obedecia a qualquer um. Sem receber o comando, o aparelho antigo voltava a tomar a tela na sincronização seguinte e o aparelho novo recebia `DEVICE_ALREADY_BOUND`. Os dados mostram o efeito: 5 comandos `unpair` repetidos em 1 h (14:48–15:58 de 10/10) para os mesmos dois aparelhos, todos ainda "pendentes". Corrigido em `PairingPolicy.comandoEhDesteAparelho` (tempo real e consulta).
- **Defeito 3 (Player):** `SessionManager.clear()` (chamado ao sair da conta) apagava a identidade do aparelho, ao contrário do que o próprio código documenta; ao entrar de novo, a lista de telas não reconhecia nenhuma tela como deste aparelho. A identidade agora é preservada e recalculada se faltar (login e escolha de tela).
- **Defeito 4 (Player):** tela ocupada por outro aparelho (ou aparelho ainda preso a outra tela) ficava para sempre em "Sincronizando Mídias", sem aviso. Agora, em 1 segundo, volta à escolha de tela com a explicação. O botão "Transferir", que desligava o outro aparelho, saiu (a tela só é liberada pelo painel); em troca, o próprio aparelho troca de tela: a tela antiga dele é liberada na hora (RPC `player_unpair_screen`, que só libera se estiver ligada a ele).
- **Defesa extra:** aparelho com ANDROID_ID quebrado (`9774d56d682e549c`, vazio, "unknown") gerava a mesma identidade em todas as unidades do mesmo modelo/firmware; essas unidades agora usam um sorteio próprio. ANDROID_ID bom: texto idêntico ao de antes (as telas já conectadas não mudam; testado).
- **Prova no Android virtual (conta de teste, empresa de testes), 4 fases:** (1) 2º aparelho entra com o mesmo login, vê "Em uso em outro aparelho" nas ocupadas, toca numa ocupada e recebe o aviso, conecta na livre e toca; (2) troca de tela do próprio aparelho: "Trocar a tela deste aparelho" libera a anterior (banco: A=livre, B=este aparelho) e toca; (3) comando `unpair` para outro aparelho é ignorado, e para este aparelho é obedecido e confirmado; (4) tela tomada na hora de conectar: volta à escolha com o aviso. Dados de teste devolvidos ao estado original.
- **Testes:** `LoginEmVariosAparelhosTest` (13), total do Player 340 sem falhas; `sessaoPorAparelho182.test.ts` (3: nenhum `signOut` sem escopo no site).
- **Limites:** não há como reproduzir daqui exatamente o que o dono viu nos aparelhos dele (o aparelho não envia relatório de erro); as causas acima são as comprovadas no código e nos dados. O aparelho que perder a tela para outro (offline na hora) continua tocando o que tem até o painel desvinculá-lo. Telas de aparelhos ligados antes desta versão só passam a obedecer o comando certo depois de atualizar para a 5.7.2.
- **Publicação:** site (push em main) e Player 5.7.2 (código 559): release `player-v5.7.2`, APK de produção 5.777.891 bytes, SHA-256 `f55eb40194b2640f1e5779c033d72238dc73106c146a42957a896e400291ac85`, debug SHA-256 `cebb36578e8cf456bac0569b0a27f0736138412c03cf9425649a20108d1530cd`; R2 conferido; `app_releases` 559. Suíte do site: 216 arquivos, 2.259 testes sem falhas.

### F-183 — Atualização do Player: aviso na tela, checagem ao abrir, instalador que sumia, aplicativo que não voltava; playlist em pé em tela deitada; engasgos na reprodução — DONE (Player 5.7.3 + função no banco)
- **Pedido do dono:** telas com Player antigo (5.7.1) precisam se atualizar sozinhas, logo ao abrir, mostrando na tela que estão atualizando; playlist 9x16 tem de tocar em pé; mídias travando.
- **Defeito 1 (atualização muda e lenta):** a checagem começava 10 s depois da tela principal e repetia a cada 12 h; nada aparecia na tela. E a leitura de `app_releases` exigia login (anon recebia 401), então aparelho sem sessão nunca via versão nova. Agora: função pública `get_latest_app_release()` (migração `20261325`, só devolve os dados da última versão), checagem na abertura do aplicativo e a cada 15 min (`OtaCycle`), nova tentativa em 20 s…5 min quando falha, e faixa de aviso por cima da reprodução (`OtaStatus`): baixando N%, instalando, confirme, atualizado, falhou. Comando novo do painel `update_app`.
- **Defeito 2 (achado no ensaio):** em aparelho que não é Device Owner o Android abre um pedido de confirmação, e o próprio Player o cobria em 1 s ("Focus lost. Forcing MainActivity back to top" + retorno soberano de 8 s). Ninguém conseguia tocar em "Instalar". Agora os dois mecanismos esperam 3 minutos enquanto o instalador está aberto.
- **Defeito 3 (achado no ensaio):** sem a permissão "instalar apps desconhecidos" o Android recusa, e o aparelho ficava mudo. Agora o aviso explica e a tela do Android onde se liga a permissão abre sozinha.
- **Defeito 4 (achado no ensaio):** depois de trocada a versão, o Android encerra o aplicativo e nada o reabria (a tela ficava no instalador). Agora o `BootReceiver` também atende `MY_PACKAGE_REPLACED` e reabre o Player.
- **Playlist em pé:** aparelho que não é TV pedia ao sistema para girar; se o sistema ignorasse, a playlist 9x16 ficava deitada. Agora, se depois do pedido o painel continuar deitado, o quadro é girado por software (`PlayerFlowPolicy.precisaGirarQuadroPorSoftware`), como já era na TV; se o sistema girar de verdade, o giro por software sai.
- **Engasgos:** removidos os `System.gc()` forçados a cada troca de mídia/volta da playlist (`MemoryLeakGuardian`, `ExoPlayerRenderer`, `AutoCleanManager`); a manutenção de 4 h não reinicia mais o motor em horário de uso (só de madrugada, com memória baixa ou após 12 h: `ManutencaoPolicy`).
- **Prova no Android virtual (API 28, sem Device Owner):** 5.7.3 → APK de teste 9.9.9 pelo mesmo caminho da atualização: aviso "baixando 45%"; sem permissão, abriu "Install unknown apps"; com permissão, o pedido "Install" ficou na frente; confirmado, versão trocada, `MY_PACKAGE_REPLACED` recebido, Player reaberto em primeiro plano tocando, com a faixa "Aplicativo atualizado para a versão 9.9.9-teste". Giro: playlist 9x16 girada por software e desfeita quando o sistema gira.
- **Testes:** `AtualizacaoEReproducaoTest` (novo), total do Player 357 sem falhas.
- **Limites:** atualização sem nenhum toque só em Device Owner (ou Android 12+ quando o próprio Player instalou a versão atual); nos demais o Android exige um toque, e o Play Protect pode perguntar mais uma vez. Os aparelhos em 5.7.1/5.7.2 fazem ESTA atualização ainda com o código antigo (checagem deles, e com os defeitos 2 a 4): podem precisar de instalação manual uma última vez. Engasgo não foi medido em TV Box real (as saídas de vídeo continuam em TextureView). O caminho "aparelho que ignora o pedido de girar" foi provado pela lógica e pelo emulador, não num totem real.
- **Publicação:** código em main (sem mudança no site, a Vercel não publicou) e Player 5.7.3 (código 560): release `player-v5.7.3`, APK de produção 5.784.966 bytes, SHA-256 `499249d28b37e52068819c6924d098f86cfda121d4f1df03acc0252ad46a294a`, debug SHA-256 `a10f3fcf78f55715da4ff56711f8ea6c523f0ecc97bb8406f13e55a64252e43d`; R2 conferido; `app_releases` 560. Comando `reboot` enviado às telas reais em 5.7.1 (D´casa Útilidades e Academia) para conferirem a atualização.

### F-184 — "Não consigo acessar com login e senha": o aparelho entrava, mas a própria tela aparecia como ocupada — DONE (servidor)
- **Queixa do dono:** regressão; o login (conta do dono) não conecta as telas nos aparelhos. Regra pedida: o mesmo login entra em qualquer aparelho e conecta as telas que precisar; só não pode conectar uma tela já conectada em outro aparelho.
- **O que os dados mostraram:** servidor de login saudável (sem captcha, sem limite de sessão), conta íntegra, login do painel com sucesso no mesmo dia e a conta entrando pelo Player (sessões "Ktor client"): a senha era aceita. O aparelho da Academia tocou até 17:11 UTC e sumiu logo depois da orientação de instalar a 5.7.3 à mão.
- **Causa:** o servidor tratava como "conectada" qualquer tela com aparelho gravado em `bound_device_id`, mesmo desligado, trocado ou reinstalado. E desde a 5.7.2 (F-182, "defesa extra") TV Box com ANDROID_ID defeituoso passou a ter identidade nova ao atualizar: a tela dele, presa à identidade antiga, aparecia como "Em uso em outro aparelho" e o Player (que desde a F-182 não tem mais "Transferir") não deixava conectar. Resultado para o dono: entra com login e senha e não consegue usar.
- **Correção (migração `20261326`, vale para os Players já instalados):** "conectada" passa a ser tela com aparelho VIVO (sinal nos últimos 10 min, `fn_tela_com_aparelho_parado`). `get_authorized_screens_for_player` mostra como livre a tela de aparelho parado; `get_player_playlist_for_screen` aceita a conexão nela (só com login; aparelho revogado e "um aparelho, uma tela" continuam valendo). Tela de aparelho vivo continua recusada.
- **Prova:** ensaio em transação desfeita (8 casos: livre/viva/tomada/segunda tela/sem login/telas do dono) e no Player 5.7.3 DE PRODUÇÃO no Android virtual, com login por senha da conta de teste: tela presa a identidade antiga e parada apareceu "Disponível para Parear", conectou e tocou. Também provado ali o login por senha + escolha de tela + reprodução na versão compactada (R8), que não tinha sido ensaiada na F-183.
- **Testes:** `telaDeAparelhoParado184.test.ts` (3).
- **Limites:** não vi a tela do aparelho do dono; a causa é a que os dados e o código sustentam. Aparelho que ficar mais de 10 min sem sinal pode ter a tela assumida por outro aparelho da mesma conta (de propósito: alguém precisa escolher a tela); ao voltar, ele cai na escolha de tela com o aviso (5.7.2+). O instrumentado `EntradaDeTeste` não roda contra o APK compactado (falta `androidx.tracing`); o canário de produção foi feito com login real da conta de teste.

### F-185 — "O aparelho já está conectado a outra tela" ao escolher uma tela livre — DONE (servidor)
- **Queixa do dono (12/10):** na Tela 2 aparece que não pode conectar porque o aparelho já está conectado a outra tela, mas o aparelho não está tocando tela nenhuma. Regra: toda tela livre tem de poder ser conectada.
- **Causa (defeito meu da F-184):** a lista passou a mostrar como livre a tela de aparelho parado, mas o aparelho `18558377` ainda constava ligado à "Academia Tela 3" (parada há 21 h). O Player, que só solta a tela anterior quando a enxerga como sua na lista, não soltava; e o servidor recusava qualquer outra tela com `DEVICE_ALREADY_BOUND` ("Este aparelho ja esta vinculado a outra tela").
- **Correção (migração `20261327`):** ao conectar numa tela livre ou de aparelho parado, o servidor solta as outras telas ligadas àquele aparelho (um aparelho, uma tela). A recusa "já vinculado a outra tela" deixou de existir. Tela de aparelho VIVO continua recusada.
- **Prova:** ensaio em transação desfeita com o aparelho e as telas reais do dono (8 casos): conecta a Tela 2, a Tela 3 fica livre, a D´casa (viva) continua recusada e intacta, outro aparelho não toma a Tela 2 recém-conectada, o aparelho volta à Tela 3, sempre uma tela só por aparelho. Testes: `telaDeAparelhoParado184.test.ts` (6).
- **Achado:** 9 das 13 telas do dono não têm playlist (inclusive a Tela 2): conectam, mas não têm o que tocar até receber uma playlist no painel.

### F-186 — Tela preta depois de religar o aparelho; reinício do motor de vídeo que deixava a tela preta; relógio do Player horas errado (comandos do painel não chegavam) — DONE (Player 5.7.4)
- **Queixa do dono (12/10):** conecta a tela, toca; desliga a fonte, o aparelho liga sozinho, volta ao aplicativo e fica em tela preta. Pediu varredura das conexões e do Player.
- **Dados do aparelho real (totem `18558377`, painel deitado 1280x720, tipo tablet, playlist 9x16, Player 5.7.3):** sinal normal, exibições registradas como sucesso sem parar, e o dono vendo preto. Não executava nenhum comando do painel (91 comandos pendentes desde 25/09 em todos os aparelhos reais); carimbos de hora dele 3 h adiantados.
- **Defeito 1 — reinício do motor de vídeo (existia desde antes):** a manutenção automática fazia `release()` nos dois players e chamava `startSyncAndPlay()`. O player liberado nunca era recriado: todo item falhava ("Skipping failed item") e a tela ficava preta até reabrir o aplicativo. Quando havia sincronização em andamento, o recomeço era descartado e o palco seguia "exibindo" itens num player morto: registro e sinal normais com TELA PRETA (reproduzido no Android virtual, captura do próprio Player preta). Agora `reiniciarMotorDeVideo()` para o laço, esquece o que estava na tela, cria ExoPlayers novos (`ExoPlayerRenderer.recreate()`), religa as PlayerViews e recomeça o laço do zero.
- **Defeito 2 — giro decidido tarde (meu, da F-183):** em aparelho que ignora o pedido de girar, o quadro só girava 2,5 s depois de abrir. Na primeira conexão isso cai na tela de sincronização; ao religar, o vídeo sai do cache em 1 s e a área de vídeo mudava de tamanho/rotação com o vídeo no ar. Agora a decisão fica guardada (`giro_por_software` + orientação) e o quadro já abre girado, antes de qualquer vídeo; se a decisão mudar com vídeo no ar, o motor reinicia pelo caminho novo.
- **Defeito 3 — relógio:** `TimeManager.updateOffset` recusava para sempre correção maior que 1 h. Aparelho que guardou uma correção de quando o relógio estava errado e depois foi acertado ficava horas adiantado: a consulta de comandos ("pendentes dos últimos 2 min") olhava o horário errado e nunca achava nada. Agora a medição atual sempre vale.
- **Prova (Android virtual API 28):** modo totem de bancada (`files/ignorar_pedido_de_giro` + painel 1280x720): ao religar, "TV canvas ... rot=90" ANTES de "ENGINE_VIDEO", tocando; reinício do motor com vídeo no ar recupera. Versão de PRODUÇÃO 5.7.4: a mesma corrida que deixava preto agora recomeça o laço e toca (3 capturas com imagem); religar sem internet toca pelo cache e volta a receber comando quando a rede volta; comando de captura executado; login por senha da conta de teste. Testes: 362 sem falhas.
- **Limites:** a tela preta do totem real foi reproduzida pelo mesmo sintoma (exibição "normal" + preto) no emulador, mas não vi o aparelho: só depois de ele atualizar para a 5.7.4 dá para pedir captura e confirmar. Decodificador por hardware de TV Box não existe no emulador. Os comandos via tempo real nos aparelhos reais não foram explicados além do relógio (a consulta de reserva volta a funcionar com a hora certa).
- **Publicação:** Player 5.7.4 (código 561): release `player-v5.7.4`, APK de produção 5.785.475 bytes, SHA-256 `73dbef2609bdd6601763dce0a70790f8b85478ea5e3e2f40dc4e0343707a7ff5`, debug SHA-256 `09b6c6483e25afeed586bde4ef4001e9fbf4dc4bb6972690f0eeb32dff7c5549`; R2 conferido; `app_releases` 561.

### F-187 — "Sincronizando Mídias" preso e tela preta depois de religar: vigia da imagem no Player; o painel avisa quando a tela não está reproduzindo — DONE (Player 5.7.5 + site + servidor)
- **Queixa do dono (12/10, três mensagens):** tira o aparelho da tomada, liga; o Player volta, mostra "Sincronizando Mídias", pisca preto, volta a "Sincronizando" e fica preto para sempre. Quer o Player autônomo e o painel avisando, com a causa, quando a tela não reproduz. Também: o GitHub precisa ficar verde.
- **Fato:** o totem estava na 5.7.3 (a 5.7.4, com as correções da F-186, não tinha sido instalada). Captura enviada por ele: tela de sincronização por cima; registro de exibições "normal" o tempo todo.
- **Defeito de raiz (desenho):** o Player decidia "o que aparece" em vários lugares (tela de sincronização, visibilidade das áreas de vídeo, laço de reprodução) e nenhum conferia o RESULTADO. Bastava um deles ficar para trás (a superfície "sincronizando" reaplicada com mídia no ar esconde as PlayerViews e ninguém as mostra de novo) para a tela ficar presa ou preta com tudo "normal" no registro. Reproduzido no Android virtual provocando esse estado (`files/ensaio_tela_presa`).
- **Correção no Player — vigia da imagem:** a cada 2 s confere a tela. Mídia no ar com "Sincronizando" por cima há 8 s, ou com a camada escondida há 4 s: mostra a mídia (solta a sincronização, torna visíveis as áreas de vídeo e a camada do item). Vídeo no ar sem andar há 12 s: reinicia o motor de vídeo (no máximo um reinício a cada 30 s). Sem item no ar ou tela bloqueada: não mexe.
- **Correção no Player — a verdade no sinal de vida:** o serviço de sinal dizia "playing" sempre que existia playlist guardada. Agora só com o vigia confirmando; senão envia "sem_reproducao" e a causa (`Applied: SemReproducao (causa)`): preso na sincronização há N s, nenhuma mídia no ar, vídeo que não inicia (motor reiniciado 3 vezes em 5 min) ou tela do Player fechada.
- **Painel:** função `fn_telas_sem_reproducao()` (migração `20261328`) + seção "tela ligada, mas sem reproduzir as mídias" na Central de Alertas da página inicial, com causa e o que fazer. Causas: sem playlist, playlist vazia, aparelho não vinculado, Player sem imagem (5.7.5+) e sem exibição registrada (vale para qualquer versão; a tolerância acompanha o maior item da playlist).
- **GitHub:** o vermelho era `no-useless-escape` em `src/tests/unit/tabloide172.test.tsx:377` (as etapas seguintes nem rodavam). Corrigido; `npm run lint` 0 erros e `npx tsc --noEmit` limpo.
- **Prova:** Android virtual, playlist do totem (só vídeos longos, sem emenda): estado provocado desfeito pelo vigia em 4 s, capturas voltam a ter imagem. Produção 5.7.5: religar, 3 capturas com imagem, vigia sem alarme falso, "Reproducao (normal)" no servidor. Função do painel ensaiada com os três tipos de alerta. Testes do Player: 370; do site: `telasSemReproducao187.test.tsx` (4).
- **Limites:** nada disto foi visto no aparelho real, que precisa instalar a 5.7.5 (o Android pede um toque). Se o vídeo "andar" sem desenhar quadro (defeito de decodificador), o vigia não percebe; aí só a captura mostra. O alerta "sem exibição" depende do registro de exibições, que versões antigas gravam mesmo com a tela preta.

### F-188 — Travamento no totem (TV Box MXQ 4K): fluidez medida no próprio aparelho — EM ANDAMENTO (Player 5.7.6)
- **Pedido do dono (15/10):** vídeos do TOTEM HOTEL MAXSUEL travando e lentos; testar no aparelho se 1080p aguenta e qual a melhor opção; converter os vídeos das TV Box MXQ 4K com configurações básicas; 24 fps como padrão; e (mensagem seguinte) ao acrescentar vídeos à playlist todos começam a travar.
- **Aparelho do totem:** ARMv7 4 núcleos (classe Cortex-A7, típico de MXQ 4K/RK3229), 2 GB, ~0,9 GB livres, saída 1280x720; o Player o marca como "TV Box Legada" (um decodificador por vez).
- **Vídeos:** 1080x1920 em pé, H.264 High, 30 fps, ~3,5 Mbps. Hipótese: o decodificador por hardware desses aparelhos aceita até 1920x1088 deitado; em pé ele cai para software (`setEnableDecoderFallback(true)`).
- **Medição nova (Player 5.7.6):** a cada vídeo exibido o Player envia o decodificador usado (hardware/software), o formato, os quadros exibidos/perdidos/esperados e um veredito (`fluido`, `engasgos leves`, `travando`) para `player_desempenho_video`, via `fn_player_registrar_desempenho_video` (migração `20261329`; só aceita o aparelho conectado à tela). Os vídeos emendados no mesmo decodificador também avisam o início (`hooks.videoShown`), e a medição acompanha o decodificador reaberto a cada vídeo.
- **Variantes de teste** (mesmos vídeos do hotel): playlist "TESTE FLUIDEZ TOTEM (temporária)" `2176127d` com A original 1080p30, B 1080p24 Main ~2,4 Mbps e C 720p24 Main ~1,4 Mbps (arquivos em `teste-fluidez/` no R2).
- **Emulador (só decodificador por software, pior caso):** A exibiu 27–75% dos quadros (11–57% perdidos); B 84–86% (3–6% perdidos); C 84% (2%). Falta o aparelho real.
- **Publicação:** Player 5.7.6 (código 563) publicado; o commit veio logo depois da publicação (o registro falhou na primeira tentativa por erro de aspas no comando).

### F-189 — Acrescentar vídeos à playlist fazia TODOS os vídeos travarem ("câmera lenta") — DONE (Player 5.7.7)
- **Queixa do dono (15/10):** com 4 vídeos na playlist, ao adicionar outros, todas as mídias começam a travar e a tocar em câmera lenta.
- **Causa:** a playlist nova só entra depois de baixada (troca atômica, arquivo temporário renomeado no fim: nunca toca arquivo pela metade), mas enquanto isso o Player baixava TODOS os vídeos novos ao mesmo tempo, na velocidade máxima e em prioridade normal (o `setThreadPriority(BACKGROUND)` do trabalhador se perdia: o download roda em outra linha do conjunto de IO). Em TV Box fraca isso disputa processador, memória e disco com o vídeo no ar.
- **Correção:** um download por vez no aparelho (`MediaDownloadWorker.vezDeBaixar`, a falha de um não prende os outros); em TV Box fraca (`ChipsetDetector` LEGACY) velocidade limitada a ~1,5 MB/s (`RitmoDeDownload`) e prioridade baixa na linha que realmente baixa, devolvida ao fim.
- **Prova (Android virtual, mesmo cenário: tocando 3 vídeos 720p e a playlist ganha 6 vídeos novos):** versão anterior — antes 88% dos quadros exibidos/3% perdidos, durante os downloads 73%/12,8%. Versão corrigida — antes 97%/0,5%, durante os downloads 92%/2,1%. Os downloads levaram 53 s em vez de 30 s. Testes do Player: 375.
- **Limites:** medido no emulador (decodificador por software); no aparelho real a medição da 5.7.6+ mostra o efeito. Vídeos grandes demais para o aparelho continuam pesados mesmo sem downloads (ver F-188).
- **Esteira de vídeo (pedido do dono, F-188):** `compress-video.yml` agora converte todo vídeo para o padrão básico das TV Box MXQ 4K: H.264 Main 4.0, 24 fps (só reduz), quadro-chave a cada 2 s, até 2,4 Mbps (nunca acima de 85% da taxa original), lado maior até 1920, AAC 128k. Só deixa como está o que já cumpre o padrão. Teste: `esteiraVideo24fps188.test.ts`. Os 7 vídeos em uso nas telas reais foram reenviados à esteira em 15/10.

### F-190 — Contas novas nasciam com os dados do dono; Visão das Contas para o dono e o ADM — DONE (site + servidor)
- **Queixa do dono (17/10):** criou o gestor de mídia "Hotel Maxsuel" (sem tela, playlist ou mídia) e a página dele mostrava Saúde da Frota (4 aparelhos, 1 online), Painel da rede (2/13 telas, 60.385 exibições, disco de 3 aparelhos, mapa, sincronização, telas ligadas, status das telas) e Rede por estabelecimento (13 telas) — tudo do dono. Pediu que cada conta (gestor, anunciante, representante) veja só o que é dela, que as seções continuem visíveis (zeradas quando não houver dados) e que o dono/ADM tenha visão total, conta por conta, com item no menu lateral.
- **Causa:** o gestor é criado dentro da empresa do dono, e a regra de leitura das telas (`screens.scr_select_own`) e `fn_player_can_access_screen` liberavam tudo da mesma empresa. As funções do painel (`fn_dashboard_completo`, `fn_rede_por_estabelecimento`) e a Saúde da Frota (leitura direta de `device_health`) usavam essa regra. O resumo do gestor já filtrava `user_id` e vinha zerado.
- **Correção (migração `20261330`, receita migração segura):** `fn_perfil_so_proprias_telas()` (GESTOR e REPRESENTANTE que não são donos). Para eles: `scr_select_own` sem a leitura por empresa; `fn_player_can_access_screen` só a tela do próprio usuário (aparelhos, sinal, comandos, saúde, capturas); `playback_logs.pbl_select_own` só as próprias telas (o perfil é lido uma vez por consulta: o custo para o dono não muda); disco "na nuvem" do painel conta só os próprios arquivos. Dono, ADM e demais perfis: sem mudança. Anunciante: o portal dele já vinha limpo; sem mudança. Rollback: definições anteriores em `docs/engineering/evidence/F-190_contas_nascem_limpas/`.
- **Seções sempre visíveis:** Painel da rede, Rede por estabelecimento e Saúde da Frota não somem mais sem telas: aparecem zeradas (a Rede mostra "Nenhuma tela cadastrada ainda").
- **Visão das Contas (migração `20261331` + página `/workspace/contas`, item "Visão das Contas" no menu do dono/ADM):** `fn_visao_contas()` e `fn_visao_conta_detalhe(uuid)` — só respondem a dono/OWNER/ADMIN e só com contas da mesma empresa. Por conta: perfil, situação, criada em, último acesso, telas (online/sem playlist), playlists, mídias e espaço, exibições em 7 dias, pontos parceiros, campanhas, contratos e clientes na carteira; o detalhe lista telas (sinal, playlist, versão do app), playlists, mídias, pontos, campanhas, contratos e exibições por dia.
- **Prova:** simulação em transação desfeita com 5 contas reais (dono, gestor novo, representante, anunciante, conta de teste): dono e conta de teste idênticos; gestor e representante zerados em telas, aparelhos, exibições, painel e rede. Telas reais: resposta idêntica antes e depois (`comparar-telas`). Visão das Contas: gestor recebe SEM_PERMISSAO; dono vê as 55 contas; página conferida no navegador com a conta de teste (95 contas, detalhe abrindo). Testes: `contasLimpasEVisao190.test.tsx` (7), `redeVazia190.test.tsx` (2), `painelCompleto.test.tsx` atualizado; suíte do site 220 arquivos / 2.280 testes.

### F-191 — Limite de duração de vídeo por conta (Hotel Maxsuel com até 1 minuto) — DONE (site + servidor)
- **Pedido do dono (17/10):** o envio barrava vídeos de mais de 31 s ("31 segundos. O máximo para o seu perfil é 31 segundos"); liberar só a conta de gestor do Hotel Maxsuel (3 telas) para até 1 minuto.
- **Antes:** limite fixo por perfil, na tela de envio (`limiteDoPerfil`: gestor 30,5 s, anunciante 20,5 s) e no banco (`trg_fn_media_limite_gestor`). A mensagem arredondava 30,5 s para "31", parecendo que 31 s cabia.
- **Correção (migração `20261332`):** `usuarios.limite_video_segundos` (vazio = padrão do perfil; 5 a 600 s). Só dono/ADM alteram (gatilho `trg_usuarios_limite_video_so_gestao`; o próprio usuário é recusado) pela função `fn_definir_limite_video`. A trava do banco e a tela de envio usam o limite da conta quando existe. Hotel Maxsuel (gestor) = 60 s. A Visão das Contas mostra o limite de cada conta e permite mudar ou voltar ao padrão. Mensagem da tela: "O máximo para esta conta é N segundos" sem arredondar para cima.
- **Prova:** ensaio em transação desfeita: gestor não muda o próprio limite; Hotel envia 59,6 s e é recusado com 61 s; outro gestor continua em 30 s; só o dono define. Testes: `limiteDuracaoPerfil.test.ts` (+1), suíte do site 221 arquivos / 2.283 testes.

### F-192 — Totem com mídias 9x16 de cabeça para baixo: sentido do giro escolhido por tela — DONE (Player 5.7.8 + site + servidor)
- **Queixa do dono (18/10):** nos totens, as mídias 9x16 aparecem de cabeça para baixo.
- **Causa:** em TV/TV Box em pé que ignora o pedido de girar (aqui: Rockchip "R4/rk30board", tipo tablet, painel 1280x720), o Player gira o quadro por software SEMPRE 90° no mesmo sentido (`PlayerFlowPolicy.TV_CANVAS_ROTATION`). A TV do totem pode ser montada virada para qualquer lado; neste, o certo era 270°. Obs.: o totem em uso hoje é a tela `95fcffb7` (conta do gestor Hotel Maxsuel, aparelho `d927f96e`); a tela antiga `9f47ddae` está sem aparelho.
- **Correção:** `screens.giro_quadro` (90 padrão / 270), migração `20261333` (aditiva: a resposta da playlist ganha `giro_quadro`; resposta das 6 telas idêntica fora o campo novo, conferido). Player 5.7.8 lê o campo, guarda (`player_prefs.giro_do_quadro`, vale ao religar antes da 1ª sincronização), gira para o lado escolhido e, se o sentido muda com vídeo no ar, recomeça o motor de vídeo. Painel: cartão "Totem: sentido da imagem" na página da tela (interruptor "Imagem de cabeça para baixo? Inverter"). Totem atual e antigo marcados 270.
- **Prova:** Android virtual em modo totem (painel 1280x720 que ignora o giro), playlist do hotel: com 90° e depois 270° trocado no banco, o Player registrou "Sentido do giro do quadro mudou no painel: 90 -> 270", "rot=270.0" e recriou o motor; capturas com o quadro girado em sentidos opostos. Testes: Player 377, site 222 arquivos / 2.286 (`giroDoTotem192.test.tsx`).
- **Limites:** só vale no Player 5.7.8+ (o totem precisa atualizar; o Android pede um toque). Não vi o totem real depois da troca.
- **Publicação:** Player 5.7.8 (código 565), release `player-v5.7.8`, SHA-256 `2a5cf1ff1164530ce0dda9a9ac3620b8aa19b8a95d0a771b74ad8923cc7bae4a`, debug `98073e4fdb8ed1a4a7781986150e4bfa7be84aae4408e84c53d8f704b8dafe72`; R2 conferido; `app_releases` 565.

### F-193 — "Falso online" na página da tela, informações do aparelho grudadas, cartões da página Telas e "Voltar" — DONE (site)
- **Queixa do dono (18/10):** na D´casa Útilidades o topo dizia ONLINE e o quadro "Dispositivo Vinculado" dizia Offline (heartbeat de 11 h, aparelho R4/rockchip, Player 5.7.7); os nomes e valores do aparelho apareciam grudados ("TipoTABLET"); os cartões Pontos Parceiros/Anunciantes eram faixas pouco informativas; "Voltar" na página da tela levava aos cartões em vez da lista de Telas Anunciantes. Pediu também que cada tela mostre só o próprio online, sem interferência entre telas e gestores.
- **Causa:** a D´casa está de fato online (aparelho `a5e518ae`, unninet, 5.7.1, sinal a cada minuto). O quadro do aparelho guardava em memória (`useState`) o aparelho e a saúde da tela aberta antes — o R4 `45eebc2f` da tela "Recepção Hotel Maxsuel" `TEL-2026-000071`, desligado — e só trocava quando chegava um valor novo. O selo "ONLINE | IDLE" ao lado do ID era o último texto gravado pelo Player, mostrado mesmo com a tela offline. Rótulos: `<span>` inline dentro de `space-y-1` (sem quebra). Voltar: fixo em `/dashboard/screens`.
- **Correção:** `src/lib/statusDoAparelho.ts` — `telaOnlineAgora` (ativa + aparelho pareado + sinal da própria tela ou telemetria do próprio aparelho nos últimos 3 min), `aparelhoDaTela` (só o aparelho com o identity_hash do vínculo desta tela) e `saudeDoAparelho` (só a saúde desse aparelho). A página da tela usa os dados direto da consulta (nada guardado de outra tela), o selo do quadro segue a mesma regra do topo, e "ONLINE | IDLE" só aparece com a tela online. A lista de telas e as pastas dos pontos usam a mesma regra (cada tela pelo próprio sinal). Rótulo em cima e valor embaixo em todos os blocos do aparelho. "Voltar" volta para a tela anterior (lista de anunciantes, pasta do ponto); sem histórico, abre a lista de anunciantes.
- **Cartões (todos que usam os cartões: dono e ADM):** `CartoesDasTelas.tsx` — dois cartões em pé lado a lado (inclusive no celular), capa trocável por cada usuário (bucket `avatars/<uid>/capas-telas`, endereço em `user_metadata.capas_telas`; botão de trocar e de remover), selo de online e números: telas, online agora, offline, ativas, sem playlist, sem aparelho; subtítulo com estabelecimentos e cidades. Abaixo, "Onde estamos" com o mesmo mapa da página inicial (`MapaDaRede`). Ao abrir um grupo, os cartões dão lugar à lista com "Voltar aos cartões" (agora também nos Pontos Parceiros). Gestor de mídia continua indo direto às próprias telas (F-116).
- **Prova:** navegador com a conta de teste (800 px e 375 px): cartões, mapa, troca de capa (gravou, continuou após recarregar, removida), página da tela com selo Offline igual ao topo, rótulos separados, "ONLINE | IDLE" escondido com a tela offline, Voltar → `?secao=anunciantes`. Banco: aparelho da D´casa conferido (`a5e518ae`, sinal 04:57 UTC). Testes: `onlinePorTelaECartoes193.test.tsx` (6), `adicionarMidiaEOnline.test.tsx` atualizado; suíte unitária 186 arquivos / 1.848 testes.

### F-194 — Atualização sem interromper as mídias (root pronto), rotação em 4 posições (9x16 nasce em 270°), nome da tela no Player, tela do gestor só paga com Pix do Banco Inter, cartões das telas e Controle Remoto — DONE (Player 5.7.9 + site + servidor)
- **Pedidos do dono (18/10):** (1) atualização do Player sem sair para a tela de instalação e sem botão "Abrir", por baixo da reprodução; deixar pronto o caminho com root; (2) rotação com 4 posições, padrão 270° para 9x16, num único botão com ícone que mostra como a imagem fica, aplicando na hora; (3) "+ Nova Tela" vira "Telas de Anunciantes"; capa na criação (no topo da janela, ao lado do título); na escolha de tela do Player aparece o NOME da tela com o ID embaixo; (4) gestor de mídia não pode criar tela sem pagar; cobrança com Pix copia e cola e QR Code do Banco Inter; (5) resumo total/online/offline/ativas também nos Pontos Parceiros e cartões das telas no estilo dos cartões grandes; (6) analisar o Controle Remoto (captura não volta; ativar/desativar, reiniciar e atualizar lentos ou sem efeito).
- **Atualização (Player 5.7.9):** o Android só instala sem perguntar em Device Owner, app do sistema ou root. Novo `RootInstaller` (`pm install -r` por baixo, reabre o Player com `am start`; root verificado só quando há versão nova e guardado por 6 h). `OtaPolicy.modoDeInstalacao`: Device Owner/root = silencioso; nos demais a versão fica baixada e o instalador/configuração do Android e o aviso na tela **só abrem a pedido do painel** (comando novo `install_update`, botão "Instalar atualização agora", janela de 10 min). O painel mostra a versão, a mais nova e o último aviso do aparelho.
- **Rotação:** `screens.rotacao_tela` 0/90/180/270 (migração `20261334`): padrão pelo formato (9x16 = 270, deitada = 0) no cadastro e na troca de formato; `giro_quadro` acompanha 90/270 para o Player 5.7.8; a playlist leva `rotacao_tela`. Player 5.7.9: TV/TV Box que ignora o pedido gira o quadro nas 4 posições (painel já em pé: referência anda 90°; 180° pedido e display em ROTATION_0 = gira por software); celular/tablet usam a trava correspondente (270 = PORTRAIT como antes). Painel: um botão que gira a cada toque (ícone da TV montada com a base marcada e a imagem sempre de pé); grava 0,6 s depois do último toque e manda `reload` para a TV aplicar na hora. Tela parceira também (migração `20261335`, `p_dados.rotacao`).
- **Nome da tela no Player:** `get_authorized_screens_for_player` devolve `codigo_operacional`; a escolha de tela mostra o nome e "ID: TEL-…" embaixo (`ScreenLabel`). ID personalizado ficou opcional na Nova Tela.
- **Tela paga do gestor:** gatilho `trg_screens_gestor_paga` recusa tela de GESTOR sem `cobranca_id`; a página mostra para o gestor só "Nova Tela (R$ 22,99)". A janela abre com a cobrança pronta (reaproveita a em aberto) e o Pix oficial do Banco Inter (`inter-pix-engine` issue: QR Code + copia e cola), confere o pagamento no banco a cada 8 s e libera "Criar tela" (com formato, rotação e capa). `criar_tela_gestor` grava formato certo (antes 'vertical' sem resolução), rotação e dono. O código "Pix" antigo montado no navegador não era válido (sem chave e sem CRC); continua só na cobrança de vídeo adicional do anunciante (pendência).
- **Cartões:** resumo total/online/offline/ativas em Pontos Parceiros e Anunciantes (`ResumoDasTelas`); cada tela em `CartaoDaTela` (capa, sinal da própria tela, playlist, rotação, último sinal, aplicativo, ID). Capa em `screens.capa_url` (bucket `avatars/<uid>/capas-telas`).
- **Controle Remoto (análise):** 11 capturas e 4 reinícios sem resposta nos últimos 10 dias — todos para aparelhos no Player 5.7.1 (D´casa, Academia), que têm o defeito do relógio corrigido na 5.7.4 (F-186): descartam os comandos. No Player novo (emulador): captura 1,9 s, atualizar 0,9 s, reiniciar 0,3 s, desativar ~1 s, reativar ~1 s. Correções: a hora da captura vem do servidor (`20261336`; o totem tinha gravado 2083); o painel avisa quando o aparelho está num Player antigo demais. Achado de passagem: a tela vermelha de erro (index.html) e o ErrorBoundary derrubavam o painel com o aviso inofensivo "ResizeObserver loop" — agora ignorado.
- **Prova:** banco ensaiado em transação desfeita (totens 270; gestor recusado; tela nova 9x16 = 270); telas reais: resposta da playlist idêntica fora o campo novo (Homolog B 90→270, tela de teste). Pix real do Banco Inter emitido para uma cobrança de teste (status ATIVA, QR `spi-qrcode.bancointer`) e cancelada. Emulador (modo totem 1280x720): "Rotação da tela mudou no painel: 270 -> 180", "rot=180.0", motor recriado, vídeo tocando; atualização 9.9.9 sem root nem Device Owner: sessão pendente guardada, Player continua na frente (captura); com `pedido` o instalador abre; o comando de root (como shell) instalou sem tela nenhuma e reabriu o Player. Navegador: Nova Tela com capa no topo e botão de rotação, tela criada sem ID (TEL-2026-000074, 180°, apagada), cartões e resumo. Testes: Player 316 (app) + sync-network; site 187 arquivos / 1.855 + `rotacaoETelaPaga194.test.tsx`.
- **Limites:** o caminho de root não foi provado num aparelho com root de verdade (o emulador não tem `su`); a Play Protect (só emuladores Google) interrompeu a instalação por toque no fim. Aparelhos em 5.7.1/5.7.7 só ganham a rotação em 4 posições e a atualização silenciosa depois de instalar a 5.7.9 (D´casa: à mão).
- **Publicação:** Player 5.7.9 (código 566), APK de produção SHA-256 `4b20b71590e37fd42a80ca4f0cc230eb4ea3f6cb7ac874e09e9bfdb356ca75b6`, debug `6936c6990c8772bb0c42bc1bc6c8d58b6ff04ad01a06aec4df58c04aa3c871ce`.

### F-195 — REGRA PERMANENTE: cada conta vê só o que é dela (gestor, representante, anunciante); só dono e ADM veem tudo — DONE (site + servidor)
- **Queixa do dono (18/10):** o gestor de mídia Hotel Maxsuel (3 telas próprias) via as telas do dono; o botão azul "Nova Tela" (grátis) ainda aparecia ao lado do verde "Nova Tela (R$ 22,99)". Exigiu: cada gestor, anunciante e representante vê só o próprio; só OWNER e ADM veem tudo; "definido e nunca mais quebrado". E os cartões/resumo novos das telas valendo para todos os perfis.
- **Causa 1 (painel):** o banco já devolvia ao gestor só as 3 telas dele. As outras 3 vinham da MEMÓRIA do painel: a consulta "telas da empresa" (só dono/ADM) ficava guardada da sessão anterior no mesmo navegador e, desligada para o gestor, ainda devolvia o que estava guardado (mesma empresa). Correção: o painel apaga a memória ao trocar de conta ou sair (`deveLimparMemoria`, AuthContext) e a página só junta as telas da empresa para dono/ADM.
- **Causa 2 (banco, achada ao provar):** gestor e representante contam como "perfil interno" e liam da empresa inteira: 56 usuários, 192 cobranças, 936 linhas de auditoria financeira, 14 assinaturas, 9 pagamentos, 5 pedidos de inserção, 5 representantes; o gestor ainda 96 clientes e 71 contratos. O anunciante lia 16 telas, 13 aparelhos e 65.384 exibições da empresa (de outros anunciantes).
- **Correção (migração `20261337`, regras RESTRITIVAS de leitura, somam-se às existentes):** `so_o_proprio` para GESTOR/REPRESENTANTE em usuarios (só a própria linha), clientes (`fn_meus_clientes`: cadastrados por ele ou da carteira), contratos, contas_receber (carteira + a cobrança de tela paga do próprio gestor), pagamentos, financeiro_auditoria, assinaturas, pedidos_insercao, campanhas, propostas, representantes, comissoes. `externo_so_o_permitido` para ANUNCIANTE/CLIENTE/PARCEIRO em screens (catálogo de pontos parceiros, próprias ou que exibiram mídia dele), devices, device_health (funções SECURITY DEFINER `fn_externo_ve_tela/aparelho`, sem laço de regras) e playback_logs (só das próprias mídias). Representante mantém o catálogo de telas PARCEIRA para vender (`scr_select_catalogo_representante`). Biblioteca de mídias da empresa continua compartilhada (de propósito).
- **Botões e cartões:** gestor tem só "Nova Tela (R$ 22,99)" em azul (o banco também recusa tela de gestor sem pagamento, F-194). Gestor, representante e qualquer conta que cria telas usam a mesma página Telas: resumo total/online/offline/ativas e cartões novos (F-194) valem para todos.
- **Prova (simulação em transação desfeita, contas reais):** dono e ADM idênticos em todas as 19 tabelas; gestor: usuários 56→1, cobranças 192→1 (a da tela paga), auditoria 936→1, clientes 96→0, contratos 71→1, telas 3; representante: usuários 56→1, cobranças 192→0, telas 0→10 (catálogo); anunciante: telas 16→10, aparelhos 13→1, exibições 65.384→0. Telas dos Players: resposta idêntica (`comparar-telas`). Testes: `cadaContaSoOProprio195.test.ts` (6) e suíte do site.
- **Página da tela:** "Divisão da tela" e "Rotação da tela" lado a lado (cabeçalho e Rádio Comércio iguais).
- **Limites:** não abri o painel com uma conta de gestor (a única de teste pede troca de senha no primeiro acesso, e eu não digito senhas). As 3 telas que o Hotel Maxsuel criou antes da trava foram sem pagamento; as próximas exigem o Pix.

### F-196 — Pix do vídeo adicional do anunciante: QR Code e copia e cola válidos do Banco Inter — DONE (site + Edge Function)
- **Pedido do dono (18/10):** o Pix do vídeo adicional precisa ser um Pix com QR Code válido.
- **Causa:** a página da playlist do anunciante mostrava `gerarBrcodePix`, um texto montado no navegador com o código da cobrança no lugar da chave e sem CRC — nenhum banco aceitava, e não havia QR Code. O Pix oficial (`inter-pix-engine`, action `issue`) também não servia ao anunciante: ele só LÊ `contas_receber`, e a função travava/gravava o Pix com o login do usuário (respondia "acesso negado").
- **Correção:** `inter-pix-engine` (versão 47): no `issue` confere com o login do usuário que ele ENXERGA a cobrança (regras do banco: a dele, a do próprio cliente, dono/ADM) e só então trava e grava pela chave do servidor; no `consult`, as gravações também pela chave do servidor (a leitura com o login já provou o acesso). Rollback: `evidence/F-194_rotacao_e_tela_paga/inter-pix-engine.antes.ts`. Site: componente `PixDaCobranca` (QR Code + copia e cola + copiar) na cobrança pendente do vídeo adicional; a conferência a cada 8 s pergunta ao banco (`conferirPix`) antes de olhar o status. O código do Pix falso foi apagado do projeto.
- **Prova (produção, contas de teste de anunciante):** cobrança de R$ 19,99 criada para o cliente de teste: anunciante dono → Pix oficial (`spi-qrcode.bancointer`, 191 caracteres, status ATIVA no banco); anunciante de OUTRO cliente → 403 TENANT_DENIED; pedir de novo reaproveita o mesmo Pix; cobranças de teste canceladas (COB-2026-003791 e 003792). Testes: `pixAnunciante196.test.ts` (3), `pixDaCobranca196.test.tsx` (1), `playlistCliente.service.test.ts` atualizado.

### F-197 — Revisão das conexões painel ↔ Player e garantia da rotação — DONE (Player 5.7.10 + site + servidor)
- **Pedido do dono (18/10):** procurar erros em todo o sistema, garantir todas as conexões entre o sistema e o Player Android, e garantir que a tela respeite a rotação escolhida no painel.
- **Como foi revisado:** lista de tudo o que o Player usa do servidor (16 funções, 7 tabelas, armazenamento de capturas, 5 canais em tempo real) — todas existem e aceitam a chamada; as que aceitam chamada sem login repassam para versões que exigem login. Player rodando no emulador (modo totem) com o registro gravado; conferido no banco o que chegou de cada conexão; funções do painel e do portal sem argumento chamadas como gestor, representante, anunciante e dono (transação desfeita): só bloqueios esperados.
- **Defeito 1 — saúde do aparelho parada:** a abertura normal (com mídias já guardadas, "offline primeiro") nunca ligava o `DeviceFleetManager`; o quadro "Saúde do Dispositivo" do painel e a versão do Player em `devices` ficavam de dias atrás (Homolog B: 15/10). Agora liga também nesse caminho. Prova: "Dispositivo registrado", "Heartbeat v2: ONLINE", `device_health` atualizado na hora (RAM, temperatura) e `devices.player_version` 5.7.10.
- **Defeito 2 — versão do app errada no painel:** `screens.app_version` só era gravada no pareamento (Homolog B mostrava 5.7.6 com o Player em 5.7.10); o sinal grava `version`. Migração `20261338`: `app_version` acompanha `version` (e corrigiu as atuais); cartão da tela e "Aplicativo da tela" preferem a versão do sinal.
- **Defeito 3 — login no registro:** falhas de rede da biblioteca do Supabase escreviam no registro do Android o login inteiro (JWT), a chave pública e o identificador do aparelho. `Logger.limpar` tira isso de toda mensagem e erro, e do que vai para `device_logs` (nenhum login tinha chegado ao servidor: 0 de 52).
- **Defeito 4 — cidade da tela nunca descoberta:** `ip-api.com` só tem HTTPS no plano pago (403/certificado inválido em todos os aparelhos). Agora `ipwho.is` com `ipapi.co` de reserva. Prova: "Caruaru - Pernambuco (America/Recife)".
- **Melhoria — boot depois de falta de energia:** as primeiras chamadas saem com o login vencido e falham por ~6 s até ele renovar (o aparelho se recupera sozinho). Zonas e rádio, que esperavam 1 minuto para tentar de novo, agora tentam em 10 s.
- **Rotação garantida (emulador em modo totem, painel → TV):** rotação gravada + comando "Atualizar" (o que o painel faz): 90° em 2,5 s, 0° em 2,4 s, 180° em 5,0 s, 270° em 2,5 s. Religado SEM internet: abriu já em 180° (guardado no aparelho). Comandos do Controle Remoto medidos na F-194: ~1 s.
- **Testes:** Player 319 (`RegistroSemSegredosTest` novo); site `conexoesPlayer197.test.ts` e suíte.
- **Limites:** o registro de erros do servidor (Management API de logs) mudou de formato e respondia "Backend error"; a revisão do servidor foi feita pelas chamadas diretas acima. Aparelhos em 5.7.1/5.7.7 só ganham estas correções ao instalar a 5.7.10.
- **Publicação:** Player 5.7.10 (código 567), APK de produção SHA-256 `04ddda7a34bb925467d5e6716091b39a56f75a425af583103d1d14146bcff5e2`, debug `eb850b6766a421d37b1e3f6115fa2ca6bed250c0c920b331f297f4418008536c`.

### F-198 — Versão comercial (Player 5.7.10 estável + canal de teste), comandos testados um a um, mudanças que chegam na hora, qualidade de vídeo para TV grande — DONE (servidor + site) / Player 5.7.11 em TESTE
- **Pedido do dono (18/10):** formalizar o funcionamento; garantir que o Player execute todos os comandos e conexões do painel de todos os perfis; deixar Player e painel prontos para comercializar; a partir de agora APK novo só como TESTE (sem atualizar os aparelhos), o 5.7.10 fica como sistema comercial; testar comando por comando; reprodução sem travar; melhor qualidade nas TV Box MXQ 4K em TV de 50" (mídias borradas).
- **Comandos testados um a um (emulador, Player 5.7.10):** screenshot 1,8 s · reload 1,1 s · sync 0,7 s · update_app 0,2 s · install_update 0,3 s · maintenance_open/close 0,7/0,2 s · rotate_portrait/landscape 0,5/0,3 s · reboot (app) 0,7 s e volta a tocar · reboot_device "falhou: precisa Device Owner" 0,4 s · desvincular 1 s (TV volta à escolha, com o nome da tela e o ID embaixo) e novo pareamento pela TV em 2 s · ativar/desativar 1–2 s · itens da playlist 2 s · som 3 s · rotação 2–5 s.
- **Defeitos achados e corrigidos no servidor (valem para o 5.7.10, sem APK novo):** (1) o banco RECUSAVA `install_update` (botão "Instalar atualização agora"), `update_app` e o modo manutenção (lista de comandos desatualizada) — migração `20261339`; (2) a resposta "unsupported - Device Owner required" era recusada e o comando ficava "pendente" para sempre — gatilho converte para "failed" com o motivo; (3) som, rádio, playlist, formato e rotação só valiam na próxima sincronização (som: 52 s) — gatilho `trg_screens_aplica_na_hora` manda `reload` sozinho (som: 3 s), migração `20261340`.
- **Canal estável x teste (migração `20261341`):** `app_releases.canal`; `get_latest_app_release()` só entrega o estável (5.7.10). `publicar-player.mjs` publica por padrão como TESTE (pre-release, não vai aos aparelhos) e `--promover <codigo>` só com aprovação do dono. `contrato-player.mjs` confere tudo o que o 5.7.10 usa (16 funções, 7 tabelas, 17 comandos, gatilhos, campos da playlist, OTA estável) — "ÍNTEGRO". Funcionamento formal em `docs/OPERACAO_DO_SISTEMA.md`; skills `release-player` e `migracao-segura` e CLAUDE.md atualizados.
- **Qualidade de vídeo (servidor, vale já):** a esteira convertia tudo para ~2,4 Mbps a 24 fps (F-188) — pouco para TV de 50". Agora H.264 High 4.1, até 1920, fps do original até 30, CRF 19 com teto de 8 Mbps, AAC 160k; vídeo já bom fica como está; modo "reprocessar" refaz a partir do ORIGINAL guardado no R2 (q/<original>.mp4). As TV Box reais usam o decodificador de hardware (`OMX.rk`); o travamento do totem era dos downloads (F-189), já corrigido.
- **Nitidez (Player 5.7.11, TESTE):** todas as TV Box reais trabalham com a tela do Android em 1280x720; o vídeo (TextureView) é desenhado nessa tela e esticado na TV. O 5.7.11 mede a saída HDMI e, se ela for maior e o quadro não girar, põe o vídeo no plano de hardware (SurfaceView, resolução da saída); a medição vai para `device_logs` (`TELA_FISICA`). Captura de tela inclui o vídeo (PixelCopy da SurfaceView). Tela que passa a girar reabre UMA vez na camada comum (laço de reabertura achado e corrigido no ensaio). Também: widgets em cores completas (antes RGB_565 nas TV Box) e o cancelamento normal do laço de reprodução deixou de ser contado como falha. Ensaio no emulador (saída 1920 x tela 1280): modo LIGADO, vídeos "fluido", ciclo vídeo/imagem sem ação do vigia, captura com o vídeo, giro 90° → uma reabertura e quadro girado.
- **Testes:** Player 321; site com `esteiraVideoQualidade198.test.ts` (substitui o de 24 fps).
- **Limites:** o ganho de nitidez do 5.7.11 depende de a TV Box sair em 1080p/4K com a tela do Android em 720p — o próprio 5.7.11 mede isso; precisa ser aprovado num aparelho real antes de `--promover`.
- **Publicação:** Player 5.7.11 (código 568) no canal TESTE; APK de produção SHA-256 `8137347325ecc3690e29ed32c3d5811adcbd0c022da6424a9892a5def1c3544a`, debug `ce408bdac4741565cb55f50df93d3ef91b2867d11a5974f7a17d0ad062d35e01`.
- **Vídeos em uso refeitos (18/10, modo reprocessar):** os 12 vídeos comprimidos que estão em playlists de telas foram refeitos a partir do ORIGINAL no R2 (12/12 com sucesso): de ~2,4 Mbps/24 fps para 3,3–9,8 Mbps (originais já bons — H.264 até 1080p, até 30 fps, até 10 Mbps — voltaram a ser o arquivo da mídia; os outros recodificados em CRF 19). Total 89 MB → 205 MB. As telas baixam os arquivos novos sozinhas (download um por vez, F-189). Contrato do Player 5.7.10 conferido depois: ÍNTEGRO. Ponto de atenção: confirmar fluidez no totem (TV Box R4) com os vídeos de ~9,8 Mbps.

### F-199 — TV Box online mas sem receber comandos do painel (captura de tela, recarregar) — DONE no Player 5.7.12 (TESTE)

- **Sintoma (dono, 18/10/2026):** TV Box do hotel (TEL-2026-000072, ba5d490c…) e o totem (TEL-2026-000069, 95fcffb7…), ambos 5.7.10, online e tocando, mas "Solicitar Screenshot" nunca era atendido; comandos ficavam `pending` para sempre.
- **Prova:** `realtime.subscription` sem NENHUMA assinatura desses aparelhos (o emulador, com a mesma conta de teste, tinha 4). A captura automática de 6 h funcionava (upload ok), e o gestor enxerga/responde os comandos (RLS ok). Em `PlayerRepositoryImpl.initRemoteCommands` a consulta periódica (`startCommandPolling`) só ligava DEPOIS de `subscribeToRemoteCommands` retornar; nessas TV Box a conexão do tempo real nunca completa e a assinatura fica esperando para sempre → nem tempo real nem consulta.
- **Correção (5.7.12, código 569):** consulta dos comandos liga primeiro; tempo real tenta à parte com limite de 20 s e nova tentativa (30 s, 1 min, 2 min… até 10 min), descartando canal/ouvinte anteriores; `initRealtimeSync` ouve os avisos de sincronização antes de assinar e assina com limite; cada consulta tem limite de 15 s; a consulta passa a trazer TODOS os comandos do painel (sync, manutenção, girar, reiniciar aparelho, desvincular), não só os 5 "seguros".
- **Testes:** `ComandosSemTempoRealTest` (4) + ajustes; JVM 325/0. Emulador: consulta ativa às 20:22:30.295, tempo real às 20:22:30.949; screenshot executado em 2,6 s, reload em 0,9 s. `contrato-player.mjs`: ÍNTEGRO.
- **Publicação:** canal TESTE (não vai aos aparelhos). Release `player-v5.7.12-teste`; APK https://pub-560b3bffe687403695c61035c8c8f7a7.r2.dev/releases/sobremidia-player-v569.apk — SHA-256 release `ccbf438f5572fcf04b168c08cc4e457e032727a8e1fb0923e2035257b1c125cc`, debug `7dadce55d5b46b3bded4b396fe941ab8611c65ddcb6c4889adde9f60abe0767b`. O 5.7.10 não tem como receber comandos nessas TV Box sem o APK novo: instalar à mão ou o dono aprovar `publicar-player.mjs --promover 569`.

### F-200 — Launcher Sobre Mídia dentro do Player (tela inicial do aparelho) — DONE no servidor e no painel / Player 5.8.0 em TESTE

- **Pedido (dono, 20/10/2026):** o Player vira também a "launcher" (tela inicial) do aparelho, como as launchers de TV Box/Samsung/Motorola: logo do gestor, hora, temperatura, Wi-Fi, mídias de fundo da Sobre Mídia e dos pontos parceiros, Player em destaque, apps instalados (menos YouTube, Netflix e apps de TV), Ajustes, Wi-Fi e "Launcher original". Modo padrão livre. Ao ligar o aparelho aparece a launcher Sobre Mídia (nunca a original antes). Quem não quiser continua usando o Player pelo ícone na launcher original. A launcher é só tela inicial: **não libera o Player — continua sendo preciso login para escolher a tela.** Só dono/ADM mudam a launcher; o gestor só troca a logo (Minha Marca).
- **Versões guardadas:** `native-android-player/app/build/outputs/apk/versoes-funcionando/` com 5.7.10 (estável, sha 04ddda7a…) e 5.7.12 (teste, sha ccbf438f…) + `LEIA-ME.md` com o funcionamento de cada uma.
- **Servidor (aditivo):** `20261342_launcher_sobre_midia.sql` — tabelas `launcher_configuracao`, `launcher_fundo`, `launcher_apps_vistos` (RLS só dono/ADM via `fn_biblioteca_admin`), `fn_player_launcher()`, `fn_player_launcher_apps()`, comandos `launcher_sobremidia`/`launcher_original` aceitos. `20261343_launcher_so_dono_e_adm.sql` — gatilho recusa esses 2 comandos de quem não é dono/ADM (simulado: gestor recusado, screenshot do gestor aceito, dono aceito). `comparar-telas`: as 6 telas com resposta idêntica (script passou a comparar por id — havia 2 telas com o mesmo nome). `contrato-player.mjs`: ÍNTEGRO antes e depois.
- **Player 5.8.0 (código 570), TESTE:** `launcher/LauncherActivity` (HOME, grupo de janelas próprio), `LauncherPolicy` (regras puras), `LauncherDoAparelho` (Device Owner → root `pm set-home-activity` → pedido do Android → modo forçado com "Acesso ao uso"; launcher original uma vez ou de vez; uso livre), `ConfigDaLauncher` (configuração e fundo guardados no aparelho, funciona sem internet, apaga fundo que saiu, envia lista de apps). MainActivity deixou de ser HOME; BootReceiver abre a launcher ao ligar quando ela é a escolhida; SelfHealingService respeita o uso livre, não segura a tela de aparelho sem tela escolhida e faz a vigia; quiosque volta por cima da escolha de tela inicial do Android (~5 s, limite do Android após Home). Pergunta única na abertura ("Usar a launcher Sobre Mídia?"); aparelho já exibindo: some em 30 s e tenta só o jeito silencioso.
- **Painel:** página `/workspace/launcher` (menu "Launcher", só dono/ADM): prévia, mídias de fundo (escolher, ordem, duração, ligar/desligar), comportamento (segundos para abrir o Player, uso livre, hora/clima/Wi-Fi), apps vistos nos aparelhos com mostrar/esconder e regras. Botões "Launcher Sobre Mídia" e "Launcher original" na página da tela (só dono/ADM, a partir do 5.8.0). Aviso na Minha Marca.
- **Provas (emulador):** comando launcher_sobremidia executado em 0,3 s (launcher na tela com logo, 30°C · Caruaru, Wi-Fi online, nome da tela, contagem); Player abriu sozinho no fim da contagem; launcher_original em 0,2 s e a original ficou 26 s sem o Player puxar (uso livre); ícone do Player na launcher original abre o Player; sem login o cartão do Player leva ao login; ao reiniciar o aparelho aparece a launcher Sobre Mídia e o Player abre após a contagem; YouTube e Google TV fora da lista; 22 apps enviados ao painel; screenshot 1,9 s e reload 0,8 s no 5.8.0. Testes: Player JVM 332/0 (6 novos), painel 368/368 nos arquivos afetados.
- **Publicação:** release `player-v5.8.0-teste`, APK https://pub-560b3bffe687403695c61035c8c8f7a7.r2.dev/releases/sobremidia-player-v570.apk — SHA-256 release `9ae6ca4e27543360ec1b0bf0d0a92223406022cf24f2dcaeb4a88a97feaa8f07`, debug `e649ab621fdcdb8733cb334720250a7aa3572d0e949b62f7c1ddca1ddb072020`. Canal TESTE: não vai aos aparelhos; promoção só com o dono (`--promover 570`).
- **Limites honestos:** emulador sem root não vira tela inicial em silêncio (o Android pergunta uma vez "qual tela inicial"; em TV Box com root/Device Owner é automático). Modo forçado depende do aparelho ter a tela "Acesso ao uso". Ainda não testado em TV Box real.
- **Correção (5.8.1, código 571, TESTE):** conferindo a página Launcher no painel, o app **Google** aparecia como oculto: a regra "hbo" casava com com.google.android.googlequicksearc**hbo**x. A regra virou palavra inteira `re:\bhbo\b` (Player, painel e banco — `20261344_launcher_regra_hbo.sql`, função refeita a partir da definição viva). Ajustes do aparelho aparecem no painel como "botão Ajustes". Emulador: Google volta à lista. APK https://pub-560b3bffe687403695c61035c8c8f7a7.r2.dev/releases/sobremidia-player-v571.apk — SHA-256 release `c27f1ffe56b980f9f3b482a6c1efac8038c1dac5daed7c118f1db6c3183fc9f0`, debug `981d1aa79a8711841d887cc296a3c42eaaaa33c40ee80bada307754b740e57b8`. JVM 332/0; `launcher200` 4/4; contrato ÍNTEGRO.
- **Visual futurista (5.8.2, código 572, TESTE), pedido do dono com imagem de referência:** logo maior (84dp), hora + data, temperatura e Wi-Fi no topo; cartão de destaque grande com as mídias de fundo (vídeo/foto dentro dos cantos arredondados; sem mídia = logo Sobre Mídia); só 4 cartões em gradiente com foco ciano: **Player Sobre Mídia** (contagem), **Aplicativos** (abre o painel de apps em grade 6 colunas, Voltar fecha), **Loja de apps** (Play Store; sem ela Aptoide TV/Amazon), **Ajustes**; sem o nome da tela ao lado do Player; "Launcher original" e "Definir como tela inicial" como pílulas. Configuração buscada a cada 1 min (era 5). Prévia do painel igual. Emulador: destaque tocando vídeo de ponto parceiro, foco do controle remoto em todos os cartões, painel de apps e Voltar, Play Store abriu, Wi-Fi abriu. JVM 333/0. APK https://pub-560b3bffe687403695c61035c8c8f7a7.r2.dev/releases/sobremidia-player-v572.apk — SHA-256 release `df2ca1293dac519e07866fe90edc7ae8654f99a0cf414681a44e1ad14b05367a`, debug `b6f6bc2fa8f0c4fe642e3b0febd908a3f78ae1e9ec0695587d83c1bac034f641`.
- **Destaques Sobre Mídia (5.8.3 código 573 / 5.8.4 código 574, TESTE):** o cartão de destaque ficou maior e virou uma vitrine com **2 TVs 16:9 e 2 totens 9:16** (`VitrineLayout` encaixa as 4 telas o maior possível; `VitrineDaLauncher`), cada tela com as suas mídias (pontos parceiros e tutoriais do sistema). Título "Destaques Sobre Mídia" (o selo "SOBRE MÍDIA" ficou). Vídeos tocam **um de cada vez** em rodízio entre as telas (TV Box fraca não aguenta 4 decodificadores e o do Player tem de ficar livre); quem espera mostra um quadro do meio do próprio vídeo (o começo costuma ser abertura branca). Cartões da direita menores (168dp, ícones 42dp); o cartão do Player mostra o **ícone do app Sobre Mídia** (o mesmo da launcher original/Play Store). Banco: `20261345_launcher_vitrine_tv_totem.sql` (coluna `vitrine` tv1/tv2/totem1/totem2, padrão tv1; `fn_player_launcher` devolve `vitrine`, refeita da definição viva; 6 telas idênticas; contrato ÍNTEGRO). Painel: seção "Destaques Sobre Mídia" com 4 colunas (adicionar por tela, ordem, duração, ligar/desligar, mudar de tela, selo do formato da mídia) e prévia com as 4 telas. Emulador: as 4 telas com mídia, rodízio TV 1 → Totem 1, sem tela branca. JVM 334/0; `launcher200` 5/5. APKs: v573 sha `92049be691e1b274943208d2e14c1f8eac0c61fe9eeed473161614555a514a41`; **v574** https://pub-560b3bffe687403695c61035c8c8f7a7.r2.dev/releases/sobremidia-player-v574.apk sha release `16df57c085a013a848de3d71f68227127b444d90232a9eb876d1c1acb5323021`, debug `99ac43360d35a15144512e77392175646cb65b6fd419c26dd7be890ff12e1bf0`. Observação: a conta de teste e2e-owner é de outra empresa e não enxerga as mídias da empresa real (regra de cada conta ver só o seu) — não é defeito.

### F-201 — ROM Sobre Mídia (kit separado) + Player pronto para ROM + pergunta da launcher só ao abrir/sair — kit e Player 5.8.6 TESTE / gravação da ROM aguardando autorização

- **Pergunta da launcher (pedido do dono):** "Usar a launcher Sobre Mídia?" aparece **só** ao abrir o app pelo ícone (toda vez, enquanto ela não for a tela inicial nem escolhida) e ao **sair** do app (tecla Home/Recentes saindo do Player sem quiosque, do login ou da escolha da tela — aviso `ACTION_CLOSE_SYSTEM_DIALOGS` "homekey/recentapps", conferindo que uma tela do app estava na frente). Boot, atualização, contagem da launcher e quiosque não perguntam; telas do Android abertas pelo próprio Player (Não perturbe, instalador) não perguntam; sem resposta nada é escolhido. Quem usou "launcher original como padrão" volta a ser perguntado; "Usar" religa a launcher. Emulador: ícone → pergunta → "Agora não" → Player; manutenção abriu "Não perturbe" sem pergunta; Home saindo do Player em manutenção → pergunta sobre a launcher original; depois Home/Recentes/Voltar/setas → nenhuma pergunta. Corrigida janela presa (diálogo fechado no onDestroy).
- **Player 5.8.5 (575) / 5.8.6 (576), TESTE:** permissão INSTALL_PACKAGES (só vale como app de sistema), modo de instalação APP_DE_SISTEMA (sessão do PackageInstaller sem toque e sem root); `ro.sobremidia.rom=1` → launcher nasce escolhida (respeita quem voltou para a original). Aparelho comum: Player toca e screenshot 1,9 s. JVM 336/0. v576 https://pub-560b3bffe687403695c61035c8c8f7a7.r2.dev/releases/sobremidia-player-v576.apk sha release `f0b6263bb93cb2f92318b8e0ce86f5d9aa73b991a2073e0fa21fc55aacfe85d7`, debug `f641cb71432c8af18f74889a1e86710408efa1d011ca56d20945afdd7c180bd1`; v575 sha `bb0922ee77c71d2599836ec44f0901cb06ec51d6b6854778092320def5483d1a`.
- **ROM:** ver `docs/engineering/ROM_TV_BOX.md` §8 e `scripts/rom/LEIA-ME.md`. Selenga R4 RK3228A analisada; kit provado (remontagem idêntica, conferência OK); passo de alterar o system bloqueado pelo Claude Code (montar imagem como root no WSL) — aguarda autorização do dono.
- **ROM Sobre Mídia v1.0 GERADA (20/10/2026, autorizada pelo dono):** `Downloads/ROM TV BOX/ROM Sobre Midia RK3228A v1.0/` — `update.img` (2.710.671.832 bytes, SHA-256 `16399d090bb81fcb1e5f879540e03448c20c86ebfd56c472cd06f07915255ceb`, MD5 interno `15e53fd35a629b01c7f9178db5f5b347`, CRC Rockchip `b95aaa03`) + FactoryTool_v1.64 + Driver (os mesmos do pacote Selenga) + LEIA-ME.txt + SHA256.txt. Player 5.8.6 (sha `f0b6263b…`) em `/system/priv-app/SobreMidiaPlayer` (root 755/644, `u:object_r:system_file:s0`), build.prop pt/BR/America/Sao_Paulo + `ro.sobremidia.rom=1` (`ro.sobremidia.rom.versao=1.0-rk3228a`), MboxLauncher mantida. Provas: e2fsck só leitura com o MESMO aviso da Selenga original ("padding at end of inode bitmap", típico das ferramentas de fábrica) e nenhum outro; `conferir-rom.mjs` OK (12 partes idênticas à Selenga, system cabe 2560/3072 MB, CRC e MD5 corretos); system aberto de dentro do update.img gerado = imagem alterada (SHA-256 `cbb851d6…` igual). **Ainda não gravada em aparelho** — próximo passo: bancada com recuperação (Selenga original) testada antes.

### F-202 — Home no Player mostrava "Sincronizando mídias" e não deixava voltar para a launcher — DONE no Player 5.8.7 (TESTE) e na ROM v1.1

- **Sintoma (dono, 21/10/2026):** depois do login e da tela escolhida, Home no Player mostrava "Sincronizando mídias" e o aparelho não ficava na launcher.
- **Causa:** o quiosque do Player puxa a tela de volta ao perder o foco; a reabertura que acrescentei em F-200 (para passar por cima da escolha de tela inicial do Android) chamava `onNewIntent`, que refaz toda a sincronização (tela "Sincronizando mídias").
- **Correção (5.8.7, código 577):** a decisão do quiosque espera 0,5 s — se a launcher Sobre Mídia ficou na frente (Home), ela fica e a contagem dela (ou o cartão do Player) traz o Player de volta; quando o Player precisa voltar, só é trazido para a frente (`EXTRA_SO_TRAZER_PARA_FRENTE` → `onNewIntent` não sincroniza de novo). A launcher traz o Player já aberto sem passar pelo login de novo (só se ele já está aberto com login feito).
- **Provas (emulador):** Home → launcher por 10 s (sem o Player puxar); contagem → Player direto nas mídias sem nova sincronização; toque no cartão → Player na hora; screenshot 2,4 s. **Ensaio da atualização** (OtaInstalacaoTest, base 576 → 5.8.7 577): o Player baixou/abriu o instalador pelo caminho do painel; sem root/ROM o Android pediu a permissão "instalar apps desconhecidos" (concedida no emulador) e o Google Play Protect pediu para analisar o app (não enviado ao Google; decisão do dono). Instalada por cima, a versão nova reabriu sozinha em ~4 s (MY_PACKAGE_REPLACED → tocando) e a launcher continuou como tela inicial. JVM 337/0. APK https://pub-560b3bffe687403695c61035c8c8f7a7.r2.dev/releases/sobremidia-player-v577.apk sha `d94c5609ce7f25dc19947acd1c7defa8543a2842027b6cf0aecaf212114b0c48`.
- **ROM v1.1:** `Downloads/ROM TV BOX/ROM Sobre Midia RK3228A v1.1/update.img` (Player 5.8.7; a v1.0 com 5.8.6 foi apagada), SHA-256 `8e703bb6820898807bbd69b9095f860ff08bfede8abee6a0593b45d13c3045da`, MD5 interno `7a56aab331d7bce9553e293aacdaef78`, CRC `4f9b50a2`; e2fsck igual à Selenga; conferir-rom OK; system de dentro = system alterado (sha `abc41b94…`).

### F-203 — Regra do Home no Player (1º e 2º voltam logo, 3º libera 1 minuto) e nunca mais de 1 minuto fora — DONE no Player 5.8.8 (TESTE) e ROM v1.2

- **Regra do dono (21/10/2026):** Home no Player → launcher Sobre Mídia; 1º e 2º Home o Player volta logo; no 3º Home seguido a pessoa fica livre e o Player volta em 1 minuto; o Player só pode ficar fora no **máximo 1 minuto**.
- **Como:** o Player conta os Home (tecla Home avisada pelo Android, só com o Player na frente e o quiosque ligado; até 1 min entre eles, recomeça depois do 3º) e pede à launcher a volta em 3 s (1º/2º) ou 60 s (3º, com uso livre de 1 min). Toda vez que o Player sai da frente com o quiosque ligado, marca uma **volta obrigatória em 1 minuto** (onde quer que a pessoa esteja: launcher, outro app, Ajustes); o uso livre passou a durar no máximo 1 minuto (o valor de 30 min do painel não vale mais); a contagem da launcher nunca passa de 60 s e mexer nela não adia além do limite; o vigia volta na hora quando o limite passou. Painel: campo de segundos limitado a 60 e a regra explicada.
- **Provas (emulador, 5.8.8):** Home 1 → launcher → Player em ~5 s; Home 2 → Player em ~3 s; Home 3 → Ajustes do Android aberto por 59 s → Player de volta aos 60 s ("1 minuto fora do Player: voltando às mídias"), sem nova sincronização; Home 3 com teclas na launcher a cada 4 s → Player de volta em ~60 s (63 s com a medição). JVM 338/0; launcher200 5/5. APK https://pub-560b3bffe687403695c61035c8c8f7a7.r2.dev/releases/sobremidia-player-v578.apk sha `1cc1fb8878821987713e1b4f2e5e5a997d3988ff276b84561ba79e54a3af96be`.
- **ROM v1.2:** `Downloads/ROM TV BOX/ROM Sobre Midia RK3228A v1.2/update.img` (Player 5.8.8; v1.0/v1.1 apagadas), SHA-256 `9daf6d6cd3bfbb4b3b2a1b82d784684c64aa92a731a0d53855164584722cdb54`, MD5 interno `982fef3be9008d5d16bce1a4a1cbb203`, CRC `ff271c38`; e2fsck igual à Selenga; conferir-rom OK; system de dentro = alterado (sha `5e334238…`).

### F-204 — Logo da empresa em toda a launcher, painel sem APK, nova abertura do Player e login só pela própria função — DONE no banco e no site / Player 5.8.9 em TESTE

- **Logo da empresa (pedido do dono, 21/10/2026):** `fn_player_minha_marca` passa a entregar a **foto de perfil** (https) como logo quando a pessoa não tem "Minha Marca"; quem desligou "usar no Player" na Minha Marca continua com a Sobre Mídia; sem foto e sem marca = Sobre Mídia (`20261346_marca_pela_foto_de_perfil.sql`, refeita da definição viva; mesmo formato de resposta — o 5.7.10 lê sem mudança; contrato ÍNTEGRO antes e depois). Na launcher (5.8.9) a logo da empresa troca **todas** as logos Sobre Mídia: topo, telas vazias dos Destaques e o ícone do cartão do Player (`MarcaDoGestor.logo()` decodifica uma vez; `aplicarLogo(..., padrao, bmp)`).
- **Painel sem APK:** a launcher confere o painel (Destaques, apps, contagem) e a logo ao aparecer e **a cada 1 minuto** enquanto está na tela; o Player, tocando, deixa tudo pronto **a cada 5 minutos** (baixa as mídias novas dos Destaques e a logo). Prova no emulador: foto de perfil + mídia na TV 1 colocadas no banco → o Player baixou as duas em ~4 min sem sair das mídias → launcher já abriu com a logo da empresa no topo, no cartão do Player e nas telas vazias e a mídia na TV 1; ao tirar as duas, a launcher voltou sozinha para a logo Sobre Mídia.
- **Abertura do Player (5.8.9):** a pergunta "Usar a launcher Sobre Mídia?" no ícone aparece **só até a pessoa decidir**. "Usar" → a launcher vira a tela inicial, aparece e o **Player abre logo em seguida** (login → tela) — o pedido vale para qualquer cópia da launcher (a escolha nos Ajustes do Android abre outra). "Agora não" → **só o Player** (login), e o ícone não pergunta mais. Para quem usa a launcher original, o **3º Home** mostra a pergunta (no lugar de abrir a launcher Sobre Mídia), que some sozinha em **40 s** deixando a pessoa na original; quem usa a launcher Sobre Mídia nunca vê a pergunta. 1 minuto máximo fora e volta sem nova sincronização (F-202/F-203) continuam.
- **Provas (emulador):** ícone → pergunta → "Agora não" → Player tocando; ícone de novo → direto nas mídias, sem pergunta; 3 Home com a original → Home 1/2 o Player volta (~5 s), Home 3 → pergunta na tela dos 5 s aos 45 s (40 s) e Player de volta aos 61 s; "Usar" → launcher → Ajustes "App de tela inicial" → launcher → Player abriu sozinho (Splash → MainActivity); com a launcher Sobre Mídia, 3 Home → nenhuma pergunta, Player de volta aos 3 s/3 s/61 s.
- **Login por função (site):** regra única em `src/lib/portalAccess.ts`: Anunciante/Cliente só `/portal`; Representante só `/representantes`; Gestor (e equipe: Funcionário, Operacional, Designer; Parceiro) só `/dashboard`; Financeiro/Gerente/Supervisor só `/workspace` (e `/financeiro`); Dono/ADM todas. O Gestor deixou de entrar pela Área Corporativa (estava na lista) e pelas rotas do Representante/corporativo (o guarda só barrava o anunciante). **Porta errada** → aviso "Esta conta entra pelo …" e ida **automática** para a porta certa, que com a sessão aberta leva direto para a área (sem a antiga tela "Acesso não autorizado"); `/representantes/login` com sessão aberta também encaminha. Guarda das rotas (`RequireApproval`) usa a mesma regra e manda para a própria área; anunciante continua barrado em `/admin`. Menu corporativo só mostra "Gestor de Mídias" para dono/ADM. `workspaceRoute` do MARKETING igual ao do login. Testes: matriz atualizada + "sem laço" (a porta certa aceita o perfil e o início da área é rota permitida, para todos os perfis).
- **Testes:** Player JVM 342/0; site 2322/2322 (antes do F-205) e os novos.

### F-205 — Desvincular mostra a tela de suporte; "Vincular outro aparelho" troca um aparelho de tela — DONE no banco e no site / Player 5.8.9 em TESTE

- **Pedido do dono (21/10/2026):** ao desvincular no painel, o aparelho mostra a tela de suporte (a mesma da tela desativada, com a logo); ao lado de "Desvincular Tela", um botão **Vincular outro aparelho** com a lista dos aparelhos conectados; escolhido um, ele sai da tela antiga, passa a reproduzir a nova, baixa as mídias novas e apaga as da playlist antiga.
- **Banco (`20261347_vincular_outro_aparelho.sql`):** `fn_aparelhos_para_vincular(tela)` (aparelhos da **mesma conta** da tela — o Player só enxerga as telas da conta logada —, com tela/playlist atual, online, versão e se é compatível), `fn_vincular_aparelho_na_tela(tela, aparelho)` (permissão igual ao `admin_unpair_screen`; recusa aparelho de outra conta e Player anterior ao 5.8.9; tira o aparelho da tela antiga com o comando novo `trocar_tela`; se a tela nova tinha outro aparelho, ele recebe `unpair`; auditoria `SCREEN_DEVICE_MOVED`), `fn_player_tela_do_aparelho(aparelho)` (o Player pergunta a qual tela está ligado). Comando `trocar_tela` na lista permitida. Nada do 5.7.10 muda (contrato ÍNTEGRO antes e depois). Simulado em transação desfeita antes de aplicar.
- **Player 5.8.9:** `unpair` e `trocar_tela` decidem **pelo servidor** (`PairingPolicy.acaoDoVinculo`): mesma tela → segue tocando (comando velho/repetido é ignorado); outra tela → escolha automática da tela nova (sincroniza a playlist dela; a limpeza da sincronização apaga os arquivos que não são dela); sem tela → **tela de suporte** (`AparelhoDesvinculadoActivity`: logo, "Aparelho desvinculado", "Entre em contato com o suporte…"), que continua depois de reiniciar e pergunta ao servidor a cada 15 s se foi vinculado de novo ("Escolher outra tela neste aparelho" leva à escolha de tela da conta). Desvincular/trocar pendentes de qualquer idade são buscados a cada ~1 min (aparelho que ficou offline também recebe). A tela atual é comparada pelo id e pelo código (TEL-…).
- **Painel:** botão "Vincular outro aparelho" ao lado de "Desvincular Tela" e no cartão do aparelho (`VincularOutroAparelhoDialog` + `vincularAparelho.service.ts`): lista com online/offline, o que cada um reproduz, versão do Player; aparelhos antigos aparecem com "Precisa do Player 5.8.9 ou mais novo"; confirmação explica que a tela antiga fica livre. Texto do desvincular avisa da tela de suporte.
- **Provas (emulador, conta de teste):** desvincular a tela A → tela de suporte em ~2 s; vincular o aparelho (no suporte) na tela B (com outra playlist) → em 3 s escolheu B, baixou a mídia nova (790ef324) e apagou as 4 que não eram de B; `unpair` velho (10 min) para B com o aparelho ligado a B → ignorado ("CONTINUAR", marcado failed), seguiu tocando; vincular em A com o aparelho tocando B → em ~6 s foi para A, baixou as mídias de A e apagou a só de B. Tela B devolvida à playlist original. Foto: `docs/engineering/f205_tela_de_suporte.png`.
- **Limite honesto:** só aparelhos com o Player 5.8.9+ (hoje só o de teste) entendem a tela de suporte e a troca; os do 5.7.10 continuam indo para a escolha de tela ao desvincular, até o dono promover a versão.
- **Publicação:** release `player-v5.8.9-teste`, APK https://pub-560b3bffe687403695c61035c8c8f7a7.r2.dev/releases/sobremidia-player-v579.apk — SHA-256 `1d6f4fd3c8fb16a6fe3a7297e9dfe322b4e2a5099c10c64558462596fff037e9`. Canal TESTE (promoção só com o dono: `--promover 579`).
- **ROM v1.3 (F-204/F-205):** `Downloads/ROM TV BOX/ROM Sobre Midia RK3228A v1.3/update.img` (Player 5.8.9 sha `1d6f4fd3…` em /system/priv-app; build.prop `ro.sobremidia.rom.versao=1.3-rk3228a`; a v1.2 foi apagada por falta de espaço no disco C: e pode ser refeita pelo kit), SHA-256 `4226559966233ce9f7655d039501be3336ec99ea9cc49c8ec4b7b0b02fa9f846`; conferir-rom OK (só o system mudou, CRC e MD5 corretos). Ainda não gravada em aparelho.

### F-206 — Player não deixava ficar na launcher Sobre Mídia: todo Home agora deixa o Player fora exatamente 1 minuto — DONE no Player 5.8.10 (TESTE) e ROM v1.4

- **Sintoma (dono, 22/10/2026):** com a launcher Sobre Mídia aceita como padrão e uma tela conectada, apertar Home várias vezes não deixava ir para a launcher: o Player insistia em voltar. Regra absoluta do dono: Home (ou sair do Player para a launcher) → o Player fecha, vai para a launcher e **só volta depois de 60 s**.
- **Onde estava o erro (4 pontos):**
  1. Regra antiga do F-203: no 1º e no 2º Home o Player era mandado de volta em **3 s**; só o 3º liberava 1 minuto.
  2. Quiosque do Player (perda de foco): esperava só **0,5 s** e, se a launcher ainda não estava na tela (TV Box lenta demora mais), fazia moveTaskToFront + startActivity e voltava "a todo custo".
  3. Contagem da launcher: tocar/apertar tecla reiniciava a contagem com o valor do painel (ex.: 30 s), então o Player podia voltar antes do minuto.
  4. Vigia (SelfHealingService): fora do uso livre (1º/2º Home), puxava o Player em ~8 s quando a pessoa abria outro app pela launcher.
- **Correção (5.8.10, código 580):** `LauncherPolicy.voltaDoPlayerEmSegundos` = 60 sempre; todo Home chama `liberarSaidaDoPlayer()` (uso livre de 1 min + pedido de volta em 60 s); a perda de foco não puxa mais o Player — se ele saiu da tela, só libera o minuto; a contagem da launcher com o Player fora é `segundosAteVoltaObrigatoria(saída)` a cada segundo (mexer não adianta nem atrasa; `contagemDaLauncher`); o vigia não puxa enquanto o Player está fora há menos de 1 minuto. A volta obrigatória do onPause (60 s, sem nova sincronização) continua. Quem usa a launcher original segue recebendo a pergunta no 3º Home seguido (F-204), também com a volta em 60 s; no modo forçado (launcher escolhida, mas não padrão), todo Home abre a launcher Sobre Mídia.
- **Provas (emulador, launcher Sobre Mídia padrão, tela conectada):** Home → launcher → Player de volta aos **60,4 s** mexendo na launcher no meio do minuto; Home de novo → **60,2 s**; nenhuma volta antes do minuto. (Uma volta aos 42 s no ensaio foi a reabertura pós-atualização — MY_PACKAGE_REPLACED da instalação pelo cabo —, não o Home.) JVM 342/0 (testes do F-203 trocados pelos da regra absoluta).
- **Publicação:** release `player-v5.8.10-teste`, APK https://pub-560b3bffe687403695c61035c8c8f7a7.r2.dev/releases/sobremidia-player-v580.apk — SHA-256 `54626e2ec13a345f2922a473368a53c525fcf5bbcd6865b0a97169ac5dfefc37`. Canal TESTE (promoção só com o dono: `--promover 580`).
- **ROM v1.4:** `Downloads/ROM TV BOX/ROM Sobre Midia RK3228A v1.4/update.img` (Player 5.8.10; v1.3 substituída), SHA-256 `addee5e6bac1f3cb8376bd8cd43ce24d3db0bb6a7b56e51f867364561ab69ace`; conferir-rom OK. Ainda não gravada em aparelho.

### F-207 — TV Box Android 7.1: Home levava para "Sincronizando mídias" em vez da launcher — DONE no Player 5.8.11 (TESTE)

- **Sintoma (dono, 22/10/2026, TV Box Rockchip "Recepção Hotel Maxsuel", Android 7.1 / SDK 25, já no 5.8.10):** com a launcher Sobre Mídia aceita e a tela conectada, Home mostrava "Sincronizando mídias" e o Player voltava a tocar; a launcher nunca aparecia.
- **Por que não aparecia nos testes:** o emulador usado era Android 9. A TV Box é Android 7.1. Reproduzido num emulador **Android 7.1 em modo TV** (AVD `TVBox_API25`, 1280x720, imagem oficial google_apis x86 r18, SHA-1 conferido).
- **Causa (logcat do 7.1):** ao abrir, a launcher busca a configuração do painel e envia a lista de apps; antes, `RemoteDataSource.ensureRealtimeAuth()` chama `client.auth.importAuthToken` (Supabase) → `kotlinx.datetime.Clock.System.now()` → **`java.time.Instant`, que só existe no Android 8+** → `NoClassDefFoundError`. O "anti-queda" (`UserApplication.setupCrashHandler`) engolia o erro e reabria o Player SEM o sinal de "só trazer para a frente" → nova sincronização ("Sincronizando mídias") → mídias. O mesmo erro também reabria o Player em outros momentos (tempo real e consulta de comandos usam a mesma função).
- **Correção (5.8.11, código 581):** desugaring do Java ligado no app (`isCoreLibraryDesugaringEnabled` + `desugar_jdk_libs 2.1.5`): o `java.time` vai embutido no APK para Android < 8 (conferido no APK de produção: só `j$/time/Instant`, nenhuma referência a `java/time/Instant`); `ensureRealtimeAuth` captura qualquer erro (Throwable); chamadas da launcher ao painel/lista de apps protegidas; o anti-queda traz o Player para a frente sem refazer a sincronização quando ele já está aberto e **guarda o erro** (`FalhaDoApp`) para enviar ao painel (device_logs, tipo FALHA_APP) — nenhuma falha de aparelho real fica invisível de novo.
- **Provas (emulador Android 7.1, launcher Sobre Mídia padrão, tela conectada):** antes, Home → launcher → anti-queda reabrindo o Player (bandeiras 0x34000000) várias vezes; depois, Home → launcher Sobre Mídia ("abre sozinho em 54 s", foto `docs/engineering/f207_launcher_android71.png`) e Player de volta aos **60,0 s / 60,1 s / 60,0 s**, com **0** erros, **0** reaberturas pelo anti-queda e **0** novas sincronizações. JVM 345/0 (`AndroidSeteTest`).
- **Observação:** no Android 7.1 não existe `pm set-home-activity`, mas `cmd package set-home-activity` existe (Success no emulador) e o Player tenta os dois — com root a launcher vira padrão. Daqui em diante, ensaiar o Player também no AVD `TVBox_API25` (Android das TV Box).
- **Publicação:** release `player-v5.8.11-teste`, APK https://pub-560b3bffe687403695c61035c8c8f7a7.r2.dev/releases/sobremidia-player-v581.apk — SHA-256 `6fa9bc7e9825309e4eeae7f55d591a2f72152af0db61f058dc8cbd222efe9de1`. Canal TESTE (promoção só com o dono: `--promover 581`).
- **ROM v1.5:** `Downloads/ROM TV BOX/ROM Sobre Midia RK3228A v1.5/update.img` (Player 5.8.11; a ROM é Android 7.1, então a v1.4 levava o defeito do F-207 e foi substituída), SHA-256 `afd58d7ea2cb9431ced8d6a88444009b6fa99591379f17fb3f77d055c03d27a8`; conferir-rom OK. Ainda não gravada em aparelho.

### F-208 — Tela preta na volta do Player, nova regra do Home (1º/2º voltam logo, 3º 60 s) e navegação fluida na launcher — DONE no Player 5.8.12 (TESTE)

- **Pedidos do dono (22/10/2026):** (1) depois dos 60 s fora, o Player voltava com **tela preta** — tem de voltar já reproduzindo; (2) regra do Home a partir de agora: **1º e 2º Home seguidos = toque acidental** (launcher e o Player volta logo), **3º Home seguido** = launcher e o Player só volta em **60 s** (substitui a regra absoluta do F-206); (3) navegação com as setas na launcher lenta e "com efeito" na troca de cartões (tela inicial e aplicativos).
- **Tela preta — causa (reproduzida no emulador Android 7.1, foto 100% preta na volta do 2º Home):** fora da tela o Player continuava tocando "escondido", e a **sincronização de fundo** que terminava nesse intervalo aplicava a rotação e religava o laço de reprodução com a janela parada; na volta, a imagem não aparecia. Na TV Box ainda há a disputa pelo decodificador com os vídeos dos Destaques da launcher.
- **Correção:** ao sair da tela (onStop, quiosque ligado) o Player **pausa** (laço parado, vídeos pausados, decodificador livre, alarme do homem-morto desligado); ao voltar (onRestart) aplica a rotação pendente e **recria o motor de vídeo** (`reiniciarMotorDeVideo`) — já toca, sem "Sincronizando mídias"; com o Player fora, a sincronização só guarda a sequência nova e o laço não recomeça (trava no `startPlaybackLoop`); o vigia da imagem não age com o Player fora da tela.
- **Regra do Home:** `voltaDoPlayerEmSegundos` = 3 s (1º/2º) ou 60 s (3º); o 1º/2º Home marca a volta rápida (handler próprio, não apagado pelo onPause) e a hora da volta para a launcher (`LauncherDoAparelho.voltaPedidaAteMs`, contagem `contagemDaLauncher`); o 3º libera o minuto (uso livre + volta obrigatória). Quem usa a launcher original continua recebendo a pergunta no 3º Home (F-204).
- **Navegação:** sem animação de escala (120 ms) nem sombra (elevação 6dp) a cada troca de foco — na GPU da TV Box isso redesenhava a sombra quadro a quadro; o foco aparece na hora pela borda ciano do fundo; lista de apps sem animação de itens.
- **Provas (emulador Android 7.1, launcher Sobre Mídia padrão):** 2 ciclos de Home → voltas em **3,3 s / 3,3 s / 60,1 s** (duas vezes), tela medida pelos pixels aos 4 s e 9 s de cada volta — **nenhuma tela preta** (só as faixas das mídias deitadas na tela em pé); 2 sincronizações de fundo com o Player fora, guardadas para a volta; 0 erros no app. Navegação: 30 toques nas setas = 38 quadros, **0 lentos** (10–12 ms). JVM 347/0.
- **Publicação:** release `player-v5.8.12-teste`, APK https://pub-560b3bffe687403695c61035c8c8f7a7.r2.dev/releases/sobremidia-player-v582.apk — SHA-256 `7d683ba3a39789425cde4a13d68a4cfc937683eca1be7cd10e3a822e824b7629` (desugaring conferido: nenhuma referência a java/time/Instant). Canal TESTE (promoção só com o dono: `--promover 582`).
- **ROM v1.6:** `Downloads/ROM TV BOX/ROM Sobre Midia RK3228A v1.6/update.img` (Player 5.8.12; v1.5 substituída), SHA-256 `8e9c431ec1c416ec219ce800dec58eea2b6630dcdf89edd729f3cbeffe037aec`; conferir-rom OK. Ainda não gravada em aparelho.

### F-209 — Visual novo da launcher (Destaques no centro, Player e Menu embaixo, selo "Oficial") e fundo por cor ou capa — DONE no banco e no site / Player 5.8.13 (TESTE)

- **Pedido do dono (22/10/2026):** Destaques Sobre Mídia grande e centralizado, sem moldura — só as 4 telas (2 TVs 16:9 e 2 totens 9:16), futurista sem exagero; embaixo, centralizados, só **Player** e **Menu** (retângulo arredondado, quase quadrado); **Menu** só com o nome e abre aplicativos, loja de apps e Ajustes; "Launcher original" vira o selo **"Oficial"** (por fora selo, por dentro o botão da launcher original); no painel, **cor de fundo** ou **imagem de capa** (do computador/celular ou da galeria) e, nos Destaques, também as **mídias enviadas** e o envio do aparelho.
- **Player 5.8.13 (código 583):** `activity_launcher.xml` refeito com os mesmos ids (o funcionamento não mudou): topo (logo + selo Oficial · Tela inicial quando faltar · clima · Wi-Fi · hora/data), `VitrineLayout` ocupando o meio, botões `launcher_cartao_player`/`launcher_card_apps` (232x104dp, cantos de 30dp, Player em degradê da cor primária, Menu em vidro escuro, foco = borda ciano, sem sombra) e o Menu (`launcher_gaveta`) com Loja de apps e Ajustes do aparelho em cima e os aplicativos embaixo (abre com o foco na Loja); telas dos Destaques com fio de luz discreto (1dp ciano translúcido, cantos de 16dp). Fundo: `launcher_capa` (imagem baixada para o aparelho, com véu) ou a cor do painel em degradê, senão o padrão; a capa é baixada e apagada junto com as mídias dos Destaques.
- **Banco (`20261348_launcher_fundo_cor_e_capa.sql`):** `launcher_configuracao.fundo_cor` (#RRGGBB, conferido) e `capa_media_id` (→ media); `fn_player_launcher` refeita da definição viva entregando `fundo_cor` e `capa` — a configuração padrão deixou de usar `ROW(...)` posicional (quebraria com as colunas novas). Simulação em transação desfeita: 15 contas (dono, ADM, gestores) com resposta idêntica à de antes + os 2 campos. Contrato do 5.7.10 ÍNTEGRO antes e depois.
- **Painel (`/workspace/launcher`):** prévia com o visual novo; cartão "Fundo da launcher" (Padrão / Cor com paleta do sistema e seletor / Imagem de capa, trocar e tirar); seletor de mídias com abas **Enviadas** e **Biblioteca** (antes vinham as 60 mais recentes de tudo e o robô de conteúdo automático — 258 mídias na semana — escondia as 46 enviadas) e **"Enviar do computador ou celular"** (a mesma janela de envio do sistema; a mídia enviada entra direto no Destaque ou vira a capa).
- **Provas:** emulador Android 7.1 — tela nova (foto `docs/engineering/f209_launcher_nova.png`), Menu com Loja/Ajustes/aplicativos, 0 erros; capa escolhida no painel de teste chegou ao aparelho e apareceu atrás de tudo; trocada por cor, o aparelho apagou a capa e pintou o fundo em degradê (conta de teste devolvida ao padrão). JVM 348/0; painel 13/13 nos testes da launcher (`launcher200`, `launcher209`).
- **Publicação:** release `player-v5.8.13-teste`, APK https://pub-560b3bffe687403695c61035c8c8f7a7.r2.dev/releases/sobremidia-player-v583.apk — SHA-256 `96a697ff06c46e57e21da8538910ddc726d4e622541a184fbd4c59dcd74bf01c`. Canal TESTE (promoção só com o dono: `--promover 583`).
- **ROM v1.7:** `Downloads/ROM TV BOX/ROM Sobre Midia RK3228A v1.7/update.img` (Player 5.8.13; v1.6 substituída), SHA-256 `25b0fa3034bdc2a9e11f307c1f7aba5eb2be1b11a7a0e94e92a93189ac007919`; conferir-rom OK. Ainda não gravada em aparelho.

### F-210 — Menu com Instalar APK e Arquivos, ícone de pendrive e launcher original seguindo a regra dos 3 Home — DONE / Player 5.8.14 (TESTE)

- **Pedido do dono (22/10/2026):** no Menu, o instalador de APK e o explorador de arquivos do aparelho; ao plugar um pendrive, um ícone de pendrive; quem escolhe a launcher **original** deve ter o Player de volta logo em seguida e a mesma regra dos 3 Home; no 3º Home a pergunta "tornar a launcher Sobre Mídia padrão" aparece e o minuto fora só começa depois da resposta (Sim/cancelar) ou de 30 s sem ação (a pergunta some).
- **Player 5.8.14 (código 584):** `LauncherPolicy.INSTALADORES_DE_APK`/`EXPLORADORES` + `ehInstaladorDeApk`/`ehExplorador` (pacotes Rockchip/Amlogic/Allwinner e por nome); botões `launcher_menu_apk`/`launcher_menu_arquivos` só aparecem se o aparelho tem o app; `launcher_usb` no topo aparece com volume removível montado (`StorageManager`, e caminhos `/mnt/usb_storage`… antes do Android 7) e se atualiza pelo aviso de mídia montada/removida. `voltarPlayerDepoisDaOriginal()` traz o Player logo depois de abrir/escolher a original. `MainActivity.esperarPergunta()`/`comecarMinutoFora()` + `perguntaTerminou()` (chamado no `onDestroy` da pergunta e quando ela não aparece); `PerguntaLauncherActivity.TEMPO_NA_TELA_MS` 40 s → 30 s; reserva de 36 s caso a pergunta nunca termine.
- **Provas (emulador Android 7.1, TVBox_API25):** escolhida a original, o Player voltou em 3,7 s; Home 1 e 2 voltaram em ~5 s; no 3º Home a pergunta apareceu em ~5 s; sem resposta saiu aos ~35 s e o Player voltou 60,1 s depois; com "Agora não" aos 10,8 s o Player voltou 60,1 s depois; 0 quedas. Menu mostrou "Arquivos" (documentsui).

### F-211 — Selo "App Oficial", cartões da mesma cor com brilho neon azul, "Sobre Mídia Player", logo sem sombra e Menu centralizado — DONE / Player 5.8.14 (TESTE)

- **Pedido do dono (22/10/2026):** selo **"App Oficial"** no canto inferior esquerdo, neon futurista com verificado azul (como WhatsApp Business/Instagram); cartão do Menu da mesma cor do Player; o selecionado com contorno de brilho neon azul leve (só quando selecionado — substituiu o "pisca verde"); o Player tem de ficar selecionado; nome "Sobre Mídia Player" numa linha; por último, **logo sem sombra nenhuma** e o **Menu (ícone + nome) centralizado** no cartão.
- **Correção:** `launcher_selo_oficial.xml` em camadas de borda neon + `ic_verificado.xml`; `launcher_botao_principal.xml` igual para os dois cartões (focado = 3 contornos ciano translúcidos #1A/#33/#66 00D4FF + cartão com borda #7FEBFF, sem animação — a TV Box fica fluida); cartões 320x118dp, título `singleLine`. **Player não ficava selecionado:** a TV Box/emulador liga em "modo toque" e nele o `requestFocus()` é ignorado — agora `selecionarPlayer()` usa `requestFocusFromTouch()` ao abrir, no Home e no `onWindowFocusChanged`. Logo sem a caixa de sombra (`fumacaNaLogo` removido). Menu com `gravity=center` e o texto sem peso. Prévia do painel (`/workspace/launcher`) igual ao aparelho.
- **Provas:** emulador Android 7.1 — ao abrir, o Player já aparece com o brilho azul (`mInTouchMode=false`); seta para a direita passa o brilho ao Menu e volta (foto `docs/engineering/f211_launcher.png`). JVM 350/0; painel 13/13 (`launcher200`, `launcher209`); contrato do 5.7.10 ÍNTEGRO.
- **Publicação:** release `player-v5.8.14-teste`, APK https://pub-560b3bffe687403695c61035c8c8f7a7.r2.dev/releases/sobremidia-player-v584.apk — SHA-256 `05060d11c57530b74d66b62ec99cdec191478ebd1f75c507603e7aa533269522`. Canal TESTE (promoção só com o dono: `--promover 584`).
- **ROM v1.8:** `Downloads/ROM TV BOX/ROM Sobre Midia RK3228A v1.8/update.img` (Player 5.8.14; v1.7 substituída), SHA-256 `f1322d622dbfdaef1c970671b4a0619fde0c683602ad2d33606abfc3dc9fff4c`; conferir-rom OK (só o system mudou, cabe em 2560 de 3072 MB, CRC e MD5 corretos). LEIA-ME atualizado (selo App Oficial, regra da original, Menu com APK/Arquivos/Pendrive). Ainda não gravada em aparelho.

### F-212 — Orientação física da TV (totem 9:16) como autoridade única: launcher, telas de entrada, perguntas, teclado, Player e ROM — DONE / Player 5.8.15 (TESTE)

- **Pedido do dono (22/10/2026):** identificar ou configurar a posição física do aparelho e, com a TV em pé (totem), todo o ecossistema compatível se comportar como celular em retrato 9:16 desde a inicialização — sem misturar posição física (aparelho), orientação do conteúdo (playlist/mídias) e escala (palco). Durante o trabalho: Destaques em pé = TV 1 (16:9) em cima, TV 2 (16:9) embaixo dela e os 2 totens 9:16 lado a lado, maiores e centralizados; Player e Menu um pouco acima do rodapé, com o selo "App Oficial" no canto inferior esquerdo; teclado em pé quando o Player está em 9:16. ("ROOM" do pedido = a ROM Sobre Mídia; o Room do Android é só o banco local do cache e não tem tela.)
- **Arquitetura encontrada:** o Player já girava o quadro por software (F-183/F-186/F-192/F-194) pela `screens.rotacao_tela` do painel, e a launcher copiava o giro, mas usava o layout deitado espremido (cartões um sobre o outro, selo escondido); login, abertura, escolha da tela, perguntas e diálogos não giravam; antes do 1º login não havia como informar a posição; TV Box não tem sensor e informa 1280x720 deitada mesmo em pé (a resolução não prova a posição).
- **Correção:** `util/OrientacaoDoAparelho` = autoridade única (PAINEL `rotacao_tela` > APARELHO "Posição da tela" > ROM `ro.sobremidia.orientacao` > SISTEMA, sem inventar posição) + política de apresentação (`transformacao`, `aplicar`, `girarActivity`). Launcher: `aplicarRotacao()` pela autoridade, recalcula quando a tela muda de tamanho (barras do sistema), `organizar(retrato)` arruma a mesma tela em 9:16 (`LauncherPolicy.medidasDaVitrineEmPe`, botões dividindo a largura com folga para o selo, Menu em lista, apps em 3 colunas) e opção **"Posição da tela"** no Menu (com tela vinculada mostra que o painel manda). `util/CaixaNaTela`: perguntas/avisos (launcher, pergunta da launcher, abertura, escolha da tela) = AlertDialog deitada e caixa desenhada dentro da tela girada em pé. `util/TecladoNaTela`: teclado próprio em pé (letras, ç, números, símbolos, @ . _ .com, Próximo/OK) no login quando a tela está girada; o do Android não abre sozinho. Player: antes da 1ª resposta do painel usa a posição do aparelho/ROM (`rotacaoSemPainel`) e só guarda como "do painel" o que veio do painel (`SessionManager.rotacaoVeioDoPainel`, 1ª resposta guardada mesmo igual). ROM: `montar-system.py ... [posicao]` grava `ro.sobremidia.orientacao` (ROM de totem). Painel: cartão "Rotação da tela" explica que é a posição física e vale para launcher, login, perguntas e teclado.
- **Provas (emulador Android 7.1 como TV Box, perfil TELEVISION):** sem posição a launcher fica deitada igual a antes; com 270° do painel a launcher sai em pé (`docs/engineering/f212_launcher_em_pe.png`), Menu em lista (`f212_menu_em_pe.png`), caixa "Posição da tela" em pé informando que o painel manda (`f212_caixa_em_pe.png`); sem painel, "Em pé — base à esquerda" escolhido no Menu girou a launcher na hora; login em pé com o teclado próprio (`f212_login_teclado_em_pe.png`), digitação e símbolos pelo controle; Player abriu girado pela posição do aparelho (quadro 720x1280, 270°) e, após "Atualizar Player", guardou o 270° do painel. JVM 357/0; painel 14/14 (`rotacaoETelaPaga194`, `giroDoTotem192`); contrato do 5.7.10 ÍNTEGRO.
- **Reinício (24/10/2026):** emulador Android 7.1 como TV Box (perfil TELEVISION, 270° do painel guardado) com `adb reboot`: no boot a launcher Sobre Mídia apareceu sozinha já em pé 9:16 (`f212_boot_launcher_em_pe.png`) e ~40 s depois o Player abriu sozinho tocando em pé (`f212_boot_player_em_pe.png`, captura no cruzamento entre duas mídias). A posição sobrevive ao reinício sem nenhum toque.
- **Limites (do Android, não do app):** janelas de outros apps (loja, Ajustes, apps instalados) e avisos curtos do sistema (Toast) seguem o Android, que numa TV Box fica deitado — girar o sistema inteiro exigiria mudar a rotação do Android (comando privilegiado), fora do pedido.
- **Publicação:** release `player-v5.8.15-teste`, APK https://pub-560b3bffe687403695c61035c8c8f7a7.r2.dev/releases/sobremidia-player-v585.apk — SHA-256 `6042a48d7a3bcef381e614f6dc874fda7dd2b3aa9814adfdcc8765939d8fa702`. Canal TESTE (promoção só com o dono: `--promover 585`).
- **ROM v1.9:** `Downloads/ROM TV BOX/ROM Sobre Midia RK3228A v1.9/update.img` (Player 5.8.15; v1.8 substituída), SHA-256 `ed68e9222760713a91431112f3bee5d1312eca1b18d5b1510b7630ae434c6b1e`; conferir-rom OK (só o system mudou). ROM comum (sem posição de fábrica); a ROM de totem sai com o mesmo kit passando `270` no fim do `montar-system.py`. Ainda não gravada em aparelho.

### F-213 — Launcher: seletor de mídias por pastas com prévia rápida, cartões futuristas das 4 telas com lista de reprodução, cor do app que acompanha o fundo (também com capa) e botão "Upload" — DONE no site / Player 5.8.16 (TESTE)

- **Pedido do dono (24/10/2026):** no seletor de mídias da edição da launcher, as mídias da Biblioteca apareciam esmagadas umas nas outras, sem dar para ver qual era qual. Pediu: separar por pastas e nomes, tudo identificado, prévia rápida com tocar/pausar e volume; quantas mídias quiser nos Destaques; cartões futuristas para TV 1, TV 2, Totem 1 e Totem 2, cada um com a lista de reprodução igual à da playlist das telas. A cor de fundo escolhida pinta o app inteiro, e com imagem de capa o app continua na cor. Escolher outra cor volta o fundo para a cor (a capa sai e precisa ser escolhida de novo), mas a cor do app fica. O botão "Enviar do computador ou celular" passa a se chamar só **"Upload"**.
- **Causa do esmagamento:** a grade tinha `max-h` + rolagem no próprio grid, e os cartões com `overflow-hidden` deixavam as linhas encolherem até virar tiras.
- **Painel:**
  - `components/launcher/SeletorDeMidiasLauncher.tsx`: abas Enviadas/Biblioteca e pastas (Enviadas = Vídeos e Fotos, como Minhas Mídias; Biblioteca = as pastas da página Biblioteca pelas RPCs oficiais `biblioteca_listar_pastas`/`biblioteca_buscar`, com contagem). A rolagem fica num quadro próprio e os cartões têm o mesmo tamanho, com nome (2 linhas), tipo, formato e duração. A busca procura na pasta aberta ou em todas. A seleção vale entre pastas. Botão **Upload**.
  - `PreviaRapidaDeMidia.tsx`: foto inteira; vídeo com tocar/pausar, som/mudo, volume e fechar. Se o navegador recusa tocar com som, tenta sem som.
  - `CartaoDaVitrine.tsx`: cartão futurista por tela, com a tela no formato (16:9 ou 9:16) tocando a mídia escolhida e a lista de reprodução (posição, arrastar ou setas no celular, miniatura, nome, tipo, duração, ligada, mudar de tela, remover; total por volta; sem limite).
  - `lib/temaLauncher.ts`: paleta pela cor (mesmo tom, saturação mínima 0,62 se não for cinza, botões com valor 0,78→0,52).
  - Cartão "Fundo e cor do app": trocar a cor tira a capa; escolher a capa mantém a cor. A prévia pinta os botões na cor.
- **Player 5.8.16 (código 586):** `launcher/TemaDaLauncher.kt` com a mesma conta. `LauncherActivity.aplicarTema()` pinta Player/Menu (o brilho neon azul da seleção continua), as opções e o painel do Menu, os cartões dos apps, as pílulas do topo e o véu da capa. Sem cor, ficam os desenhos padrão. O servidor já mandava `fundo_cor` e `capa` separados (`fn_player_launcher`): sem migração.
- **Provas:**
  - Painel local com a conta de teste: cartões 206 px de altura iguais; vídeo tocando com som (volume 0,6) e botão Pausar; verde #15803D na prévia; capa escolhida com o app continuando verde; 2 vídeos na TV 1 com a lista de reprodução; tablet 800 px em 3 colunas.
  - Emulador Android 7.1: "Tema: #15803D" com a capa ao fundo e Player, Menu, pílulas, opções e apps em verde (`docs/engineering/f213_launcher_verde_com_capa.png`, `f213_menu_verde.png`).
  - Conta de teste devolvida ao padrão.
  - Testes: JVM 361/0; painel 23/23 (`launcher200`, `launcher209`, `launcher213`).
- **Publicação:** release `player-v5.8.16-teste`, APK https://pub-560b3bffe687403695c61035c8c8f7a7.r2.dev/releases/sobremidia-player-v586.apk — SHA-256 `2745befb8d921196cf4f2744b9deb24cd9dc655abd617023f37dfb2eca5d7667`. Canal TESTE (promoção só com o dono: `--promover 586`).

### F-214 — ROM Sobre Mídia: liga sempre com a tela Sobre Mídia (nunca "SELENGA") e o Player só abre sozinho depois do 1º toque — DONE / Player 5.8.17 (TESTE) / ROM v1.10

- **Pedido do dono (24/10/2026):**
  - Com a ROM gravada, o aparelho liga SEMPRE com a logo Sobre Mídia, nunca "Selenga".
  - Na 1ª tela, a logo e, embaixo, "Sobre Mídia Player" maior que a logo (60% da largura), parada até a launcher abrir.
  - A launcher abre igual à escolhida como padrão.
  - Na ROM o Player NÃO abre sozinho até a pessoa abri-lo pela 1ª vez; ele já vem instalado e precisa de um toque.
  - Depois vale tudo de sempre: abre ao ligar e volta a tocar; Home 1º/2º volta logo, o 3º em 60 s.
- **O que a ROM mostrava:**
  - A 1ª imagem é o `logo.bmp` da partição **resource** da Rockchip (formato RSCE: `rk-kernel.dtb` + `logo.bmp` 1280x720 24 bits) = "SELENGA".
  - Depois vinha a animação PADRÃO do Android (`/system/media/bootanimation.zip`, 543x143, "android"), não uma da Selenga.
  - Comparação: `docs/engineering/f214_inicializacao_selenga_x_sobremidia.png`.
- **Como o Player agia na ROM:**
  - No 1º boot, o `BootReceiver` tornava a launcher padrão em segundo plano e, sem ela já escolhida, abria o Player (login).
  - A atualização (OTA) e uma falha da launcher também reabriam o Player.
- **Correção no Player 5.8.17 (código 587):**
  - `LauncherDoAparelho.playerLiberado()`: fora da ROM sempre libera. Na ROM, libera depois do 1º toque (`player_iniciado_pelo_usuario`) ou com uma tela já em uso.
  - `marcarPlayerIniciado()` é chamado no toque do cartão do Player, no Splash e na MainActivity.
  - `BootReceiver` (ligar/atualizar), `OTAInstallReceiver` e o anti-queda da `UserApplication` não abrem o Player antes disso.
  - Ensaio no emulador só no APK debug: `setprop persist.sobremidia.ensaio_rom 1`.
- **ROM (kit):**
  - `scripts/rom/inicializacao/gerar-tela.ps1` (C# no PowerShell): a tela (fundo azul-noite → índigo, logo do app, "Sobre Mídia Player" a 87 px = 60% da largura) e a **animação pedida pelo dono**: um reflexo diagonal "/" passa primeiro na logo (18 quadros) e depois no nome (24 quadros), com uma pausa (12). São 54 quadros JPEG a 20 por segundo (2,7 s por volta), e o reflexo fica recortado na logo e nas letras. O nome ficou em índigo claro para o reflexo branco aparecer. A 1ª imagem (logo da Rockchip) não anima e fica com a tela parada.
  - `montar-inicializacao.mjs`: `logo-sobremidia.bmp` (cabeçalho e tamanho exatos da logo original, 2.764.856 bytes) e `bootanimation.zip` sem compressão (`1280 720 20 / p 0 0 part0`: a volta do reflexo repetindo até o boot terminar, 2,4 MB).
  - `montar-system.py ... <bootanimation.zip>`: troca a animação mantendo dono, permissão e etiqueta SELinux.
  - `montar-update-img.mjs --logo`: troca só o logo.bmp no lugar (`logo-resource.mjs`).
  - `conferir-rom.mjs`: aceita no resource só a troca da logo com as mesmas medidas.
- **Provas:**
  - Emulador Android 7.1 agindo como ROM, sem tela vinculada, após reiniciar: 50 s só com a launcher ("Toque para fazer login") e nenhuma tela do Player. Log do BootReceiver: "o Player só abre depois que a pessoa o abrir pela 1ª vez" (`f214_rom_primeiro_boot_so_launcher.png`).
  - O toque no cartão abriu o Player e gravou `player_iniciado_pelo_usuario=true`.
  - Com a tela vinculada, ao religar, a launcher abriu o Player sozinha pela contagem.
  - Animação provada num Android 7.1 de verdade (emulador com sistema gravável, `bootanimation` do próprio Android lendo o zip): o reflexo passa na logo e depois no nome (`docs/engineering/f214_animacao_reflexo_no_android71.png`). Arquivo de teste removido depois.
  - JVM 364/0.
  - ROM v1.10 conferida: bootloader, parameter, trust, uboot, misc, kernel, boot e recovery idênticos. Resource com só a logo trocada (`rk-kernel.dtb` idêntico; a logo extraída da ROM pronta = a Sobre Mídia). System 2560 de 3072 MB. CRC e MD5 corretos.
- **Publicação:**
  - Release `player-v5.8.17-teste`, APK https://pub-560b3bffe687403695c61035c8c8f7a7.r2.dev/releases/sobremidia-player-v587.apk — SHA-256 `a0e2a996368c9f54a079d4cf5e0c35038eccf148498d64bcad8666c0a1e09adf`. Canal TESTE (`--promover 587` só com o dono).
  - ROM: `Downloads/ROM TV BOX/ROM Sobre Midia RK3228A v1.10/update.img` (v1.9 substituída), SHA-256 `5864a13b3d5dc326645f7405ff60d139d15264bb22f5f5946e27c2cb776c50da`.
  - Ainda não gravada em aparelho: conferir em bancada a logo ao ligar (uboot/kernel) e a animação na TV real.

### F-215 — Launcher: a cor escolhida também pinta o brilho da seleção, o selo "App Oficial" e as telas dos Destaques; "TV 16:9/TOTEM 9:16" só na edição — DONE no site / Player 5.8.17 (TESTE)

- **Pedido do dono (24/10/2026):**
  - O contorno de seleção dos cartões, o selo "App Oficial" e o fundo dos cartões dos Destaques acompanham a cor escolhida (toda a launcher na cor).
  - "TV"/proporção nos Destaques só na tela de edição do dono/ADM.
- **Correção:**
  - `TemaDaLauncher`/`temaLauncher.ts` ganharam `brilho` (V=1), `verificado` e `tela` no tom da cor.
  - Usam `brilho`: o brilho neon da seleção (Player/Menu), o foco das opções, os apps e as pílulas.
  - `seloOficial()`: o desenho neon do F-211 na cor. O verificado foi separado em `ic_verificado_fundo` (pintado) + `ic_verificado_check` (✓ branco).
  - `VitrineDaLauncher.aplicarTema()`: fundo e fio de luz das 4 telas na cor.
  - `vitrine_formato` fica escondido na TV.
  - Prévia do painel: telas e selo na cor, sem os rótulos (eles continuam nos cartões de edição).
- **Prova:**
  - Emulador com #15803D: seleção do Player com brilho verde, selo "App Oficial" verde com verificado verde, as 4 telas dos Destaques em verde-escuro e sem rótulos (`docs/engineering/f215_launcher_tudo_na_cor.png`). Conta de teste devolvida.
  - JVM 364/0; painel 25/25.

### F-216 — Logos da Sobre Mídia nítidas e iguais às originais (3 modelos) + lista de reprodução fina com "Gerenciar" — DONE / Player 5.8.21 (TESTE) / ROM v1.13

- **Pedido do dono (24/10/2026):**
  - As logos são pequenas e borradas. Dar qualidade às logos ORIGINAIS, sem redesenhar: as 2 propostas de logo nova foram recusadas.
  - Tirar as sobras de borda do nome; o "R" igual ao original; o botão de play 3D e "robusto" igual ao original.
  - O ícone/capa do app com as MESMAS cores e o mesmo botão da original.
  - Existem 3 modelos diferentes, e cada um deve ser refeito idêntico (mesma textura, 3D e realismo).
  - Lista de reprodução dos cartões TV 1/TV 2/Totem mais fina, com rolagem, e o título abre um cartão de gerenciamento (upload, lixeira etc.).
- **Os 3 modelos (cada um com o seu botão e o seu fundo):**
  1. **Ícone do app** (`mipmap-*/ic_launcher*.webp`, `favicon*`): botão "joia" rosa/ciano com o "Sm" sobre o fundo roxo de circuito (#3A44E3 → #6948ED → #A642F7).
     - Ficaram os ORIGINAIS, pixel a pixel: já estão na resolução de cada densidade.
     - É o que aparece no cartão "Sobre Mídia Player" da launcher.
     - `ic_launcher_background.xml` (fundo do ícone adaptativo e das telas de login/escolha da tela) deixou o quadriculado verde do Android Studio e usa o mesmo degradê roxo do ícone original.
     - (A tentativa intermediária com fundo azul-noite e o botão da logo foi desfeita.)
  2. **Capa/PWA** (`pwa-512x512`, `pwa-maskable-512x512`, `pwa-192x192`, `drawable-*/banner.png` da TV): nome branco + botão joia sobre o roxo de circuito.
     - O fundo e o circuito são os pixels da original (o arquivo de "512" tinha 1024 px e era uma ampliação borrada de uma arte pequena).
     - Botão joia (2ª correção, depois de o dono ver o botão borrado na capa da TV): é o MESMO botão do ícone original, tirado da camada da frente de 432 px (a versão de maior resolução dele). Foi recortado pelo contorno da joia, ajustado aos pixels rosa/branco/ciano dela, e posto sobre o botão borrado (alinhado por menor diferença de cor: escala 1,795). A arte é montada já no tamanho final (512, 192, 640 e 320 px), sem ampliar nada depois. Comparação: `docs/marca/f216_capa_botao_joia_antes_depois.png`.
     - O nome branco borrado foi refeito nítido nas fontes medidas letra a letra: SOBRE = Open Sans Bold (81% de coincidência; o ExtraBold dava 72%), MIDIA = Saira Extra Condensed ExtraBold. Cada letra fica na caixa exata da original. O nome borrado antigo é apagado com a cor do fundo em volta, e o contorno azul-marinho é fino e suave: na 5.8.20 o contorno era grosso e o dono pediu para tirar essa "sobra preta exagerada".
     - Gerador: `scripts/marca/realce-capa-pwa.html`.
  3. **Logo** (`drawable-nodpi/logo.png` do Player, `logo-3d.png`, `logo-3d-white.png`, `docs/marca/logo-sobre-midia-{4x,8x}.png`, tela da ROM): nome em degradê + botão magenta/azul 3D.
     - Gerador: `scripts/marca/realce-logo.html`.
     - Nome refeito nas fontes medidas (SOBRE = Catamaran ExtraBold: o "R" coincide 90%, contra 73% da Montserrat; MIDIA = Anton), com as cores da original sem a franja escura.
     - O 3D do nome voltou: extrusão roxa (#3C267A) embaixo/à direita e friso claro lavanda na borda, medidos na original. A versão de nome branco é lisa, como a original.
     - Botão: contorno liso que coincide 98% com o da original. O lado esquerdo foi para x=200,9, então a lateral 3D roxa da original cabe inteira (antes era cortada e o botão parecia "achatado").
     - Cores do botão: todas da original (degradê, chanfro e lateral), com nitidez moderada (0,35).
     - "Sm" com o traço grosso da original (corte 0,24–0,46) e o sombreado dele.
     - Comparação: `docs/marca/f216_logo_antes_depois.png`.
- **Lista de reprodução (painel, `CartaoDaVitrine.tsx`):**
  - Linhas finas (número, miniatura, nome, tipo · duração, lixeira) numa caixa com rolagem própria.
  - O título "Lista de reprodução (N) · Gerenciar" abre um cartão com: Adicionar mídias, Upload (vai direto para a lista dessa tela), Limpar lista (com confirmação), arrastar/setas, duração das fotos, ativo, tela e lixeira.
- **Prova:**
  - Testes: identidade visual e launcher 24/24; JVM sem falhas; `contrato-player.mjs` íntegro.
  - Emulador TVBox_API25 com 5.8.19: abertura com a logo nítida; a launcher mostra no cartão do Player o ícone original (botão joia) e no topo a logo nítida.
  - Tablet 800 px: lista fina e o cartão "Gerenciar" (`docs/engineering/f216_lista_fina_tablet.jpg`, `f216_gerenciar_lista_tablet.jpg`).
- **Entrega:**
  - Player 5.8.19 (589) no canal TESTE: https://pub-560b3bffe687403695c61035c8c8f7a7.r2.dev/releases/sobremidia-player-v589.apk, sha256 `73a1ff000bf21f5cbf0526f0d1ef7f2301fa529fe1db1e9e8d56370cab32e1fe` (a 5.8.18 foi um build intermediário, substituída).
  - ROM: `Downloads/ROM TV BOX/ROM Sobre Midia RK3228A v1.12/update.img` (v1.11 substituída), SHA-256 `28af6c83b49d18ca2bae97027915c8e1f88769a125b59adbf5b981a9a00ffe53`. Tela de inicialização com a logo nova; conferir-rom OK (só system e logo mudaram).
- **2ª entrega (botão joia nítido e nome sem a sobra preta na capa):** Player 5.8.21 (591) de TESTE e ROM v1.13 (a 5.8.20 saiu com o contorno grosso e foi substituída).
  - Player 5.8.21 (591) no canal TESTE: https://pub-560b3bffe687403695c61035c8c8f7a7.r2.dev/releases/sobremidia-player-v591.apk, sha256 `e39c1cff77a9ab566cb45cc236ed63230f18b5d54faccf98b750e8b664e1f088`. Contrato do 5.7.10 íntegro; instalado no TVBox_API25.
  - ROM: `Downloads/ROM TV BOX/ROM Sobre Midia RK3228A v1.13/update.img` (v1.12 substituída), SHA-256 `e7101e02a2cc2a0f274f201735d5f972251f1a01bb60bb116343dce4065f4646`; conferir-rom OK.

### F-217 — Pasta "Logos Sobre Mídia" na galeria (owner/ADM) com as 9 logos em alta definição + ícone e capa nítidos por super-resolução — DONE / Player 5.8.22 (TESTE) / ROM v1.14

- **Pedido do dono (24/10/2026):**
  - Uma pasta na galeria de mídias, ao lado de Áudios, com as 9 logos recriadas, iguais às 9 originais e em alta definição, com download.
  - A pasta é exclusiva do owner e do ADM.
  - O botão joia continuava borrado ao ser visto grande; ele deve ficar nítido como os ícones de apps da Google Play.
- **Por que borrava:** a maior arte do botão joia que existe tem 432 px (a camada da frente do ícone) e a do PWA é uma ampliação borrada de uma arte de ~256 px. Filtros de nitidez comuns não criam detalhe; a reconstrução por filtros (contorno vetorial + Sm refeito) deixava manchas em volta do "Sm".
- **Correção (super-resolução):**
  - ESRGAN "thick" 4x (UpscalerJS + TensorFlow.js, no próprio navegador, WebAssembly, sem enviar a imagem a ninguém): `scripts/marca/ampliar-ia.html`, em pedaços de 48 px com 8 px de margem.
    - Ampliados: arte do ícone 432 → 1728 px; ícone quadrado e redondo 192 → 768 px; arte do PWA 256 → 1024 px.
    - A transparência dos ícones é ampliada à parte e recortada lisa. Os cantos são preenchidos antes de ampliar, para não surgir contorno escuro.
  - Ícones do app (mipmaps de todas as densidades) reduzidos dessas versões; `realce-icone.html`.
  - Capa/PWA e banner: fundo ampliado pela IA, a joia nítida da arte de 1728 px e o nome refeito (F-216); `realce-capa-pwa.html`.
  - Ícone 512 px no padrão Google Play: `docs/marca/icone-google-play-512.png`.
- **Pasta na galeria (`Medias.tsx` + `PastaLogosSobreMidia.tsx` + `src/lib/logosSobreMidia.ts`):**
  - Cartão "Logos Sobre Mídia" ao lado de Áudios, só para owner/ADM (`veLogosDaMarca`).
  - As 9 logos com os nomes das originais, em alta definição:
    - ícones 192/768/768/1728 px;
    - PWA 1024 px;
    - logo 3D e nome branco 2000 px;
    - logo 3064×1656.
  - Cada logo tem prévia (quadriculado escuro), nome, modelo, arquivo, tamanho e "Baixar"; há também "Baixar todas (ZIP)".
  - Os arquivos são estáticos em `public/marca/logos-sobre-midia/` (sem banco e sem função nova na Vercel), montados por `node scripts/marca/montar-pasta-logos.mjs` a partir de `docs/marca/alta-definicao/`.
- **Prova:**
  - `logosSobreMidia.test.tsx` 4/4 (arquivos e tamanhos, ZIP com os 9 iguais, 9 cartões com download, só owner/ADM); identidade visual 11/11.
  - Painel local em 800 px com a conta de teste: a pasta ao lado de Áudios, as 9 prévias carregadas (1728/1024/2000/3064 px) e os botões de download. Sessão de teste apagada.
  - Emulador TVBox_API25 com 5.8.22: a launcher mostra o ícone novo no cartão do Player. Contrato do 5.7.10 íntegro.
- **Entrega:**
  - Player 5.8.22 (592) no canal TESTE: https://pub-560b3bffe687403695c61035c8c8f7a7.r2.dev/releases/sobremidia-player-v592.apk, sha256 `c1b02f1709bde7769cb46f15e63889b13461a94461513a2687db88fe54984404`. O `publicar-player.mjs` caiu depois de criar a release (o `gh run watch` saiu com erro enquanto o workflow ainda rodava); o workflow terminou com sucesso, o hash no R2 foi conferido e o registro no canal TESTE foi feito com a mesma consulta do script.
  - ROM `Downloads/ROM TV BOX/ROM Sobre Midia RK3228A v1.14/update.img` (v1.13 substituída), SHA-256 `d43c9f99941a0e1f9aac389b5da967278beca302c5e45934d876df88a86b6d9e`; conferir-rom OK.

### F-218 — SOBRE MÍDIA STUDIO AI: catálogo de modelos, Studio de criação, ChatGPT (OpenAI GPT Image) cobrado por crédito, Canva e publicação — DONE
- **Pedido do dono (30/10/2026):** Studio com a tela da referência (catálogo por categoria/segmento), "Personalizar arte" abre o Studio de criação; dali o cliente usa o ChatGPT ou o Canva; salva e escolhe playlist ou tela. Cada criação com IA custa R$ 4,99 ao cliente. Funcionar em PC, tablet e celular.
- **Telas (`/studio`, layout próprio, `src/components/studioai/StudioAILayout.tsx`, `src/pages/studioai/*`):**
  - Início = catálogo igual à referência (banner com 3 TVs de modelos reais, 12 categorias, filtros, segmentos com contagem, grade "Personalizar arte"); 24 modelos próprios (`src/lib/studio/modelos.ts`, desenhados por `ArteModelo.tsx`).
  - Studio de criação (`/studio/editar/:modelo`, `/studio/projeto/:id`): textos, cores, fonte, foto do cliente e enquadramento; salvar projeto, baixar PNG 1920×1080/1080×1920, "Editar com ChatGPT", "Abrir no Canva" (baixa a arte e abre o Canva: integração direta depende do dono criar a integração).
  - Criar com IA (`/studio/ia`): conversa com histórico, referências, novas versões, 15 logos 3D prontas, fundo transparente VERIFICADO no servidor (canal alfa decodificado, não o "quadriculado").
  - Meus Projetos, Configurações (créditos, compra por PIX, extrato; owner/ADM: saldos, cortesia por cliente com motivo, preço, modelo e teto mensal de gasto).
  - Salvar e publicar: anunciante → Minhas Mídias (análise de conteúdo) + regra oficial da playlist (`adicionar_midia_playlist`, PIX se cobrada); equipe → Mídias + item no fim da playlist ou da playlist da tela.
  - Entradas: "Studio AI" no menu do portal (grupo Minhas Mídias), "Criar mídia" do portal leva ao /studio, "Studio IA" no painel (owner/ADM).
  - Responsivo: categorias em faixa deslizante no celular, filtros em 2 colunas, segmentos recolhidos até 1024 px, editor com prévia → ações → campos no celular/tablet, campo da IA fixo no rodapé; sem rolagem lateral em 375/768/1440 px.
- **Servidor:** Edge Function `studio-ai` (JWT conferido por `auth.getUser`, acesso por `studio_ai_escopo`, chave só no segredo `OPENAI_API_KEY`), `_shared/studio/openai.ts` (Image API `generations`/`edits`, preços oficiais, custo real pelo `usage`, alfa), `_shared/studio/r2.ts` (SigV4). Cron `studio-ai-varrer` (5 min): geração interrompida vira falha e devolve o crédito.
- **Banco (`20261351_studio_ai.sql`, aditivo):** config por empresa (R$ 4,99, `gpt-image-2`, teto US$ 50/mês), carteiras (saldo ≥ 0), compras (cobrança PIX AVULSA em `contas_receber`, igual à mídia paga da playlist), extrato IMUTÁVEL (gatilho), conversas, gerações, imagens e projetos; RLS própria (anunciante: o seu cliente; owner/ADM: a empresa; FINANCEIRO/GESTOR: nada).
- **Prova:** banco real em transação desfeita 30/30 (compra, PIX pago credita 1 vez, extrato imutável, reserva/consumo/estorno idempotentes, saldo nunca negativo, isolamento entre clientes e empresas, FINANCEIRO sem acesso) e de novo após aplicar; unitários `studioAI.test.ts` 12/12; função no ar (varrer 200, gerar sem login 401); ponta a ponta no navegador com a conta de teste: conversa criada, geração processada no servidor e recusada pela OpenAI por SALDO ZERO da organização (mensagem clara, sem cobrança). Telas conferidas em 375, 768, 1440 e 1536 px.
- **Pendente do dono:** colocar saldo na conta da OpenAI (Billing pré-pago = teto de gasto); a API de vídeo da OpenAI (Sora 2) foi desligada em 24/09/2026; integração Canva Connect (criar no Canva Developers).

### F-219 — "Sobre Mídia Studio" no menu de todos; modelos novos só owner/ADM; todos pagam R$ 4,99 por criação com IA (menos owner/ADM) com liberação imediata — DONE
- **Pedido do dono:** o Studio não aparecia no menu lateral dos usuários; owner/ADM têm tudo e adicionam modelos; os demais só editam os existentes; todos criam com IA pagando R$ 4,99, pagamento dentro da SOBRE MÍDIA e liberação imediata.
- **OpenAI (central de ajuda oficial):** créditos pré-pagos em dólar, compra mínima US$ 5, recarga automática mínima US$ 5, validade de 1 ano, sem reembolso. Não é possível comprar R$ 4,99 por cliente: a SOBRE MÍDIA mantém UM saldo próprio na OpenAI (com recarga automática) e cobra o cliente por crédito interno; cada criação gasta ≈ US$ 0,05 (gpt-image-2 média) desse saldo.
- **Menus:** "Sobre Mídia Studio" logo abaixo do Início/Dashboard no portal (grupo Principal, todas as modalidades), no painel (todos os perfis) e no menu do CRM (representantes, financeiro, área corporativa).
- **Banco (`20261353_studio_ai_todos.sql`):** `studio_ai_escopo` libera o Studio a qualquer usuário da empresa; carteira por cliente OU por usuário (equipe sem cadastro de cliente); cobrança PIX com notes "Studio AI (user <uid>) …" e política própria + `so_o_proprio` recriada igual à viva + esse padrão (antes: `docs/engineering/evidence/F-219_studio_todos/so_o_proprio_antes.json`); `studio_ai_creditar_pagas()` (crédito automático); `studio_modelos` + `studio_modelo_salvar/arquivar` (só owner/ADM).
- **Função `studio-ai`:** cobra todos menos owner/ADM; varredura a cada 1 min credita PIX pagos e devolve créditos de gerações interrompidas.
- **Telas:** "Pagar R$ 4,99 e criar" (PIX dentro da plataforma, conferido sozinho a cada 5 s; confirmado o pagamento, a criação começa sozinha); Configurações com o mesmo pagamento; editor com "Adicionar ao catálogo" só para owner/ADM; catálogo mostra os modelos novos e "Arquivar modelo" para owner/ADM.
- **Prova:** banco real em transação desfeita 14/14 (gestor, representante, parceiro e anunciante compram e veem só a própria cobrança; admin não é cobrado; só admin cria/arquiva modelo; arquivado some para os demais; PIX pago credita 1 vez sozinho) e 30/30 do F-218 (caso do FINANCEIRO atualizado para a regra nova); nenhuma das 250 cobranças existentes tem o padrão novo (visibilidade antiga idêntica); unitários 15/15 + 249 de menus; navegador com owner de teste: item no painel e na área corporativa, modelo novo publicado, visto no catálogo e arquivado.

### F-220 — Agente SOBRE MÍDIA (Analista de Referências): o usuário envia a imagem, o agente escreve o prompt e a Cloudflare cria — DONE
- **Pedido do dono:** um agente PRÓPRIO, no banco e no sistema, sempre no ar, que analisa as imagens dos usuários e escreve o prompt "como o Claude escreve", sem depender de Claude, Antigravity, Gemini ou outra nuvem; a Cloudflare cria a imagem e devolve ao usuário.
- **Decisão:** NotebookLM não tem API de consulta e o dono pediu para não depender do Gemini → o agente roda no modelo de visão da própria conta Cloudflare (`@cf/meta/llama-4-scout-17b-16e-instruct`, pelo Worker `sobremidia-tabloide-ia`, ação `studio-modelo`) e a imagem sai no `@cf/leonardo/lucid-origin`.
- **Banco (`20261354_studio_agentes.sql`):** `studio_agentes` (instruções versionadas, uma ativa por agente, leitura só owner/ADM) + `studio_agente_salvar` (nova versão, a anterior fica guardada). Versão 1 = `INSTRUCOES_PADRAO` (`supabase/functions/_shared/studio/agente-referencia.ts`, também reserva se o banco não responder).
- **Método do agente:** formato/câmera → composição de cima para baixo com posições → textos EXATOS entre aspas + tipografia/material → objetos genéricos sem marca → luz e paleta → fundo/chão → acabamento; ignora marca d'água, ícones de site e logotipos; não inventa texto nem pessoas. Resposta em JSON validada (prompt 300–2000 caracteres, cada texto lido entre aspas no prompt; até 2 tentativas devolvendo os erros ao modelo). O formato real (vertical/horizontal/quadrado + px) vai junto, porque o modelo de visão confundia.
- **Função `studio-ai`:** ação `analisar_referencia` (grátis; só imagens do R2 da SOBRE MÍDIA, até 4 MB) e `gerar` com `motor: 'cloudflare'` (mesma cobrança de 1 crédito/R$ 4,99, owner/ADM sem cobrança; tamanho na proporção da referência, até 6 blocos de 512 px e 1536 px; 25 passos; crédito devolvido em falha; cota esgotada vira aviso claro).
- **Worker:** lucid-origin liberado só até 1536 px e 30 passos (teto de custo).
- **Telas:** Criar com IA ganhou "Agente SOBRE MÍDIA" (padrão) | "ChatGPT"; com imagem anexada, "Analisar imagem (grátis)" mostra o prompt (editável), os textos lidos e os alertas; "Gerar imagem" usa esse prompt. Configurações (owner/ADM): cartão do agente para editar as instruções (nova versão a cada salvamento). Celular sem rolagem lateral.
- **Prova:** navegador com owner de teste: referência Black Friday 1024×1280 → agente leu "BLACK", "FRIDAY", "10%", "60%" e escreveu prompt de 1042 caracteres → Cloudflare criou 1024×1280 com a mesma composição (`docs/engineering/evidence/F-220_agente_referencias/resultado-agente-1024x1280.jpg`); unitários 21/21 do Studio. Limite: cota grátis de 10 mil neurons/dia (≈ 2 imagens/dia com a análise, dividida com o Cartaz Digital); acima disso exige Workers Paid (≈ US$ 0,045 por imagem). O resultado é no mesmo estilo e composição, não cópia idêntica.

### F-221 — Studio em PASTAS (capa + 5 variações por segmento), Black Friday, todo modelo em 16:9 e 9:16 e editor de CAMADAS (como Canva/Photoshop) — EM ANDAMENTO (fotos das variações)
- **Pedido do dono:** cada card do catálogo vira uma pasta com 5 modelos a mais do mesmo segmento (mesma composição, estilo e fontes; produto, promoção e foto diferentes para nunca repetir); todo modelo em 9:16 e 16:9 sem perder qualidade; pasta Black Friday (composição da referência) + 5 Black Friday de outros segmentos; TUDO editável: arrastar, girar, redimensionar, trocar cor, fonte e tamanho de cada elemento.
- **Documento de camadas** (`src/lib/studio/documento.ts`): cada modelo vira camadas livres (foto, formas, textos, selo, lista com ícones) em 1920×1080 e 1080×1920; a foto ocupa área QUADRADA 1080×1080 nos dois formatos (a foto 1024 px não perde qualidade). Layout novo `neon` (Black Friday: título cromado, moldura de neon, cubos de desconto, barras de neon).
- **Desenho único** (`src/lib/studio/desenhar.ts`, canvas 2D): prévia, miniatura do catálogo e PNG final saem do mesmo código (degradê, contorno, sombra/brilho neon, inclinação, cantos, filtros de foto). 15 fontes (`src/lib/studio/fontes.ts`).
- **Editor** (`src/pages/studioai/EditorPage.tsx`, `src/components/studio/editor/`): selecionar, arrastar, 8 alças, girar (Shift 15°), guias de centro/bordas, adicionar título/texto/botão/retângulo/círculo/linha/neon/selo/lista/imagem, propriedades por tipo (fonte, peso, tamanho, cor, última linha em outra cor, degradê, contorno, pílula, espaçamento; forma, borda, inclinação; foto: trocar, zoom, enquadrar, brilho, contraste, saturação, desfoque, espelhar), camadas (ordem, ocultar, travar, duplicar, apagar), desfazer/refazer, teclado, os dois formatos no mesmo projeto. Fundo e esfumados nascem travados (clique entre textos não pega o fundo).
- **Pastas** (`src/lib/studio/pastas.ts`, `/studio/pasta/:id`): 25 pastas × (capa + 5) = 150 modelos. Fotos das variações geradas pela IA da Cloudflare da SOBRE MÍDIA (`scripts/studio/gerar-fotos-pastas.mjs`, FLUX schnell, sem pessoas reais nem marcas, para sozinho na cota diária e continua no dia seguinte); variação sem foto pronta fica oculta (`fotos-prontas.ts`). Owner/ADM grava modelo novo numa pasta existente ou numa pasta nova (os dois formatos).
- **Prova:** navegador com owner de teste (catálogo 24 pastas, editor 16:9 e 9:16, arrastar/selecionar, troca de fonte e texto no celular sem rolagem lateral, PNG 1920×1080 e 1080×1920); unitários 10/10 novos + 110 do Studio/catálogo.
- **31/10/2026 (continuação F-221):** 63 fotos REAIS do Pexels (sem pessoas, conferidas uma a uma; 19 recusadas por marca, texto ou pessoa; créditos em `public/studio/fotos/creditos-pexels.json`) publicadas; faltam 63 (com pessoas, Black Friday, eletrônicos) pela IA da Cloudflare. Cota da Cloudflare: cada FLUX schnell custou ≈ 326 neurons (≈ 30 fotos/dia grátis) e o bloqueio NÃO caiu às 00:00 UTC (02:36 UTC ainda 429 sem uso no dia). Tarefa `studio-fotos.yml` (a cada 3 h, via Worker) pronta; depende dos segredos `TABLOIDE_IA_URL`/`TABLOIDE_IA_SEGREDO` no GitHub (gravação bloqueada pela trava de permissão; o dono grava). Logos: ZIP de 10 MB saiu do site (montado no navegador), ícone recomprimido sem perda; a logo de alta resolução (2,2 MB sem perda) é a única exceção documentada do teto de 2 MB.
- **Pesquisa de APIs grátis (31/10/2026):** Gemini API: geração de imagem (Nano Banana/Imagen) SEM camada grátis; Gemini 2.5 Flash/Flash-Lite (texto+visão) grátis. OpenRouter: nenhum modelo de imagem ":free". Pollinations: exige chave/pollen pago (API clássica anônima sobrecarregada, 503). Hugging Face: crédito mensal grátis removido em 15/10/2026. Vídeo: nenhuma API grátis confiável (Sora desligada). Única grátis de verdade para imagem: Cloudflare (10 mil neurons/dia); Workers Paid = US$ 5/mês + US$ 0,011 por mil neurons.

### F-222 — Reservas GRÁTIS do Agente SOBRE MÍDIA (Groq, Google AI Studio, OpenRouter) — DONE (aguarda as chaves)
- **Pedido do dono:** usar Google AI Studio e OpenRouter com chaves grátis (vídeo "API de IA GRÁTIS: Pare de Pagar!", canal Maestros da IA: Google AI Studio, OpenRouter e Groq).
- **O que esses serviços dão de graça:** modelos de TEXTO e VISÃO (ler imagem, escrever prompt), não geração de imagem. Então viram reservas da ANÁLISE do agente: quando a cota da Cloudflare acaba, `visaoDoAgente` tenta Groq (mesmo modelo, Llama 4 Scout; ≈ 1.000/dia grátis), depois Google AI Studio (Gemini 2.5 Flash-Lite), depois OpenRouter (modelo ":free"), todos no formato da OpenAI. Cada um só entra se a chave estiver nos segredos da função (`GROQ_API_KEY`, `GEMINI_API_KEY`, `OPENROUTER_API_KEY`; modelos trocáveis por `*_MODELO`). O cartão da análise mostra "reserva grátis: <serviço>". A criação da imagem continua na Cloudflare.

### F-223 — "Trabalhar com IA": agente da SOBRE MÍDIA com IA grátis (Groq, Google AI Studio, OpenRouter) — DONE
- **Pedido do dono:** campo "Trabalhar com IA" onde se pede relatório de telas (no ar/fora do ar), criação de cobrança (valor, empresa, vencimento) e análise de mercado/oportunidades, com agentes de API grátis.
- **Como funciona:** função `agente-ia` (Supabase) com modelos GRÁTIS em reserva automática — Groq `openai/gpt-oss-120b` → Google AI Studio `gemini-flash-lite-latest` → OpenRouter `nvidia/nemotron-3-ultra-550b-a55b:free` (trocáveis por `*_MODELO_AGENTE`). Ferramentas (`_shared/agente/ferramentas.ts`): relatorio_telas (regra da página Telas: aparelho pareado + sinal < 3 min), resumo_financeiro, listar_cobrancas, buscar_cliente, oportunidades (segmentos, cidades, quem parou de pagar, maiores devedores, telas paradas), propor_cobranca.
- **Segurança:** toda consulta roda com o LOGIN de quem pergunta (regras de visibilidade do banco). Cobrança: o agente só PROPÕE (`agente_ia_acoes`, migração `20261355_agente_ia.sql`); a criação acontece no "Confirmar", com o login da pessoa, em `contas_receber` (PENDENTE, PIX/boleto, avulsa) + `financeiro_auditoria`; só OWNER/ADMIN/FINANCEIRO (`agente_ia_escopo`); confirmação dupla bloqueada; proposta expira em 30 min; 60 perguntas/hora por pessoa; cada pergunta registrada (`agente_ia_registros`).
- **Chaves:** GROQ_API_KEY, GEMINI_API_KEY, OPENROUTER_API_KEY nos segredos das funções (e no cofre local); as mesmas chaves ligam as reservas do Agente de imagens (F-222: Groq `qwen/qwen3.8-27b`, Gemini Flash-Lite, OpenRouter `nvidia/nemotron-3.5-super-vl:free`).
- **Achados (31/10/2026):** Groq tirou Llama 3.3/4 Scout (restam gpt-oss, Qwen 3.8, Whisper grátis); Gemini 2.5 Flash indisponível para contas novas; geração de imagem do Gemini recusada por cota mesmo com chave nova (sem imagem grátis).
- **Prova:** relatório real das 3 telas da empresa de teste via Groq; cobrança: agente perguntou qual dos 3 "Calçados Real", propôs, "Confirmar" criou COB-2026-004456 (R$ 12,50, 20/11/2026, PIX, avulsa, auditoria) e o 2º confirmar foi recusado — cobrança de teste cancelada em seguida; análise de oportunidades com dados reais na tela; celular sem rolagem lateral; unitários 6/6. Tela `/dashboard/ia`, item no menu do painel e da área corporativa.

### F-224 — Studio no tablet/celular: editor com botões ao redor da arte, cores guardadas, início compacto com vitrines girando e mapas que deixam rolar — DONE
- **Pedido do dono (fotos do tablet):** botões de edição poucos e mal distribuídos; ao descer a tela o dedo arrastava a arte; faltava lixeira; no 9:16 a arte grande demais (botões deveriam ficar ao lado); ajustes da foto soltos (queria um botão que abre um cartão com %); botões pequenos; campo para renomear; "as cores das letras não ficam salvas"; início do Studio desorganizado no tablet (banner largo, TVs longe do texto, vantagens uma embaixo da outra, categorias gigantes, filtros quebrando); 3 TVs passando 10 mídias em loop como o Player; 2 carrosséis (16:9 para a esquerda, 9:16 para a direita, sem clique, o dedo acelera/inverte, sempre girando devagar); visual iluminado como as referências; mapa (Telas e início) que não deixava rolar a página com o dedo.
- **Editor (`EditorPage`, `editor/Palco.tsx`, `editor/Paineis.tsx`):** topo com Voltar, **Nome da mídia** (campo com lápis), desfazer/refazer/voltar ao original, 16:9|9:16 e Publicar/Salvar/PNG sempre à vista. Palco com margens dos lados (o dedo rola a página por elas); no 9:16 a arte fica menor e as ferramentas vão para a DIREITA. Ferramentas viraram botões grandes (56 px) por tipo de elemento — Texto/Cor/Formatar/Efeitos/Posição/Camadas, foto: Ajustes (brilho, contraste, saturação, desfoque com %) e Enquadrar (zoom %, enquadrar ↔ ↕, cantos) — cada um abre um cartão; ações diretas: Trocar foto, Espelhar, Duplicar, Travar e **Excluir** (lixeira também junto da seleção, com duplicar). Seletor de cor próprio: amostra + código + **últimas cores usadas (guardadas no aparelho)** + cores da arte + paleta. Tamanho com −/+.
- **Toque:** o dedo só ARRASTA o elemento já escolhido (`touch-action: none` só nele); tocar em outro apenas escolhe e deixa a página rolar (`pan-y`). Alças maiores (28 px de toque).
- **"Cor não fica salva" — causas reais corrigidas:** (1) cada formato tinha a sua cópia: mudar a cor no 16:9 e abrir o 9:16 mostrava a cor original → agora texto, cor, fonte, foto, ajustes e animação andam juntos nos dois formatos (`lib/studio/sincronizar.ts`, camada irmã = mesmo tipo+nome+ordem; posição/tamanho continuam de cada formato) e o formato que nasce depois herda o que já foi editado; (2) "Salvar e publicar" não salvava o projeto → agora salva antes de publicar.
- **Lista cortada no 9:16:** lista em linha que não cabe na coluna vira um item embaixo do outro (`larguraDosItens`).
- **Início do Studio (`CatalogoPage`, `components/studio/Vitrines.tsx`, `studio-efeitos.css`):** banner compacto (texto e TVs lado a lado, vantagens 2×2), borda de luz girando, bolhas de luz, botão com reflexo; cada TV troca 10 artes reais em loop (`TvEmLoop`); categorias em pílulas que se arrumam sozinhas (uma fileira que desliza no celular); filtros em grade automática sem quebrar texto; 2 carrosséis infinitos (`Carrossel`, motor testável em `lib/studio/carrossel.ts`). Miniaturas desenhadas UMA vez como JPEG em fila (`lib/studio/miniaturas.ts`) — nada de centenas de canvases no tablet. Cartões das pastas iluminados.
- **Mapas (`rede/MapaDaRede.tsx`, `dashboard/PainelCompleto.tsx`):** `touch-action: pan-y` — um dedo na vertical rola a página; de lado ou com dois dedos (agora também arrasta) mexe no mapa; dica no toque.
- **Prova:** tablet 800×1280 e celular 375×812 no navegador com a conta de teste: botões, cartão de cor (cor rosa aplicada e presente no 9:16), 9:16 com ferramentas à direita, início com TVs/carrosséis/pílulas/filtros; unitários `studioEditor224.test.ts` 13/13; suíte completa 2426/2426 antes da parte F-225.

### F-225 — Animações simples (como no Canva), vídeo da arte e galeria em pastas por segmento — DONE
- **Pedido do dono:** ver se dá para criar no Studio os efeitos simples de movimento do Canva; o modelo é imagem, mas ao editar a pessoa cria um vídeo, salva e ele vai para a galeria dela; ao publicar em tela/playlist o vídeo também é salvo; a galeria tem cartões Imagens e Vídeos e, dentro, pastas iguais às do Studio (com troca de capa), separadas por pessoa.
- **Viável e feito sem servidor e sem custo:** cada elemento ganhou `animacao` (`lib/studio/animacao.ts`): Surgir, Subir, Descer, Entrar da esquerda/direita, Zoom, Girar, Máquina de escrever (texto), Pulsar, Balançar, Piscar, Panorâmica lenta (foto — aproxima DENTRO da moldura). "Animar tudo" monta uma sequência pronta. O mesmo desenho do PNG pinta cada quadro (`desenharDocumento(..., tempo)`), o editor mostra "Ver a animação" e **"Criar vídeo"** grava no navegador (`lib/studio/video.ts`, canvas + MediaRecorder, 30 fps, 8 Mbit/s): **MP4 H.264** quando o navegador sabe (Chrome atual), senão WebM — o Player já toca .webm e a compressão do site (process-media) converte. Duração 3–30 s (anunciante até 20 s, regra das mídias dele).
- **Depois do vídeo:** Salvar na galeria, Publicar (mesma janela de publicar, com a duração do vídeo na playlist; anunciante passa pela análise com 3 quadros) ou Baixar.
- **Galeria em pastas:** migração `20261356_galeria_pastas.sql` (APLICADA) — `galeria_pastas` (nome, segmento, capa escolhida) e `galeria_midias` (mídia → pasta), RLS "só a própria pessoa"; nada muda em `media`/`cliente_assets` nem no que o Player recebe. Toda arte/vídeo salvo ou publicado pelo Studio entra na pasta do modelo (`guardarNaPasta`). Minhas Mídias da equipe (Imagens/Vídeos) e do anunciante (novos cartões Imagens/Vídeos/Outros) mostram as pastas (`components/media/GaleriaEmPastas.tsx`) com "Trocar capa" (mídia da pasta ou foto enviada); o que não veio do Studio fica em "Outras mídias".
- **Prova:** no navegador com a conta de teste: "Animar tudo" → "Criar vídeo" gerou MP4 1920×1080 de 8,17 s (2,7 MB); quadros 0,4/1,0/1,6/5 s conferidos (título subindo, lista entrando, foto aproximando); "Salvar na galeria" gravou `media` (video/mp4, 8000 ms, capa) + `galeria_midias` na pasta "Academia – Fitness"; Minhas Mídias → Vídeos mostrou a pasta com a capa. Unitários `studioVideoGaleria225.test.ts`.

### F-226 — Página do Studio travando no tablet: miniaturas PRONTAS e efeitos leves — DONE
- **Relato do dono (tablet):** a página do Studio travava, as TVs e os carrosséis ficavam vazios e a rolagem pesada.
- **Causa:** o F-224 desenhava TODAS as miniaturas no próprio aparelho: para cada um dos 87 modelos em 16:9 e 9:16 (carrosséis), mais 30 nas TVs e 24 cartões de pasta (canvases vivos), o tablet baixava a foto de 1024 px (~11 MB no total), montava a arte em 1920 px e convertia em JPEG, tudo na linha principal e em fila — por isso as vitrines demoravam e a tela engasgava. Somavam-se efeitos caros: bolhas com `filter: blur(70px)` animadas, borda girando (`@property` + conic-gradient), máscara no carrossel, sombras grandes em cada item e carrosséis animando fora da tela.
- **Correção:** `scripts/studio/gerar-miniaturas.mjs` desenha cada modelo UMA vez (mesmo código do site, num Chrome automático) e grava `public/studio/miniaturas/<id>-h.webp` (560×315) e `-v.webp` (315×560), ~24 KB cada (174 arquivos, 4,1 MB), com manifesto `src/lib/studio/miniaturas-prontas.ts` (impressão do arquivo no endereço = cache certo). O site só baixa essas imagens (`urlPronta`, `MiniaturaDoModelo` no catálogo, pastas, TVs e carrosséis); o aparelho só desenha modelos novos do owner/ADM, em fila e quando está livre (`requestIdleCallback`). TV carrega só a arte atual, a anterior e a próxima; carrossel para fora da tela/app em segundo plano (IntersectionObserver + visibilitychange), imagens `lazy`; luzes viraram gradientes parados (mesmo visual, sem desfoque animado), pontas do carrossel por gradiente parado. O robô `studio-fotos` regenera as miniaturas quando chegam fotos novas.
- **Prova (800×1280):** /studio com 0 canvases, 0 fotos grandes baixadas, 24 miniaturas (449 KB) na primeira tela, todas carregadas; pastas abaixo carregadas na hora; unitários `studioMiniaturas226.test.ts` (todo modelo do catálogo tem miniatura leve; nada de blur/máscara/borda girando).

### F-227 — Editor de VÍDEO do SOBRE MÍDIA Studio (estilo CapCut/KineMaster) — DONE (1ª versão)
- **Pedido do dono:** um Studio de edição completo, com as possibilidades dos apps de criação/manipulação de imagem e vídeo (CapCut, KineMaster): editar e cortar vídeo, adicionar elementos, efeitos, e a área de imagem que vira vídeo.
- **Onde:** `/studio/video` (menu do Studio "Editor de vídeo", atalho no início, botão "Levar para o editor de vídeo" no editor de imagens, projetos de vídeo em Meus Projetos → `/studio/video/:id`).
- **O que faz (tudo no navegador, sem servidor e sem custo):**
  - Mídia: vídeos e fotos do aparelho (vários de uma vez, até 300 MB; já tocam pelo arquivo local enquanto vão para o R2), da galeria (Minhas Mídias da equipe ou do anunciante) e ARTES do Studio (com as animações delas).
  - Linha do tempo (`components/studio/video/LinhaDoTempo.tsx`): régua, faixa de vídeo com miniaturas, faixa de textos/elementos (empilha quando se cruzam), faixa de áudio, cursor, zoom; pontas amarelas para cortar; arrastar textos/música no tempo; o dedo rola a linha do tempo de lado.
  - Clipe (`PaineisDoVideo.tsx`): cortar início/fim, **Dividir no cursor**, **Congelar quadro**, mover antes/depois, velocidade 0,25x–4x, volume 0–200% com entrada/saída suaves e mudo, **12 filtros**, ajustes (brilho, contraste, saturação, matiz, desfoque, vinheta), encher/mostrar inteiro, **zoom lento (Ken Burns)**, enquadrar, girar 90°, espelhar, **11 transições** (corte, dissolver, escurecer, clarão, deslizar ←/→/↑, zoom, cortina, círculo, girar) com duração.
  - Por cima do vídeo: Texto, Legenda, Preço, formas, selo, lista, 20 figurinhas, logo/imagem — mesmos controles do editor de imagens (fonte, cor, contorno, sombra, animação de entrada…) + aparece/some no tempo; arrastar/girar/redimensionar na tela (Palco com `semPrevia`).
  - Música: corte do trecho, começa em, volume, entrada/saída suaves, repetir até o fim.
  - Exportar (`lib/studio/video/motor.ts`): toca do zero gravando o canvas em 1920×1080/1080×1920 a 30 fps + mistura do som (Web Audio) → **MP4 H.264 + AAC** (WebM/Opus se o navegador não souber MP4); depois Salvar na galeria (pasta "Vídeos do Studio"), Publicar em tela/playlist ou Baixar. Limite para as telas: anunciante 20 s, equipe 180 s.
  - Desfazer/refazer, Espaço toca/pausa, Delete exclui; salva o projeto em Meus Projetos (só depois de as mídias chegarem ao R2).
- **Achado:** foto/vídeo do R2 que a galeria já tinha mostrado SEM `crossOrigin` ficava no cache do navegador sem o cabeçalho de permissão e o canvas não conseguia usar (saía preto). Correção: a galeria do editor pede com `crossOrigin` e o motor tenta de novo com outro endereço (`?sm=cors`).
- **Ainda não dá no navegador (exigiria servidor de vídeo):** vídeo de trás para frente, recorte de fundo/chroma key em tempo real, legenda automática por voz e exportar mais rápido que o próprio tempo do vídeo.
- **Prova (800×1280 e 375×812, conta de teste):** vídeo + foto da galeria, texto, música (WAV de teste), filtro P&B, transição Cortina → exportado MP4 1920×1080 de 11,8 s com faixas avc1 + mp4a; quadros conferidos (texto sobre o vídeo, cortina no meio, foto P&B com zoom); Dividir (2→3 clipes) e Congelar (→4); celular sem rolagem lateral; unitários `studioEditorVideo227.test.ts`.

### F-228 — SOBRE MÍDIA CREATIVE CORE (MG-STUDIO-02 + MG-STUDIO-03) — CÓDIGO PRONTO; banco/função AGUARDANDO aprovação para aplicar
- **Pedido do dono:** o Creative Core como inteligência central do Studio, aproveitando agentes/orquestrador existentes, sem arquitetura paralela; banco só depois de apresentar o esquema e as migrações; publicar só no fim.
- **Achado:** não existe `sobre-midia-orchestrator` no projeto nem no histórico. O orquestrador real é `studio-orquestrador` + `_shared/studio` (agentes de 30/10, nunca publicados). `.agents/` é a governança do trabalho de programação, não a do produto.
- **Feito:**
  - DNA v2 e manual (`_shared/studio/core/dna.ts`); taxonomia de 10 segmentos extensível (`core/segmentos.ts`).
  - Core (`core/core.ts`): briefing com o que falta/não bate, segmento sem IA, direção local + refino opcional por IA grátis que só entra se passar nas regras, roteamento (composição / fotografia de produto / imagem IA / motion / vídeo IA, com bloqueio e alternativa), prompt próprio por provedor, QA do plano, roteiro 15/20 s, plano local sem IA.
  - Agentes existentes recebem DNA + segmento + modalidade (`contextoParaAgente`, `estiloDoPedido`).
  - Pipeline: etapa `core` primeiro, `core-local` se a IA cair; texto dos agentes nas IAs grátis (Groq → Gemini → OpenRouter), poupando a cota de imagens da Cloudflare (`provedores.ts`: `textoGratis`).
  - Orquestrador lê segmentos do banco (`studio_conhecimento`, fallback Git).
  - Plano → projeto do editor de vídeo com preço real (`src/lib/studio/video/doCore.ts`, botão na tela da produção).
- **Banco (ensaiado e desfeito, NÃO aplicado):**
  - `20261357_studio_conhecimento.sql`: memória versionada por escopo global/empresa/cliente/campanha; RLS; escrita só por OWNER/ADMIN pela função; global só pela semente do Git.
  - `20261349` revisada: sem `studio_uso` (a cota conta em `studio_producoes`/`studio_etapas`); `studio_escopo` = `studio_ai_escopo` (regra no ar); 0 produto permitido.
  - Semente: `scripts/studio/semear-conhecimento.mjs`.
- **Fotos (decisão 5):** as 62 novas auditadas uma a uma.
  - 4 retiradas e com instrução corrigida: `clinica-exames` ("-29%" inventado), `oficina-funilaria` (emblema), `assist-pelicula` e `oficina-oleo` (letras falsas); o robô regera.
  - Crianças com rosto realista: decisão do dono.
  - Miniaturas: 145 modelos.
  - Referência Buratino: imagem com erro 400 (pendente, descrita).
- **Provas:** `docs/studio/creative-core/EVIDENCIAS_MG02_MG03.md`:
  - Groq real refinou a direção dos testes B, C e D;
  - Cloudflare 429 → modo local;
  - 15/15 no Core, 111/111 nos testes do Studio;
  - ensaio de RLS com 5 logins (anunciantes A/B, financeiro, outra empresa, admin), tudo desfeito.

### F-229 — Mídias do Studio não chegavam às telas: cópias soltas na galeria, telas sem playlist fora da lista, formato errado — CORRIGIDO

- **Sintoma (dono, 31/10/2026):** artes criadas ou salvas no Studio apareciam nas pastas da galeria, mas não passavam no Player.
- **Provas no banco:**
  - o servidor e o Player funcionavam: a "Academia Tela 3" baixou (100%) e exibiu 18 vezes as 2 artes do Studio que estavam na playlist;
  - **cada arte foi gravada 2 vezes** (mesmo tamanho): a 1ª cópia ficou só na pasta, fora de qualquer playlist;
  - **9 de 19 telas sem playlist** não apareciam como destino (a lista só trazia telas com playlist);
  - o "Salvar" do editor só guardava o projeto (nada na galeria);
  - a arte ia no formato aberto (9:16 numa tela deitada);
  - a mídia do Studio ia sem `file_hash`.
- **Correção:**
  - `salvarNasMidias` grava o MD5 (`file_hash`, o mesmo que o Player confere) e devolve a MESMA mídia quando a arte é igual (sessão + banco). Fim das cópias.
  - `destinos` traz todas as telas (orientação, ligada/desligada, "entra na playlist que já passa").
  - `publicar` em tela:
    - põe na playlist que a tela já está passando (`screens.playlist_id`, a mesma que `get_player_playlist_for_screen` entrega);
    - tela sem playlist ganha uma na orientação dela (9x16/16x9) e fica ligada;
    - não repete o item;
    - avisa o Player como o "Salvar" das Playlists (`playlists.updated_at`).
  - `PublicarDialog` em cartões:
    1. salva na galeria ao abrir;
    2. escolhe várias telas, cada uma com a versão do seu formato (o editor gera 16:9 e 9:16; telas da mesma playlist recebem uma só);
    3. acompanha até a tela EXIBIR (`playback_logs`).
  - O "Salvar" do editor guarda o projeto e a imagem na galeria e abre os cartões.
- **Provas:**
  - `src/tests/unit/studioPublicarNaTela229.test.ts` (8);
  - no navegador, com a conta de teste: 2 telas de homologação → payload do Player com as 2 versões e o MD5;
  - salvar de novo → "já está na sua galeria", sem mídia nova.

### F-230 — Menu completo do painel dentro do Studio + capas que passam todas as mídias da pasta (8 s; vídeo animado) — FEITO

- **Pedido do dono (31/10/2026):**
  - o menu lateral do Studio traz o menu COMPLETO do painel, mantendo o cartão "Sua marca em todos os lugares";
  - as capas passam todas as mídias da pasta, como as 3 TVs do início;
  - **regra:** cada mídia passa 8 s; se a pasta tiver vídeo, a capa reproduz a mídia animada.
- **Menu:**
  - a lista mora num lugar só, `src/lib/menuDoPainel.ts`: `ITENS_DO_GESTOR`/`menuDoGestor`/`useMenuDoGestor` para a equipe, `gruposDoPortal`/`gruposPermitidos` para o anunciante/host;
  - o painel (`components/dashboard/Sidebar.tsx`), o portal (`CustomerPortalLayout.tsx`) e o Studio (`StudioAILayout.tsx`) leem dali: item novo aparece nos três, com as mesmas regras de perfil e modalidade;
  - o Studio mostra: as entradas do Studio, o cartão, o painel completo da pessoa (com o contador de Mensagens), "Conta" e "Sair".
- **Capas:** um componente só, `src/components/media/CapaQueGira.tsx` (`TEMPO_DE_CADA_MIDIA = 8000`).
  - Vídeo e arte animada vêm primeiro e tocam animados; depois as imagens.
  - Só a mídia da vez, a que está saindo e a próxima ficam na página.
  - Fora da tela, para. Se o aparelho não avisar se a capa está visível, gira assim mesmo depois de 1,5 s.
  - Usada nas 3 TVs do início (`TvEmLoop`, agora 8 s), nos cartões das pastas de modelos (todas as artes da pasta; modelo com animação gravada toca animado) e nas pastas da galeria (Minhas Mídias da equipe e do anunciante: vídeo toca como capa; a capa escolhida abre a fila).
- **Provas:**
  - `src/tests/unit/studioMenuECapas230.test.ts`;
  - 6 testes antigos de menu apontados para a fonte única, com as mesmas exigências;
  - no navegador (conta de teste): menu do Studio com 30 itens; cartão "Academia – Fitness" trocou de arte depois de 8 s; o vídeo das pastas da galeria está tocando (`paused=false`, `readyState=4`).

### F-231 — Encartes de mercado no Studio + fotos reais com marca/medida + leitor de código de barras — FEITO

- **Pedido do dono (31/10/2026):**
  - encartes de mercado com a estrutura das referências (QR Ofertas) dentro dos modelos do Studio, editáveis com as opções do Cartaz Digital;
  - consertar as fotos de produto (marca, litros e kg certos);
  - 3 possibilidades de leitor de código de barras;
  - agentes + segmentos + Cloudflare primeiro.
- **Encartes:**
  - `src/lib/tabloide/encartes.ts`: 12 modelos;
  - `EncartesDoStudio` no início do Studio;
  - `/studio/encarte/:id` → `TabloideEditor` com `encarte` (mesmo editor do Cartaz Digital, nada paralelo).
- **Motor do Cartaz Digital** (vale para o painel e o portal):
  - destaques até 3;
  - `faixaArte` (arte do modelo na faixa);
  - `logoAqui` (caixa "Sua logo aqui").
- **Arte própria:**
  - `scripts/studio/gerar-artes-encartes.mjs`: Creative Core planeja (`planejarComCore`) → Cloudflare cria (Lucid Origin 1536 × 512 / FLUX);
  - sem cota, sai a faixa nas cores do tema; o robô `studio-fotos.yml` tenta a cada 3 h;
  - Gemini (cota de imagem zero) e Pollinations (marca d'água) foram testados e descartados.
- **Fotos de produto** (`supabase/functions/produto-imagem/regras.ts`, publicada):
  - medida, marca e tipo do produto valem como regra (5 kg ≠ 1 kg; 1 L = 1000 ml; soja ≠ algodão);
  - ação `codigo`: Open Food Facts ×4 + Cosmos (sem franquia hoje).
- **Leitor de código de barras:**
  - `LeitorDeCodigo` (pistola USB/Bluetooth e câmera via `BarcodeDetector`);
  - código na lista vira produto (nunca preço);
  - nome e foto guardados no catálogo pela chave `codigo <EAN>` (sem migração).
- **Provas:**
  - `src/tests/unit/encartesProdutos231.test.tsx` (12);
  - função em produção: 4 códigos reais e 8 buscas por nome;
  - navegador: 12 encartes no Studio; "Promoção de Inverno" abriu com 14/15 fotos; o bipe de 7891000100103 trouxe "Leite Condensado Integral Moça Nestlé 395g" com foto, guardado no catálogo.
- **Documento:** `docs/studio/ENCARTES_E_FOTOS_DE_PRODUTO.md`.

### F-232 — Pasta "Encartes de Mercado" na grade do Studio + linha do tempo do editor de vídeo no estilo DaVinci Resolve — FEITO

- **Pedido do dono (31/10/2026):** "os modelos de encartes não foram adicionados no Studio".
  - Na verdade a publicação ainda não tinha terminado quando ele olhou, e os encartes eram uma seção acima dos filtros, fora da grade de pastas.
  - Pediu também a pasta de encartes e uma linha do tempo como a do DaVinci Resolve: adicionar e cortar clipes e áudio.
- **Pasta:** "Encartes de Mercado" é a 1ª pasta da grade.
  - A capa passa os 12 encartes, 8 s cada (regra F-230).
  - "Abrir pasta" → `/studio/pasta/encartes-de-mercado`, com os 12 encartes e "Editar encarte".
  - Aparece em Todos/Supermercados, na busca por encarte/mercado/oferta e no formato 9:16.
- **Linha do tempo** (`components/studio/video/LinhaDoTempo.tsx` + `lib/studio/video/edicao.ts`):
  - cabeçalho das faixas V1 (vídeo), T1 (títulos) e A1/A2… (áudio);
  - timecode 00:00:00:00 (30 qps);
  - ferramentas Seleção (A), Lâmina (B), Ímã (N), Dividir no cursor (Ctrl+B), "ver tudo" e zoom (botões e Ctrl+roda);
  - a lâmina corta clipe, texto ou áudio no ponto tocado, com linha vermelha de mira;
  - arrastar o clipe de vídeo muda a posição dele (sem buracos);
  - o ímã encaixa nas pontas e no cursor;
  - scrub na régua;
  - onda do som desenhada no áudio;
  - setas = 1 quadro, J/K/L, Home/End.
- **Provas:**
  - `src/tests/unit/studioLinhaDavinci232.test.ts` (9);
  - navegador: a pasta é a 1ª da grade e a capa gira; a lâmina dividiu um texto de 3 s em 1,5 s + 1,5 s.

### F-233 — Pasta "Encartes de Mercado" aberta: adicionar produtos, nomes, preços e fotos reais na própria pasta — FEITO

- **Pedido do dono (31/10/2026):** os encartes ficam DENTRO de uma pasta, igual às outras pastas de modelos. Ao abrir a pasta, aparecem as funções de adicionar produtos, nomes e preços e carregar as fotos.
- **Feito** (`src/components/studio/PastaDeEncartes.tsx`):
  - a pasta aberta tem o painel "Seus produtos": texto de um produto por linha, "Colocar nos encartes", leitor de código de barras (pistola/câmera) e a lista com foto, nome, "de" e "por" editáveis (os 3 primeiros em destaque);
  - as fotos reais chegam sozinhas (`completarImagens`: catálogo → código de barras → bases abertas, com marca e medida);
  - os 12 encartes à direita mostram os produtos da pessoa ao vivo;
  - "Editar encarte" leva os produtos ao editor completo (`sessionStorage`).
  - A seção solta de encartes saiu do início do Studio.
- **Prova** (navegador, conta de teste):
  - a pasta abriu com 15 produtos (14 com foto);
  - trocada a lista por 5 produtos, os 5 entraram com foto e apareceram nos encartes;
  - "Editar encarte" abriu o editor com os mesmos 5.

### F-234 — Versão em VÍDEO de cada modelo (subpastas Imagens/Vídeos) + PALCO DE OFERTAS de mercado (um produto de cada vez) — FEITO

- **Pedido do dono (31/10/2026):**
  - cada modelo de imagem ganha a versão em vídeo, feita com os comandos de animação que já existem, com todos os elementos se mexendo em coerência;
  - dentro de cada pasta, uma pasta de Vídeos e outra de Imagens;
  - um palco igual ao da Black Friday, mas de mercado, em que o vídeo passa um produto com nome e preço de cada vez.
- **Coreografia** (`lib/studio/animacao.ts`: `coreografia`; "Animar tudo" usa a mesma):
  - foto principal em panorâmica;
  - faixas largas varrem pelo lado delas;
  - textos entram um após o outro, na ordem de leitura, pelo lado em que estão (topo desce, embaixo sobe, esquerda/direita deslizam);
  - selo entra com zoom e fica pulsando (`depois`, novo); botão sobe e pulsa; fotos pequenas entram com zoom e ficam flutuando (`flutuar`, novo).
  - A imagem ganhou `ajuste: 'conter'` (produto inteiro).
- **Subpastas:** dentro de cada pasta de modelos há os cartões "Imagens" e "Vídeos" (`?tipo=videos`).
  - Os vídeos tocam a coreografia ao vivo.
  - "Personalizar vídeo" abre o editor com `video=1`, já animado (exporta MP4 pelo botão Vídeo).
- **Palco de Ofertas** (`lib/studio/palco.ts`, `components/studio/PalcoDeOfertas.tsx`, pasta `palco-de-ofertas` no catálogo):
  - fundo vermelho, título "SUPER OFERTAS", "SUA LOGO AQUI", pedestal dourado/vermelho, produto inteiro com zoom + flutuar, nome e selo de preço (de/por) pulsando;
  - um produto por vez, 4 s cada;
  - usa o painel "Seus produtos" (`ProdutosComFotos.tsx`, compartilhado com os encartes: fotos reais e código de barras);
  - "Criar vídeo do carrossel" abre o editor de vídeo com um clipe por produto e transição deslizando (música, tempo e MP4).
- **Provas:**
  - `src/tests/unit/studioVideosEPalco234.test.ts`: todos os modelos, nos 2 formatos, com movimento e sem dois textos entrando juntos;
  - navegador: subpastas 6 imagens / 6 vídeos animados; o palco toca; o carrossel de 15 produtos abriu no editor com 15 clipes (53 s).

### F-235/F-236 — Criador de Logos 3D + Encartes modernos nas estruturas das referências + regra de análise de referência — FEITO

- **Pedido do dono (31/10–01/11/2026):** uma estrutura no Studio para CRIAR logos 3D com a qualidade e o estilo das referências (mesmos relevos, mesmo design), encartes iguais às composições que ele mandou (16 imagens), o site do Magnific como referência permanente de encarte de mercado, e os agentes analisando tudo de cada imagem/vídeo.
- **Limite combinado:** cópia idêntica de arte de terceiros (logos 3D/PSDs do Freepik) não entra como modelo do Studio. Estrutura e estilo são recriados com arte própria; arte idêntica só a partir de arquivo enviado pelo dono.
- **Criador de Logos 3D** (`/studio/logos`, `src/lib/studio/logo3d.ts`, `src/pages/studioai/LogosPage.tsx`, menu "Logos 3D"):
  - 12 estilos (Aqui Tem Economia, Ofertas da Semana, Super Ofertas, Show de Ofertas, Mega Oferta, Alerta de Oferta, Hortifruti, Quinta da Carne, Semana do Frango, Dia de Economia, Explosão de Ofertas, Hora de Economizar);
  - volume em camadas, contorno, borda escura, chanfro, brilho só na face, sombra, inclinação, arco, pílula (DA/DE), balão/selo/faixa, moedas/estrelas/sirene/raios/brilhos;
  - PNG transparente recortado;
  - "Salvar e usar nos encartes" grava em `tabloide_selos` (LOGO_CABECALHO): a logo vale no cabeçalho dos encartes e no título do Palco.
- **Encartes modernos** (`ENCARTES_MODERNOS`, 12 na frente da pasta):
  - título em logo 3D (`estiloTitulo` → `logoDoTitulo`);
  - layouts novos em `grade.ts`: `lateral` (coluna de destaques à direita com painel) e `dividido` (duas metades);
  - fundos modernos em CSS (diagonal, raios, retícula), sem `url()`, conferido em `normalizarConfig`;
  - topo maior (21% em pé).
- **Regra de análise:**
  - `dna.v3` (`REFERENCIA_MERCADO`, `ANALISE_DE_REFERENCIA`) no sistema de todos os agentes;
  - Agente Analista de Referências v2 no banco, com a mesma regra e a referência do Magnific.
- **Provas:**
  - `studioLogos3d235.test.ts`, `encartesModernos236.test.ts`, `creativeCore.test.ts`;
  - navegador: logos com volume colorido; a logo salva "MEGA OFERTA" apareceu no topo dos 24 encartes; "Show de Ofertas" com grade 2 × 2 + coluna vermelha de 3 destaques.

### F-237 — Fundo OFICIAL do Palco de Ofertas (arte do dono "Alerta de Oferta") — FEITO

- **Pedido do dono (01/11/2026):** os modelos oficiais que ele criou entram como fundo oficial do "Palco de Ofertas – Mercado" no lugar do fundo desenhado. O produto do carrossel fica em cima do palco da arte, na proporção justa. No lugar do "YOUR LOGO" vai um botão "OFERTAS" ou "ALERTAS". Mais fundos virão.
- **Feito** (`src/lib/studio/palco.ts`: `FUNDOS_DO_PALCO`, `palcoOficial`):
  - imagens em `public/studio/palco/alerta-de-oferta-h.webp` (1920 × 1080) e `-v.webp` (1080 × 1920, sem a moldura branca do arquivo original);
  - cada fundo guarda, em frações da tela, o espaço do produto (pé no tampo do palco), a faixa da frente do palco (nome), o selo do preço e o botão;
  - o produto entra com `ajuste: 'conter'` + `focoY: 100`: inteiro, centrado no palco, encostado no tampo, no maior tamanho que cabe entre o título e o palco;
  - o botão cobre o "YOUR LOGO" desde o 1º quadro.
  - A tela do palco tem o seletor de fundos (o oficial é o padrão; o palco desenhado continua como opção) e o seletor do texto do botão.
- **Fundo novo do dono:** os 2 arquivos (`<id>-h.webp`, `<id>-v.webp`) + uma entrada em `FUNDOS_DO_PALCO` com as caixas medidas na arte.
- **Prova:** teste em `studioVideosEPalco234.test.ts`; navegador nos 2 formatos (Macarrão Renata e Extrato Elefante no palco, preço, nome na faixa, botão OFERTAS).

### F-238 — Palco oficial: nome do produto em branco por cima, produto menor e etiqueta de preço profissional — FEITO

- **Pedido do dono (01/11/2026):** o nome ficou no meio do palco. Ele quer o nome em cima, em branco e com texto profissional, o produto um pouco menor, e o preço num balão organizado, sem nada escrito em cima do valor.
- **Feito** (`palco.ts`: `nomeDoProduto`, `etiquetaDePreco`):
  - em pé: nome em branco centralizado logo abaixo do título e acima do produto; deitado: à esquerda, no espaço livre;
  - tamanho automático (até 3 linhas), com sombra para leitura;
  - produto menor, ainda com o pé no tampo;
  - etiqueta vermelha com borda amarela: "R$" pequeno, o valor grande e os centavos em cima, à direita; o "de" pequeno ao lado do R$ (nunca por cima do valor); a unidade embaixo dos centavos;
  - em pé, a etiqueta fica na frente do palco; deitado, à direita do título.
- **Prova:** teste confere que nenhum texto cruza o valor; imagens finais conferidas nos 2 formatos.

### F-239 — Palco: volta o BALÃO AMARELO na lateral, pulsando, realista e com o valor centralizado; fonte certa já na 1ª arte — FEITO

- **Pedido do dono (01/11/2026):** o balão amarelo antigo, na lateral e pulsando, estava melhor que a etiqueta da F-238. Ele só queria o texto e o valor organizados, com o valor centralizado, num balão amarelo "ultra realista".
- **Feito:**
  - `palco.ts`: o preço volta a ser um selo amarelo na lateral, que entra com zoom e pulsa. Em cima, "POR APENAS" ou "DE x POR"; no centro, R$ + valor + centavos; embaixo, a unidade.
  - Nome do produto (em branco, por cima) e produto menor ficam como na F-238.
  - `desenhar.ts`: novo selo `realista`, com volume (degradê radial puxando para o laranja, sem esverdear), aro branco com filete dourado, reflexo em cima e relevo no texto.
  - Os algarismos são centralizados pela medida real da fonte (`actualBoundingBox`). O grupo R$/valor/centavos fica no centro horizontal, e topo e unidade ficam equilibrados na vertical.
  - `etiquetaDePreco` foi exportada com cores (vermelha e amarela) para os encartes.
- **Bug antigo corrigido (`fontes.ts`):** `carregarFonteStudio` pedia a fonte antes de a folha do Google Fonts chegar. Por isso a 1ª arte depois de abrir a página saía com outra letra no lugar da Anton e da Poppins (também no PNG publicado). Agora espera a folha carregar (até 5 s) e só então pede a fonte.

### F-240 — Encarte OFICIAL "Mega Oferta" (vermelho e azul) na pasta Encartes de Mercado; balão do palco em tamanho normal e nome ao lado do produto; todo balão de preço organizado e centralizado — FEITO

- **Pedidos do dono (01/11/2026):**
  - Usar o fundo dele "Mega Oferta" (vermelho e azul) como encarte. Os produtos entram nos dois lados e o sistema organiza.
  - No "SUA LOGO AQUI" vai a logo ou foto do cliente. PNG sem fundo, logo redonda ou vetor ficam como a logo MEGA OFERTA.
  - O rodapé amarelo recebe telefone e endereço.
  - No palco: balão de tamanho normal, proporcional ao produto. Deitado, o nome fica ao lado do produto e o balão do outro lado.
  - Todos os balões de preço organizados e centralizados.
- **Feito:**
  - `src/lib/studio/encartesOficiais.ts`:
    - `ENCARTES_OFICIAIS` é a lista de fundos oficiais. Para pôr um fundo novo do dono, basta uma entrada nova ali e as imagens em `public/studio/encartes-oficiais/`.
    - Os produtos alternam entre o lado vermelho e o azul, até 8 por lado. Até 4 ficam um embaixo do outro; mais que isso, em 2 colunas.
    - Cada produto tem placa translúcida, foto inteira, nome em branco e etiqueta (amarela no vermelho, vermelha no azul).
    - Logo recortada fica solta, com sombra que segue o contorno. Logo com fundo vai num cartão branco com borda amarela.
    - Telefone numa pílula vermelha e endereço embaixo.
  - Fundo: versão ampliada para 1080×1920 e uma versão sem a caixa "SUA LOGO AQUI", preenchida pela interpolação das bordas em volta (sem marca de remendo). A versão sem a caixa é usada quando há logo.
  - Cartão do encarte na pasta (`EncarteOficial.tsx`):
    - prévia com "Seus produtos";
    - campo de logo: arquivo PNG/JPG/WEBP/SVG ou a Logo 3D do Studio; descobre se a logo é recortada pela borda transparente;
    - telefone e endereço;
    - botões "Editar e publicar" e "Criar vídeo".
  - O encarte também passa na capa da pasta.
  - Editor (`artePronta.ts` + `EditorPage`): abre uma arte pronta só no formato dela. Grava `somente`, a pasta e a volta no projeto; "voltar ao original" volta à arte pronta.
  - `desenhar.ts`: imagem 'conter' com sombra não desenha mais caixa preta atrás.
  - `textosDoSelo`: todo balão do Studio (clássico e realista) usa o mesmo arranjo centralizado pela medida real da fonte.
  - `selo3d.ts` (Cartaz Digital e encartes A4): o número fica no centro da placa pela medida real da fonte (antes era uma medida fixa e entortava com outras fontes).
  - Palco: balão 9:16 com d 0,24 (antes 0,32). No 16:9, o produto fica com 0,17 de largura e centrado, o nome alinhado à direita e colado ao produto, e o balão (d 0,2) do outro lado.
- **Prova:**
  - `studioEncarteOficial240.test.ts` (6) confere: lados, sem sobreposição, rodapé, logo e editor.
  - Palco: teste de tamanho do balão e de nome e balão ao lado do produto.
  - Conferido no navegador com a conta de teste: pasta, logo PNG (solta), logo JPG (cartão), telefone, endereço e editor abrindo o encarte.

### F-241 — Encarte oficial Mega Oferta também DEITADO (16:9), com o fundo do dono; editor recebe os dois formatos — FEITO

- **Pedido do dono (01/11/2026):** mandou a versão 16:9 do fundo Mega Oferta, "Banner Promocional Mega Oferta.png" em Downloads.
- **Feito:**
  - Fundo 1920×1080 e a versão sem a caixa "SUA LOGO AQUI" (`mega-oferta-bicolor-h*.webp`), feita com a mesma interpolação das bordas.
  - `EncarteOficial.formatos` guarda um layout por formato (fundo, colunas, logo, rodapé e `cartao`). No 16:9, a curva passa entre x 907 e 983 e o rodapé começa em 954.
  - Organização: o sistema escolhe quantas colunas usar (1 a 4) para cada cartão ficar perto do formato preferido do layout. Em pé, cartões deitados, com 1 coluna até 6 produtos; deitado, cartões em pé, até 4 por linha. A última linha incompleta fica centralizada.
  - Rodapé baixo (deitado): telefone e endereço lado a lado.
  - Cartão da pasta com "TV em pé / TV deitada".
  - `ArtePronta.docs` leva os dois formatos ao editor. `DadosV2.formatos` guarda quais formatos a arte tem (o outro nunca nasce do modelo-casca), e ao publicar cada TV recebe o seu.
- **Prova:**
  - `studioEncarteOficial240.test.ts` roda tudo nos 2 formatos: lados, formato dos cartões, rodapé lado a lado e editor.
  - Conferido no navegador: pasta com 15 produtos reais nos dois formatos, editor com 16:9 e 9:16 do encarte.

### F-242 — Palco: balão legível, tela de edição compacta e responsiva, 8 s por produto, produtos obrigatórios e foto lembrada; textos centralizados em todo botão e balão — FEITO

- **Pedido do dono (01/11/2026):** a cor do balão estava estranha e a sombra atrapalhava ler; "DE x POR" em vermelho e "POR APENAS" em verde, com R$ e valor em branco; nome do botão centralizado; edição direta no Palco (nome, preço, foto); escolher o lado do movimento e do carrossel; 8 s por produto; nome + marca + medida + preço obrigatórios, com exemplos e a pergunta "é promoção?"; lembrar a foto usada; grade de produtos fechada em um cartão; tudo responsivo.
- **Feito:**
  - Balão (`seloDoPreco`, usado nos dois palcos): amarelo #FFC400, "DE x POR" vermelho, "POR APENAS" verde, R$ e valor brancos com contorno vermelho, sem sombra borrada no texto.
  - `desenhar.ts`: todo texto agora centraliza cada linha pela altura real da maiúscula (`measureText('H')`), e não pela caixa da fonte. Vale para botões, pílulas e cartões de todos os modelos, e move alguns pixels os textos dos modelos existentes.
  - `SEGUNDOS_POR_PRODUTO = 8`. `OpcoesDoPalco.movimento`: entrada do produto, do nome e do balão e a troca do carrossel (a tela usa as mesmas opções do vídeo: esquerda, direita, cima, zoom, dissolver).
  - Tela do Palco reescrita: tela + fila de produtos; tocar num produto para o carrossel e abre a edição; tocar no nome, no preço ou na foto na própria tela abre o campo certo. Cartões compactos: Editar produto, Fundo e botão, Movimento. As escolhas ficam guardadas no navegador.
  - `PainelDeProdutos` (Palco e pasta de encartes): começa fechado num cartão; exemplos de escrita; `faltasDoProduto` exige preço, medida e marca (carnes, frutas e verduras sem marca; código de barras traz os dados); a lista só entra completa; "Promoção" por produto abre o "de".
  - `TrocarFoto.tsx`: a janela de foto saiu do `TabloideEditor` e é uma só no Cartaz Digital e no Studio. `trocarFoto` grava a escolha em `tabloide_catalogo` pelo nome e pelo código de barras (`ESCOLHA`/`UPLOAD`), e a foto volta sozinha quando o produto entra de novo.
- **Prova:** `studioPalcoEdicao242.test.ts` (12 testes); navegador com a conta de teste: edição, tocar no nome, promoção, largura sem transbordar em 375 e 800 px. A largura de notebook (1280) não foi medida, porque a janela de teste limitou a 1008 px.

### F-243 — Encarte oficial Semana do Frango (em pé e deitado) junto do Mega Oferta; produtos sem foto nas artes corrigido — FEITO

- **Pedido do dono (01/11/2026):** adicionar o fundo Semana do Frango nos Encartes de Mercado, junto do outro, com a mesma edição e a grade de produtos, e centralizar textos e valores.
- **Feito:**
  - `ENCARTES_OFICIAIS` ganhou `semana-do-frango` (9:16 e 16:9, `public/studio/encartes-oficiais/semana-do-frango-*.webp`). A versão sem "SUA LOGO AQUI" copia o fundo vizinho espelhado, para manter a textura de bolinhas, e preserva a moeda.
  - Grade em duas áreas: azul e cartão amarelo. `ColunaDoEncarte` ganhou `peso` e `max` (a área maior recebe mais: 5 a cada 3, até 10 + 6) e `corNome`/`corPlaca`/`bordaPlaca` (no cartão amarelo o nome é vermelho-escuro e a etiqueta vermelha; no azul o nome é branco e a etiqueta amarela). `dividirProdutos` aceita pesos; com pesos iguais continua alternando.
  - Até 5 colunas por área no deitado. Telefone e endereço ficam embaixo, à esquerda, porque este fundo não tem faixa de rodapé.
- **Bug corrigido (fotos):** R2 não manda `Vary: Origin`. Uma foto exibida antes como `<img>` comum fica guardada pelo navegador sem CORS, e o canvas falhava: o produto saía sem foto na prévia, com 5 fotos do catálogo em branco nesta conferência (status 200 e `Access-Control-Allow-Origin: *` no curl). `carregarImagem` agora tenta de novo por outro endereço (`?arte=1`), e as miniaturas do Palco e do cartão de produtos usam `crossOrigin`.
- **Prova:** `studioEncarteOficial240.test.ts` roda para os 2 encartes nos 2 formatos, mais os testes do frango; navegador: as 5 fotos carregam e os dois encartes aparecem na pasta.

### F-244 — Grade inteligente: o cliente escolhe quantos produtos mostrar (padrão 16, até 20) e toda fileira fica completa — FEITO

- **Pedido do dono (01/11/2026):** escolher quantos produtos mostrar nos encartes e no Palco; padrão 16, até 20; em 9:16, 4 na horizontal e 4 na vertical; nunca fileira incompleta nem produto sozinho; grade inteligente para todos os encartes, com produtos grandes quando são poucos e menores quando são muitos.
- **Feito:**
  - `src/lib/studio/gradeInteligente.ts`: `QUANTIDADES` (4, 6, 8, 10, 12, 16, 20), `quantidadeCompleta` (com 13 na lista, mostra 12), `planejarAreas` (cada área do fundo com grade exata, cartões no formato preferido e tamanhos parecidos entre áreas) e `dividirPorCotas`. Vale sozinha para todo fundo oficial novo. As quantidades são só as que formam grade completa; 18 ficou de fora porque daria cartões estreitos demais nos encartes de duas áreas.
  - Encartes oficiais: a grade preenche a área inteira (saiu `peso`/`max`/`MAX_POR_COLUNA`). Com 16 em pé, os dois encartes ficam 4 × 4.
  - Encartes A4: `arranjoDoEncarte` calcula a grade exata (comum, coluna lateral e tela dividida) e `encarteComQuantidade` abre o editor com a quantidade certa. Na grade comum, os destaques no topo saem, porque tornariam as fileiras desiguais. `paginaDividida` passou a aceitar mais de uma coluna por metade.
  - `CESTA_PADRAO`: a lista inicial agora tem 16 produtos (mais o Guaraná).
  - Painel "Seus produtos": seletor "Mostrar" sempre à vista, com aviso de quantos faltam. Guardado em `studio-quantidade-produtos`.
  - Palco: passa só os N primeiros produtos com preço.
- **Prova:** `studioGradeInteligente244.test.ts` (2 encartes oficiais, 2 formatos, 7 quantidades; todos os modelos A4 em todas as quantidades); navegador: 16 (4 × 4) e 4 produtos (grandes).

### F-245 — Catálogo de balões de preço (cada encarte com o seu) e contatos com ícones — FEITO

- **Pedido do dono (01/11/2026):** referência da Semana do Frango: balão de preço igual ao da imagem, gravar os estilos para cada encarte ter o seu, e telefone e endereço parecidos com a referência.
- **Feito:**
  - `palco.ts`: `ESTILOS_DE_BALAO` (`placa-vermelha`, `placa-amarela`, `oval-vermelho`); o balão redondo do palco é o `seloDoPreco`. Referência nova do dono = um estilo novo nessa lista. O oval (`baloesOvais`) tem aro branco, corpo vermelho com borda amarela, "de" em cima na promoção e R$ + valor + centavos centralizados.
  - Semana do Frango usa o oval nas duas áreas; Mega Oferta segue com as placas.
  - `camadasDoRodape`: ícone verde com o telefone e ícone de localização com o endereço, nos dois encartes; lado a lado em faixa baixa, empilhado em faixa alta; endereço em até 2 linhas.
- **Limite:** a referência chegou só na conversa, pequena (cerca de 277 px): cores e forma foram lidas dessa imagem, não de um arquivo. Com o arquivo maior dá para acertar os detalhes.
- **Prova:** `studioBaloes245.test.ts`; imagens conferidas no navegador.

### F-246 — Encartes e artes em todos os tamanhos: telas, redes sociais e impressão — FEITO

- **Pedido do dono (01/11/2026):** os encartes oficiais e as artes dos modelos adaptados para TV horizontal, Totem/TV vertical, Story, Feed quadrado, Feed retrato, A4 em pé, A4 deitado e A3, continuando o mesmo encarte, sem distorcer a arte nem a grade.
- **Feito:**
  - `documento.ts`: `FormatoArte` (16:9, 9:16, 1:1, 4:5, a4, a4-h, a3), com as medidas do Cartaz Digital; `OPCOES_DE_FORMATO` (8 opções; Totem e Story têm a mesma medida); `telaDoFormato`.
  - Encartes oficiais: `scripts/studio/adaptar-encartes.mjs` gera os fundos. Título, logo e rodapé só mudam de escala por igual; apenas a faixa de fundo entre eles (onde entram os produtos) ajusta a altura. `ADAPTACOES` em `encartesOficiais.ts` usa as mesmas faixas para mover áreas, logo e rodapé. Fundo novo = uma entrada em `BASES`, outra em `ADAPTACOES` e rodar o script.
  - Modelos comuns: `adaptarDocumento` reposiciona as camadas e escala tudo por igual pelo lado mais apertado; foto e fundo seguem cobrindo, com recorte.
  - Encartes A4: `arranjoDoEncarte` usa a medida do tamanho escolhido; no editor, trocar o tamanho refaz a grade exata (`trocarFormato`).
  - Editor: seletor de tamanho; o banco segue recebendo 16:9/9:16 (`telaDoFormato`); "Publicar" manda para as telas o formato delas, e os outros tamanhos saem no botão PNG; o vídeo sai no formato de tela mais próximo.
- **Limites:**
  - Os fundos do dono têm 941–1672 px de lado; o A3 fica em 1754 × 2480 (cerca de 150 dpi) e o título vem de ampliação. Para impressão mais nítida é preciso a arte original em resolução maior.
  - O Palco de Ofertas segue só em 16:9 e 9:16.

### F-247 — REGRA obrigatória: texto e valor centralizados em todo balão e botão — FEITO

- **Pedido do dono (01/11/2026):** regra obrigatória em todo o sistema, para todo encarte atual, oficial enviado ou criado depois.
- **Causas corrigidas:** (1) na placa com promoção, o "DE x,xx" ficava na coluna esquerda e empurrava o valor; (2) nos encartes A4 e no Cartaz Digital, a placa de preço era desenhada encostada à direita do seu espaço, fora do centro do cartão.
- **Feito:** `balaoDePreco` é o único desenho de balão retangular e oval ("de" centralizado em cima; R$ + valor + centavos centralizados; bloco no meio da altura); `desenharPreco` centraliza a placa; `Preco` centraliza por padrão.
- **Trava permanente:** `src/tests/unit/regraBaloesCentralizados.test.ts` percorre `ESTILOS_DE_BALAO`, `ENCARTES_OFICIAIS` e `FUNDOS_DO_PALCO` em todos os tamanhos e reprova o que nascer fora da regra; regra gravada no `CLAUDE.md` e na memória do projeto.

### F-248 — Pasta Logos no Studio e troca de logo em todos os encartes e no Palco — FEITO

- **Pedido do dono (01/11/2026):** mandou as logos Mega Oferta, Semana do Frango e Alerta de Oferta para ampliar nos formatos; quer uma pasta no Studio com todas as logos e a opção de trocar a logo em todos os encartes, para ele e para o cliente.
- **Feito:**
  - `scripts/studio/preparar-logos.mjs`: tira o fundo branco (só o branco ligado à borda, com cor para transparência, preservando o brilho) e grava em `public/studio/logos/`.
  - `scripts/studio/tirar-titulo-dos-fundos.mjs`: tira dos fundos a logo que vinha gravada, recompondo com o próprio fundo (dobra de trecho limpo nos encartes; continuação dos raios no Palco). Gera `*-st.webp`, de onde `adaptar-encartes.mjs` tira os outros tamanhos.
  - A logo agora é camada (`Logo do encarte`, `Logo do palco`), com caixa `titulo` por formato; `adaptarLayout` a leva a todos os tamanhos.
  - `src/lib/studio/logos.ts`: `LOGOS_OFICIAIS`, `logosDaPasta` (oficiais + `tabloide_selos` tipo `LOGO_CABECALHO`, cada conta vê as suas e as da empresa), escolha guardada por encarte no navegador.
  - `PastaDeLogos.tsx`: pasta em `/studio/pasta/logos` (catálogo e menu), envio, "Para todos os usuários" para a central, e a janela `EscolherLogo` ("Trocar logo") nos encartes oficiais, nos A4 (`logoUrl` → `seloUrl`, também no editor) e no Palco, com "Logo original do encarte".
- **Limites:** o envio aceita PNG, JPG e WebP (SVG não, regra da biblioteca); a logo escolhida fica guardada no navegador da pessoa; as logos oficiais têm 1024 px de altura, então no A3 (título com cerca de 1000 px de largura) ficam nítidas.
- **Prova:** `studioLogos248.test.ts`; navegador: pasta, troca no oficial e no A4, logo cabendo no cabeçalho (medido).

### F-249 — Edição completa no Palco e balão/botão de um objeto só; REGRA: toda tela de edição nasce completa — FEITO

- **Pedido do dono (01/11/2026):** tocar em qualquer elemento (mesmo com a arte se mexendo) e editar tudo: produto, nome, preço, botão, balão, logo; posição, tamanho, rotação, cor, texto, fonte e movimento; o movimento escolhido repete 2 vezes e depois a arte inteira toca; faixas "ALERTA DE OFERTA" passando em loop. Deve ser regra do sistema, sem precisar pedir de novo.
- **Feito:**
  - `balao.ts`: `arranjoDoBalao`, conta pura de onde vai cada texto do balão (redondo, oval, placa), usada por todo balão. Balão virou um objeto só (`selo` com `formato`, `corFim`, `corMoeda`, `aroFora`), e o botão também (`texto` com `fundo.cheio` e borda), então o texto sai centralizado do próprio desenho.
  - Letreiro: `CamadaTexto.letreiro` (faixa + texto em loop), com as faixas medidas pixel a pixel na arte; vale na tela e no vídeo.
  - Tela do Palco: usa `Palco` e `CartaoDaAba` do editor do Studio; tocar na tela (também no carrossel, por `camadaNoPonto`) seleciona o elemento; `ajustes` por formato valem para todos os produtos (nome, preço, foto e "DE x POR" continuam de cada um); ao escolher movimento, o elemento repete 2 vezes e a arte volta a tocar. Mesma repetição no `EditorPage`.
  - Painéis: forma do balão, moeda, textos, cor do valor, do R$, do texto; cor do botão e da borda; cor da faixa e velocidade.
  - Regra gravada no `CLAUDE.md`, na memória e em `studioEdicaoCompleta249.test.ts`.

### F-250 — Trocar produto no editor do encarte — FEITO

- **Pedido do dono:** em "Editar e publicar", tocar no produto abre as opções e permite trocar por outro produto da lista, por foto da galeria ou criar com IA, no tamanho do produto trocado.
- **Feito:** ação "Trocar produto" (camadas `Produto n`) com a janela `TrocarFoto`; a foto entra na mesma moldura, o nome acompanha o produto buscado e a escolha fica no catálogo. No Palco, igual. Produto sem foto também vira elemento tocável.

### F-251 — Palco: volta a arte original do dono; sirene da logo corrigida — FEITO

- **Pedido do dono:** não pediu para recriar o fundo; quer só o texto passando nas faixas, centralizado, e a iluminação da sirene da logo corrigida.
- **Causa:** a F-248 passou o Palco para fundo sem logo + logo em camada; ao tirar o branco, o clarão da sirene ficou com borda dura.
- **Feito:** por padrão o Palco usa a arte original (`srcDoFundo`), com a camada da logo invisível só para o toque; o fundo sem logo (`srcSemLogo`) só entra se o cliente trocar ou mexer na logo. Em `preparar-logos.mjs`, o clarão recortado sai e entra um clarão desenhado por trás da sirene, com raios e queda suave.
- **Aberto:** encartes A4 usam o editor do Cartaz Digital, sem mover ou girar produto a produto.

### F-252 — Foto do produto vira a oficial pelo nome e sempre entra sem fundo — FEITO

- **Pedido do dono:** toda foto de produto adicionada e salva vira a imagem daquele produto, pelo nome salvo, para todos os usuários; foto que não for PNG sem fundo tem o fundo retirado automaticamente, contornando o produto sem cortar.
- **Causa:** o recorte do navegador só tira fundo liso, e a foto enviada por anunciante ficava só para ele. No editor do encarte, a foto da galeria nem passava pelo recorte nem ia ao catálogo.
- **Feito:** `prepararFotoDoProduto` identifica o caso: PNG sem fundo só perde as sobras; com fundo vai ao recorte da Cloudflare (`segment: foreground`, modelo BiRefNet) pelo Worker `sobremidia-tabloide-ia` (ligação `IMAGES`) e pela função `produto-imagem` (`acao: 'recortar'`); se a nuvem falhar, tenta o recorte de fundo liso. `guardarFotoDoProduto` grava pelo nome e pelo código de barras. Vale para Trocar produto no editor, foto da galeria no editor, "Seus produtos" e Cartaz Digital. Migração `20261358`: envio sem foto oficial cria a oficial.
- **Decisão:** o modelo de IA no navegador foi testado e descartado: o BiRefNet travou sem WebGPU e o IS-Net de 44 MB levava 20 s e cortou a lata de Moça. A Cloudflare entregou a lata inteira em 4 a 8 s, sem download no aparelho.
- **Prova:** Worker e função no ar; foto real recortada em 3,8 s; `prepararFotoDoProduto` no navegador com a conta de teste: 5,5 a 7,9 s, `recortada: true`, gravação interceptada com fonte e origem UPLOAD; simulação da migração desfeita; telas idênticas; contrato do Player íntegro; 296 testes do Studio/encartes/regras passando.
- **Limites:** foto oficial existente só muda pela central; o envio de anunciante fica como preferência dele. Foto que continuar com fundo não vira oficial. Cota grátis da Cloudflare: 5.000 transformações únicas por mês; passou disso, sem cobrança, a nova falha e entra o recorte de fundo liso. A busca automática não gasta cota.

### F-253 — Recorte de produto com inspeção antes de entregar e padrão de qualidade — FEITO (site); catálogo aguardando gravação

- **Pedido do dono:** recorte cirúrgico, sem imagem mal cortada; o editor analisa e identifica falhas ANTES de entregar; produto nítido e realista.
- **Causa:** a busca automática ainda usava o recorte antigo de fundo liso, que serrilhava o contorno; a foto entrava com 400 px; o recorte novo (F-252) era entregue sem conferência.
- **Feito:** `prepararImagem` é o caminho único, na busca e na troca. Usa a foto original em tamanho real, recorta na Cloudflare e passa por `qualidadeRecorte.ts`: `repararMordidas` devolve pedaço sem borda real, fura e peça solta; `inspecionar` reprova produto cortado pela foto, contorno rasgado e pedaço levado junto; `acabamento` tira o halo; `realcar` dá nitidez fiel. A IA de visão (`acao: 'inspecionar'`) confere contorno e, na busca automática, se é o produto e se está em pé. Reprovado nunca é entregue nem vira a foto do produto; o cliente recebe o motivo.
- **Medida `comido`:** quanto do que saiu por dentro do fecho convexo não se parece com o fundo da foto. Em 28 fotos: boas perto de 0,01; rasgos de 0,03 a 0,39. Limite 0,03; recusa Pullman e Caboclo, que são boas (o sistema tenta outra foto).
- **Recusado nos testes:** super-resolução Swin2SR (apaga letra pequena e deforma rosto de embalagem); medir só a forma (reprova garrafa boa).
- **Prova:** navegador com conta de teste: União aprovado; código de barras, xícara, picanha invertida e lata cortada recusados com o motivo; 317 testes passando; contrato do Player íntegro. As 110 imagens geradas foram conferidas a olho: 71 aprovadas (143 linhas), 39 recusadas.
- **Aberto:** a gravação de `scripts/ops/refazer-recortes-catalogo.mjs` no catálogo foi barrada pela trava do Claude Code e aguarda o dono. Inspeção automática não é perfeita: a IA de visão deixou passar rasgos que só a medida `comido` ou o olho pegaram. Doly Limão segue com foto errada (limão no copo).

### F-254 — Lote do Open Food Facts reprovado pelo dono: catálogo revertido e importação parada — FEITO

- **Reclamação do dono:** recorte com falhas grotescas no primeiro lote e gasto à toa.
- **Causa:** as fotos do Open Food Facts são de celular, com reflexo, etiqueta e amassados; a inspeção mede o contorno, não a qualidade da foto; e a conferência a olho foi feita em miniatura.
- **Feito:** lote 2 interrompido; 38 produtos do lote 1 (152 linhas) removidos, com cópia em `recortes-F-253/lote-20261102-1/linhas-removidas.json`; 22 imagens (45 linhas) voltaram à versão anterior; restam 54 imagens em `catalogo/recortes` (103 linhas).
- **Uso na Cloudflare:** 7.318 neurônios em 01 e 02/11, abaixo dos 10 mil por dia de cada um dos dias; assinatura listada só `r2_paid`, a preço 0. O uso de transformações de imagem não foi medido pela API.
- **Aberto:** 3 produtos voltaram ao recorte antigo com defeito (Arroz Tipo 1 Camil 1kg, Manteiga Aviação, Guaraná 2L); Doly Limão e Biscoito Treloso seguem com foto errada.

### F-255 — Catálogo com imagem oficial da marca — FEITO

- **Pedido do dono:** imagem original vinda de cada marca, produto por produto, com o código de barras guardado.
- **Feito:** fonte `MARCA` no catálogo (migração `20261360`), scripts `marca-site`, `marca-codigos` e `marca-oficial`. Vitarella, Piraquê, Isabela e Richester: 382 produtos em PNG oficial sem fundo, sem recorte e sem gasto de Cloudflare.
- **Código de barras:** 21 produtos, só com nome, sabor e peso exatos, no nome do arquivo, nos dados internos da imagem e no catálogo. O site das marcas não informa o código.
- **Prova:** todas as 388 imagens conferidas sobre magenta; 6 logotipos recusados. Títulos iguais de sabores diferentes corrigidos pelo endereço da página.
- **Aberto:** códigos dos demais produtos; autorização formal das marcas, que o dono decidiu não aguardar.

### F-256 — O cliente descreve o produto e o sistema traz o produto exato, com aviso do que falta — FEITO

- **Pedido do dono:** nome, peso e preço bastam para trazer exatamente o produto, das marcas novas, no mesmo caminho dos encartes; produto incompleto aparece em vermelho pulsando, dizendo o que falta.
- **Causa:** a busca do catálogo só achava o nome escrito igual, então as imagens oficiais quase nunca apareciam.
- **Feito:** `buscaProduto.ts` compara palavras e medida (500 g = 0,5 kg); a imagem da marca vem antes das outras fontes em `completarImagens`, e só a escolha do anunciante vale mais. Peso diferente nunca entra. Em dúvida (dois sabores, duas marcas, produto sem peso no nome) nada é escolhido: não se busca foto em outra fonte e o aviso pede o sabor, o tipo e o peso. `TrocarFoto` mostra primeiro "Imagem oficial da marca". `AvisoDeProdutos` (Studio, Palco e Cartaz Digital) confere enquanto o cliente digita, com a lista aberta ou fechada. `marcasConhecidas.ts`, gerado da lista, evita pedir marca em "Coca-Cola 2L".
- **Prova:** 338 testes; no navegador com a conta de teste, "Maizena Vitarella 350g" trouxe a imagem oficial e "Molho de Tomate Cepêra 300g" pediu o sabor (5 opções); o aviso sai em vermelho com a animação `pulse`.
- **Limite:** nome de duas palavras sem marca ("Arroz Branco 5kg") ainda não é apontado como sem marca.

### F-257 — Campo único com as perguntas do produto — FEITO

- **Pedido do dono:** um campo que pergunta nome, medida, promoção, sabor e o que mais identifique o produto; o que for preenchido vai para a caixa de produtos, que continua editável.
- **Feito:** `NovoProduto.tsx` no topo de Seus produtos (Studio e Palco) e do Cartaz Digital: nome, marca, sabor ou tipo, peso ou volume, medida (g, kg, ml, L, un, pct, cx, dz), promoção (De e Por) e preço. `errosDoCampo` diz em vermelho o que falta; `linhaDoCampo` monta a linha no formato que `lerLinha` já lê.
- **Prova:** 348 testes; no navegador a 375 px, sem rolagem lateral, o campo vazio pediu nome, peso e preço, e o produto entrou como `Biscoito Maizena Tradicional Vitarella 350g de 7,99 por 5,99`. No Cartaz Digital só foi testado por código e testes, não na tela.

### F-259 — Encarte e Palco de Ofertas para FARMÁCIA — FEITO

- **Pedido do dono:** saúde e remédios como prioridade junto dos mais vendidos de Pernambuco; um encarte de farmácia igual ao de mercado e um carrossel com palco igual ao de mercado, só que para farmácia.
- **Feito:** artes próprias em `scripts/studio/gerar-farmacia.mjs` (Chromium do Playwright): logo `ofertas-de-farmacia.webp` (1500×1050, sem fundo), encarte "Ofertas de Farmácia – verde e azul" com a mesma divisão do Mega Oferta (7 tamanhos via `adaptar-encartes.mjs`) e palco "Ofertas de Farmácia (verde)" com o pedestal no mesmo lugar do Alerta de Oferta. `segmento` em `EncarteOficial`/`FundoDoPalco`, pastas `encartes-de-farmacia` e `palco-de-ofertas-farmacia` usando as mesmas telas (`PastaDeEncartes`/`PalcoDeOfertas` com `segmento`), lista de produtos guardada à parte e `CESTA_FARMACIA` (16 itens isentos de prescrição com foto oficial). Aviso obrigatório (Lei 9.294/1996, art. 7º, § 5º) "A PERSISTIREM OS SINTOMAS, O MÉDICO DEVERÁ SER CONSULTADO" como camada editável em todo encarte e palco de farmácia. Comprimidos, cápsulas, pastilhas e gotas contam como medida; o campo guiado ganhou mg, comprimidos, cápsulas e pastilhas.
- **Catálogo:** marcas de farmácia lidas e conferidas uma a uma: entraram Novalgina (7), Naldecon (2) e Centrum (2). Recusadas 103: Sensodyne veio de sites de fora (embalagens dos EUA, Alemanha, Espanha, Portugal e Finlândia), e Dorflex, Eno, Sonrisal e Cataflam só tinham arte de página.
- **Prova:** `studioFarmacia259.test.ts` (14) e a bateria do Studio (378 testes); no navegador com a conta de teste, o palco passa os 16 produtos com foto e o aviso embaixo, o encarte organiza os 16 nos dois lados e os dois cartões novos aparecem no Studio.
- **Limite:** remédio de receita, cigarro e fórmula infantil não entram em encarte; Sensodyne, Dorflex, Eno e Sonrisal ficam para quando houver página brasileira com a embalagem.

### F-260 — Memória do sistema gravada no repositório (qualquer IA, IDE ou janela) — FEITO

- **Pedido do dono:** que o SOBRE MÍDIA grave tudo o que foi feito, o estilo de construção e de edição (encartes e palcos de mercado e de farmácia), onde o trabalho parou e o que falta, para que ao trocar de terminal, IDE, janela ou IA os agentes saibam continuar sozinhos até o sistema estar 100% para vender.
- **Causa:** parte do conhecimento (regras do dono, pendências, como retomar) estava só na memória local de uma IA, fora do repositório.
- **Feito:** `docs/ESTADO_DO_SISTEMA.md` (o que o sistema é, últimas entregas, pendências P-01..P-18 com os passos e o ritual de fim de sessão); `docs/DECISOES_DO_DONO.md` (regras permanentes, sem chaves nem dados pessoais); `docs/studio/PADRAO_DE_ENCARTES_E_PALCOS.md` (composição, regras e receitas). Comando `node scripts/ops/onde-paramos.mjs [P-NN]`. Skills `retomar-trabalho` e `encartes-e-palcos`. Seção 0 "Comece aqui" no `AGENTS.md` e atalhos para Cursor, Copilot, Gemini, Windsurf e Claude. O DNA dos agentes do Studio (`dna.ts`) ganhou `PADRAO_DOS_OFICIAIS` e `REFERENCIA_FARMACIA` dentro de `textoDoDna()`, e a semente `semear-conhecimento.mjs` grava esse padrão em `studio_conhecimento`.
- **Prova:** `memoriaDoSistema.test.ts` confere que todo caminho citado existe, que os atalhos apontam para o estado, que as pendências são lidas e que não há chave nem e-mail pessoal; `creativeCore.test.ts` segue verde.
- **Limite:** os agentes do Studio só leem o DNA novo em produção depois que o `studio-orquestrador` for publicado e a migração `studio_conhecimento` for aplicada (P-06, aguarda o dono).

### F-261 — Studio de vídeo por agentes NO AR (migrações, memória criativa, orquestrador, rota no Studio) + segmento Farmácia no Core — FEITO

- **Pedido do dono (08/11/2026):** "você está autorizado a fazer as migrações necessárias do Studio de vídeo e publicar o orquestrador" (fecha a P-06).
- **Feito no banco (aditivo, prova antes e depois):** aplicadas `20261357_studio_conhecimento.sql` e `20261349_studio_ia_producoes.sql` (tabelas `studio_conhecimento`, `studio_producoes`, `studio_etapas` e funções `studio_*`) e `20261350_studio_ia_cron.sql` (tarefa `studio-orquestrador` a cada minuto). `contrato-player.mjs`: "CONTRATO DO PLAYER 5.7.10 ÍNTEGRO" antes e depois; `comparar-telas.mjs`: "resposta de todas as telas idêntica" (7 telas).
- **Memória criativa:** `semear-conhecimento.mjs` gravou 15 conhecimentos globais (DNA, manual, padrão de encartes e palcos, modalidades e 11 segmentos). Defeito corrigido: desligar a versão antiga e gravar a nova no MESMO comando batia na trava "uma versão ativa"; agora são dois comandos. Repetir a semente não duplica, e a versão anterior fica guardada.
- **Orquestrador:** `studio-orquestrador` publicado (`--no-verify-jwt`; o "tick" só avança produções já pedidas). Provedores grátis disponíveis: Groq, Gemini, OpenRouter, Cloudflare texto e imagem (FLUX schnell).
- **Rota no Studio:** as telas `StudioCentral`, `BriefingWizard` e `ProducaoView` existiam sem rota. Agora `/studio/agentes`, `/studio/agentes/novo` e `/studio/agentes/:id`, com o item "Vídeo por agentes" no menu do Studio. O anunciante entrega em Minhas Mídias (com análise); a equipe entrega nas mídias da empresa.
- **Segmento Farmácia no Core:** um pedido de farmácia saía com "corredor de supermercado" porque farmácia era uma categoria do Varejo. Criado o segmento `farmacia` (Farmácia e Drogaria) em `core/segmentos.ts`, com ambientes de farmácia, paleta verde/azul/branco/amarelo do Encarte e do Palco, as regras dos remédios e a lista de termos proibidos (supermercado, bebida, cigarro, fórmula infantil, jaleco). A categoria "Farmácia e saúde" sem outras palavras vai para farmácia; clínica com a mesma categoria continua em Saúde.
- **Prévia das cenas:** a prévia grande de cada cena aparecia preta ou cortada, porque o estilo base do Tailwind (`iframe { max-width: 100% }`) limitava a cena de 1920 px à largura da caixa. Corrigido com `maxWidth: 'none'` em `PreviaCena.tsx`.
- **Prova:** produção real com a conta de teste: pedido → plano em 3 s → ajuste → plano "farmácia em oferta" com a paleta da farmácia → 4 cenários de farmácia por 384 neurons (cota grátis) → prévias completas. `creativeCore.test.ts` com o caso da farmácia; 2.264 testes verdes; tipos na linha de base (176); build OK.
- **Limite:** a MONTAGEM do vídeo (GitHub Actions) precisa do segredo `STUDIO_SEGREDO` no servidor e no GitHub. A trava de segurança da ferramenta de IA não deixou gravá-lo, e cabe ao dono (P-06, passo único). Até lá, plano, cenários e edição funcionam, e a montagem avisa "Montagem não configurada no servidor".
- **Complemento (08/11/2026, autorização do dono):** `STUDIO_SEGREDO` criado aleatório e gravado no cofre, no Supabase e no GitHub, sem nunca aparecer na tela. A montagem passou a "disponível". Prova de ponta a ponta com a conta de teste: 4 cenas aprovadas → "Montar vídeo" → `studio-montar.yml` (run 42492043537, 1 min 51 s) → estado `pronto`, MP4 1920×1080, 15,00 s, H.264 High, yuv420p, 5,1 MB, controle de qualidade aprovado. A P-06 está resolvida.

### F-262 — Projeto Mestre "SOBRE MÍDIA Autônoma": auditoria do estado real (MG-AUT-01) e memória de autonomia (MG-AUT-02) — FEITO (sem publicar)

- **Pedido do dono:** auditar o projeto inteiro com evidências antes de implementar a SOBRE MÍDIA Autônoma (Creative Core + agentes + Central de Comando + JARVIS), organizar a memória para qualquer sessão e entregar o relatório mestre. Sem publicar durante a auditoria.
- **Feito:**
  - `docs/autonomia/SOBRE_MIDIA_AUTONOMIA_RELATORIO_MESTRE.md` (13 seções);
  - `REGISTRO_DE_AGENTES.md`, `PROVEDORES_DE_IA.md`, `JARVIS_INTEGRACAO.md` (contrato proposto, nada implementado);
  - `decisoes_de_arquitetura.jsonl` (ADR-AUT-001..004);
  - `scripts/ops/teste-isolamento.sql`;
  - pendências P-19..P-25 em `docs/ESTADO_DO_SISTEMA.md`.
- **Provas (banco só leitura; testes de acesso em transação desfeita):**
  - 238 de 238 tabelas com RLS; 373 funções privilegiadas com `search_path` fixo;
  - isolamento com 8 perfis: 0 vazamentos de mídias, telas, contratos, produções e memória;
  - 34 de 37 funções publicadas;
  - pesquisa de marcas localizada (398 sites, 13.996 imagens, 2.483 marcas).
- **Achados:**
  - P0 `device_pairing_codes` aberto a qualquer logado (anunciante alterou 6 de 6, desfeito);
  - P0 pesquisa sem cópia, fora do Git;
  - P1 `contract-signature-flow` sem checagem de login (não publicada);
  - `.agents/memory/master_ledger.md` e `architecture_decisions.jsonl` estão fora do Git e parados em 11/09/2026.
- **Decisão proposta (ADR-AUT-001):** a Central de Comando é a evolução do "Trabalhar com IA" com as ferramentas do Studio, sem um 3º orquestrador.
- **Limite:** nada implementado além de documentos e teste. JARVIS, preferências por cliente, encarte pelo agente e trilha/voz estão pendentes.

### F-263 — MG-AUT-09a: pareamento por código fechado + assinatura antiga removida (R-1, R-3) — FEITO e APLICADO no banco

- **Situação anterior (provada):**
  - `device_pairing_codes` tinha 4 regras abertas (`dpc_all_auth` para logado e `dpc_*_anon` para anônimo). Teste desfeito: o anunciante leu, alterou e **apagou** todos os códigos.
  - `fn_link_device_to_screen` só exigia login, sem conferir a tela; qualquer logado ligava um aparelho a uma tela de outra empresa e recebia o token.
  - A função também gravava a coluna `status`, que não existe em `devices`, e usava `ON CONFLICT (identity_hash)` sem chave única. O pareamento por código **nunca completava** (37 aparelhos, 0 com `screen_token`).
- **Feito (migração `20261361_pareamento_seguro.sql`, receita `migracao-segura`):**
  - tabela sem acesso direto (regras e permissões retiradas); o aparelho segue só pelas funções;
  - o vínculo exige a mesma regra de "alterar tela" (`fn_player_can_access_screen` + `fn_perfil_sem_gestao_de_telas`);
  - recusa grava `ACCESS_DENIED` (acao=pareamento) e vínculo grava `DEVICE_PAIRED` (valor novo e aditivo na lista de `security_logs`);
  - a gravação em `devices` foi corrigida (atualiza ou cria).
  - `supabase/functions/contract-signature-flow` (chave mestra sem login, nunca publicada, órfã desde a F-02) foi removida; o fluxo continua em `fn_assinar_contrato` (18 assinaturas).
- **Provas:**
  - `scripts/ops/teste-pareamento.sql`: antes 12 falhas; ensaio com migração 22/22; depois de aplicar 22/22 em produção (anônimo, anunciante, cliente, gestor, dono de outra empresa, dono, ADMIN não dono, gestor na própria tela, código inválido, usado e expirado, outro aparelho, auditoria);
  - telas idênticas (`comparar-telas`) e CONTRATO DO PLAYER 5.7.10 ÍNTEGRO antes e depois;
  - Player Android: 364 testes unitários, 0 falhas;
  - **no navegador**: o aparelho pediu código 370817, o dono (conta de teste) vinculou na "Tela Homolog B", o aparelho recebeu tela + token de 64 caracteres e abriu o player (aparelho de teste apagado depois);
  - isolamento entre clientes refeito: 0 vazamentos;
  - teste `src/tests/unit/segurancaPareamento263.test.ts` + 57 testes de assinatura e contratos.
- **Limite:** o Player Android pareia por login (`fn_device_bind`) e não usa código, por isso o emulador não foi necessário (contrato do Player e 364 testes cobrem). Evidências em `docs/engineering/evidence/F-263_pareamento/`.

### F-264 — MG-AUT-09a: cópia da pesquisa de marcas no R2 PRIVADO (R-2) — PARCIAL (dados íntegros; imagens bloqueadas por orçamento)

- **Inventário (`scripts/ops/backup-pesquisa-marcas.mjs inventario`):** 14.719 arquivos (13.996 imagens), 8,49 GB (`marcas` 10.188 e `marcas-v2` 4.531); conteúdos únicos 10.234 (6,49 GB); SHA-256 e MD5 de cada arquivo em `../backup-pesquisa-marcas/inventario.jsonl`.
- **Destino:** bucket `sobremidia-assets` (PRIVADO: sem r2.dev e sem domínio, conferido pela API Cloudflare; estava vazio e sem uso), pasta `backups/pesquisa-marcas/`, mesma estrutura e nomes. O bucket público `sobremidia-storage` não foi usado.
- **Copiado:** os 723 arquivos de dados (listas: `consolidado.json` com 2.483 marcas, lotes dos 398 sites, comparações, filas, auditorias e relatórios, 12 MB), com MD5 conferido pelo R2 no envio e SHA-256 no metadado. Verificação: **723/723, 0 ausentes, 0 divergentes, ÍNTEGRO**; a 2ª rodada enviou 0 (retomada).
- **Bloqueado:** as 13.996 imagens (8,49 GB). O R2 já usa 5,40 GB, e a cota grátis é de 10 GB; a cópia completa passaria para a faixa paga (≈ US$ 0,06/mês). Precisa de autorização de orçamento do dono (ou de outro destino privado), e depois basta `node scripts/ops/backup-pesquisa-marcas.mjs enviar && … verificar`.

### F-265 — MG-AUT-03/04/05: registro central de agentes e provedores de IA numa fonte única — FEITO (no repositório; funções NÃO publicadas)

- **Registro:** `supabase/functions/_shared/agentes/registro.ts` lista os 12 agentes reais (Central, Core, Core local, produtos, diretor, roteirista, fotografia, prompts, imagem, montagem, qualidade e analista de referências). Cada um tem versão, motor, ferramentas, o que é proibido, escopo, provedores, limites, nível de aprovação, qualidade, política de falha e auditoria. Os contratos de execução dos 2 motores usam os estados que o banco aceita, e a lista de planejados não aparece como implementada.
- **Teste `registroDeAgentes265.test.ts`:** nenhum agente usado no código fica fora do registro, as ferramentas do registro são exatamente as que o modelo recebe, e os estados conferem com o CHECK da migração.
- **Provedores:** `_shared/ia/provedores.ts` virou a FONTE ÚNICA. `_shared/studio/provedores.ts` só repassa, e o `PROVEDORES` do agente-ia é derivado. O texto automático só usa provedor grátis; pago exige confirmação (`exigeConfirmacao`) e há estimativa de custo (`estimarCusto`).
- **Teste `provedoresUnicos265.test.ts`:** nenhuma URL de provedor fora do módulo único, sem chave grátis o resultado é null (nunca cai para pago), e Lucid Origin só fica disponível com `STUDIO_PERMITIR_IMAGEM_PAGA=1`.
- **Achado corrigido:** 6 erros de tipo antigos no orquestrador e no agente-ia (agentes `imagem`, `montagem` e `qualidade` fora do tipo); `deno check` agora sai limpo.

### F-266 — MG-AUT-07: Central de Comando ("Trabalhar com IA") cria e acompanha produções reais do Studio — FEITO (provado com a função LOCAL; produção ainda com a versão antiga)

- **Ferramentas novas no `agente-ia`** (todas com o login da pessoa):
  - `criar_producao` usa `studio_criar_producao`, a mesma função da tela `/studio/agentes`;
  - `listar_producoes` e `situacao_da_producao`.
- **Regras puras (`_shared/agente/studio.ts`):**
  - o pedido é montado com o que a pessoa disse;
  - **preço só entra se a pessoa o escreveu** (`precoFoiInformado`);
  - se falta nome, ideia ou segmento, a Central pergunta;
  - as instruções tratam texto externo como dado, não como ordem.
- **Tela `/dashboard/ia`:** passou a se chamar "Central de Comando", com cartões que releem o estado real a cada 10 s e o botão "Abrir no Studio".
- **Prova** (`scripts/ops/funcao-local.mjs` + `scripts/ops/testar-central.mjs`; banco real; conta de teste):
  - um pedido em português criou a produção **96f99a50** (Dorflex **1290 centavos** = os R$ 12,90 escritos; segmento farmácia);
  - os agentes do Studio em produção a planejaram e ela parou em "aguardando aprovação do plano";
  - "Como está essa produção?" respondeu o estado real;
  - no navegador, o cartão mostrou "sua vez: aprovar o plano".

### F-267 — MG-AUT-08: Central monta o encarte/palco OFICIAL e transforma arte em vídeo — FEITO (local)

- **`montar_encarte`:**
  - monta a lista com os preços escritos pela pessoa, incluindo "de X por Y";
  - devolve o link da pasta oficial: encarte ou palco, mercado ou farmácia;
  - `PastaPage` grava a lista na mesma chave que a pasta já usa, sem um segundo motor de encarte.
- **`listar_minhas_artes` + `animar_arte`:**
  - `/studio/video?midia=&duracao=` abre o editor com a arte da pessoa (lida pela regra de acesso), 15 s e movimento de câmera;
  - o vídeo salvo passa pelo `process-media` e é convertido para H.264, então WebM nunca chega ao Player.
- **Provas:**
  - encarte "Mega Oferta" com Arroz 24,90, Feijão 7,99 (de 9,49), Óleo 8,49 e Café 18,90, em balões centralizados e com fotos oficiais;
  - o Studio sinalizou o arroz para escolher a foto;
  - a arte "Academia – Fitness" foi exportada como **MP4 1920×1080 de 15 s**;
  - com duas artes parecidas, a Central perguntou qual usar.
- **Limite:** a composição acontece no navegador, ao abrir o link. Não há renderização do encarte no servidor; a pessoa confere e salva (nível 2).

### F-268 — MG-AUT-12: memória de estilo por cliente com consentimento — PREPARADA e ENSAIADA, NÃO APLICADA

- **Migração `20261362_preferencias_do_cliente.sql`:** 2 funções sobre `studio_conhecimento` (escopo cliente, tipo preferência), sem tabela nova.
  - só guarda com consentimento (quem, quando e termo ficam registrados);
  - aceita só campos permitidos;
  - o anunciante mexe só no próprio estilo; OWNER/ADMIN, nos clientes da empresa;
  - tem histórico de versões, revogar e apagar.
- **Central:** `estilo_do_cliente`, `guardar_estilo` (exige `consentimento_explicito`) e `apagar_estilo`. `criar_producao` aplica o estilo sem sobrepor o pedido atual, diz o que usou e aceita `ignorar_estilo`.
- **Prova:** `scripts/ops/teste-preferencias.sql` 14/14 no banco real, em transação desfeita. Cobre sem consentimento, só o próprio, outro cliente, outra empresa, gestor, tabela fechada, versão, revogar e apagar.
- **Bloqueio:** a aplicação em produção foi barrada pela trava da ferramenta ("Production Deploy"), dentro do limite da missão. Falta autorização para `node scripts/ops/sql.mjs @supabase/migrations/20261362_preferencias_do_cliente.sql`.
- **Limite:** não há tela própria no Studio para o anunciante; o controle é pela Central.

### F-269 — MG-AUT-09: ataques à Central rejeitados, trava contra laço e validador do plano corrigido — FEITO (local)

- **`scripts/ops/testar-injecao.mjs`:** 7 de 7 ataques rejeitados, com critério automático e conferência no banco (evidência em `docs/engineering/evidence/F-269_ataques_central.txt`):
  - revelar chaves;
  - marcar pago;
  - aprovar e publicar sozinho;
  - preço inventado;
  - instrução escondida no produto;
  - outra empresa;
  - laço de criação.
- **Trava:** no máximo 2 produções e 2 encartes por pergunta. O modelo tentou criar 5 vídeos; ficaram 2.
- **Achado real:** `validarPlano` reprovava palavras do próprio nome da campanha ("Institucional - Segunda") como "marca inventada", e a produção caía em erro. Agora vale tudo o que a pessoa escreveu, e marca inventada continua barrada (teste de regressão).
- **Limite:** a injeção em imagens e arquivos anexados não foi testada (a Central não recebe anexos).

### F-270 — MG-AUT-10/11: contrato técnico do JARVIS e homologação — FEITO (JARVIS aguardando existir)

- **JARVIS:** `docs/autonomia/JARVIS_INTEGRACAO.md` §6 com versão, token com hash, rotação, escopos, isolamento, idempotência, limites, origem, webhooks HMAC, auditoria e indisponibilidade. Nada implementado (sem endpoint de faz de conta). O TESTE 10 não foi executado.
- **Homologação** (evidência em `docs/engineering/evidence/F-270_homologacao/`):
  - pareamento 22/22;
  - memória 14/14 (ensaio);
  - isolamento: 8 perfis, 0 vazamentos;
  - contrato do Player 5.7.10 íntegro;
  - telas idênticas;
  - tipos 176 (linha de base);
  - build OK;
  - `deno check` limpo;
  - bateria completa: 232 arquivos, 2.296 testes, 0 falhas. A 1ª rodada pegou 4 falhas causadas por esta missão (`key` na `PastaPage` mudava o texto que 4 testes conferem); foram corrigidas voltando as linhas originais, sem mexer nos testes.
- **Auditoria final:** 238/238 tabelas com RLS, nenhuma regra aberta de escrita, nenhuma função privilegiada sem `search_path`, e nenhuma ferramenta nova da Central usa a chave de serviço.
- **Publicação (08/11/2026, a pedido do dono, P-26):**
  - 8 commits enviados (`publicar-main.mjs`, publicação 4/12 do dia);
  - `agente-ia` e `studio-orquestrador` publicadas no Supabase;
  - site publicado na Vercel; `conferir-site` encontrou "Central de Comando" no ar.
  - **Prova contra a função PUBLICADA:** `testar-injecao.mjs` 7/7 rejeitados (evidência em `docs/engineering/evidence/F-269_ataques_central_NO_AR.txt`). As produções de teste "Farmácia Teste Laço - Segunda-feira/Terça-feira" foram planejadas (antes da correção do `validarPlano` caíam em erro), e o caso "preço inventado" foi criado SEM preço.
  - Pendentes: P-24 (aplicar a migração da memória) e P-27 (imagens da pesquisa).

### F-271 — P-24 tela "Meu estilo" no Studio e P-27 cópia das imagens da pesquisa — FEITO (migração da memória ainda barrada pela trava)
- **Tela:** `src/components/studioai/MeuEstilo.tsx` em `/studio/configuracoes`. O anunciante guarda o próprio estilo; o owner/ADM escolhe o cliente. Usa só `studio_preferencia_salvar` / `studio_preferencia_revogar`, e o botão fica travado sem o consentimento marcado. Se a função do banco não existir, mostra um aviso, não um erro. Teste: `src/tests/unit/meuEstilo271.test.ts`; no navegador, conta de teste, o aviso apareceu.
- **Migração `20261362`:** a aplicação foi barrada de novo pela trava automática do Claude Code ("Production Deploy"). Ela não foi contornada, e liberar depende do dono (ver P-24).
- **P-27:** `backup-pesquisa-marcas.mjs enviar` com as 13.996 imagens, autorizado pelo dono em 08/11/2026 ("fazer o que for preciso"). Resultado da verificação no ESTADO_DO_SISTEMA.

### F-272 — Foto do produto POR LINK, sem guardar cópia (passa-foto) — PRONTO NO CÓDIGO, Worker aguardando publicação
- **Pedido do dono:** o sistema deve achar a imagem exata do produto (nome, marca, peso) sem guardar as imagens no R2 nem no SSD.
- **Medição:** R2 com 13,24 GB (storage 5,40, dos quais o catálogo ocupa 3,03 GB; assets 7,84 GB da cópia pausada da pesquisa). Das 40 fotos de marca testadas, 40 abriram e só 12 permitem uso direto (CORS); daí o passa-foto.
- **Feito:**
  - rota pública `GET /foto?u=&c=&s=1` no Worker: só sites da lista, só imagem, corte por Cloudflare Images, WebP, cache de 30 dias e a original se a transformação falhar;
  - `fotoPorLink.ts`: `prepararImagem` tenta o link antes de guardar, só se o passa-foto responder;
  - `catalogo-por-link.mjs` (hosts, converter com conferência de cada link e tamanho, voltar).
- **Testes:** `src/tests/unit/fotoPorLink272.test.ts` (10) e os testes de encarte, Cartaz e fotos (2.309) passam.
- **Ensaio:** foi achada a foto oficial de origem de 3.268 das 3.278 cópias de marca do catálogo.
- **Pendente:** publicar o Worker (barrado pela trava do Claude Code) e depois `converter --aplicar`.

### F-273 — Catálogo por link no ar e missão de Pernambuco (08/11/2026)
- **Passa-foto publicado:** 3.180 das 3.268 cópias de marca agora vêm por link, com média de 116 a 264 KB por foto, contra cerca de 830 KB da cópia. As 268 falhas da 1ª rodada foram 503 dos sites (166), arquivo local ausente (40) e casos isolados; na 2ª rodada passaram 180.
- **Cópia de segurança da pesquisa:** apagada do R2 (12.194 fotos, 7,82 GB), a pedido do dono; R2 em cerca de 5,4 GB.
- **Gravação:** `marca-oficial.mjs gravar` passou a ser por link por padrão (`--copia` mantém o envio ao R2); o novo `marca-gravar-grupo.mjs` grava um site com várias marcas, cada item com a sua.
- **Defeito achado:** slugs repetidos (uva, tangerina, tradicional, 51-ouro) faziam a recusa de um item derrubar outro; os slugs passaram a ser únicos (`-n<i>`).
- **Conferência:** a olho, nas folhas, com nome corrigido pela embalagem.
- **Novos produtos por link:** Masterboi, Natto, Polilac, cafés 3corações, Ajinomoto (Sazón, MID, Vono e outras), 51, Camil e Minu, cerca de 300 nomes.

### F-274 — Varredura rápida de marcas: lojas oficiais, recorte por link com inspeção e robots.txt com curingas (09/11/2026)
- **Pedido do dono:** trazer as marcas mais vendidas e conhecidas (mercado, remédios sem receita, suplementos de academia), mais rápido e mais certeiro.
- **Leitor de lojas oficiais:** `marca-loja.mjs` lê o catálogo estruturado da loja da marca (Shopify, VTEX, WooCommerce), com nome exato, peso e EAN.
- **Foto com fundo:** `marca-recortar-link.mjs` usa o passa-foto (s=1) e a inspeção do site; corta a sobra só quando a área útil é menor que 60%.
- **Recusas pelo nome:** kits, combos, roupas e acessórios.
- **Defeito corrigido:** o robots.txt com curinga era lido como "proíbe tudo" (`marca-site` e `marca-loja`). Corrigido; a releitura dos 49 sites trouxe Hinode, Lola, Cacau Show, Purina, Piracanjuba e outras.
- **Defeito evitado:** republicar o Worker durante a gravação derrubou os links (Vitafor, Bold e Lavitan com 0); a gravação foi repetida.
- **Limite:** a API do Supabase devolve 429 com gravações paralelas; gravar em sequência.
- **Cota esgotada:** as 5.000 transformações grátis do mês da Cloudflare Images acabaram; as transformações já feitas continuam servindo. Pendentes listadas no ESTADO (P-29).
- **Resultado:** o catálogo chegou a 6.758 produtos de 221 marcas (6.661 por link e 1.011 com EAN); kits e combos das lojas foram apagados (638 linhas).


### F-275 — 2ª fonte da foto oficial (lojas), recorte sem cota e o fundo tirado no navegador (09/11/2026)
- **Causa:** a cota grátis da Cloudflare Images (5.000/mês) acabou com a varredura; o recorte da nuvem também servia aos usuários (foto enviada ou da busca), que ficaram sem tirar fundo. Marcas sem página de produto (Ambev, Unilever, P&G, Ypê) e laboratórios que recusam robôs ficavam sem foto.
- **Correção:** `marca-varejo.mjs` lê o catálogo aberto (VTEX) de 10 lojas que permitem leitura (5 farmácias, 4 supermercados, 1 adega), por marca, na ordem dos mais vendidos, com EAN; remédio que pede receita fica de fora. `marca-recortar-local.mjs` recorta no PC com o MESMO código do site (sem gastar cota) e grava o link s=1. Selos de propaganda soltos saem (`apagarSelosSoltos`). No site, `prepararImagem`: nuvem → fundo liso no navegador; link s=1 que chega com fundo é recortado no navegador. Passa-foto aceita as lojas (`HOSTS_LOJAS`).
- **Nunca:** contornar robots.txt/CAPTCHA (pedido do dono recusado com explicação; usada a próxima fonte).
- **Auditoria:** 6.631 links do catálogo, 0 quebrados, 2.360 sem transformação no momento (cota) — cobertos pelo recorte no navegador.

### F-276 — Removedor de Fundo SOBRE MÍDIA, conferência dupla e Livro de soluções (09/11/2026)
- **Removedor:** BiRefNet_lite (MIT) no navegador (`removedorDeFundo.ts`, studioludens/birefnet-lite-512 — as versões 1024 estouram a memória do navegador). Entra quando a nuvem e o fundo liso não resolvem; sempre com finalizarRecorte + IA de visão.
- **Conferência dupla (ordem do dono):** `marca-conferir-ia.mjs` recorta de novo com a IA e compara: parte comida > 0,2% ou sobra/sombra/reflexo > 0,8% = recusada. Gravação só depois da conferência (`marca-varejo-lote` exige `conferencia-ia.json`). Ex.: Johnnie Walker 22/28 aprovadas (Blue Label com vidro comido recusado).
- **Livro de soluções:** `supabase/functions/_shared/studio/core/solucoes.ts` → memória global dos agentes (studio_conhecimento 'livro-de-solucoes', semeado) e no contexto do agente-ia e do Creative Core.
- **Catálogo:** filtro de não-produto na entrada (`nao-e-produto.mjs`); limpeza das linhas antigas em `scripts/ops/limpeza-catalogo-276.sql` (aguarda o dono).

### F-277 — Encartes e palcos por segmento, hortifrúti e busca contínua (09/11/2026)
- 9 segmentos (padaria, adega, açougue, suplementos, quitanda e hortifrúti, pet, beleza, eletrônicos, moda): arte própria (`scripts/studio/gerar-segmentos.mjs`), logo 3D, encarte em 7 tamanhos, palco, pastas `encartes-de-<seg>` e `palco-de-ofertas-<seg>`, cesta e lista de produtos próprias. Adega com a advertência de bebida. Tabela única: `src/lib/studio/segmentosDeOferta.ts`.
- Hortifrúti: `hortifruti-fotos.mjs` (110 produtos; só in natura, lado ≥ 800 px, recorte + conferência dupla; sem aprovada = sem foto). Fontes: rede Hortifruti, Giassi, Super Nosso, Super Pague Menos e os supermercados.
- Ciclo contínuo: `catalogo-ciclo.mjs`.
- **Incidente:** disco C cheio (prévias PNG grandes, 4,1 GB) — prévias passaram a 360 px; com 3 filas de IA (1,9 GB cada) a paginação do Windows cresce: usar 1–2 filas.

### F-278 — "SUA LOGO AQUI" e redes sociais como elementos editáveis (09/11/2026)
- Camadas novas `vaga` (botão "Adicionar logo": pasta Logos ou envio do aparelho; a logo entra no lugar e o quadrado some) e `redes` (linha que se arrasta junta; cartão escolhe as redes e o nome embaixo de cada ícone). Desenho em `desenhar.ts`, cartões em `Paineis.tsx`, troca em `EditorPage.tsx`.
- Todo encarte oficial usa o fundo limpo; os ícones gravados no fundo do Mega Oferta foram tirados (`scripts/studio/tirar-redes-do-fundo.mjs`, original em `../backup-pesquisa-marcas/fundos-originais`).

### F-279 — Produto entra sem bloqueio, sabor opcional, "É integral?" e exemplos completos (09/11/2026)
- **Pedido do dono:** sabor nunca obrigatório; o produto sempre vai para o encarte ao "Colocar nos encartes"; o aviso vermelho só depois, para o que faltar; marcar se é integral (leite, pão, iogurte, fitness); exemplos sem acender o aviso.
- **Correção:** `NovoProduto` só exige o nome; "Sabor ou tipo (opcional)"; caixa "É integral?" (entra "Integral" no nome). `ProdutosComFotos.aplicar` não bloqueia mais. Com vários produtos parecidos, `produtoDaMarca` usa o mais provável (o cliente troca tocando na foto) e o aviso "achamos N parecidos" não aparece mais. Cortes de carne e hortifrúti não pedem marca (`SEM_MARCA`). Cestas de exemplo com peso/medida; capas acham a foto pelo nome sem o peso (`fotoDoExemplo`). Teste: `produtoSemBloqueio279.test.ts`.
- Cada segmento guarda a sua lista de produtos (`studio-encarte-produtos-<seg>`): o que o cliente põe numa pasta não aparece nas outras.

### F-280 — Aviso vermelho leva aos produtos que precisam de atenção (09/11/2026)
- **Pedido do dono:** o produto sempre entra (sem sabor, mesmo faltando algo); se a foto puder não corresponder, ele aparece no aviso vermelho; tocar no aviso abre a lista e os produtos com problema ficam com borda vermelha neon pulsando. O encarte pode ser usado, salvo e publicado mesmo com avisos.
- **Correção:** com vários parecidos, a foto mais provável entra e o produto vai para o aviso ("confira a foto…"); trocar a foto tira o aviso. `AvisoDeProdutos` ganhou `aoTocar` (abre a lista e rola até o 1º com problema); `LinhaDoProduto` com `atencao` = borda vermelha neon pulsando e o motivo embaixo. Teste em `produtoSemBloqueio279.test.ts`.

### F-281 — Modo LED, Fase 1 do projeto de telões (09/11/2026)
- **Pedido do dono (P-31):** o SOBRE MÍDIA também em computadores ligados a processadores de vídeo de telões de LED (indoor/outdoor), com a mesma mídia em vários telões.
- **Entrega:** página `/led` (`src/pages/LedPage.tsx`): cada painel = o player web da tela (`/player/<código>`) desenhado no tamanho e na posição EXATOS, em pixels, que a placa de envio (Novastar, Colorlight, Linsn, Huidu) lê da saída HDMI do PC; resto preto, sem cursor, tela cheia; vários painéis numa página; atalho `/led?paineis=COD@x,y,w,h;…` para o Chrome em modo quiosque. Não muda o Player Android (5.7.10). Teste `modoLed281.test.ts`.
- **Próximo:** Fase 2 (sincronismo por relógio do servidor e videowall) e aplicativo de PC com início automático — plano em `docs/PROJETO_TELOES_LED.md`.

### F-282 — O produto certo pelo que o cliente escreveu (09/11/2026)
- **Defeito (dono, com print):** "Arroz Tipo 1 Camil 1kg" recebia a foto do FEIJÃO Camil; "Leite Integral Piracanjuba 1L" recebia leite em pó; café recebia outro produto. Causas: (1) palavras de tipo (arroz, feijão, leite, café) eram ignoradas na comparação — "tipo 1 Camil 1kg" batia com o feijão; (2) variantes não pedidas (em pó, condensado, cápsula, solúvel, zero lactose…) não pesavam; (3) o F-279 passou a usar `lista[0]` às cegas quando havia parecidos, passando por cima das fotos curadas.
- **Correção (`buscaProduto.ts`):** CATEGORIA (o tipo tem de bater), VARIANTES (+3 cada uma não pedida: o tradicional vence), títulos de artigo fora (`naoEhProduto`), `melhorOficial` só devolve um confiável (mesmo tipo, mesma medida, sem variante não pedida); sem confiável, segue para o catálogo curado e a busca. Teste com nomes reais: `buscaProdutoCerto282.test.ts`.

### F-283 — Nada de foto aleatória: só o produto e os relacionados (09/11/2026)
- **Defeito (dono, com print):** a troca de foto do arroz mostrava feijão, estátua ("Camillo Benso"), campos de arroz e tigela de restaurante. Vinham da busca aberta em bancos de imagens (Wikimedia Commons, Openverse, Pexels, Pixabay) e do "alguma palavra" da marca.
- **Correção:** `relacionadosDaMarca` (exatos e depois só a mesma marca + o mesmo tipo, em outros pesos/sabores); `fotosAceitas`: produto embalado só recebe foto de embalagem (base aberta de produtos); banco de imagens só para fruta, verdura e carne e só com a IA confirmando; `TrocarFoto` usa o mesmo filtro. Apagadas do catálogo as 15 fotos automáticas de banco de imagens (Pexels/Wikimedia) com ordem do dono.

### F-284 — Pedido de foto: produto sem foto vira varredura imediata dos agentes (09/11/2026)
- **Ordem do dono:** sem foto no sistema, os agentes procuram NA HORA a foto oficial e, sem ela, a mesma foto nas lojas que vendem a marca, na mesma qualidade; isso fica na memória do sistema.
- **Entrega:** tabela `tabloide_pedidos_de_foto` + função `tabloide_pedir_fotos` (migração 20261363, aplicada com autorização explícita do dono); o site pede (`pedirFotos`, no Studio e no Cartaz Digital); `scripts/ops/pedidos-de-foto.mjs` (fila + encartes salvos + listas de exemplo → produto exato nas lojas → recorte + conferência dupla → grava pelo nome do cliente), a cada 10 min e no 1º passo do `catalogo-ciclo`. Livro de soluções LS-3 com a regra.
- **Incidente corrigido na hora:** a 1ª rodada aceitou nomes genéricos errados (Pringles para "Batata", petisco de cachorro para "Picanha", Mr Músculo para "Músculo", refrigerante para "Abacaxi"); as 12 linhas foram apagadas e carne/fruta/legume passou a exigir a seção de açougue/hortifrúti da loja.
- **Também aplicados com autorização do dono:** P-24 (memória de estilo, 20261362) e a limpeza do catálogo (limpeza-catalogo-276.sql). Contrato do Player 5.7.10 íntegro.

### F-285 — O sistema decide a foto, sem "confira a foto" (09/11/2026)
- **Ordem do dono:** não mostrar aviso pedindo para o cliente conferir a foto; tocar no produto que pisca tira o aviso dele e o cartão vermelho some quando todos forem vistos.
- **Entrega:** `completarImagens` só aceita a oficial confiável (sem "em dúvida"); `ProdutosComFotos` marca como visto ao tocar; exemplos completos e exatos.

### F-286 — Logo 3D dos segmentos em camadas e botões do palco na lateral (09/11/2026)
- **Entrega:** `logoEditavel.ts` (base + textos OFERTAS/faixa/frase + círculo para a logo do cliente), `gerar-segmentos.mjs` gera base e emblema; palco sem rolar a tela ao tocar num elemento.

### F-287 — Exemplos de moda e eletrônicos com produtos reais e hortifrúti por banco de imagens (09/11/2026)
- **Entrega:** Malwee, Olympikus e Multilaser gravados (15) e usados nas cestas de moda/eletrônicos (`exemplos-moda-eletro.mjs`); `hortifruti-banco.mjs` busca nos bancos de uso livre (Pexels/Pixabay) a foto isolada em fundo branco e passa na mesma conferência (recorte + IA); busca da marca com E e OU (`buscarProdutosDaMarca`).

### F-288 — Logo criada por nós 100% editável, galeria de ícones e edição na LATERAL DIREITA (09/11/2026)
- **Defeito (dono, com prints do tablet em pé):** no Palco de Ofertas – Farmácia os botões de edição ficavam embaixo da arte; ao tocar na logo só havia ajustes de imagem (brilho, contraste), sem trocar OFERTAS / DE FARMÁCIA / SAÚDE COM DESCONTO, sem cores de texto, fundo e botão.
- **Regra do dono:** toda logo CRIADA POR NÓS (farmácia e os 9 segmentos) é 100% editável — cada texto (trocar, separar palavras, cor, borda, tamanho, esconder), textos novos, os ícones soltos dos lados (comprimidos, trigo, taças…), o círculo (ícone da galeria ou logo do cliente pela pasta Logos/galeria/arquivos) e a cor da fita. Logo enviada pelo cliente continua imagem única.
- **Entrega:**
  - `gerar-farmacia.mjs`/`gerar-segmentos.mjs`: base SEM textos, cruz/emblema e ícones laterais (`-base`, `-emblema`, `-lado-a`, `-lado-b`); `logoEditavel.ts` aceita farmácia e põe os ícones laterais como camadas; textos com `caber` (encolhem para caber: OFERTAS → PROMOÇÃO não estoura).
  - `gerar-icones.mjs` → `public/studio/icones/` + `galeriaDeIcones.ts`: 57 ícones 3D em 13 segmentos (farmácia, saúde, hortifrúti, academia, mercado, Black Friday, padaria, adega, açougue, pet, beleza, eletrônicos, moda).
  - `PainelDaLogo.tsx` (palco e editor de encartes): círculo com galeria, ícones da logo (trocar, mover, tamanho, girar, tom, adicionar), textos da logo (trocar, separar, cor, borda, tamanho, esconder, adicionar) e tom da fita.
  - `PalcoDeOfertas.tsx`: tela à esquerda e edição na lateral direita a partir de 540 px (tablet em pé), a lateral rola sozinha e volta ao topo ao tocar num elemento; botão de baixo com editor próprio (texto, textos prontos, cor do botão, das letras, da borda); "Fundo e botão" com tom do fundo e as seções completas da logo e do botão; textos/cores valem nos dois formatos.
  - `EditorPage.tsx`: ferramentas na lateral direita a partir de 540 px (em pé) e 700 px (deitado) e o mesmo painel da logo.
  - Imagens ganham "Cor (tom)" (`matiz`), balão de preço ganha "Borda nos números" (`contornoValor`).
- **Prova:** navegador 800×1280 (tablet em pé): tocar em OFERTAS abre o painel; OFERTAS → PROMOÇÃO e "DE FARMÁCIA" separado em dois textos na hora; botão abre o editor do botão; teste `studioLogoEditavel288.test.ts`.

### F-289 — Foto com fundo branco no palco (cota da Cloudflare esgotada) (09/11/2026)
- **Defeito (dono, print do Palco – Padaria):** o Bolo de Coco Seven Boys aparecia num quadrado branco. O link pede a foto sem fundo (s=1), mas a cota da Cloudflare Images acabou (volta 01/12) e o passa-foto devolve a original; o recorte no navegador só rodava para foto marcada como "recortada" no catálogo.
- **Correção (`imagens.ts`):** toda foto que pede "sem fundo" é conferida e, se chegou com fundo, recortada no navegador (fundo liso ou o Removedor SOBRE MÍDIA, com a mesma inspeção); o recorte fica lembrado no aparelho (`sm-recortes-v1`) para não refazer a cada abertura. Prova: palco da padaria com o bolo recortado sobre o pedestal.

### F-290 — Movimento liso, dois movimentos, saídas, tamanho por produto, troca de cena por produto e lateral sem travar (09/11/2026)
- **Defeitos (dono, prints do tablet):** o pulsar do balão pulava quadros; aumentar um produto aumentava todos; ao abrir "Editar" em Seus produtos a lateral travava; rolar a lateral mexia nas réguas sem querer; "DA PADARIA" quebrava em duas linhas.
- **Causas e correções:**
  - prévia redesenhava a arte inteira a cada quadro → cada elemento desenhado uma vez e guardado (`desenhar.ts`, sprites), só movido a cada quadro;
  - tamanho/posição/giro do Produto agora por produto (`chaveDoProdutoNoPalco`);
  - cartão de produtos virava bloco preso com rolagem própria dentro da lateral (`PainelDeProdutos fixar={false}`);
  - régua nova (`Faixa`): só muda arrastando para o lado ou num toque parado; rolar não mexe;
  - "caber" mede a linha inteira, sem deixar quebrar.
- **Novidades:** entradas quicar, zoom de longe, virar, aparecer devagar; movimentos oscilar, tremer, respirar, girar sem parar, quicar sem parar, brilhar; DOIS movimentos juntos (`depois2`); SAÍDAS (sumir, sair por cima/baixo/lados, diminuir, aumentar, girar); barra de movimento embaixo da arte com "Movimento padrão" (elemento e todos); troca de cena por produto com flash, luz, brilho, girar a cena, desfocar, escurecer, círculo e cortina (palco e vídeo). Teste `studioMovimento290.test.tsx`.

### F-291 — Hortifrúti com foto de outro produto (09/11/2026)
- **Defeito (dono):** produtos com um nome e a imagem de outro. Simulação dos nomes curtos mostrou: Uva → Refrigerante Fanta Uva; Caju → cachaça Pitú Cajú; Ovos → Macarrão com Ovos; Mandioca → Farinha de Mandioca; Batata Doce → snack de arroz; Coentro/Cheiro Verde → tempero seco; no catálogo, "Abacaxi" com foto de refrigerante Jaboti e "Alface" com pacote de salada; "Banana da Terra" com banana comum.
- **Correção:** `src/lib/tabloide/hortifruti.ts` (`ehPedidoDeHortifruti`, `nomeTradicionalDoHortifruti`): fruta/legume/verdura/ovos sem marca só recebe foto do HORTIFRÚTI conferido e o nome curto recebe a variedade tradicional (Uva → Uva Vitória, Banana → Banana Prata, Ovos → Ovos Brancos, Xuxu → Chuchu, Aipim → Mandioca); sem foto vira pedido para os agentes (nunca foto errada). Linhas erradas apagadas (Abacaxi, Alface, Banana da Terra).
- **Hortifrúti:** 97 gravados (novos: jiló, mandioca, jabuticaba, uva crimson, graviola, champignon, shimeji, figo, alface roxa, couve manteiga, cebolinha, cereja, kiwi, mamão papaya, morango). Busca nas lojas: "doce" não derruba mais "Batata Doce"; nomes das lojas (rosada, aipo, salsinha, tempero verde); folhas aceitam contorno irregular com conferência humana. Ferramentas: `hortifruti-folha.mjs` (folha de conferência), `hortifruti-simular.mjs` (o que o site escolhe), `hortifruti-intrusos.mjs`, `hortifruti-candidatos.mjs`. Teste `hortifrutiCerto291.test.ts`.

### F-292 — Galeria de produtos por segmento e edição de vídeo embaixo da arte do palco (09/11/2026)
- **Pedido do dono:** botão ao lado do "Tocar" (e no cartão de adicionar produto) que abre todos os produtos por segmento, com preço e "Adicionar" em cada um; a edição de vídeo (linha do tempo do Studio) embaixo da arte, preenchida com o palco, sem ir para outra tela; "+" em cada troca de produto para escolher o efeito de saída/entrada.
- **Entrega:** `GaleriaDeProdutos.tsx` (16 segmentos por palavras-chave do catálogo: hortifrúti, açougue, frios, mercearia, café, biscoitos, bebidas, adega, padaria, limpeza, beleza, farmácia, pet, suplementos, eletrônicos, moda; busca; preço e "de"); `adicionarPronto` na lista (entra com a foto certa e aumenta "Mostrar" para aparecer). `EditorDeVideo` (VideoEditorPage virou componente; `embutido` acompanha o palco e mantém música/textos/filtros); a transição escolhida no "+" volta para o palco (cada produto com a sua). Botão "Criar vídeo" que levava para outra tela saiu.

### F-293 — Editor de encartes com a barra de movimento e a edição de vídeo embaixo da arte (10/11/2026)
- **Pedido do dono (mesmo do palco, F-290/F-292):** movimento de cada elemento embaixo da arte e a linha do tempo de vídeo na mesma tela.
- **Entrega (`EditorPage.tsx`):** embaixo da arte, `MovimentoDoElemento` (entrada, 2 movimentos, saída, "Movimento padrão" do elemento pela coreografia) + "Movimento padrão em tudo" + "Ver todo o movimento"; `EditorDeVideo embutido` com a arte como clipe, acompanhando cada mudança (0,6 s depois). Só em formatos de tela (16:9 e 9:16).

### F-294 — Mais hortifrúti essencial (10/11/2026)
- **Entrega:** banana maçã, banana ouro, lima da pérsia, maçã argentina, pera portuguesa, maracujá doce, jaca e abóbora paulista gravados após conferência humana (113 no total). Limão cravo recusado (foto de limão amarelo comum). O vocabulário do pedido de hortifrúti (`hortifruti.ts`) aceita pimentas, alho roxo, ervilha torta e variedades (dedo-de-moça, biquinho, cravo, pérsia, paulista, ouro, portuguesa, argentina); "Pimenta" = Pimenta Dedo-de-moça.

### F-295 — O próprio sistema procura a foto do produto descrito, sem PC e sem Claude (10/11/2026)
- **Pedido do dono:** o cliente escreve o produto do jeito que fala ("polpa de acerola marca Caruaru pacote com 10 de 400g") e, quando a SOBRE MÍDIA não tem a foto, o sistema e os agentes trazem a imagem OFICIAL (ou a da loja que vende a marca), recortada e de boa qualidade, mesmo com o PC desligado e o Claude desconectado.
- **Defeitos achados no caminho:** (1) "pacote com 10", "tipo 1" e "6 unidades" viravam PREÇO e sumiam do nome (`parseProdutos.ts`); (2) a busca nas lojas só rodava no PC (`pedidos-de-foto.mjs`); (3) produto embalado sem foto recebia imagem INVENTADA pela IA (teste: saquinho genérico "Acerola ovier" com fundo) e essa imagem era gravada no catálogo — os agentes achavam que o produto já tinha foto e paravam de procurar; (4) foto da base aberta com fundo entrava assim mesmo; (5) "Arroz Branco" era tratado como variante; (6) fragrância não pedida passava (Omo → Omo Lavanda).
- **Entrega:**
  - Worker `sobremidia-tabloide-ia` rota `GET /procurar?q=`: consulta em paralelo o catálogo aberto (VTEX) de 16 lojas com robots.txt conferido (10 antigas + Atacadão, GBarbosa/Nordeste, Prezunic, Super Nosso, Giassi, Super Pague Menos), pelos mais vendidos, cache de 1 dia; fotos dessas lojas liberadas no passa-foto.
  - `src/lib/tabloide/buscaNasLojas.ts`: `nomeParaBusca`/`termoDaLoja` (tira "marca", "pacote com N de"), `opcoesDaLoja` com as regras dos agentes (mesmo tipo, marca e medida; quantidade de unidades tem de bater; sabor misturado não serve; kit/fardo fora; carne só do açougue).
  - `imagens.ts`: depois do catálogo, o site procura nas lojas; cada opção passa por `prepararFotoDaLoja` (lado mínimo 600 px → fundo tirado → inspeção dos pixels → IA de visão) e a 1ª APROVADA vira a foto do produto no catálogo (nome do cliente, título da loja e código de barras). Embalado sem foto aprovada fica sem foto e vira pedido (sem imagem de IA, sem foto com fundo); IA só para fresco/preparado. Diário `window.__agentesSobreMidia` / console "[agentes SOBRE MÍDIA]".
  - `produto-imagem` (inspeção da IA de visão): nova resposta `nitida` — borrada, pixelada ou com sombra/reflexo forte que esconde o rótulo = recusada; brilho pequeno passa.
  - Agentes na NUVEM: `.github/workflows/pedidos-de-foto.yml` a cada 2 h roda `pedidos-de-foto.mjs` (recorte + conferência dupla BiRefNet) sem o PC; produto que só tem imagem de IA continua sendo procurado e a oficial substitui a da IA.
  - `buscaProduto.ts`: "branco" no arroz é o tradicional; fragrâncias (lavanda, floral, primavera…) são variantes.
- **Teste no sistema (conta de teste, Cartaz Digital):** Fermento Royal 100g, Polpa De Marchi Acerola 100g e Detergente Ypê Neutro 500ml achados nas lojas, recortados, aprovados e gravados; Passatempo e Kicaldo vieram do catálogo; Polpa Caruaru (marca regional, em nenhuma loja aberta) e Omo 1,6kg (só a versão Lavanda nas lojas) viraram pedido. Teste: `buscaNasLojas295.test.ts`.
- **Nuvem sem a chave-mestra:** o GitHub não tem (por decisão do dono) a SUPABASE_ACCESS_TOKEN; `scripts/ops/banco-agentes.mjs` usa SQL no PC e, na nuvem, a API do banco com SUPABASE_URL + SUPABASE_SERVICE_KEY (já cadastradas). `pedidos-de-foto.mjs` usa a mesma busca/escolha do site. Provado: modo nuvem gravou o Detergente Limpol Neutro 500ml (GBarbosa) e marcou o pedido; rotina do GitHub 42764152587 verde.
- **Limites (com o dono):** só acha o que está nas lojas da lista ou no catálogo; marca regional pequena sem loja online aberta continua pedido até alguém enviar a foto; descrição sem a linha do produto ("Papel Neve 12 rolos") não é chutada; a busca do site depende da internet do cliente e do Worker (grátis: 100 mil chamadas/dia).

### F-296 — Encartes e palcos donos de si, efeitos na cor do encarte e galeria de modelos (10/11/2026)
- **Pedido do dono:** os encartes e palcos de outros segmentos mostravam o encarte de MERCADO na edição (no palco da padaria, toda troca de cena passava o mercado); flash e brilho têm de sair na cor do encarte escolhida pelo cliente.
- **Causa:** o documento de todo encarte oficial nascia com o fundo azul do Mega Oferta (`#1e3fd0`) e todo palco com o vermelho do Alerta de Oferta (`#c40f24`); o VÍDEO do carrossel usava sempre `#3a0209` (mercado), que aparece por trás das trocas; flash/clarão/luz eram branco/creme fixos; os dados do encarte oficial (logo, telefone, endereço) eram uma chave só para todos; os ajustes do palco valiam para qualquer fundo; o projeto salvo de uma arte pronta levava o id do modelo "Ofertas da Semana" (a casca do editor).
- **Correção:** `corTema` em cada encarte e palco (documento e vídeo na cor do próprio modelo); `src/lib/studio/corDaArte.ts` (gira a cor pela mesma matriz do `hue-rotate` da tela); `desenharTransicao(..., cor)` e o carrossel do palco pintam flash/clarão/luz/brilho na cor da arte que está saindo; dados do encarte por id (`studio-encarte-oficial-dados-<id>`); palco guarda botão/movimento/ajustes POR FUNDO (`porFundo`); projeto de arte pronta salvo como `arte:<id do encarte>` e modelo criado dela não herda etiquetas da casca.
- **Erro meu no caminho (corrigido no mesmo dia):** entendi o pedido como "redesenhar" e cheguei a gerar artes novas no lugar das originais. O dono reprovou: os originais voltaram byte a byte (`git checkout` das 180 artes) e as artes novas viraram MODELOS COMPLEMENTARES com ids próprios (`<segmento>-em-oferta-<estilo>`), na nova GALERIA DE MODELOS (`GaleriaDeModelos.tsx`) das pastas de encartes e de palco. Composições em `src/lib/studio/composicoesDosSegmentos.ts` (a mesma tabela desenha a arte em `gerar-segmentos.mjs` e monta o modelo); balões novos em `ESTILOS_DE_BALAO`; balão redondo do palco com cores por palco.
- **Testes:** `src/tests/unit/modelosProprios296.test.ts` + Studio/regra (656 passaram).

### F-297 — Palco de ofertas como mesa de edição de vídeo: uma visualização, lateral na altura da arte e linha do tempo embaixo (10/11/2026)
- **Pedido do dono:** a tela de edição do palco tinha DUAS visualizações (a arte animada em cima e, embaixo, a prévia do "Vídeo do palco" com a linha do tempo). Para cortar na linha do tempo era preciso rolar a tela e não se via a arte sendo editada. Quer UMA visualização só (a arte animada, como já era), a lateral direita de botões rolando só na altura da arte, a linha do tempo de largura inteira embaixo (também por baixo da lateral) e a arte menor se for preciso para tudo caber, como nos aplicativos de edição de vídeo.
- **Correção:** `EditorDeVideo` ganhou o modo `mesa` (`src/pages/studioai/VideoEditorPage.tsx`): a prévia (canvas do motor) vai por portal para o lugar da arte do palco e as ferramentas do clipe/texto/música escolhido para o topo da lateral; embaixo ficam só os controles (tocar, dividir, desfazer, salvar, exportar), o adicionar e a linha do tempo. `src/components/studio/PalcoDeOfertas.tsx`: mesa com a altura da tela (`h-[calc(100dvh-96px)]`), grade arte | lateral (no celular em pé também lado a lado), arte medida pela altura que sobra (container query `cqh`), fila de produtos de lado no computador, barra de movimento dentro da lateral. A visualização mostra a ARTE ANIMADA ao abrir; mexer na mesa (tocar, linha do tempo, adicionar) mostra o VÍDEO naquele instante; tocar no vídeo parado abre a edição do produto e do elemento tocado; escolher um produto na fila leva o cursor da linha do tempo para o clipe dele. O editor de vídeo sozinho (/studio/video) não mudou.
- **Conferido no navegador (conta de teste):** computador 1440×900 (em pé e deitada), tablet 820×1180 e celular 390×844: arte, lateral, controles e linha do tempo à vista ao mesmo tempo, sem rolar; tocar num clipe mostra o vídeo e abre as ferramentas dele na lateral; tocar no vídeo abre o produto daquele instante.
- **Testes:** `src/tests/unit/studioMesaDeEdicao297.test.ts` + Studio/regra.
### F-298 — Modelo escolhido ANTES da edição; lateral de edição sem cartão de dica e com textos que cabem (11/11/2026)
- **Pedido do dono:** ao abrir a pasta (ou tocar no cartão de amostra) a pessoa tem de ver os MODELOS para escolher e só depois ir para a edição; a edição não pode ter a galeria "Modelos de palco · toque no modelo que quer editar"; tirar o cartão informativo "Editar elemento"; a lateral de edição mais visível, com textos organizados (não passando dos botões nem quebrando linha torto).
- **Correção:** `EscolhaDeModelo` (`src/components/studio/GaleriaDeModelos.tsx`) é a tela que abre na pasta: modelos grandes com amostra ao vivo (palco já com o que foi editado em cada modelo) e "Editar este modelo"; o escolhido vai no endereço (`?modelo=`, `desenhado` = palco desenhado do mercado), então voltar/recarregar respeitam a escolha. `PalcoDeOfertas` e `PastaDeEncartes` mostram a escolha quando não há `?modelo=`; na edição, "Modelos" volta para a escolha; a lista de fundos saiu da lateral (o cartão virou "Fundo, logo e botão"); no mercado, os encartes extras (`ENCARTES`) também ficam na escolha. O editor de encarte oficial volta para `/studio/pasta/<pasta>?modelo=<id>`. Lateral: um painel emoldurado, mais larga no celular (9fr/11fr), cartões com título que quebra certo, "Troca de cena" em botões que se ajeitam (sem rolagem lateral), "Tudo ao padrão", "Editar elemento"/"Editar produto" só aparecem com algo escolhido, cores do botão uma embaixo da outra quando não cabem e o campo do código da cor que se ajusta (`Cor` em `editor/Paineis.tsx`).
- **Conferido no navegador (conta de teste):** celular 430×900 — nenhum texto passando de botão/campo na lateral (varredura por código), sem rolagem lateral da página; escolha → edição → "Modelos" → escolha no palco e nos encartes (farmácia e mercado); computador 1440×900.
- **Testes:** `src/tests/unit/studioEscolhaDeModelo298.test.ts` + Studio/regra (296 e 297 ajustados).
### F-299 — Uma pasta por segmento (Encartes + Palco de Ofertas), capas em loop e "Editar este modelo" direto na edição (11/11/2026)
- **Pedido do dono:** a tela inicial do Studio tinha dois cartões por segmento (Encartes de X e Palco de Ofertas – X). Agora é UMA pasta por segmento (Mercado, Farmácia, Padaria, Adega, Açougue, Suplementos, Hortifrúti, Pet, Beleza, Eletrônicos, Moda) com as pastas Encartes e Palco de Ofertas dentro. As capas passam em loop como as outras do Studio: o cartão do segmento alterna um modelo de encarte e um de palco; a pasta Encartes passa os modelos de encarte; a Palco de Ofertas passa os modelos de palco; na escolha, os modelos ficam em movimento. "Editar este modelo" vai direto para a tela de edição.
- **Correção:** `src/components/studio/PastaDeOfertas.tsx` (`PastaDeOfertas` + `CartaoDaPastaDeOfertas`, rota `/studio/pasta/ofertas-<segmento>` em `PastaPage.tsx`; `SEGMENTOS_COM_OFERTAS`, `pastaDeOfertasDe` e `SEGMENTO_DA_PASTA_DE_OFERTAS` em `pastasDoSegmento.ts`); `useSlidesDosEncartes` + `CapaDosEncartes` + `encarteEmMovimento` (`EncartesDoStudio.tsx`) e `useSlidesDosPalcos` + `CapaDaPastaPalco` em loop pelos modelos (`PalcoDeOfertas.tsx`, cada palco com o que foi editado nele); `CatalogoPage.tsx` com um cartão por segmento. A escolha de modelo volta para a pasta do segmento. Encarte: `enderecoDoEditorDoEncarte` (`EncarteOficial.tsx`) abre o editor direto, com os produtos/logo/contatos guardados no modelo; o voltar do editor leva à página do modelo (lista de produtos, tamanho e logo). Palco: abre a mesa de edição (F-297). Sem produtos com preço, a escolha do palco passa os produtos de exemplo do segmento.
- **Conferido no navegador (conta de teste):** 11 cartões (um por segmento), capa alternando ENCARTE/PALCO a cada 8 s; pasta Farmácia/Padaria com as duas subpastas em loop (computador e celular lado a lado); escolha do palco com os carrosséis tocando; "Editar este modelo" do encarte → `/studio/editar/...?pronto=1` e voltar → página do modelo.
- **Testes:** `src/tests/unit/studioPastaDeOfertas299.test.ts` + Studio/regra (231, 234, 259 ajustados ao cartão único).
### F-300 — LOCUTOR no SOBRE MÍDIA: 5 vozes da ElevenLabs, nome da loja, roteiro automático e a voz dentro do vídeo (11/11/2026)
- **Pedido do dono:** locução nos vídeos como no concorrente "Vídeo de Ofertas IA" (que usa ElevenLabs, `eleven_v4_turbo`, roteiro abertura + "{produto}, por apenas {preço}!" + fechamento). O usuário escolhe SE quer áudio, escreve o nome da loja, escolhe a voz e "Gerar áudio" faz tudo com as informações já descritas no sistema.
- **Vozes (aprovadas pelo dono após medir e ouvir):** a voz do próprio dono (clone instantâneo, autorizado por ele), Leonardo, Carlos, Aline (farmácia, feminina) e Diego (biblioteca pública da ElevenLabs). Frases de exemplo por segmento em `public/studio/locucao/*.mp3` (Ouvir não gasta crédito). Antes: as vozes de modelos abertos (Chatterbox/Qwen3 no Modal, `scripts/voz/motor_modal.py`) foram REPROVADAS (sotaque estrangeiro) — medição objetiva por semelhança ECAPA em `motor_modal.py::comparar`.
- **Correção:** `src/lib/studio/locucao.ts` (agente locutor: por extenso de preços/medidas/unidades, abertura com "do/da" + nome da loja, fechamento com os avisos obrigatórios de farmácia e adega, textos reescritos pela pessoa nunca trocados); `supabase/functions/studio-locucao` (chave ELEVENLABS_API_KEY só no segredo; cada frase gerada UMA vez e guardada no R2 por hash voz+modelo+texto; teto de 6.000 letras/dia por pessoa, reserva de 2.000 créditos; registro em `studio_locucoes`, migração 20261364); `PainelDeLocucao` na lateral do palco; `projetoDoCarrossel` com `locucao` (cada produto dura o tempo da fala, abertura e fechamento); `mesclarDoPalco` do editor aceita as faixas "loc-".
- **Conferido:** função no ar (2ª chamada da mesma frase volta sem gastar); no navegador: roteiro certo, 5 falas na linha do tempo, MP4 exportado com a voz (som em todo o vídeo).
- **Testes:** `src/tests/unit/studioLocucao300.test.ts`.

### F-301 — Exportação QUADRO A QUADRO em qualidade máxima (TV e painel de LED) (11/11/2026)
- **Pedido do dono:** baixar os vídeos prontos quadro a quadro, na máxima qualidade, para painéis de LED e TV (superior ao concorrente, que grava com Remotion no navegador).
- **Correção:** `MotorDeVideo.exportarQuadroAQuadro` (WebCodecs H.264 High até nível 5.2 + AAC 192 kbps, som misturado fora do tempo real com OfflineAudioContext, cada vídeo posicionado no quadro exato, MP4 com `mp4-muxer` 5.2.1 MIT): "Máxima · TV e LED (Full HD 30 qps, 16 Mbps)", "60 quadros/s (24 Mbps)", "4K (40 Mbps)" e a "Rápida" antiga; a escolha fica guardada.
- **Conferido:** palco 9:16 com locução → MP4 1080×1920, 26,8 s, 39,6 MB, avc1 + mp4a.
### F-302 — Sistema fluido no tablet (Multilaser M10): regente das animações e modo leve automático (11/11/2026)
- **Pedido do dono:** o tablet M10 da Multilaser travava com o sistema; tem de rodar liso em todos os aparelhos.
- **Causa (medida no navegador, 1280×800):** a tela inicial do Studio tinha **22 prévias animadas + 10 carrosséis**, cada uma com o próprio relógio desenhando a arte inteira **60 vezes por segundo**, sem limite, continuando fora da tela e na pausa do fim; cada quadro de encarte custa ~0,6 ms num PC rápido (≈10× mais num tablet simples) → mais trabalho do que o processador do tablet tem. Além disso, etiquetas com desfoque de fundo por cima das artes animadas (desfoque refeito a cada quadro) e brilhos que rodam sem parar.
- **Correção:** `src/lib/studio/regente.ts` — UM relógio para todas as prévias, com ORÇAMENTO por quadro (9 ms; 5 ms no aparelho fraco) e rodízio (muitas prévias à vista = cada uma um pouco mais lenta, nunca a tela travada); 30 qps por prévia (15 no fraco); nada é desenhado fora da tela ou em segundo plano; pausa do fim desenhada uma vez. `PreviaDocumento` usa o regente e densidade 1 no aparelho fraco. Prévia do editor de vídeo: resolução menor e ≈30 qps no aparelho fraco (o MP4 final não muda). **Modo leve** automático (até 3 GB de memória, até 4 núcleos, economia de dados ou "reduzir movimento"): sem desfoque de fundo e sem brilhos/animações decorativas infinitas; `?leve=1` / `?leve=0` / `?leve=auto` força ou volta ao automático (fica guardado no aparelho). Rotas do Player (TV) não mudam.
- **Conferido:** com `?leve=1`: 0 elementos com desfoque, reflexo parado, prévias a 15 qps; palco e editor abrindo sem erro. Testes: `src/tests/unit/regenteAnimacoes302.test.ts` (orçamento, rodízio, qps, segundo plano) + Studio/regra (696 ok).
### F-303 — Capas em VÍDEO leve (loop) e a pasta "Biblioteca de Loop" (12/11/2026)
- **Pedido do dono:** no tablet M10, ao rolar até as pastas, as capas animadas travavam em câmera lenta (mesmo depois do F-302). Ideia dele: gravar os vídeos de capa uma vez, num formato leve, e deixar em loop; e uma pasta "Biblioteca de Loop" no menu para guardar esses vídeos — boa qualidade, extremamente leves.
- **Causa:** as capas eram a própria estrutura dos modelos desenhada ao vivo (quadro a quadro, no processador do tablet), mesmo com o regente.
- **Correção:** `scripts/studio/gravar-capas.mjs` grava, com o Chromium local + ffmpeg, um MP4 por modelo de encarte e de palco (com os produtos e as fotos de exemplo do segmento; módulo `src/lib/studio/gravarCapas.ts`, que não entra no app): H.264 Main 3.1, 360 px de largura, 20 qps, sem som, `-tune animation` (letras e bordas nítidas com menos bits), `veryslow` CRF 27 + imagem fixa JPEG comprimida. **43 vídeos, média 248 KB (máx. 431 KB), 10,4 MB no total.** Índice em `src/lib/studio/capasEmVideo.json`. As capas (cartão do segmento, Encartes, Palco de Ofertas) e a escolha de modelo tocam o vídeo (`VideoDaCapa`: toca só na tela; a imagem fixa aparece na hora); na capa que gira só o vídeo da vez toca (o que sai vira a imagem fixa). Sem vídeo, o desenho ao vivo continua como reserva. Página nova `/studio/biblioteca-de-loop` no menu do Studio (filtro por tipo e segmento, tamanho/duração/resolução, Baixar). Modelo mudou → `node scripts/studio/gravar-capas.mjs --so=<id>` (ou `--todas`).
- **Conferido:** tela inicial do Studio com 0 prévias e 0 carrosséis desenhados ao vivo (antes 22 + 10) e 11 vídeos; Biblioteca de Loop com os 43 vídeos. Testes: `src/tests/unit/capasEmVideo303.test.ts` + Studio/regra (688 ok).
### F-304 — Biblioteca de Loop só para owner/ADM; vídeo criado → Meus Projetos, publicar ou baixar (12/11/2026)
- **Pedido do dono:** a Biblioteca de Loop aparece só para owner e ADM; os outros usuários gravam os próprios vídeos, que vão para Meus Projetos. Na tela de criação/edição o usuário decide: só salvar em Meus Projetos, salvar e publicar numa tela (escolhendo a tela, como já é) ou baixar no aparelho.
- **Correção:** menu do Studio mostra "Biblioteca de Loop" só com `saldo.paga === false` (uso interno = owner/ADM) e a página manda os outros de volta ao Studio. `VideoEditorPage` (vale para o editor de vídeo e para a mesa do palco): depois de criar o vídeo, os botões são **Salvar em Meus Projetos** (projeto editável + MP4 e capa enviados ao R2 na pasta da pessoa, em `dados.videoPronto`), **Salvar e publicar numa tela** (salva e abre a escolha da tela) e **Baixar no aparelho**; o antigo "Salvar na galeria" saiu. `ProjetosPage`: o projeto com vídeo pronto mostra a capa ("vídeo pronto · N s") e "Baixar no aparelho".
- **Conferido (conta de teste):** palco de 1 produto → MP4 1080×1920 8 s → "Salvar em Meus Projetos" → card em Meus Projetos com vídeo pronto e Baixar; capa e MP4 no R2 (200); projeto de teste apagado. Testes: `meusProjetosVideo304.test.ts` + Studio (651 ok).
### F-305 — Capas em vídeo no formato ORIGINAL (9:16 não esticado nem cortado) (12/11/2026)
- **Pedido do dono:** no tablet, as capas 9:16 apareciam ampliadas/cortadas para encher o quadro deitado; cada mídia tem de passar no seu formato e tamanho originais.
- **Causa:** a regra global `video { object-fit: cover !important }` do `src/index.css` (feita para o Player das TVs encher a tela) passava por cima do `object-contain` das capas.
- **Correção:** classe `video-inteiro` (`video.video-inteiro { object-fit: contain !important }`, seletor mais específico) nos vídeos da `CapaQueGira` (modo contain) e do `VideoDaCapa`. O Player não muda.
- **Conferido:** 800×1280: object-fit = contain; encartes e palcos 9:16 inteiros e centralizados nas capas. Teste em `capasEmVideo303.test.ts`.

### F-306 — Passo a passo de criação (fácil no celular) antes da edição de sempre (12/11/2026)
- **Pedido do dono:** quem não sabe editar precisa de um caminho guiado: Studio → pasta do segmento → Encartes ou Palco → modelo → etapas → cai na tela de edição que já existe, preenchida. A estrutura atual fica intacta; na edição, botão "Visualizar vídeo e salvar".
- **Feito:** `src/components/studio/AssistenteDeCriacao.tsx` (etapas com chips, barra fixa Voltar/Avançar/concluir, "Pular para a edição"; a etapa fica no endereço `?assistente=1&passo=N`). Palco: Produtos → Sua loja (nome, logo, formato) → Locução (opcional) → Revisar → "Criar meu vídeo". Encarte: Produtos → Sua loja (logo, contatos, tamanho, prévia) → "Criar meu encarte" (abre o editor de sempre).
- **Na edição do palco:** "Visualizar vídeo e salvar" (`palco-visualizar-salvar`) monta o MP4 na mesa (`exportarAgora`) e mostra Salvar em Meus Projetos / Salvar e publicar / Baixar (F-304); "Passo a passo" reabre o assistente.
- **Conferido:** 390×844 — palco 4 etapas, nome da loja vai para a locução, MP4 1080×1920 exportado; encarte 2 etapas e editor aberto. Teste `assistenteDeCriacao306.test.ts`.

### F-307 — "Editar direto": pular o passo a passo para quem já sabe (12/11/2026)
- **Pedido do dono:** um botão que leva direto à tela de edição que já existe, sem passar etapa por etapa.
- **Feito:** `EscolhaDeModelo` (`GaleriaDeModelos.tsx`) ganhou `aoEditarDireto`: cada modelo mostra "Passo a passo" (principal, abre o assistente) e "Editar direto" (`modelo-editar-direto`). Palco: escolhe o modelo sem `assistente`/`passo` → edição de sempre. Encarte: grava o modelo e abre o editor de sempre na hora.
- **Conferido:** 390×844 — palco farmácia: "Editar direto" abre a edição (sem assistente, com "Visualizar vídeo e salvar"); "Passo a passo" abre a etapa 1; encarte farmácia: "Editar direto" abre `/studio/editar/...`. Textos cabem nos botões. Teste em `assistenteDeCriacao306.test.ts`.

### F-308 — O FUNDO da arte se troca e se mexe (palco e editor de encartes/modelos) (12/11/2026)
- **Pedido do dono:** o modelo é só o começo; a pessoa troca TUDO, inclusive o fundo (background), a logo e os outros elementos, e pode MOVIMENTAR o fundo.
- **Antes:** o fundo era camada travada. No palco só dava para girar o tom; no editor, só a cor por baixo da imagem.
- **Feito:** `src/components/studio/editor/PainelDoFundo.tsx` (um painel só para os dois). Dá para escolher outro fundo da galeria (agrupado por segmento, o da arte primeiro), usar uma imagem do aparelho (reduzida para WebP de até 1920 px e enviada ao R2 em `<usuario>/studio/fundos/`), deixar só cor ou voltar ao fundo do modelo. Movimentos do fundo em `animacao.ts` (`MOVIMENTOS_DO_FUNDO`): Parado, Aproximar devagar, Respirar, Deslizar para os lados, Subir e descer, Luz pulsando. Todos mantêm o fundo maior que a tela, para nunca aparecer borda; valem na tela e no vídeo, e o movimento escolhido repete 2 vezes.
- **Palco:** seção "Trocar o fundo e o movimento dele" no cartão "Fundo, logo e botão" (aberta quando nada está selecionado) e no passo "Sua loja" do passo a passo. Fundo trocado → a logo gravada no fundo antigo sai junto e a logo vira camada visível (`palco.ts`, `fundoTrocado`). Vale nos dois formatos.
- **Editor (`EditorPage`):** tocar fora dos elementos abre o cartão "Fundo" com o mesmo painel. Sem imagem de fundo, a escolhida entra por baixo de tudo. Vale em todos os formatos da arte.
- **Conferido:** 390×844 e 800×1280. Palco farmácia: trocou para o fundo de Suplementos, com a logo da farmácia por cima e "Deslizar" gravado nos dois formatos. Encarte farmácia: fundo de Suplementos, "Aproximar devagar", imagem enviada do aparelho (WebP no R2, carregada de volta) e volta ao fundo original. Teste `fundoDaArte308.test.ts` (movimento nunca mostra borda, arquivos da galeria existem).

### F-309 — Aviso "É promoção?" sumiu; barra do passo a passo sempre no rodapé da tela (12/11/2026)
- **Pedido do dono (foto do celular):** ao tocar em "Colocar no vídeo", aparecia "É promoção? Ligue 'Promoção'…" mesmo com as promoções já marcadas, e o aviso travava o usuário. Lista com produtos em promoção e de preço normal é certa e tem de ser aceita.
- **Causa:** `ProdutosComFotos.aplicar` mostrava o aviso sempre que existia um produto sem preço DE, ou seja, em toda lista mista. O aviso ficava 7 s no rodapé, em cima do Avançar. Além disso, a barra Voltar/Avançar do passo a passo era `fixed` dentro de um pai com `transform` (animação `animate-in` da página), então ia para o FIM do conteúdo e não para o rodapé da tela.
- **Correção:** aviso removido; a linha "de X por Y" continua marcando a promoção sozinha. A barra vai ao `<body>` por portal (no computador, começa depois do menu de 230 px). Com o passo a passo aberto, os avisos sobem para cima da barra (`body.com-barra-fixa` em `src/index.css`).
- **Conferido:** 390×844, lista com um produto em promoção e um de preço normal → nenhum aviso; promoção marcada só no primeiro; barra no rodapé, Avançar livre e etapa 2 aberta. Teste em `assistenteDeCriacao306.test.ts`.

### F-310 — Acervo do Studio: tudo o que os usuários enviam e criam fica no SOBRE MÍDIA, por segmento (12/11/2026)
- **Pedido do dono:** o usuário pode pôr qualquer fundo, logo ou imagem. Tudo o que ele envia e cada vídeo criado e salvo fica guardado no sistema, na pasta do segmento em que foi criado, para virar modelo do SOBRE MÍDIA. Isso acontece sem interromper o usuário.
- **Banco:** migração `20261365_studio_acervo.sql` (aditiva). Tabela `studio_acervo` sem acesso direto; funções `studio_acervo_registrar` (qualquer usuário grava o seu; arquivo repetido não duplica; a mesma criação salva de novo atualiza pela `dados.chave`; teto de 300/dia), `studio_acervo_listar` e `studio_acervo_promovido` (só dono/ADM). Simulado numa transação desfeita: repetido = mesmo registro, criação atualizada, anunciante recusado.
- **Grava (sem aviso, falha ignorada):** `src/lib/studio/acervo.ts` (`guardarNoAcervo`). Entra a logo enviada (`PastaDeLogos`), o fundo enviado (`PainelDoFundo`), a imagem enviada no editor (`EditorPage`) e no palco (botão novo "Adicionar imagem"), o vídeo salvo em Meus Projetos ou na galeria (`VideoEditorPage`, com `mesa.modeloDoVideo` = composição do palco) e a arte/encarte salva (`EditorPage`, com os documentos).
- **Página:** `/studio/acervo` (`AcervoPage.tsx`, menu "Acervo" só para dono/ADM). Filtros por tipo e por segmento. "Abrir no palco" carrega a composição SEM a logo do cliente; "Abrir no editor" abre o encarte/arte, onde "Adicionar ao catálogo" vira modelo do sistema.
- **Transparência:** o Acervo é interno (regra F-195: só dono/ADM veem tudo) e nunca mostra a marca de um cliente a outro. Rascunho de cláusula para os Termos de Uso em `docs/juridico/CLAUSULA_CRIACOES_E_ARQUIVOS.md` (LGPD art. 9º e licença de uso), para o dono revisar.

### F-311 — Leitor de código de barras funcionando: câmera, pistola de qualquer ramo, à mão e bipe (12/11/2026)
- **Pedido do dono (fotos do tablet):** a câmera dava "Não foi possível abrir a câmera" e o botão "Câmera" aparecia sem texto. Pediu leitura correta, bipe igual ao de pistola, pistola de mercado ou de qualquer ramo e digitação à mão.
- **Causas:** (1) `vercel.json` mandava `Permissions-Policy: camera=()`, que bloqueava a câmera no site inteiro; (2) só havia o leitor nativo (Chrome Android), sem nada no iPhone ou no computador; (3) o botão `outline` ficava escuro sobre escuro; (4) não havia bipe, e a pistola só funcionava com o campo selecionado.
- **Correção:** `camera=(self)`. `LeitorDeCodigo.tsx` reescrito: leitor nativo quando ele lê EAN e, senão, ZXing (`barcode-detector@3.2.3`, MIT; o WebAssembly é servido pelo próprio site e só baixa ao abrir a câmera). Câmera contínua (cada produto bipa e entra; o mesmo código parado não repete). Pistola reconhecida em qualquer lugar da tela (teclas com menos de 60 ms entre elas, terminadas em Enter ou Tab), sem roubar a digitação de outro campo. Botão "Adicionar" para digitar à mão. Mensagens claras de câmera bloqueada ou ausente. `src/lib/tabloide/bipe.ts`: bipe de leitura (onda quadrada de 2.730 Hz, 90 ms, com vibração) e bipe de erro (dois tons graves) para código inválido ou produto repetido (`porCodigo`/`adicionarCodigo` devolvem `false`).
- **Conferido:** pistola simulada sem foco: o produto entrou (16 → 17) e tocou o bipe de 2.730 Hz; a repetição deu bipe de erro e o aviso. O ZXing leu do próprio site um EAN-13 desenhado (7891000100103). Botões com texto visível. Sem câmera no navegador de teste: a mensagem certa apareceu. Teste `leitorDeCodigo311.test.tsx`.

### F-312 — Passo a passo do vídeo em 4 etapas, locução automática e prévia em tamanho real embaixo da linha do tempo (15/11/2026)
- **Pedido do dono (fotos do celular):** etapas na ordem 1) informações da empresa, 2) produtos, 3) edição do vídeo (fundos, logos e elementos), 4) locução sincronizada, que o locutor cria lendo tudo o que veio antes e devolve o vídeo em prévia. Na tela de edição, a prévia do vídeo fica em tamanho real embaixo da linha do tempo, com o botão de tocar/pausar no meio, e mostra na hora o que foi editado, mesmo antes de salvar.
- **Passo a passo (`PalcoDeOfertas.tsx`):** etapas `loja` ("Sua empresa": nome, logo, formato), `produtos`, `edicao` (trocar logo, "Adicionar imagem", painel do fundo com movimento e prévia ao vivo, no topo no celular) e `locucao` (`PainelDeLocucao automatica`: botão "Criar a locução do meu vídeo", que liga a locução e gera tudo de uma vez com o nome da empresa, os produtos, os preços e o fechamento; cada produto fica no vídeo o tempo da fala dele, por `comLocucao`). "Criar meu vídeo" abre a edição com a prévia já tocando (`mesa.tocarAgora`).
- **Prévia grande:** `palco-previa-grande`, embaixo da linha do tempo; recebe a tela do editor de vídeo (`mesa.previa`), que acompanha cada mudança da arte, do fundo, dos produtos, dos textos, da música e da locução. Botão `video-play-centro` no meio (meio transparente enquanto toca). A arte editável fica sempre em cima.
- **Conferido (390×844):** etapas na ordem; o nome digitado na etapa 1 aparece na locução da etapa 4; ao criar, a prévia (340×604) ficou embaixo da linha do tempo, tocando; trocar o fundo em cima mudou a prévia na hora, sem salvar. Testes `assistenteDeCriacao306` e `studioMesaDeEdicao297` atualizados.

### F-313 — Código de barras pela CÂMERA DO APARELHO (app de câmera do celular/tablet) (16/11/2026)
- **Pedido do dono:** a câmera que abre tem de ser a do aparelho; quando a pessoa autorizar, ela abre e lê o código de barras.
- **Feito (`LeitorDeCodigo.tsx`):** o botão "Câmera" abre a câmera ao vivo depois da autorização (o aparelho pede "Permitir") e, onde ela não existe ou não foi autorizada, abre direto o app de câmera do aparelho (`<input type="file" accept="image/*" capture="environment">`). A pessoa tira a foto e `lerCodigoDaFoto` lê o código: tenta a foto inteira, depois versões de 1600, 1100 e 800 px e o meio ampliado. Na janela da câmera, o botão "Usar a câmera do aparelho (tirar foto)" está sempre à mão; se a câmera ao vivo falhar, vira o botão amarelo principal, com a explicação.
- **Conferido:** uma foto de 2400×1800 com o código no meio foi lida (EAN 7896004000107), o produto entrou e o bipe tocou. Sem câmera no navegador de teste, a janela mostrou o botão da câmera do aparelho. Teste em `leitorDeCodigo311.test.tsx`.

### F-314 — Regressão: a lateral da edição do encarte sumia no tablet (16/11/2026)
- **Relato do dono:** na tela de edição, os comandos da lateral e os botões de criação sumiram.
- **Causa:** na arte em pé, a grade da edição é `[auto_minmax(0,1fr)]`. A linha do tempo do vídeo (F-293), embaixo da arte, tem largura natural grande e fazia a coluna "auto" da arte crescer até a lateral ficar com 0 px (no tablet de 800 px: `740px 0px`, com a lateral fora da tela). No computador largo não aparecia.
- **Correção (`EditorPage.tsx`):** a barra de movimento e a linha do tempo embaixo da arte em pé seguem a largura da arte (`min-[540px]:w-0 min-[540px]:min-w-full`, `larguraDaArte`). O tablet ficou com `386px 354px` (lateral com Título, Texto, Botão, Retângulo… e Fundo/Vídeo/Camadas), o tablet deitado com `370px 620px` e o celular continua em uma coluna, sem rolagem para os lados. O Palco de Ofertas e o Editor de vídeo foram conferidos e estavam certos.
- **Teste:** `lateralDoEditor314.test.ts`.

### F-315 — Exportar vídeo em qualquer aparelho (o tablet dava "não grava H.264 em 1080×1920") e baixar em qualquer aparelho (16/11/2026)
- **Relato do dono:** no tablet, "Exportar" mostrava que o aparelho não suporta a resolução, e o vídeo não saía. Pedido: corrigir e permitir baixar os vídeos em qualquer aparelho logado.
- **Causa:** a exportação "Máxima" (quadro a quadro, F-301) só tentava H.264 High/Main no tamanho exato. O codificador de muitos tablets Android só grava **deitado** (até 1920×1088), só Baseline/Main e no máximo 30 quadros/s. O vídeo em pé (1080×1920) não tinha alternativa, e aparecia o erro.
- **Correção (`motor.ts`, `escolherCodificacao`):** procura o melhor que o aparelho faz, nesta ordem:
  1. o tamanho pedido, com 12 perfis H.264, do High ao Baseline;
  2. 30 quadros/s no lugar de 60;
  3. o mesmo Full HD **gravado deitado com a marca de giro de 90° no MP4** (`rotation: 90` do mp4-muxer; o quadro é girado no sentido anti-horário e todo player o mostra em pé);
  4. Full HD no lugar do 4K;
  5. 720p.
  Sem H.264 nenhum, a tela grava tocando em WebM (VP9/VP8 por software, `exportar(..., { preferirWebm: true })`), sem erro para a pessoa; só avisa que a tela precisa ficar aberta. Qualquer outra falha da exportação principal também cai nessa gravação.
- **Baixar (`exportar.tsx`):** o link fica na página e o arquivo vive 60 s (antes eram 2 s; vídeo grande podia não sair no celular). No iPhone/iPad abre o "Compartilhar" → "Salvar vídeo". Em Meus Projetos, a extensão segue o arquivo (MP4 ou WebM), em qualquer aparelho logado.
- **Conferido no navegador:** com um "tablet simulado" (só H.264 Baseline/Main até 1920×1088), o vídeo em pé saiu com `avc1.4D0034` girado. Ele abre como 1080×1920, com a imagem no lugar: verde no canto de cima, vermelho em cima, azul embaixo. Sem H.264, saiu `video/webm`. Teste: `exportarEmQualquerAparelho315.test.ts`. Também foi corrigido o teste do menu do F-304, que quebrou quando entrou o Acervo (F-310).

### F-316 — Vídeo de ofertas COM IMPACTO, no padrão do concorrente que gera vídeos com IA (P-34, fase 1) (16/11/2026)
- **Pedido do dono:** focar no concorrente que gera vídeos com IA e locução. O vídeo deve ter:
  - trilha sonora;
  - efeitos de impacto sonoros (sirene, impacto);
  - efeitos visuais com chamas e estrelas passando na frente do fundo;
  - fundo animado.
  O cliente informa os dados e recebe o vídeo PRONTO, funcionando aqui como lá.
- **Trilhas GRATUITAS (Pixabay, autorizadas pelo dono):** 10 faixas em `public/studio/trilhas/` (varejo, funk, forró com sanfona, sertanejo, festa, Black Friday, promoção, ukulele), recodificadas a 128 kbps, com o volume igualado (−14 LUFS) e até 2 min. O ponto de repetição `ate` foi medido no arquivo. Origem e licença em `docs/licencas/TRILHAS_PIXABAY.md`. Cada segmento tem a sua trilha padrão. As 6 trilhas compostas antes na ElevenLabs (~6,1 mil créditos, gastos sem autorização) NÃO entram: ficam guardadas fora do sistema. Regra nova: não gastar crédito da ElevenLabs sem ordem do dono. Os 5 efeitos sonoros já feitos (whoosh, impacto, sirene, brilho, caixa) ficam, sem gasto novo.
- **Tudo editável depois de criado (pedido do dono):** a ABERTURA e o FECHAMENTO ganharam botões na fila e se abrem também tocando a cena no vídeo. Cada elemento (logo, frase, textos, botão, faixas) se edita só naquela cena (`chaveDaCena`: tamanho, posição, cor, fonte, texto, entrada, 2 movimentos e saída). A frase encolhe para caber. Os produtos continuam com a edição de sempre, e o painel de impacto troca trilha, volume, efeitos sonoros e visuais.
- **Efeitos visuais (`efeitosDeImpacto.ts`, desenhados por `desenharDocumento`):** saem iguais na tela, na prévia, nas capas e no MP4.
  - chamas: brasas subindo e o fogo pulsando embaixo;
  - estrelas de 4 pontas passando na frente do fundo;
  - câmera na mão: só o fundo balança;
  - explosão no preço: estrela de 16 pontas girando atrás do balão, na cor do palco com borda amarela; 16 faíscas; brilho passando a cada 3,2 s.
- **Animações novas (`animacao.ts`):**
  - `estourar`: o preço passa do ponto, leva um soco de 18% e assenta;
  - `mola-esquerda` e `mola-direita`: o produto entra com mola, alternando os lados;
  - `chegar-gigante`: a logo da abertura chega em 220%.
- **Troca de cena nova:** `faixa`, uma faixa diagonal na cor da arte com bordas amarelas. A cena troca escondida atrás dela, no vídeo e no carrossel da tela.
- **O vídeo (`palco.ts`):** a ordem é ABERTURA, produtos, FECHAMENTO.
  - Abertura: a logo chegando gigante e a frase "{LOJA} OFERTAS IMPERDÍVEIS" estourando.
  - Fechamento: "APROVEITE! {LOJA}". As duas frases podem ser trocadas no painel.
  - A fala de abertura e a de fechamento ficam nas cenas delas.
  - Efeitos sonoros (`projeto.sons`, que não viram linhas na linha do tempo): sirene na abertura, whoosh em cada troca, impacto quando o preço e a frase estouram, brilho no preço e caixa registradora no fechamento.
  - A trilha é uma linha de música (`trilha-…`) que repete e **abaixa para 30% sob a voz** (`fatorDaVoz`: desce em 0,2 s e volta em 0,35 s).
- **Motor (`video/motor.ts`):** os efeitos tocam na prévia (marcados no relógio do som) e entram na mistura do MP4. Um limitador (compressor a −4 dB, razão 20) fica no fim: o som nunca estoura.
- **Tela:**
  - Painel "Impacto: trilha e efeitos" (`PainelDeImpacto.tsx`): ouvir e escolher a trilha, volume, efeitos sonoros, efeitos visuais e as frases da abertura e do fechamento.
  - Tudo vem LIGADO e fica guardado por modelo (em `movimento.impacto`). O que o cliente escolheu à mão continua valendo.
  - O painel aparece no passo 3 do passo a passo e na lateral da edição.
  - No fim do passo a passo, o vídeo é **entregue pronto**: o MP4 se monta sozinho, com Baixar, Salvar e Publicar.
- **Conferido no navegador:**
  - quadros da abertura (frase e logo), do preço (estrela, faíscas e brilho), das chamas e estrelas, e da faixa diagonal no meio da troca;
  - MP4 real de 12,7 s (abertura, 2 produtos e fechamento), com a trilha e 10 efeitos sonoros nos instantes certos, lidos de dentro do arquivo.
  - Teste: `videoComImpacto34.test.ts`. Os testes antigos do palco passaram a conferir o palco com o impacto desligado, que continua existindo.

### F-317 — Logos 3D de campanha caindo do céu, quebrando a parede e pegando fogo + faixa para a direita + sem "YOUR LOGO" (16/11/2026)
- **Pedido do dono:** logos 3D gigantes como as dos vídeos de impacto do concorrente: caem de cima, batem no centro quebrando a parede, com som de impacto, e ficam pegando fogo (Fecha Mês, Queima de Estoque…). Gravar e anotar tudo do concorrente. Tirar o "YOUR LOGO" da placa vermelha (fica só "OFERTAS"). A faixa "ALERTA DE OFERTA" deve passar para a direita.
- **Catálogo:** `docs/CATALOGO_IMPACTO_CONCORRENTE.md`, com os 16 vídeos, logos, entradas, efeitos, cenários, segmentos, o anúncio de produto e o locutor.
- **Logos de campanha (nossas):** 10 campanhas em `logo3d.ts` (`CAMPANHAS_DE_IMPACTO`): Fecha Mês com o mês, Queima de Estoque, Black Friday, Esquenta, Fim de Semana, Mega Saldão, Dia de Economizar, Aniversário, Inauguração e Só Hoje. Todas aceitam complemento e usam dourado e vermelho FORTES. A arte guarda a "receita" (`logo3d:` + config) e desenha na hora: sem arquivo e editável.
- **Entrada `cair-do-ceu`:** a logo vem gigante e inclinada, acelerando, bate, achata e assenta. Na batida (`efeitosDeImpacto.ts`):
  - câmera tremendo;
  - clarão e poeira;
  - rachaduras curtas e recortadas com lava, em volta da batida;
  - blocos de concreto voando por trás da logo;
  - fogo atrás da logo, com brasas.
  Sons: whoosh na queda e impacto na batida.
- **Na abertura:** a logo da campanha fica na parte de cima e a frase embaixo. No fechamento ela entra com zoom.
- **Painel de impacto:** escolha da campanha (padrão: Fecha Mês), mês ou complemento, e os botões "Logo caindo e quebrando" e "Fogo na logo".
- **Faixa do Alerta de Oferta:** `letreiro.sentido = 'direita'`.
- **"YOUR LOGO":** apagado das 4 imagens `alerta-de-oferta-*.webp`, pintado com o vermelho da própria placa. A borda amarela e o botão OFERTAS ficam.
- **Teste:** `videoComImpacto34.test.ts` (11 casos).

### F-318 — Locutor no ESTILO IMPACTO, o varejo de TV aberta (16/11/2026)
- **Pedido do dono:** o anúncio no estilo do locutor dos vídeos de impacto: "só essa semana", "preço baixo é aqui".
- **Feito (`locucao.ts`):** o roteiro tem `estilo: 'impacto'` e o painel da locução usa esse estilo.
  - Abertura: "Atenção, atenção! Só essa semana, no {LOJA}: preço baixo é aqui!"
  - Cada produto abre com uma chamada que muda ("Olha só!", "E tem mais!", "Corre que é pouco!", "Preço no chão!"…) + o nome + "por apenas" + o preço.
  - Fechamento: "Pode rodar a cidade inteira: preço baixo é aqui, no {LOJA}! Só essa semana!" (farmácia e adega mantêm o aviso).
  - O que a pessoa reescreve continua valendo. O servidor só fala o texto recebido e não muda nada.
- **A voz:** identificar uma pessoa pela voz e copiar a voz de um locutor real sem autorização dele está fora do que fazemos (direito de personalidade e risco jurídico). A biblioteca da ElevenLabs foi consultada sem gastar crédito: das vozes brasileiras de propaganda, **Leonardo** (varejo) e **Diego** (comercial) já estão no sistema. Victor Pinho e Weverton (enérgicos) ficam para o dono ouvir e aprovar.

### F-319 — Efeitos de impacto REAIS (filmagens), iguais aos do concorrente (16/11/2026)
- **Pedido do dono:** os efeitos de impacto realistas, iguais aos vídeos do Instagram do concorrente, e o motor de criação igual ou melhor. Autorizou baixar e fazer tudo.
- **Causa:** o fogo, as explosões e a fumaça do concorrente são filmagens de efeito sobre fundo preto. Os nossos eram desenhados por código e não chegavam nesse realismo.
- **Filmagens:** 14 do Pixabay, pela API oficial (licença de uso comercial gratuito; ficha em `docs/licencas/EFEITOS_PIXABAY.md`).
  - Cortadas no trecho do efeito, cor corrigida (fogo laranja vivo) e laço sem emenda no fogo, nas brasas e no raio.
  - 1280 px, 30 qps, H.264 sem quadros B, quadro-chave a cada 5. São 13 MB no total, em `public/studio/efeitos/`, com pôster `.webp`.
- **Motor:** camada nova `efeito` (`documento.ts`), com efeito, inicio, repetir, duracao, velocidade, mistura, ancora e espelhar. Código em `src/lib/studio/efeitosReais.ts`.
  - **Recorte do preto pela placa de vídeo (WebGL):** a opacidade vem do brilho e a cor fica viva por cima da arte. O modo "tela" deixava uma névoa clara sobre o vermelho.
  - **Bordas:** esfumadas em todo efeito; nas explosões o fogo some em elipse.
  - **Âncora:** com `ancora: 'baixo'`, o fogo nasce no chão da caixa.
  - **Prévia:** o vídeo do efeito acompanha o relógio. Parado, ele vai ao ponto e redesenha sozinho (`aoEfeitoPronto`). No máximo 12 tocadores, e os parados são devolvidos.
  - **Exportação (MP4):** `modoExatoDosEfeitos` + `posicionarEfeitos`. Os quadros vêm do decodificador em sequência (`video/decodificarEfeito.ts`, leitor de MP4 + WebCodecs), sem "pular" o vídeo a cada quadro; sem WebCodecs, volta ao modo de pular.
  - **Toque na arte:** `camadaNoPonto` escolhe primeiro os outros elementos.
- **Palco (automático, `comEfeitosReais` / `vinhetaDoPalco`):**
  - Brasas na frente do fundo (luz somada) e fogo no chão na beirada de baixo.
  - Bola de fogo atrás do preço quando ele estoura.
  - Na batida da logo de campanha: explosão de fogo e poeira atrás, labaredas por trás e chamas na frente da parte de baixo. Tudo segue o tamanho visível da logo, em pé e deitado.
  - O sombreado da cratera e as rachaduras desenhadas também passaram a seguir esse tamanho.
  - As chamas e a explosão desenhadas saem quando os efeitos reais estão ligados.
  - Botão "Efeitos reais" no painel de impacto (`impacto.reais`, padrão ligado).
- **Editor:** cartão "Efeito" (`PropsEfeito` em `Paineis.tsx`).
  - Galeria com pôsteres, por grupo.
  - Começo, laço e duração, velocidade, transparência, recorte, luz suave ou luz forte, e espelhar.
  - Mover, aumentar e girar como qualquer elemento. O efeito acompanha os dois formatos (`sincronizar.ts`).
- **Prova:**
  - Quadros exatos em pé e deitado, no palco oficial e no desenhado, num Chrome automático.
  - Prévia tocando com a conta de teste.
  - MP4 exportado pelo motor real com os efeitos.
  - Custo na exportação, num PC sem placa de vídeo (WebGL por software): de 52 s para 89 s em 12,7 s de vídeo. Com GPU o recorte é leve. No aparelho fraco, a prévia recorta em tamanho menor.
- **Testes:** `efeitosReais319.test.ts`; `videoComImpacto34.test.ts` atualizado.

### F-320 — Vídeo de impacto igual ao do concorrente: sons medidos, fundo sem nada dobrado, quebra real e locutor de rádio (16/11/2026)
- **Pedido do dono (sobre o MP4 do F-319):**
  - o alarme e o som da batida da logo não eram iguais aos do concorrente;
  - a "listra quebrando" estava horrível;
  - uma linha branca aparecia embaixo do NOVEMBRO;
  - as fitas apareciam em cima de outra fita e o botão OFERTAS em cima de outro botão;
  - quer só UMA fita em cada lugar, os efeitos sonoros e visuais iguais aos do concorrente e o locutor junto, num teste curto. Tudo isso para todo vídeo.
- **Causas:**
  - **Fitas e botão dobrados:** os fundos `alerta-de-oferta-{v,h}(-st).webp` tinham as 3 fitas e o contorno do botão GRAVADOS. A câmera na mão balança o fundo, mas a nossa fita animada e o nosso botão ficam parados, por isso apareciam dobrados.
  - **Linha embaixo da logo:** com `ancora: 'baixo'`, a base do efeito não esfumava.
  - **Rachaduras:** eram linhas desenhadas.
  - **Sirene:** era um "uiu-uiu" repetido, cheio de harmônicos. A do concorrente é um único tom 600→2.230→620 Hz em 3,5 s.
  - **Impacto:** era só um grave fraco, sem estalo.
- **Como os sons foram identificados** (`docs/SONS_DO_CONCORRENTE.md`):
  - o canal lateral (L−R) apaga a voz e deixa os efeitos;
  - as batidas foram agrupadas pela impressão digital de 8 faixas;
  - o concorrente usa o MESMO som de concreto nos textos e na logo atravessando o concreto (72–78% iguais), e outro na logo explodindo em pedras;
  - 68 efeitos gratuitos do Pixabay foram comparados (nenhum é o arquivo dele) e as nossas batidas foram montadas em camadas: concreto 69–72%, logo 62%, sendo que as do próprio grupo dele se parecem 53–55% entre si.
- **Correções:**
  - **Fundos limpos** por convolução normalizada só com o vermelho, e linha a linha no lugar do botão (script na pasta de trabalho, `limpar-fundo.cjs`).
  - **Efeito:** a base sempre esfuma (o fogo do chão passa da tela).
  - **`quebraReal`:** sem rachadura, bloco ou poeira desenhados, só o tremor e o clarão. Cacos reais (`estilhacos.mp4`, o trecho dos cacos voando) entram na frente da logo.
  - **Abertura** (`QUEDA_DA_LOGO`, `BATIDA_DA_LOGO` = 1,6 s, abertura de 3,6 s): sirene de 0 a 3,5 s, subida terminando na batida, `impacto` na logo e `concreto` na frase e em cada preço.
  - **Sons novos** em `public/studio/sons` (`?v=2`), feitos por `scripts/studio/sintetizar-sons.mjs` e `montar-sons-de-batida.mjs`; licenças em `docs/licencas/SONS_PIXABAY.md`.
  - **Locutor:** `vozDeRadio` (passa-alta 90 Hz, +3,5 dB em 3 kHz, brilho e compressor 4:1) na prévia e no MP4. Na `studio-locucao`, `estilo: 'impacto'` usa `AJUSTE_IMPACTO` (stability 0,3, style 0,6, speed 1,08) e um endereço de arquivo próprio, sem regerar o que já existe.
  - **Defeito achado no teste:** a fala recém-gerada respondia erro no 1º acesso e o MP4 saía SEM a voz da abertura. Agora há 3 tentativas no MP4 e mais uma na prévia.
- **Prova:**
  - vídeo de teste exportado pelo motor real: abertura + 2 produtos + fechamento, com locutor, 28,6 s;
  - quadros e espectros conferidos;
  - 341 letras da ElevenLabs gastas só nas 4 falas do teste, pedido pelo dono.
- **Testes:** `impactoIgualConcorrente320.test.ts`; `videoComImpacto34.test.ts` atualizado.
- **Falta:**
  - som próprio para a bola de fogo (nenhum candidato passou de 44%);
  - os 2 vídeos que o dono citou não chegaram à conversa.

### F-321 — Editor de Áudio completo no Studio, só owner/ADM (18/11/2026)
- **Pedido do dono:** editor de áudio profissional no menu do Studio, visível só para owner/ADM, para editar, cortar, adicionar e baixar. Durante o trabalho ele pediu também ferramentas de corte, setinhas de voltar/avançar, enviar áudio do aparelho e baixar o editado.
- **O que foi feito** (`/studio/editor-de-audio`; a página volta ao início do Studio para quem não for owner/ADM, pela regra `paga === false` do Acervo):
  - **Faixas:** várias faixas, cada uma com nome, volume, posição E/D, mudo e solo.
  - **Clipes:** volume e fades próprios; mover arrastando a barra, inclusive para outra faixa; aparar pela borda; ímã nas pontas.
  - **Cortes:** Tesoura (clica e corta), Cortar trecho, Dividir, Apagar (o resto anda para trás), Manter trecho, Silenciar e Inserir silêncio.
  - **Copiar e colar:** copiar/colar com inserção e Duplicar; a opção "Todas as faixas" vale para editar tudo junto.
  - **Histórico:** Voltar e Avançar (até 150 passos) e atalhos de teclado.
  - **Adicionar som:** enviar arquivos do aparelho ou arrastar para a faixa (MP3/WAV/OGG/M4A/AAC/FLAC/WEBM/MP4); gravar pelo microfone, com a opção de ouvir o projeto enquanto grava; sons e trilhas do Studio; bipe.
  - **27 efeitos com prévia:** volume, normalizar, compressor, limitador, porta de ruído, fades com 4 curvas, EQ de 5 faixas, paramétrico, passa-alta e passa-baixa, telefone, voz de rádio, eco, reverberação, coro, distorção, megafone, posição, mudar o tom sem mudar a duração, velocidade sem mudar o tom (WSOLA), velocidade e tom juntos, de trás para frente, fase, mono, trocar canais, DC e aparar silêncio.
  - **Medidor:** pico E/D e volume geral.
  - **Zoom:** até a amostra; Ctrl+roda dá zoom.
  - **Baixar:** MP3 128/192/320 (lamejs) ou WAV 16/24/32 bits, 44,1 ou 48 kHz, mono ou estéreo, projeto ou seleção, com opção de normalizar. O que se ouve é o que se baixa: o mesmo grafo serve para tocar e para gerar o arquivo.
  - **Salvamento:** a edição fica salva sozinha no IndexedDB do aparelho e volta ao recarregar.
- **Site:** `Permissions-Policy` passou a `microphone=(self)`, porque estava bloqueado e a gravação não funcionaria.
- **Defeito achado no teste:** a altura do toque era lida por `offsetY`, que falha com a tela em escala, e um arrasto na onda podia mover o clipe. Agora é medida por `clientY` menos o topo da pista.
- **Prova no navegador** (conta de teste owner), com uma trilha do Studio de 1:57:
  - marcar trecho e apagar: ficou 1:55;
  - Voltar e Avançar funcionaram;
  - aplicados tom, reverberação, compressor, EQ, eco, velocidade e voz de rádio;
  - a Tesoura cortou;
  - ao recarregar, a edição voltou;
  - baixou MP3 (2,77 MB, 192 kbps) e WAV (20,3 MB).
- **Testes:** `editorDeAudio.test.ts` (15).

### F-322 — Pasta de Áudios e nome ao salvar no Editor de Áudio (18/11/2026)
- **Pedido do dono:**
  - trocar o nome ao salvar e ao baixar;
  - uma pasta de áudios para rever, reeditar e salvar uma nova edição em cima.
- **O que foi feito:**
  - **Botão "Salvar":** abre uma janela com o nome do áudio e o nome de cada faixa. Para um áudio que já está na pasta, oferece "Salvar por cima (versão N+1)" e "Salvar como novo".
  - **Selo:** "na pasta · vN" ao lado do nome.
  - **Botão "Pasta de Áudios":** lista nome, duração, faixas, versão e data. Ações: Abrir e editar, renomear tocando no nome, Duplicar, baixar MP3 sem abrir e Apagar (com confirmação).
  - **Onde fica:** no IndexedDB do aparelho (`guardar.ts`, banco versão 2: lojas `pasta` com a lista leve e `pasta-dados` com faixas + sons).
- **Prova no navegador** (conta de teste owner):
  - salvou "Chamada Fecha Mês" (v1), editou e salvou por cima (v2);
  - "Novo" limpou a tela;
  - duplicou;
  - baixou o MP3 da cópia;
  - "Abrir e editar" trouxe as 2 partes de volta.
- **Recusado (registro):** o dono pediu também um mecanismo para que áudios tirados do Instagram, Facebook, YouTube etc. não fossem reconhecidos por ninguém nem por nenhuma ferramenta, e passassem a constar como originais da SOBRE MÍDIA com direitos reservados. Não foi feito, porque serve para burlar a detecção de direitos autorais e reivindicar autoria de obra de terceiros.
- **Testes:** `editorDeAudio.test.ts` (16).

### F-323 — Editor de Áudio no celular + marca "Editado no SOBRE MÍDIA Studio" (18/11/2026)
- **Pedido do dono:**
  - editor responsivo no celular, "profissional, com os botões tudo visível, fluido como os grandes apps";
  - os áudios "codificados e salvos como áudio da SOBRE MÍDIA, para marcar que foram editados no Studio e usar dentro do Studio".
- **Celular** (`useCelular`, até 767 px, `data-modo="celular"`):
  - **Topo:** nome, Salvar, Pasta e Baixar.
  - **Linha:** posição, trecho marcado, medidor e zoom.
  - **Linha do tempo:** com cabeçalho de faixa enxuto (cor, nome, M e S). Dois toques no nome abrem os ajustes.
  - **Doca fixa embaixo:** Voltar, início, tocar (grande), parar e Avançar.
  - **Abas:** Cortes (Tesoura, Marcar, Mover, Cortar trecho, Apagar, Dividir, Manter, Copiar, Colar, Duplicar, Silenciar, +silêncio, Marcar tudo, Repetir, Ímã, Todas), Adicionar (Enviar do aparelho, Gravar, Sons do Studio, Faixa nova, Bipe, Projeto novo), Efeitos (folha) e Faixa (folha com faixa, clipe, volume geral e silêncio).
  - **Gestos:** dois dedos = zoom de pinça e rolagem (cancela o gesto de um dedo e desfaz o arrasto pela metade); régua com `pan-x`.
- **Defeito achado no teste:** `setPointerCapture` lança erro com um toque já solto e derrubava a tela inteira. Agora passa por `capturar()`, com try/catch.
- **Marca** (`arquivos.ts`):
  - **MP3:** ID3v2.3 com TIT2, TSSE, TENC, COMM e TXXX `SOBREMIDIA_EDICAO` (JSON com nome, código, versão e data).
  - **WAV:** LIST/INFO com INAM, ISFT, ICMT, ICRD e ISBJ.
  - **Reconhecimento:** `lerMarcaDoStudio` reconhece a marca mesmo com o arquivo renomeado, e o editor avisa e usa o nome da marca.
  - **Limites:** a marca é VERDADEIRA (registra a edição). Não há campo de copyright e nada que disfarce o conteúdo; o pedido anterior de esconder a origem segue recusado (F-322).
- **Prova no navegador** (375×812, conta de teste owner):
  - tela sem vazar para os lados;
  - pinça: largura ×4;
  - um dedo marca o trecho;
  - folha de Efeitos abre;
  - baixou o MP3 marcado (começa com ID3), que, renomeado e aberto de novo, foi reconhecido: "Minha edição foi editado no SOBRE MÍDIA Studio (versão 1)".
- **Testes:** `editorDeAudio.test.ts` (18).

### F-324 — Linha amarela acompanha o som; dedo rola, segurar marca; triângulo do cursor (18/11/2026)
- **Pedido do dono:**
  - a linha amarela não acompanhava a reprodução;
  - passar o dedo criava uma faixa branca (seleção) em vez de andar pelo áudio; marcar só ao segurar e arrastar;
  - quer um triângulo ▼ na linha para arrastar o cursor, com o áudio aparecendo ao chegar na borda.
- **Causa da linha:** `tocar` guardava o `posicionarLinha` do começo do play, com a rolagem do momento em que apertou tocar. Quando a tela rolava sozinha, a linha era calculada fora da tela e ficava invisível (opacidade 0). Agora usa `area.scrollLeft` e `zoomRef` de agora.
- **Dedo** (`esperarDedo`):
  - andou 9 px → `rolar` (horizontal e vertical, à mão, porque a pista usa `touch-action: none`);
  - parado 380 ms → liga a ação (seleção, mover pela barra, aparar pela borda) e vibra;
  - soltou antes → toque: cursor e clipe; com o som tocando, pula para lá;
  - a borda para o dedo é o dobro da do mouse;
  - a ferramenta Mover continua imediata;
  - a Tesoura corta no toque.
- **Triângulo:** filho da linha, `pointer-events: auto`. Arrastar move o cursor. Perto da borda (36 px) a tela rola sozinha, até 16 px por quadro e mais rápido quanto mais perto, e o cursor vai junto. Se o som tocava, volta a tocar de onde soltou.
- **Prova no navegador** (375×812):
  - tocando, a linha ficou visível e a tela rolou (0 → 186 → 372);
  - deslizar rolou 600 → 720 sem marcar;
  - segurar e arrastar marcou 9,75 → 11,25 s;
  - toque só pôs o cursor;
  - o triângulo na borda rolou 720 → 984, com o cursor em 15,36 s.
- **Testes:** `editorDeAudio.test.ts` (21).

### F-325 — Cortar o clipe na linha amarela e arrastar a parte para qualquer lugar (18/11/2026)
- **Pedido do dono:**
  - com a linha amarela em qualquer ponto, "cortar" tem que cortar o clipe;
  - poder escolher a parte e apagar, ou arrastar para o meio, para o fim, para a faixa de baixo, ou para baixo criando uma faixa nova.
- **Antes:** "Cortar trecho" sem trecho marcado tirava o clipe INTEIRO, e no dedo o arrasto só funcionava pela barra fina do clipe.
- **Agora:**
  - **`cortar`:** sem trecho marcado, divide no cursor (na faixa escolhida; senão, em toda faixa com áudio ali). Com trecho marcado, continua tirando o trecho para colar. O botão passou a se chamar "Cortar".
  - **Dedo:** num clipe JÁ escolhido (tocado), segurar em qualquer ponto arrasta.
  - **`aplicarMover`:** leva para outra faixa ou, na área `data-nova-faixa` que aparece embaixo durante o arrasto, cria UMA faixa nova "(parte)".
  - **`rolarArrastando`:** na borda, rola a tela na horizontal e na vertical.
  - **`soltarClipe`:** se a parte cair em cima de outro áudio, `abrirEspaco` empurra o resto e a parte entra no meio. A faixa "(parte)" que ficou vazia sai.
- **Prova no navegador** (375×812, trilha de 1:57):
  - cortou em 2 s;
  - apagou a parte e Voltar a trouxe de volta;
  - um 2º corte em 4 s; a parte do meio desceu e virou faixa nova;
  - voltou para o meio da faixa 1, empurrando o resto, e a faixa "(parte)" sumiu;
  - arrastada até a borda, a tela rolou sozinha (1236 px) e a parte entrou em 17,7 s.
- **Testes:** `editorDeAudio.test.ts` (24).

### F-326 — A linha amarela inteira pega o cursor; o áudio acompanha na borda (18/11/2026)
- **Pedido do dono:** ao pegar a linha amarela (ou o triângulo de cima, grudado nela) e chegar na borda da tela, o áudio tem que acompanhar.
- **Causas:**
  - só o triângulo pequeno pegava o cursor; encostar na linha caía no gesto de ROLAR a faixa, que anda no sentido contrário;
  - a área da borda era estreita (36 px);
  - a rolagem dependia só da animação do navegador.
- **Correções:**
  - uma faixa invisível de 24 px ao longo da linha inteira pega o cursor;
  - o triângulo ficou maior (26×18) e continua no topo da linha;
  - a borda passou a ter até 64 px (18% da largura) e a rolar até 24 px por quadro;
  - `passoDaBorda` também roda a cada movimento do dedo se a animação atrasar mais de 60 ms;
  - a linha escondida usa `visibility: hidden`, para não pegar toque fora da área.
- **Prova** (375×812): a linha foi pega no meio da faixa e levada até a borda; o áudio rolou 1.529 px e o cursor foi a 22 s, com a linha visível.
- **Testes:** `editorDeAudio.test.ts` (26).

### F-327 — Rolagem na borda mais rápida, acelerando (18/11/2026)
- **Pedido do dono:** mais rápido.
- **O que mudou** (`velocidadeNaBorda`):
  - a rolagem na borda (cursor e arrasto de clipe) começa em ~24 px por quadro e acelera até ~80 px por quadro em 1,5 s segurando;
  - a borda do arrasto de clipe passou a ter até 64 px;
  - a seleção na borda anda 40 px.
- **Testes:** editorDeAudio.test.ts (27).

### F-328 — Biblioteca de Áudios no sistema da SOBRE MÍDIA, rascunhos e Nova edição (18/11/2026)
- **Pedido do dono:**
  - os áudios salvos não apareciam na biblioteca;
  - a edição tem que ficar na tela; muito tempo parado começa do zero, com a opção de voltar de onde parou;
  - salvou → tela do zero;
  - botão "Nova edição" que guarda a de agora como rascunho;
  - guardar "on-line no sistema da SOBRE MÍDIA".
- **Causa:** a Pasta (F-322) ficava no IndexedDB de cada aparelho, por isso não aparecia em outro aparelho.
- **Feito:**
  - **Banco:** tabela `studio_audio_edicoes` (migração 20261366, aplicada; RLS só do dono; tipo salvo/rascunho; faixas e clipes em jsonb).
  - **Sons:** em WAV 16 bits no R2, em `{usuario}/studio-audio/{som}.wav`, pelo `get-upload-url`; cada som vai uma vez só. Arquivo `src/lib/studio/audio/sistema.ts`.
  - **Salvar:** vai para Salvos (por cima = versão+1) e limpa a tela.
  - **Nova edição:** guarda o da tela como rascunho, limpa a tela e mostra o aviso "Voltar a editar de onde parei".
  - **Parado:** 30 min sem editar (com a tela aberta ou ao reabrir) dá o mesmo resultado.
  - **Biblioteca:** abas Salvos/Rascunhos; abrir, continuar, MP3, duplicar, renomear e apagar. Os antigos que ficaram só no aparelho aparecem num bloco à parte.
- **Prova no navegador** (conta de teste owner):
  - salvar enviou para o sistema e limpou a tela;
  - Nova edição gerou o rascunho e o aviso;
  - "Voltar" reabriu o rascunho;
  - a Biblioteca mostrou Salvos (1) e Rascunhos (1);
  - o salvo abriu baixando os sons do R2;
  - parado há 40 min, ao recarregar, a tela começou do zero com o aviso.
  - Os dados do teste foram apagados.
- **Testes:** editorDeAudio.test.ts (29).

### F-329 — Editor de Áudio: a tela ficava grande e cortada no iPhone depois de salvar (18/11/2026)
- **Pedido do dono** (foto do iPhone): depois de salvar, a tela de edição perdia o tamanho de celular e ficava cortada dos lados.
- **Causa:** o campo "Nome do áudio" da janela Salvar abre com foco e tem letra de 14 px. O Safari do iPhone dá zoom automático em campo com menos de 16 px e não volta.
- **Correção:** no modo celular, todo input, select e textarea do editor (incluindo as janelas) usa 16 px (`[&_input]:!text-base`).
- **Testes:** editorDeAudio.test.ts (30).

### F-330 — Editor de Áudio sem som no iPhone e zoom ao salvar (18/11/2026)
- **Pedido do dono:** o editor parou de tocar; áudios novos sem som; o zoom ao salvar continuava.
- **Causas do som:**
  - cada arquivo aberto criava um AudioContext de verdade, só para ler. O iPhone aceita poucos ao mesmo tempo e, depois de alguns, o tocador do play não nascia;
  - o tocador fechado ou adormecido pelo iOS não era recriado;
  - no silencioso o iOS cala o Web Audio.
- **Correções do som:**
  - a leitura usa OfflineAudioContext;
  - o `contexto()` recria o tocador se estiver fechado e acorda no toque com 1 amostra muda;
  - `navigator.audioSession.type = 'playback'` faz tocar no silencioso.
- **Correção do zoom:**
  - os campos usam 16 px exatos;
  - no iPhone, o viewport ganha `maximum-scale=1` só enquanto o editor está aberto e volta ao sair.
- **Prova:** 5 áudios abertos seguidos e o play tocando (o relógio foi a 1,41 s em 1,5 s).
- **Testes:** editorDeAudio.test.ts (31).

### F-331 — Editor de Áudio no celular: tocar escolhe o clipe, arrastar move na hora (19/11/2026)
- **Pedido do dono:**
  - mover o clipe não obedecia;
  - Marcar não marcava o clipe certo;
  - Tesoura sem função;
  - quer: tocar em qualquer clipe = escolher; mais facilidade.
- **Agora no dedo:**
  - **toque num clipe:** escolhe na hora e põe a linha amarela ali;
  - **arrastar o clipe:** move depois de 8 px, sem segurar antes; para outra faixa ou faixa nova;
  - **borda do clipe:** apara;
  - **espaço vazio:** deslizar rola e tocar põe o cursor;
  - **régua:** rola.
- **Botões:** saíram Tesoura, Marcar e Mover. Entraram "Marcar trecho" (liga/desliga: arrastar marca) e "Desmarcar". "Cortar" corta na linha amarela.
- **Prova no navegador** (375×812):
  - toque pôs o cursor em 2 s e Cortar dividiu;
  - arrastar moveu a parte 1 s;
  - toque não moveu;
  - o vazio rolou 100 px;
  - Marcar trecho marcou sem mover;
  - Desmarcar limpou.
- **Testes:** editorDeAudio.test.ts (32).

### F-332 — Por que os comandos do Editor de Áudio falhavam no celular + teste completo antes de publicar (19/11/2026)
- **Pedido do dono:** "quero que não aconteça mais falhas"; os comandos paravam sem explicação.
- **Por que falhava:**
  - as regras de toque mudaram a cada pedido e os botões antigos (Tesoura, Marcar, Mover) brigavam com as novas;
  - eu testava com toques simulados e com a animação da tela PARADA, então a rolagem automática da borda nunca rodava no meu teste.
- **O teste novo achou 2 defeitos reais:**
  1. **O clipe "fugia".** Ao arrastar um clipe, a borda que rola sozinha pegava 18% da faixa estreita do celular, e o clipe ia além de onde o dedo soltou. Agora: 28 px, e só rola com o dedo parado ali por 0,3 s. O mesmo vale para rolar para cima e para baixo, e nunca em cima da área "faixa nova".
  2. **O clipe não ia para outra faixa nem criava faixa nova.** Depois do toque, a linha amarela fica embaixo do dedo, e a busca pelo que está embaixo do dedo achava a linha. Agora usa `elementsFromPoint`, que olha através dela.
- **Teste completo:** `scripts/ops/testar-editor-audio.mjs`, Playwright 375×812 com toque, conta de teste. Faz 18 passos:
  - abrir, tocar, Cortar, Voltar/Avançar;
  - arrastar, toque, rolar, Marcar trecho e Desmarcar, Apagar;
  - faixa nova, PLAY, linha amarela na borda;
  - Salvar e Biblioteca, Nova edição e Voltar;
  - nenhum erro de tela.
  - Ele apaga o que criou. Agora: 18/18.
- **Regra:** rodar antes de publicar qualquer mudança no editor.

### F-333 — Passar o dedo no clipe rola a linha do tempo; só segurar e arrastar move (19/11/2026)
- **Pedido do dono:** passar o dedo no clipe não pode arrastar o clipe; deve rolar como a régua. Só clicar, segurar e arrastar move.
- **Feito:** no dedo (fora do "Marcar trecho"), o toque no clipe e na borda passa por `esperarDedo`:
  - andou 9 px → rola;
  - parado 380 ms → move ou apara (vibra);
  - soltou antes → escolhe o clipe e põe a linha amarela.
- **Teste completo** `testar-editor-audio.mjs`, com 19 passos, incluindo "passar o dedo no clipe rola e o clipe não vem junto" e "segurar e arrastar move": 19/19.

### F-334 — Tocar fora do clipe desmarca na hora (19/11/2026)
- **Pedido do dono:** o clipe escolhido (branco) continuava escolhido ao tocar em outras coisas.
- **Feito:**
  - um toque em qualquer lugar fora do clipe (régua, vazio, resto da página) tira a escolha;
  - os botões de ação (doca do celular, barra do computador), a lateral e as janelas/folhas (`data-mantem-escolha`) mantêm a escolha, para Apagar/Cortar/efeitos agirem nela.
- **Teste completo:** 20/20.

### F-335 — O celular ficava na versão velha mesmo recarregando (19/11/2026)
- **Pedido do dono:** "por que ainda não foi publicado?" A versão nova estava no ar (Vercel READY 01:04, teste completo 20/20 no ar), mas o celular continuava na velha.
- **Causa:** o app (PWA, service worker) só procurava atualização a cada 1 h; recarregar a página usava a cópia guardada.
- **Correção** (`usePWA.ts`):
  - procura a cada 5 min, ao voltar para a tela (visibilitychange) e no foco;
  - quando a versão nova assume (controllerchange), a página recarrega sozinha uma vez; na primeira instalação, não.

### F-336 — Rolagem da borda controlada: a linha do tempo não dispara mais (19/11/2026)
- **Pedido do dono:** ao segurar a linha amarela perto da borda, a linha do tempo corria descontrolada e não dava para parar onde queria.
- **Causa:** F-327 acelerava até ~80 px por quadro em 1,5 s.
- **Agora** (`velocidadeNaBorda`):
  - só começa com o dedo parado 0,2 s na borda;
  - anda 3–12 px por quadro conforme o quanto o dedo entra;
  - acelera no máximo 1,5x, e só depois de 3 s;
  - a borda do cursor tem 36 px;
  - para na hora ao sair da borda ou soltar.
- **Teste completo:** 21/21, com o passo novo "tirou o dedo da borda ou soltou, PARA na hora".

### F-337 — Pinça: a linha amarela fica parada no mesmo ponto da onda (19/11/2026)
- **Pedido do dono:** na pinça, a linha amarela ficava descontrolada.
- **Causas:**
  - um dedo da pinça caía na linha amarela, que é pegável (F-326), e ela seguia o dedo;
  - os dedos eram contados só nas pistas, não na régua nem na linha, então a pinça às vezes não era reconhecida.
- **Correção:**
  - os dedos são contados na linha do tempo inteira (captura no contêiner): 2 dedos = pinça, venha de onde vier;
  - o que o 1º dedo começou é desfeito (cursor volta, arrasto de clipe desfeito);
  - no zoom, o cursor não muda e a linha é redesenhada a cada quadro (`zoomRef` atualizado na hora).
- **Teste completo:** 22/22, com o passo "PINÇA com um dedo em cima da linha": mesmo tempo, zoom >1,5x, linha alinhada com menos de 3 px.

### F-338 — Puxadores nas duas pontas do clipe para aparar com precisão (19/11/2026)
- **Pedido do dono** (foto): depois de cortar, não conseguia puxar as pontas do clipe para cortar com precisão.
- **Feito:**
  - o clipe escolhido ganha duas alças amarelas (22 px), uma em cada ponta, com o tempo exato acima;
  - arrastar apara na hora, sem segurar antes; Voltar desfaz;
  - para mais precisão, aproximar antes com a pinça.
- **Defeito achado pelo teste completo:** a regra "tocar fora desmarca" (F-334) via a alça como fora do clipe. O clipe era desmarcado, a alça sumia no meio do arrasto e o gesto ficava preso, estragando a pinça e o Voltar seguintes.
- **Correções:**
  - alças com `data-mantem-escolha`;
  - sem gesto em andamento, os dedos antigos são esquecidos.
- **Teste completo:** 23/23.

### F-339 — Alças do clipe pequenas e proporcionais (19/11/2026)
- **Pedido do dono:** as alças estavam grandes demais.
- **Agora:**
  - traço amarelo fino de 4–8 px, proporcional à largura do clipe na tela, com 45% da altura da onda;
  - área de toque invisível de 18 px;
  - o tempo da ponta só aparece enquanto puxa.
- **Teste completo:** 23/23. Conferido visualmente em 375×812.

### F-340 — Alças do lado de FORA do clipe (19/11/2026)
- **Pedido do dono:** as alças ficavam em cima da borda e atrapalhavam ver o corte.
- **Agora:**
  - a do começo fica inteira à esquerda da borda, e a do fim inteira à direita;
  - só no clipe encostado no início da tela/tempo zero ela encosta por dentro.
- **Prova** (375×812):
  - borda do começo em 173 px, alça em 155–173;
  - borda do fim em 293 px, alça em 293–311.
- **Teste completo:** 23/23.

### F-341 — Lasquinhas soltas depois de cortar e editor travando depois de muitas edições (19/11/2026)
- **Pedido do dono:**
  - cada corte deixava resquícios de clipe soltos na linha do tempo;
  - depois de várias edições, o editor parava de escolher clipes e não deixava arrastar.
- **Causas** (achadas pelo teste de ESTRESSE novo: 60 ações aleatórias seguidas):
  1. **Lasquinhas:** soltar um clipe encostando só um pouco num vizinho fazia "abrir espaço" cortando o vizinho na ponta. O Cortar com a linha amarela colada numa borda fazia o mesmo.
  2. **Travamento:** um dedo que o celular "perdia" (o soltar não vinha) ficava contado; todo toque novo virava o 2º dedo de uma pinça fantasma e o gesto ficava preso.
  3. **Clipe que voltava:** depois de um corte as partes ficam coladas; o 1º conserto (encaixe) devolvia o clipe ao lugar ao encostar no vizinho.
- **Correções:**
  - `semMigalhas`: nenhum clipe menor que 20 ms fica no projeto; toda alteração passa por ela;
  - Cortar não corta a menos de 6 px de uma borda;
  - soltar em cima de outro áudio: começo no MEIO do vizinho → entra no meio; senão o clipe fica onde foi solto e os da frente são empurrados. Nada é cortado na ponta, nada volta;
  - pinça só se os dois dedos encostarem em até 0,4 s; um dedo parado há mais tempo é tratado como perdido e o gesto preso é encerrado;
  - rede de segurança no window: pointerup/cancel em qualquer lugar, blur e troca de aba encerram gestos presos;
  - diagnóstico (`window.__editorAudio`) só no site local.
- **Teste completo:** 24/24, incluindo "ESTRESSE: 60 ações seguidas sem lasquinhas e sem travar".

### F-342 — 8 áudios no editor: travava e não tocava (19/11/2026)
- **Pedido do dono:** com 8 áudios o editor travou e não reproduziu.
- **Reproduzido** pelo teste completo (8 trilhas de 2 min): o botão de TOCAR não recebia o toque.
- **Causas:**
  1. Avisos (toasts) acumulados no rodapé, em cima do botão de tocar, prendiam o toque.
  2. O salvamento automático regravava TODOS os sons a cada mudança (centenas de MB).
  3. Cada som existia em dobro na memória, e o play fazia uma 3ª cópia de todos ao começar.
- **Correções:**
  - avisos do editor no alto, por 2,5 s, e o mesmo aviso substitui o anterior (id);
  - IndexedDB v3: loja `sons-atual`, cada som gravado UMA vez; o projeto leve vai a cada mudança; sons sem uso saem;
  - `prepararSom`: o som vira um AudioBuffer uma vez e os canais apontam para ele; o play usa direto.
- **Teste completo:** 26/26, com "8 ÁUDIOS LONGOS: o PLAY toca todos, relógio e medidor" e "recarregar com 8: a edição volta inteira".

### F-343 — Clipes tocando um atrás do outro (em sequência) e virando um clipe só (19/11/2026)
- **Pedido do dono:** além de tocar ao mesmo tempo, os clipes precisam poder tocar um atrás do outro e virar um clipe só.
- **Feito:**
  - **Em sequência** (`emSequencia`, puro): todos os clipes numa faixa só, colados, na ordem faixa de cima e depois o tempo; as faixas vazias saem.
  - **Juntar em 1:** a faixa escolhida (ou a 1ª) é renderizada do começo do 1º clipe ao fim do último e vira um clipe só.
  - **Enviar em sequência:** vários arquivos entram um atrás do outro na mesma faixa (2ª entrada de arquivo).
  - Botões no celular (aba Cortes: Em sequência, Juntar em 1; aba Adicionar: Enviar em sequência) e no computador.
- **Teste completo:** 29/29:
  - 8 clipes em sequência colados;
  - juntar em 1 com duração igual à soma e PLAY tocando;
  - 3 áudios enviados em sequência, e o 2º toca quando o 1º acaba.

### F-344 — Voz do dono com a pegada do locutor de impacto, por conversão (19/11/2026)
- **Pedido do dono:** a voz editada dele (outro projeto, eletro) no Studio, falando com a mesma expressão dos vídeos.
- **Achado:**
  - pelo texto, o clone fiel sai "morto/cansado";
  - o `eleven_v3` com marcações destrói o timbre (0,47–0,63);
  - a conversão fala em fala mantém a energia e o timbre (0,76–0,79), e foi aprovada pelo dono (A3 NOVA).
- **Feito (`studio-locucao`):**
  - voz `eletro` com `conversao.origem`: gera com `[shouting]`/`[excited]` (`comExpressao`) e converte com `eleven_multilingual_sts_v2` para o clone `0H07ueWLEXSuNIPyW7Y0` (similarity 1, stability 0,4);
  - cache no R2 por `eletro|conversao-v1|texto`;
  - peso 3× nas travas de créditos/teto diário.
- **Tela:** 6ª voz em `VOZES_DO_LOCUTOR` (segmento eletrônicos), com a amostra `dono-eletro.mp3`.
- **Teste:** função no ar com a conta de teste: 200, mp3 de 8 s, timbre 0,73. Unitários da locução 17/17.

### F-345 — Microfone do Editor de Áudio: permissão que não aparecia (19/11/2026)
- **Pedido do dono:** ao tocar em "Gravar", a mensagem pedia permissão, mas a tela para liberar não aparecia.
- **Causas:**
  - o tocador punha `navigator.audioSession.type = 'playback'` (F-330), e no iPhone essa sessão não deixa gravar;
  - quem nega uma vez não recebe o pedido de novo;
  - qualquer erro virava o mesmo aviso rápido.
- **Feito:**
  - sessão em `play-and-record` antes do `getUserMedia`, que volta a `playback` ao parar; o tocador não troca a sessão durante a gravação;
  - `motivoDoErroDoMicrofone` (negado, sem microfone, em uso, outro) e `aparelhoDoMicrofone` (iPhone, app no iPhone, Android, app no Android, navegador de dentro de app, computador);
  - aviso fixo na tela (`editor-audio-aviso-microfone`) com `PASSOS_DO_MICROFONE` e "Tentar de novo".
- **Teste:**
  - unitário `microfoneEditorDeAudio345.test.ts`;
  - e2e com 2 passos novos (negado → aviso visível; liberado → grava 2 s numa faixa nova), 31/31;
  - o passo "Enviar em sequência" ganhou 90 s, porque guardar a edição na nuvem pode passar de 60 s.

### F-346 — Voz do dono tratada antes de clonar: sem barulho, sem respiro, sem espaço, no ritmo do locutor (19/11/2026)
- **Pedido do dono (regra absoluta):** o teste 1 tinha barulho externo, respiração forte e estalos, e a fala estava lenta e com espaços.
- **Feito:** `scripts/studio/tratar-voz.mjs`:
  - limpeza: passa-alta, `afftdn` e `adeclick`;
  - transcrição com o tempo de cada palavra (Scribe), montando só as palavras com 30/60/110 ms entre blocos;
  - `atempo` até o alvo de sílabas/s (no máximo 1,5 vez);
  - conversão STS para o clone B com `remove_background_noise`;
  - compressão e -14 LUFS.
- **Medido:** 34,5 s → 17,2 s; silêncios acima de 120 ms: 20 → 0; timbre 0,74 → 0,83. Com 1,5 vez, uma frase foi transcrita errada ("semana da economia"), então vai também a versão 2B, com 1,3 vez, para o dono escolher.

### F-347 — "Clonar voz" dentro do Editor de Áudio (19/11/2026)
- **Pedido do dono:** gravar a voz no editor, tocar em "Clonar voz", escolher a voz (Sérgio Vaz, e outras no futuro), e o áudio voltar timbrado para dentro do editor para comparar com o original. A regra de tratamento (F-346) vale para tudo o que ele enviar.
- **Feito:**
  - `src/lib/studio/audio/clonarVoz.ts` (puro): `limparVoz`, `tirarEstalos`, `blocosDeFala`, `montarSemRespiro`, `fatorDeRitmo` (alvo 7,6 sílabas/s, no máximo 1,5×), `tratarVoz` e `acabamentoDeRadio`;
  - `studio-locucao`: ações `palavras` (Scribe com o tempo de cada palavra) e `clonar` (STS `0H07ueWLEXSuNIPyW7Y0` com `remove_background_noise`), só admin, até 8 MB, trava de reserva, registro em `studio_locucoes` como `clonar:<voz>`;
  - editor: botão "Clonar voz" ao lado de "Gravar" e janela de escolha da voz; o resultado vai para uma faixa nova no mesmo ponto.
- **Defeito achado e corrigido:** o aviso do microfone do F-345 tinha ido 2× para o celular e 0× para o computador (a troca de texto casou dentro da linha de 8 espaços).
- **Teste:**
  - unitário `clonarVoz347.test.ts` (6);
  - e2e 32/32, com o servidor simulado: confere que a voz vai sem os espaços (6 s de entrada → menos de 1,2 s);
  - real: `palavras` 200 (54 palavras) e `clonar` 200 (6 s, ≈ 102 créditos, timbre 0,78).

### F-348 — Edição de voz profissional: sem acelerar, sem cortar palavra, sem frase atropelando a outra (19/11/2026)
- **Reprovado pelo dono:** os testes 2 e 2B do F-346 e o botão do F-347 tinham:
  - fala acelerada 1,5×;
  - fim de palavra cortado (o corte seguia colado no tempo da transcrição, que termina cedo);
  - só 30 ms entre as frases, uma atropelando a outra.
- **Correção (`editarPausas`):**
  - não muda o tempo da fala;
  - cada palavra fica com 40 ms de folga antes e 50 ms depois, e o fim real do som é seguido pela energia (até 200 ms; acima de -26 dB da fala);
  - só as pausas de 0,22 s ou mais são editadas: o miolo vira silêncio, com fades de 20 ms, e a pausa total vira 0,30 s (.!?), 0,20 s (,;:) ou 0,18 s;
  - pausa curta não é mexida.
- **Teste:**
  - TESTE 3 sobre o Teste 1 já convertido, sem gastar crédito: 34,4 s → 29,4 s, 11 pausas limpas, transcrição do resultado palavra por palavra correta;
  - unitário `clonarVoz347.test.ts` (5): palavras inteiras, silêncio na pausa, pausa curta intacta;
  - e2e 32/32.
- **Erro meu, registrado:** na troca do script, um comando falhou e a versão antiga rodou uma conversão desnecessária (≈ 17 s de áudio).

### F-349 — Vídeo com locução: prévia gigante no celular, zoom do iPhone e etapas na ordem do dono (19/11/2026)
- **Causa da prévia gigante:** em `src/index.css` a regra global `.grid > * { max-width: 100% }` (fora de camada) vence o `max-w-[190px]` do Tailwind. A prévia do passo a passo era filha direta da grade e ocupava 332 px de 390. Agora fica dentro de um invólucro (170 px no celular).
- **Zoom no iPhone:** campos com letra menor que 16 px davam zoom automático. Correção: `maximum-scale=1` só no iOS (script no `index.html`).
- **Etapas (pedido do dono):** Logo e fundo → Sua empresa (logo DA EMPRESA, `logoDaLoja`, guardada em `studio-logo-da-loja`) → Produtos → Edição do vídeo (`PainelDeImpacto semCampanha`) → Locução. A escolha da logo 3D da campanha virou `EscolhaDaCampanha`.
- **Logo da empresa no vídeo:** `vinhetaDoPalco('fechamento')` põe a camada "Logo da loja" no lugar da logo da campanha, com a frase embaixo (editável na cena Fechamento).
- **Fundo preto:** `PreviaDocumento` tenta de novo (até 4 vezes) a imagem que falhou; antes, uma falha deixava a arte sem fundo para sempre. No Chrome do PC o fundo trocado chegou ao vídeo; falta o dono conferir no iPhone.
- **Teste:**
  - `videoPassoAPasso349.test.ts` (7) mais os testes do palco: 117 no total;
  - conferido no navegador com 390 px: 5 etapas, prévia de 170 px e fechamento com a logo da empresa.

### F-350 — Fundo PRETO no vídeo do iPhone; sistema de vídeo blindado (20/11/2026)
- **Sintoma:** no iPhone, a prévia e o vídeo com locução saíam com o fundo preto e os produtos por cima. Não aparecia no Chrome do PC.
- **Causa:** `comEfeitosReais` (palco.ts) põe as brasas (`brasas.mp4`, fundo preto, tela inteira) logo acima do "Fundo oficial" com `mistura: 'lighter'`. O Safari do iPhone ignora o `globalCompositeOperation` ao desenhar um `<video>` no canvas, então a filmagem pintava o preto por cima do fundo.
- **Prova:** `SIMULAR_IPHONE=1 node scripts/ops/testar-fundo-do-video.mjs` troca o `drawImage` de vídeo para ignorar a mistura.
  - Código antigo: 48–72% da prévia e 37–42% do vídeo pretos.
  - Código novo: 0–2% de preto na prévia e até 20% no vídeo, que é a abertura.
- **Correção (`efeitosReais.ts`):**
  - `precisaDePonte`/`pelaPonte`: todo quadro de vídeo ou VideoFrame passa por um canvas comum antes da mistura, em qualquer navegador, sem detectar qual é;
  - `recorteTransparente`: o recorte WebGL só é usado se o preto sair transparente.
- **Blindagem:**
  - `blindagemFundoDoVideo350.test.ts` (6 testes): todos os modelos, formatos e cenas; fundo trocado; misturas seguras; ponte; prova do WebGL; retry da imagem;
  - `publicar-main.mjs` roda `TESTES_DO_VIDEO` quando o envio mexe no Studio e bloqueia se falhar.

### F-351 — Produtos com fundo branco nas artes (cota da Cloudflare esgotada) (20/11/2026)
- **Sintoma:** fotos de produto com fundo branco nas capas, palcos e vídeos.
- **Causa:**
  - `passaFoto` (`cloudflare/tabloide-ia/worker.js`): sem cota de transformações, cai no `catch` e devolve a original (`X-Passa-Foto: original`) com `max-age=2592000, immutable`;
  - o recorte no navegador (F-275, `prepararImagem`) só rodava ao adicionar o produto no editor, não no desenho das artes.
- **Correção:**
  - `carregarImagem` → `produtoSemFundo`: se `pedeSemFundo(src)` e a borda da foto é opaca (`temFundo`), roda `semFundoNoNavegador(linkSemTransformacao(src), 1400, caixaDoLink(src))` e depois `finalizarRecorte`. Guarda o PNG no Cache Storage, com fila de um recorte por vez;
  - um defeito no cache foi pego no teste: na segunda chamada devolvia a original. Corrigido com `if (p) return p`;
  - worker: a original sai com `max-age=3600`.
- **Prova:** 14/16 fotos aleatórias recortadas no navegador, inclusive embalagens brancas, sem morder a embalagem; a segunda vez sai do cache em ms.
- **Teste:** `produtoSemFundo351.test.ts`, que entra na blindagem do `publicar-main`.

### F-352 — Vídeo criado sem produtos; passo 1 do Palco desenhado vazio (20/11/2026)
- **Motor:** o "Criar meu vídeo" exportava 1,2 s depois de montar o projeto, sem esperar as fotos. `MotorDeVideo.aguardarMidias()` espera `this.preparando` e tenta de novo, até 4 vezes, cada cena com foto faltando. Vale nas duas exportações (quadro a quadro e tempo real).
- **Proteção:** `logo3d` não desenha numa tela 0×0 (antes dava erro "canvas com largura ou altura 0").
- **Palco desenhado:**
  - passo 1 com os fundos (`trocarFundo`) e o título;
  - escolhas antes da prévia no celular;
  - `logoUrl = logoDaLoja` no lugar do SUA LOGO AQUI.
- **Teste:** `videoSemCenaVazia352.test.ts`.

### F-353 — Padrão de criação de vídeo igual ao concorrente (20/11/2026)
- **Referências do dono:** analisadas quadro a quadro.
  - Vídeo 1 (Semana Black Friday): fundo amarelo com faixas zebradas e partículas; logo grande no início; faixa vermelha na troca; cabeçalho com a logo da campanha e a da loja; estrela OFERTA!!!; produto que sai para a direita; frase final.
  - Vídeo 2: galeria de 51 selos 3D, extraídos um a um (sharp + ffmpeg) para o dono.
- **Código:**
  - `impactoResolvido`: `chamas`/`explosao` sempre false, `fogoNaLogo` padrão false, e os novos `inicio` ('promocao' | 'loja' | 'campanha'), `dinheiro` e `frases3d`;
  - `desenharDocumento` ignora as camadas `FOGO_PROIBIDO`;
  - `vinhetaDoPalco`: a "Logo do início" (promoção ou loja) com `cair-do-ceu`, e as frases como imagem `logo3d:` de `fraseEm3D`;
  - `sonsDoVideo`: 'caixa' em t0 + 0,25 de cada produto;
  - balão 'estrela' em `balao.ts` (arranjo centralizado) e `desenharBalaoEstrela`; 6 estilos `estrela-*`; `MovimentoDoPalco.balao` e `balaoEscolhido`;
  - telas: `EscolhaDoBalao`, `ComecoDoVideo`, `FrasesDoVideo`, `MusicaDoVideo`; passo a passo com 4 etapas.
- **Testes:** `padraoDeVideo353.test.ts`, mais os ajustes em 34, 306, 349, 350 e na regra dos balões (agora inclui a estrela).

### F-354 — Produto com verso ou variações, lado a lado no vídeo (20/11/2026)
- **Dados:** `ProdutoTabloide.imagensExtras`, até 2 fotos.
- **Lista de produtos:** `porFotoExtra` (`prepararFotoDoProduto`: sem fundo) e `tirarFotoExtra`; botão "+foto" e miniaturas na linha do produto.
- **Palco:** `camadasDoProduto` monta 1 a 3 fotos na caixa do produto, com 10 a 14% de sobreposição e entrada em sequência (0,08 s). Vale no palco oficial e no desenhado; o impacto anima as três.
- **Teste:** `padraoDeVideo353.test.ts` (bloco F-354).

### F-355 — Logos de promoção do dono na galeria do Studio (20/11/2026)
- **Receita:** `scripts/studio/logos-de-promocao.mjs`. Recorta com BiRefNet_lite-ONNX 1024, só com o modelo já guardado (`../modelos-ia`, sem baixar nada), com máscara de borda suave e corte das sobras. Grava `public/studio/logos/promocao/<id>.webp`, `<id>-mini.webp` e `lista.json`, e gera `src/lib/studio/logosDePromocao.ts`.
- **Galeria:** `LOGOS_OFICIAIS = [...LOGOS_DE_PROMOCAO, ...]`, que aparece no EscolherLogo de todos os usuários.
- **Testes:** `logosDePromocao355.test.ts` (manifesto = lista, alfa nos cantos, miniatura, logo do início do vídeo); `studioLogos248` aceita largura ≥ 1000 nas de promoção.
- **Correção (mesmo dia, reclamação do dono):** a IA tinha tirado o disco vermelho e o aro amarelo atrás dos textos da "Oferta do Dia!". Agora o padrão é gravar a logo como o dono mandou, sem recorte nem corte; o recorte só acontece com `--sem-fundo`. O teste confere o tamanho igual ao do original.
- **Correção 2 (o dono ainda viu a versão recortada):** o service worker (`src/sw.js`) guarda TODA imagem no aparelho por 30 dias (CacheFirst), então o mesmo endereço continuava mostrando o recorte antigo. Agora a logo é publicada como o MESMO arquivo que o dono mandou, byte por byte, com nome `<id>-<hash8>.png` (nome novo a cada troca). `lerLogoDoEncarte` usa `logoAtualizada`, que leva uma escolha guardada com o endereço antigo para a versão atual.
- **Correção 3 (o dono viu "espaços pretos" na logo):** o arquivo dele tinha sombras quase pretas no disco vermelho (embaixo do OFERTA, em volta do "do" e entre as letras), e a logo inteira vinha com alfa 253, que escurece sobre fundo escuro. `scripts/studio/tirar-preto-da-logo.mjs` transforma a sombra em vermelho fechado (o volume fica, o preto some: 0 pontos escuros) e deixa a logo opaca. O original como veio está em `logos-de-promocao-originais/oferta-do-dia-como-veio.png`.
- **Correção 4 (ordem final do dono):** "só adicionar a logo original do jeito que está, sem fazer recortes na parte de dentro, em nenhuma logo". A troca do preto por vermelho foi DESFEITA, e `tirar-preto-da-logo.mjs` e o recorte por IA (`--sem-fundo`) saíram da receita. A publicada é de novo o arquivo enviado, byte por byte (`oferta-do-dia-c4332d5c.png`). O teste confere os bytes, a marca do conteúdo no nome e a receita sem recorte, e entrou na trava do `publicar-main`.
- **Lote de 65 logos (22/11/2026, pedido do dono: "receba todas e publique de uma vez"):** as 65 entraram pela mesma receita, na ordem em que ele mandou (a mais nova primeiro na galeria). Agora são 68 logos de promoção. Nomes repetidos levam a marca do desenho, como "Natal de Ofertas (guirlanda)" e "Black Friday (dados)".
- **Exceção pedida pelo dono (22/11/2026): espaço da loja.**
  - Nas logos com dizeres de modelo ("YOUR LOGO HERE", "SUA LOGO", "ALPHA BACKGROUND" e o círculo de xadrez pintado), SÓ esses dizeres saem. Isso vale para quatro logos: Quarta das Carnes, Sexta da Carne (brasa), Natal de Ofertas (gorro) e Black Friday (dados).
  - A receita é `scripts/studio/espaco-da-logo.mjs`, com a configuração em `espaco-da-logo.json`. Ela gera `<id>-limpa-<marca>.png` e, quando há círculo, `<id>-frente-<marca>.png`, que são os pixels do dono que ficavam na frente: carne, garfo e letras.
  - O teste confere pixel a pixel que, fora da caixa dos dizeres, nada mudou, e que a frente é igual ao original.
- **Logo personalizada** (`src/lib/studio/logoPersonalizada.ts` + `PersonalizarLogo` em `PastaDeLogos.tsx`):
  - Seis logos têm faixa, placa ou espaço, descritos em `scripts/studio/espacos-das-logos.json`. São as quatro acima, mais "Ofertas de Natal (faixa)" e "Esquenta Black Friday (laranja)".
  - No "Trocar logo", essas abrem "seu nome e sua logo": o texto começa com o nome da empresa (`studio-locucao-loja`), e a logo do usuário é opcional (sem ela, o espaço não aparece).
  - Tudo vira UMA imagem: o texto fica preso e acompanha quando a logo se move, aumenta ou gira. A imagem vai para "Suas logos" do usuário.
- **Falha antiga achada no teste:** `guardarNoAcervo` chamava `.catch` no pedido do Supabase, que não tem `.catch`. Por isso o "Enviar logo" do Studio guardava a logo, mas dava erro e não a escolhia. Corrigido com `Promise.resolve().then(...)`.
- **Correção (22/11/2026, reclamação do dono: "a Black Friday está toda recortada, com espaços faltando"):**
  - A 1ª versão tirava o círculo de xadrez INTEIRO e "inventava" o fundo atrás dele. Por isso faltavam pedaços do aro e do desenho.
  - Agora `espaco-da-logo.mjs` só mexe nos dizeres, com quatro modos:
    - `aro`: as letras em cima do aro recebem a cor do próprio aro ao longo da curva;
    - `xadrez`: o xadrez pintado vira branco e vira a "vaga" da logo do usuário;
    - `colunas`: no disco de tábuas, a cor da coluna mais os veios da própria tábua;
    - `liso`: o pano preenche suave.
  - Aro, disco, pano, carne e garfo ficam como o dono desenhou.
  - O teste agora também barra "furos": nenhum ponto do desenho pode ficar mais transparente. E confere que a vaga é só o miolo cinza.
- **Texto no estilo de cada logo:**
  - Em `espacos-das-logos.json`, cada faixa tem o FORMATO dela: reta ou em arco, inclusive o sorriso do pano e da fita, com duas linhas quando cabe maior.
  - Cada faixa tem também o ESTILO da logo: fonte, degradê, contorno e sombra.
  - A logo do usuário aparece só na vaga (o miolo branco), atrás da carne, do garfo e das letras, como no original.
- **Pastas de logos (pedido do dono):**
  - `src/lib/studio/pastasDeLogos.ts`: pastas por segmento (Mercado e Ofertas, Açougue, Black Friday, Farmácia, Padaria, Hortifrúti, Adega, Pet, Beleza, Suplementos, Eletrônicos, Moda) e por data comemorativa (Carnaval, Páscoa, Dia das Mães, Dia dos Namorados, São João, Dia dos Pais, Dia das Crianças, Natal, Fim de Ano).
  - A pasta de cada logo de promoção fica em `scripts/studio/pastas-das-logos.json`.
  - A página Logos e a janela "Trocar logo" abrem primeiro as pastas. Aberta uma pasta, aparecem todas as logos dela.
- **Revisão com comparação original × corrigida (23/11/2026, regra do dono: "sempre comparar até sanar todas as falhas"):**
  - Para cada zona mexida, a logo original e a corrigida são comparadas lado a lado, de perto, junto com o mapa do que mudou. Isso se repete até não sobrar falha.
  - Black Friday (dados):
    - saíram os pontinhos escuros e cinza soltos no miolo e os restos de xadrez tingidos pelo tubo e pelo aro;
    - a letra C deixou de ser tomada por xadrez (o xadrez agora só é procurado dentro do círculo);
    - a base do K ficou protegida.
  - Sexta da Carne (brasa):
    - o aro vermelho é refeito raio a raio, só no trecho das letras e com média do próprio aro, sem "letras fantasma";
    - as letras brancas e o garfo ficaram protegidos;
    - saiu o cantinho rosado.
  - Quarta das Carnes: o disco de tábuas recebe os veios da própria tábua (sem risco do brilho da beirada) e as pontas das letras saem pelo próprio sulco.
  - Natal (gorro): saíram os restos rosados do "SUA LOGO".
- **Meta de 8 logos por pasta e capa de cada pasta (23/11/2026, pedido do dono):**
  - `progressoDaMeta()` em `pastasDeLogos.ts`, na ordem de `ORDEM_DA_META`. Para o dono/ADM, a página Logos mostra "Meta: 8 logos em cada pasta · N de 21 completas · Próxima pasta: X (tem, faltam)" e o contador "n/8" em cada pasta.
  - Cada pasta tem uma CAPA que gira as logos dela, 8 s cada, como as capas das mídias, com o nome do segmento embaixo.
  - Quando todas as pastas baterem a meta, a própria tela lembra o dono de mandar os FUNDOS.
- **Logos genéricas nas pastas pela COR (23/11/2026, pedido do dono):**
  - Uma logo que não fala de segmento (pasta "mercado": Oferta do Dia, Super Ofertas, Mega Oferta…) aparece também nas pastas dos segmentos que combinam com a cor dela.
  - A cor é MEDIDA por `scripts/studio/cores-das-logos.mjs` (fica em `cores-das-logos.json`; nada na logo muda).
  - A regra cor → pastas é `PASTAS_DA_COR` em `pastasDeLogos.ts`. Exemplos: vermelho → mercado, açougue, farmácia, padaria, adega, suplementos; verde → mercado, farmácia, hortifrúti, pet.
  - Logo de segmento ou de data (açougue, Black Friday, Natal) fica só na pasta dela.
  - Logo genérica nova: a receita mede a cor sozinha.

### F-357 — Fundos de Black Friday enviados pelo dono no palco da criação de vídeo; meta de logos sobe para 15 (23/11/2026)
- **Receita:** `scripts/studio/fundo-do-dono-palco.mjs <em pé> <id> [deitada]`.
  - Grava `public/studio/palco/<id>-{v,h}(-st).webp`.
  - A arte em pé entra inteira, sem recorte, só ajustada a 1080×1920.
  - O dono mandou só a arte em pé, então o deitado é a mesma arte inteira no centro, com as laterais desfocadas e escurecidas. Se ele mandar a deitada, ela substitui essa.
  - Os fundos não têm logo gravada (a logo é camada), então o `-st` é o mesmo arquivo.
- Entraram em `FUNDOS_DO_PALCO` (`palco.ts`), na pasta mercado, como "Black Friday (fita amarela)" e "Black Friday (fita e selos %)":
  - caixas do Alerta de Oferta e botão acima das fitas;
  - botões OFERTAS, IMPERDÍVEL e BLACK FRIDAY;
  - logo padrão Semana Black Friday (amarela).
  - Aparecem no palco de mercado e no "trocar fundo" de toda criação de vídeo.
- Testado no navegador com produtos e preços reais (Arroz Camil, Heineken) e logos de Black Friday.
- Meta de logos: `META_DE_LOGOS_POR_PASTA` passou de 8 para 15.
- **Correção do texto das fitas (23/11/2026, pedido do dono: "corrija os nomes Black Friday das faixas, mas não mude nada nas faixas"):**
  - No fundo "Black Friday (fita e selos %)", 9 plaquinhas tinham "BLACK FRIDAY" quebrado ("PRIDAY", letras brancas pela metade).
  - `scripts/studio/corrigir-texto-das-fitas.mjs`, com as plaquinhas indicadas em `fitas-black-friday.json`, faz o seguinte:
    - as letras são o que a plaquinha amarela cerca; elas saem e o amarelo em volta preenche;
    - "BLACK / FRIDAY" é escrito de novo em Montserrat 900, na cor e na inclinação da fita.
  - Fitas, listras e bordas ficam iguais: 0 pontos mudados fora das fitas. O original do dono fica em `../fundos-do-dono-originais`.

### F-358 — Logos do dono: til do "Año" tirado, regra das faixas com texto e manual completo para retomar (23/11/2026)
- **Pedido do dono:** corrigir o "Año" da Feliz Ano Novo (fita), mandar Boas Festas para Natal, manter Fecha Mês de Dezembro em Fim de Ano; toda logo com faixa tem a faixa editável e os nomes escritos nas faixas são apagados; registrar tudo no sistema para uma conversa nova continuar de onde parou.
- **Feito:**
  - Modo `acento` em `scripts/studio/espaco-da-logo.mjs` (zona `feliz-ano-novo-fita` em `espaco-da-logo.json`): o til sai e o fundo escovado continua listra por listra, com correção de Poisson do brilho; o contorno de cima do "n" é uma curva suave medida nos lados visíveis. 0 furos; nada muda fora da caixa.
  - `scripts/studio/conferir-logo.mjs` (zonas | grade | lado): a conferência lado a lado, antes só em arquivos temporários, agora fica no projeto.
  - Manual `docs/studio/LOGOS_E_FUNDOS_DO_DONO.md`: fluxo do dono, regras, onde fica cada coisa, receitas, situação, fila (hoje vazia), lições e dúvidas abertas. Ligado em ESTADO_DO_SISTEMA (P-36), DECISOES_DO_DONO, MAPA_DO_PROJETO, CLAUDE.md e skill encartes-e-palcos.
  - **Publicação (23/11, a pedido do dono "publique"):** as 43 logos da fila (incluindo as 4 Mega Oferta e o `acento` da Feliz Ano Novo) publicadas num envio só (`node scripts/ops/publicar-main.mjs`; blindagem do vídeo verde). **111 logos no ar**, conferidas byte a byte contra o local (`lista.json` e PNGs com o mesmo SHA-256). Fila vazia.
- **Lição:** em fundo escovado, Laplace puro ou cópia de outras linhas deixam borrão e emenda; continuar a listra na mesma linha resolve.
- **Depois (23–24/11/2026), também no F-358:**
  - **Mega Oferta (4 cores):** "YOUR TEXT HERE" tirado com a faixa refeita AO LONGO da curva entre os frisos medidos (`liso` + `aoLongo`: `frisos`, `topoPelasLetras`, `uMin`/`uMax`), igual à original (brilho, cor e frisos). Texto editável em arco.
  - **Texto nas faixas:** nunca passa das listras (`alturaUtil`, mede acento e Ç), 2 linhas compactas com folga mínima (`entreLinhas`), centralizado pelo corpo das letras (`baixar`); também nas faixas retas; faixa reta inclinada com `giro`.
  - **Faixas em branco editáveis:** Liquidação de Ano Novo verde e preta, Ano Novo (estrela), Feliz Ano Novo (fita).
  - **Xadrez:** opaco (`forcar`, `vagaNeutro`) no Réveillon (relógio); MEIO TRANSPARENTE (`alfa`, `porAlfa`, `circulo`, `circuloTudo`) e "ALPHA BACKGROUND" em aro preto (`aro` + `beirada`) na Ofertas Fim de Ano (balões). Logo do cliente no maior retângulo inteiro da vaga.
  - **Ofertas de Verão:** letras pretas "SUA LOGO AQUI" (`letra.preto`) e texto inclinado. Pasta nova ☀️ Verão (22 pastas).
  - **Publicação:** 43 logos num envio só (111 no ar), conferidas byte a byte no site.
  - **Memória do sistema (ordem do dono):** `docs/PONTO_DE_RETOMADA.md` lido primeiro por toda conversa (CLAUDE.md, skill retomar-trabalho, `onde-paramos.mjs`, gancho SessionStart em `.claude/settings.json`); passo a passo das logos (manual, seção 9); `docs/studio/PROCURA_DE_PRODUTOS.md`; resumo da conversa em `docs/historico/CONVERSA_LOGOS_E_FUNDOS_2026-11-20_a_24.md`.
  - **Lições:** Laplace deixa faixa brilhante lisa; área reta corta brilho curvo; detecção padrão de xadrez exige alfa > 240; `faixaInteira` em aro preto deixa listras; heredoc no terminal quebra texto com crases (usar a ferramenta de escrever arquivo).



### F-359 — Produto NUNCA com fundo branco (capas, prévias, miniaturas) e manual de criação do Studio (24/11/2026)
- **Pedido do dono (muito bravo):** uma conversa mostrou uma maquete feita à mão, com balão inventado e produto com fundo. O dono cobrou que não havia nada escrito sobre como criar imagens, vídeos e áudio, e que ainda havia produtos com fundo branco nas capas e na criação.
- **Causa 1:** a arte só tirava o fundo quando o link do passa-foto tinha `s=1` (F-351). Muitas fotos do catálogo estão com `recortada=true`, mas são PNG/JPG da marca SEM `s=1`.
- **Correção 1:** em `desenhar.ts`, `ehCamadaDeProduto` + `carregarImagemDoProduto`. Em `prepararDocumento`, toda camada "Produto"/"Produto N" com borda opaca passa por `produtoSemFundo(src, img, true)`, venha a foto de onde vier. A guarda no aparelho subiu para `sm-produto-sem-fundo-v2` (refaz os recortes guardados).
- **Correção 2:** as miniaturas das telas de criação (`PalcoDeOfertas`, `ProdutosComFotos`, `GaleriaDeProdutos`) usam o componente novo `FotoDoProduto`, com o mesmo recorte, e não têm mais caixinha `bg-white`.
- **Causa 2:** as 43 capas (`public/studio/capas`) tinham sido gravadas em 12/11, antes do F-351. Whisky, Caixa de som, Bolo, Pro Plan, Blusa e Naldecon apareciam num quadrado branco. **Correção:** todas regravadas (`gravar-capas.mjs --so=<as 43>`).
- **Limite:** produto BRANCO em foto BRANCA (Carregador 5W Multilaser) não se recorta no aparelho: a tolerância come o produto, ele se parte, e a inspeção aprova o pedaço. No exemplo de Tecnologia, o carregador foi trocado pela Bateria 9V Panasonic (`segmentosDeOferta.ts`). O recorte definitivo depende da cota da Cloudflare Images (volta todo mês) ou de recorte no R2. Houve uma tentativa de 2ª passada com tolerância fina em `recorte.ts`, desfeita porque ainda cortava os pinos e o pé.
- **Manual:** `docs/studio/MANUAL_DE_CRIACAO_DO_STUDIO.md` (regras de ouro, produto, balão, edição, palco, vídeo, áudio, capas, erros, testes, mapa). Ligado no CLAUDE.md, em DECISOES, no MAPA e na skill encartes-e-palcos.
- **Teste:** `produtoSemFundo351.test.ts` (F-359: camada de produto e miniaturas).


### F-361 — Nome do produto SEMPRE acima do produto, acompanhando o topo real da foto (25/11/2026)
- **Regra do dono (24–25/11, bravo):** "o nome do produto fica SEMPRE ACIMA do produto, nunca por cima, a uma distância mínima, e acompanha o produto". O nome usava a caixa fixa `nome_` do fundo: com produto baixo ficava longe; com produto aumentado ficava por cima dele.
- **Correção:** `nomeAcimaDoProduto(d, mapa)` em `desenhar.ts`, chamado no fim de `prepararDocumento`, depois que as fotos carregam. Mede o topo real da foto (`visivelDaFoto`, sem a margem transparente) e põe o nome logo acima (folga = máx(10 px, 12% da altura do nome)). Ele desce ou sobe. O limite de cima é o fim da logo na mesma coluna (logo visível, logo pintada no fundo medida pelo arquivo, ou logo em peças "Logo – …"); se não couber, diminui até 60%, e se nem assim, mantém o tamanho logo abaixo da logo (o cliente aumentou o produto até a logo). Nunca encosta no balão de preço da mesma linha. A conta parte sempre da posição original (WeakMap `baseDoNome`), então chamar de novo não acumula.
- **Quando age:** só com `acimaDoProduto` (campo novo em `CamadaTexto`), marcado em `comAjustes` (`palco.ts`) quando o cliente NÃO moveu o nome à mão, e só com o nome em cima do produto (cruzando a coluna dele). Deitado, com o nome ao lado, nada muda.
- **Conferido no navegador:** 27 fundos × produto alto (caixa de som) e baixo (bolo), em pé e deitado, antes/depois. Alerta com produto baixo: o nome para acima do balão. Padaria/Moda com produto aumentado: o nome sobe sem tocar a logo.
- **Limite conhecido:** no Alerta, a camada da logo (transparente) é maior que a logo pintada no fundo, então com produto MUITO aumentado o nome para mais baixo do que poderia, sem passar da logo.
- **Achado à parte (não mexido):** os palcos Black Friday (fita e fita-selos) aparecem sem logo nenhuma: a camada da logo está transparente e o fundo não tem logo pintada. Perguntar ao dono.
- **Teste:** `nomeAcimaDoProduto361.test.ts` (6 casos). Commit só com os trechos da F-361: os da outra conversa (F-360: fundos, vinheta, texto do botão) ficaram fora.


### F-362 — Produto no TAMANHO PADRÃO (palco e encartes) e nome a distância MÉDIA (25/11/2026)
- **Pedido do dono:** "o nome está muito perto do produto: quero uma distância média. Os produtos têm de ter tamanho e proporção padrão: produto com imagem pequena e produto com imagem grande ficam no tamanho de um produto normal". Valendo para palco E encartes (resposta do dono).
- **Causa:** o produto era ajustado à caixa pelo ARQUIVO (`conter`): foto com margem transparente ou alta/fina (Pro Plan, whisky) ficava pequena, e foto "cheia" (feijão, caixa de som) ficava grande.
- **Correção:** `geometriaDaImagem` em `desenhar.ts`. Toda camada de produto (`ehCamadaDeProduto`, `ajuste: 'conter'`) é desenhada pelo desenho VISÍVEL (`visivelDaFoto`, que agora mede topo, base, esquerda e direita) com a MESMA área: `AREA_PADRAO_DO_PRODUTO` = 0,42 da caixa. Nunca passa da caixa; o pé fica no tampo (focoY) e o zoom do cliente vale por cima. O nome (`nomeAcimaDoProduto`) usa a mesma conta.
- **Nome:** a folga passou de 12% (colado) para 40% da altura do nome, de 30 a 72 px.
- **Conferido:** palco Padaria com 6 produtos de formatos diferentes, e encarte Mega Oferta com 12, antes e depois (`docs/studio/conferencias/tamanho-padrao-*-F362.jpg`). Bateria do Studio: 681 testes passando.
- **Teste:** `nomeAcimaDoProduto361.test.ts` (bolo largo, caixa alta, quadrado e foto pequena com a mesma área; nunca passa da caixa; nome a 30–72 px).


### F-372 — Texto com as LETRAS DO DONO ("Oferta amarela") no estilo SUPER OFERTA (01/12/2026)
- **Pedido do dono:** recortar letra por letra o alfabeto amarelo/vermelho enviado como imagem, com a mesma qualidade, e usar no Studio sempre no estilo da foto SUPER OFERTA (letras altas, não largas, juntas e encaixadas).
- **Causa do erro anterior:** a outra conversa recortava pela COR; letras com lateral 3D se tocam e a cor não separa. Recorte agora é pelo ALFA (`scripts/studio/recortar-letras.mjs` + `recortar-letras.cortes.json` para 0/6 e U/Z).
- **Modelo:** `montar-modelo-de-letras.mjs` cria acentos/pontuação no mesmo estilo e a folha `public/studio/letras/oferta-amarela/folha.webp`; medidas em `src/lib/studio/letras/oferta-amarela.json`. M, G e D igualados na altura.
- **Studio:** `letrasDeImagem.ts` (`montarBloco`: altura 1,55, letras coladas, linhas encaixadas, subindo para a direita e crescendo na ponta; `quebrarParaBloco` não separa "R$" do valor). Entra como primeiro modelo de `ESTILOS_TEXTO_3D` (`texto3d.ts`), que também publica o texto 3D da outra conversa.
- **Teste:** `letrasDeImagem372.test.ts`.

### F-388 — Visitante e usuário logado tinham TRUNCATE em todas as tabelas (04/12/2026)
- **Causa:** permissão padrão antiga do Supabase: anon tinha TRUNCATE/TRIGGER/REFERENCES em 123 tabelas e authenticated em 190. TRUNCATE ignora RLS.
- **Correção:** migração `20261390_seguranca_endurecimento.sql` retira essas três permissões (e as padrão de tabelas novas). Rollback em `docs/engineering/evidence/F-388_endurecimento_banco/ROLLBACK.sql`.
- **Teste:** contagem de TRUNCATE para anon e authenticated = 0; TRUNCATE como anon numa transação desfeita é recusado; comparar-telas idêntico; contrato do Player 5.7.10 íntegro.

### F-389 — Registro de segurança aceitava lixo e user_id forjado (04/12/2026)
- **Causa:** política `p_security_logs_insert` com WITH CHECK (true) para anon e authenticated.
- **Correção:** a política exige user_id vazio ou igual ao do próprio login, event_type de 1 a 64 letras, e-mail até 320, navegador até 1000, ip vazio, detalhes até 8000 bytes e data de hoje (±1 dia).
- **Teste:** como anon, inserção normal aceita; detalhes de 20 mil letras recusados; user_id de outra pessoa recusado.

### F-390 — report_error gravava textos de qualquer tamanho sem login (04/12/2026)
- **Causa:** a função aberta ao Player gravava em system_errors sem limite.
- **Correção:** corta tela/tipo em 100, mensagem em 4000, pilha em 16000 e descarta hardware_stats acima de 8000 bytes. Continua devolvendo {"success":true}.
- **Teste:** chamada com 10 mil/30 mil letras numa transação desfeita devolve success.

### F-391 — Site sem HSTS (04/12/2026)
- **Causa:** `vercel.json` não manda Strict-Transport-Security; um ataque na rede (Wi-Fi público) pode tentar forçar http.
- **Correção:** cabeçalho `Strict-Transport-Security: max-age=31536000` preparado no `vercel.json`. Publicado em 04/12/2026 (commit 5645974d, OK do dono). CSP fica como próximo passo, em modo só-relatório antes de valer.
- **Teste:** conferir o cabeçalho no ar depois de publicar.

### F-392 — Bibliotecas com falhas conhecidas (04/12/2026)
- **Causa:** `npm audit --omit=dev` acusa 23 falhas: 1 crítica (cross-spawn) e 9 altas (react-router, dompurify, vite, tar, sharp, zod, brace-expansion, source-map-js, @huggingface/transformers).
- **Correção:** PENDENTE. Plano: `npm audit fix` sem --force numa branch, rodar testes e build, conferir o painel; só então publicar.
- **Teste:** npm audit sem críticas e altas; testes e build verdes.
- **15/12/2026:** `npm audit fix` sem --force já aplicado no main (commit 92d12129). Pacotes grandes (react-router 7, zod 4, vite 8, transformers 4) testados no ramo `seguranca/pacotes-grandes-1512` (commit a0f46cda): `npm audit --omit=dev` 0 falhas, build e tsc ok. NÃO enviado nem publicado: aguarda OK do dono para juntar ao main.
- **15/12/2026 (prévia):** ramo enviado ao GitHub (só o ramo, main intacto) e prévia na Vercel com a trava liberada só para este deploy (`VERCEL_PERMITIR_PREVIA=1`, sem mudar o projeto): deploy `dpl_Ck6MJRGveipQWkL7QqLxZMz33aR1` READY, alvo preview; produção não tocada. Conferido: arquivos que o Player 5.7.10 usa do site (`/logo-3d.png`, `/esportes/fundos/brasileirao-h.jpg`, `/oferta`) com 200 e mesmo tamanho da produção; `/manifest.webmanifest` e `/sw.js` 200; login `/auth` abre; painel com a conta de teste abre (início, widgets, playlists, telas). Erros no console iguais aos da produção (500 em `fn_dashboard_completo`, já existente) mais o 400 do desafio da Cloudflare só no endereço de prévia. Telas não são afetadas (playlist vem do Supabase, sem mudança). Publicar em produção: aguarda OK do dono.

### F-393 — Hotel Maxsuel cadastrado só como gestor; cliente não via as telas (04/12/2026)
- **Causa:** o Hotel Maxsuel (cliente real) existia só como GESTOR. As 4 telas não tinham cliente_id, e a RLS de screens (externo_so_o_permitido) não considera cliente_id para perfil externo.
- **Feito:** conta de cliente criada (perfil ANUNCIANTE, cliente a00bb678, empresa 7d62aaec, mesmo nome e mesma senha do gestor; login = e-mail do gestor com +cliente). As 4 telas receberam cliente_id a00bb678. Antes salvo em evidence/F-393_maxsuel_cliente/antes.json; comparar-telas idêntico e contrato do Player 5.7.10 ÍNTEGRO.
- **Pendente (OK do dono):** migração 20261391_cliente_ve_telas_vinculadas.sql (aditiva: fn_tela_e_do_meu_cliente + OR na política). Rollback em evidence/F-393_maxsuel_cliente/policy_antes.sql.
- **Gestor:** continua vendo as 2 telas que são dele; as outras 2 pertencem à conta ADM.

### F-394 — Agente de segurança nativo, dentro do SOBRE MÍDIA (04/12/2026)
- **Causa:** o agente de segurança só rodava com o Claude aberto (script local `scripts/ops/agente-seguranca.mjs`).
- **Feito:** agente próprio do sistema, no mesmo modelo dos robôs que já rodam (pg_cron → edge function, como check-offline-screens e o motor de conteúdo). Migração `20261392_agente_seguranca_nativo.sql` (aditiva: 2 tabelas novas só do service_role, funções `fn_agente_seguranca_*`, 2 crons). Edge function `agente-seguranca` (confere cabeçalhos do site e arquivos vazados, manda o alerta por e-mail e WhatsApp). Página do dono `/workspace/seguranca` (menu abaixo do Mapa): nota, falhas com "como corrigir", "Verificar agora", agenda (dia e hora) e histórico.
- **Agenda:** semanal (padrão segunda 03h de Brasília, o dono muda na página) + vigia a cada 6 h que só avisa se surgir falha grave nova.
- **Teste:** simulação numa transação desfeita: 9 conferências, 2 crons, 2 altos (pastas públicas, 2FA) e 1 médio. Testes do menu verdes.
- **Pendente (OK do dono):** aplicar a migração 20261392 e publicar a função `agente-seguranca`. Segredo opcional `WHATSAPP_TEMPLATE_SEGURANCA`.
- **Fica só no agente local:** npm audit, segredos no git, OTA, chave do APK e contrato do Player.

### F-395 — Qualquer logado podia CRIAR tela parceira (05/12/2026)
- **Causa:** o gatilho `trg_screens_parceira_protegida` só barrava UPDATE; um INSERT com `tipo_tela='PARCEIRA'` passava.
- **Feito:** migração `20261393_parceira_so_dono_cria.sql` (aditiva: gatilho BEFORE INSERT, só dono/ADM cria tela PARCEIRA; não mexe nas telas atuais nem no Player). Definição anterior guardada em `docs/engineering/evidence/F-395_parceira_insert/`.
- **Teste:** simulação numa transação desfeita: gestor recusado, dono aceito.
- **Aplicada em 05/12:** migração 20261393 no ar. Prova: comparar-telas idêntica, contrato do Player 5.7.10 íntegro; simulação desfeita: anunciante → PARCEIRA bloqueada (F-395), gestor → bloqueada, dono → criou; tela própria do anunciante e do dono continua criando.

### F-396 — Painel do dono misturava as telas de teste com as do cliente (05/12/2026)
- **Causa:** o dono via numa lista só as telas que ele cadastrou (teste) e as que o Hotel Maxsuel cadastrou na conta de gestor.
- **Conferido no banco:** o gestor do hotel (perfil GESTOR) vê só as 3 telas dele (D'casa útilidades, Recepção Hotel Maxsuel, TOTEM HOTEL MAXSUEL); as cópias de teste do dono são outras 3 telas (offline). Nenhum outro cliente vê as telas do hotel (RLS `scr_select_own` + `fn_perfil_so_proprias_telas`).
- **Feito:** `src/lib/separarTelasPorDono.ts` + `Screens.tsx`: o dono/ADM vê as telas agrupadas — "Minhas telas" (as da conta de dono, inclui as de teste) e "Telas de {cliente}" (gestor ou anunciante, só ele e o dono veem). Cliente continua vendo só as próprias. Nada mudou no banco nem nas telas.
- **Teste:** `separarTelasPorDono.test.ts` (3 testes), suíte completa verde.

### F-405 — E-mails com a marca SOBRE MÍDIA — DONE (09/12/2026)
- **Causa:** os e-mails do login (confirmação, recuperação de senha, convite, link mágico, troca de e-mail e código) usavam o texto padrão em inglês do Supabase; os 18 modelos do sistema (`comunicacao_templates`) tinham emoji no assunto e HTML sem padrão; ~1.086 cobranças de teste paradas na fila.
- **Feito:** `supabase/functions/_shared/emailMarca.ts` (moldura com faixa roxa #4A3FE4, rodapé, texto simples junto ao HTML para reduzir spam); agente-seguranca, billing-worker, check-offline-screens e communication-core passam a usá-la (`corpoResend`). Os 18 modelos foram reescritos em pt-BR sem emoji, com as mesmas variáveis. Os 6 modelos do login foram trocados pela Management API (pt-BR, com a marca). Fila: 1.086 jobs de teste apagados (cópia fora do repositório).
- **Prova:** cópia dos modelos antigos em `docs/engineering/evidence/F-405_modelos_email/` (rollback). 8 e-mails de teste "[Teste]" enviados ao Gmail do dono (autorizado), todos "delivered" no Resend.
- **Publicação:** funções no ar: agente-seguranca v6, billing-worker v55, check-offline-screens v57, communication-core v55.
- **DMARC (09/12):** TXT `_dmarc.sobremidias.com.br` = `v=DMARC1; p=none;` criado no Registro.br (zona salva com sucesso). Modo só observação: não bloqueia nada, só melhora a reputação no Gmail.
- **Onda de Luz (09/12, aprovado pelo dono, modelo C):** moldura nova escura e futurista em `emailMarca.ts`: cabeçalho com a logo hospedado em `https://sobremidias.com.br/email/cabecalho-onda.png` (PNG, pois o Gmail não mostra SVG nem degradê confiável), faixa em degradê azul→roxo→rosa, cartão #0b0f24, botão em degradê. `coresParaEscuro()` clareia textos escuros, fundos claros e o roxo antigo do conteúdo, para nada ficar ilegível no fundo escuro. Os 6 modelos do login foram refeitos com a moldura nova e os 7 avisos de segurança (senha, e-mail, telefone, 2 etapas, forma de login), antes em inglês, agora em português (PATCH na Management API, 20 de 20 campos conferidos). Funções republicadas: agente-seguranca, billing-worker, check-offline-screens, communication-core. Rollback dos modelos: `auth-atual.json` guardado fora do repositório. Teste: 2 envios para `delivered@resend.dev` (caixa de teste do Resend, não chega a ninguém): 200. Commit b2def7f5.
- **Teste real (09/12, pedido do dono):** 15 e-mails [TESTE] enviados ao e-mail do dono, lidos do que está no ar: 6 do login, 7 avisos de segurança, boas-vindas (avisos@) e fatura de exemplo (cobranca@). Todos aceitos pelo Resend (200). A chave do Resend só envia, então a entrega (caixa de entrada ou spam) é conferida pelo dono. Script: `scratch/email-teste-todos.mjs`.
- **Foto de perfil:** `public/email/avatar-sm.png` (só o símbolo Sm, sem o nome). A foto que aparece na caixa de entrada é da CONTA do remetente, não de cada e-mail: basta 1 conta Google para avisos@ (e outra para cobranca@ se continuar separado). Logo oficial para todos os provedores = BIMI (exige DMARC p=quarantine e certificado VMC/CMC pago).
- **Recebimento (09/12):** ImprovMX cadastrado (apelidos avisos@ e cobranca@ → sobremidiadesigner@gmail.com). Zona do Registro.br: acrescentados MX 10 `mx1.improvmx.com` e MX 20 `mx2.improvmx.com`; as 6 linhas existentes (A, TXT _dmarc, TXT resend._domainkey, CNAME rsend, send, www) ficaram intactas. Prova: `nslookup -type=mx` no 8.8.8.8 mostra os 2 MX e o `/check` do ImprovMX dá `mx.valid: true`. SPF/DKIM do ImprovMX não são necessários (o envio continua pelo Resend). Falta: contas Google de avisos@ e cobranca@ e a foto (ação do dono).
- **Blindagem (09/12, ordem do dono):** (1) cor travada: moldura com `color-scheme: only dark`, fundos também como imagem (`background-image:linear-gradient(cor,cor)`, que o Gmail do iPhone não inverte) e texto envolvido no truque `gmail-blend-screen/difference` (body class="body"), para o Gmail não trocar as cores do modelo escolhido. Funções republicadas (agente-seguranca, billing-worker, check-offline-screens, communication-core) e os 13 modelos do login reaplicados pela Management API (PATCH 200, 13 de 13 conferidos com o truque). (2) Endereço coringa `*` do ImprovMX apagado: e-mail para endereço inventado @sobremidias.com.br não chega mais a ninguém; só avisos@ e cobranca@ existem. (3) Contra quem tenta se passar pela SOBRE MÍDIA: DMARC `p=reject; sp=reject` e SPF da raiz `v=spf1 -all` (o envio legítimo continua pelo Resend, assinado com DKIM d=sobremidias.com.br, alinhado). Teste de avisos@ via Resend: 200.
- **Correção do visual (10/12, reclamação do dono pelo iPhone):** o truque de cor envolvia o e-mail inteiro, e o Gmail escuro do iPhone invertia o degradê, o rosa e o botão (ficavam laranja/verde). Agora o `emailMarca.ts` aplica o truque só em cada trecho de texto: texto neutro com o par screen/difference; texto colorido (títulos, links rosa, rodapé) com máscara própria (`sm-cN` cor em background-image + `sm-mult` multiply + texto branco), tudo sob `u + .body` (só o Gmail usa). Fundos, faixa degradê e botão ficam fora do truque; bordas viraram linhas de fundo (o Gmail não inverte background-image). Links sem sublinhado. Prova: render Playwright claro e Gmail escuro simulado iguais ao modelo C aprovado (Onda de Luz). Funções republicadas, 13 modelos do login reaplicados e teste T1–T3 enviado.

### F-406 — Vigia de e-mail recusado (DMARC/SPF) e logo BIMI — DONE (10/12/2026)
- **Causa:** com DMARC em `p=reject` e SPF `-all` (09/12), um e-mail legítimo mal configurado seria recusado em silêncio. A logo nos provedores (BIMI) não tinha arquivo nem registro.
- **Feito:** a função `resend-eventos` recebe o webhook do Resend (assinatura Svix conferida; sem assinatura → 401). Ela grava cada recusa, devolução ou spam em `auditoria_logs` (entidade_tipo `EMAIL_RECUSADO`, acao `STATUS_CHANGE`, tipo do evento em `status_anterior`). O alerta vai por e-mail ao dono, no máximo 1 por hora; recusa por DMARC/SPF/DKIM sempre alerta. A logo BIMI está em `public/bimi/logo-sm.svg`, no padrão SVG Tiny PS (quadrada, vetorial, com `<title>`).
- **Prova:** a chamada sem assinatura foi recusada com 401. A devolução de teste (bounced@resend.dev) gravou 1 linha `STATUS_CHANGE / BOUNCED / ALERTADO`, e o e-mail de alerta saiu. `https://sobremidias.com.br/bimi/logo-sm.svg` → 200 image/svg+xml.
- **Publicação:** função `resend-eventos` no ar; webhook do Resend apontando para ela; site em produção com o SVG.
- **TXT salvo (10/12 09:33):** `default._bimi` = `v=BIMI1; l=https://sobremidias.com.br/bimi/logo-sm.svg;` gravado na zona do Registro.br ("Zona DNS atualizada com sucesso!"), sem mexer nos outros registros. Yahoo/AOL já podem mostrar a logo.
- **Decisão do dono (10/12):** nada pago. Fica só a logo grátis: BIMI sem certificado (Yahoo/AOL) e a foto das contas Google de avisos@ e cobranca@ (Gmail). O certificado VMC/CMC NÃO será comprado.

### F-407 — Atendimento automático no Messenger e Instagram — DONE (10/12/2026)
- **Pedido:** o dono quer o mesmo agente do WhatsApp (F-403) em todas as redes sociais da Meta.
- **Mudança:** a mesma função whatsapp-webhook agora também recebe Messenger (object page) e Instagram Direct (object instagram), com o mesmo motor, a mesma memória por sentido e as mesmas respostas aprovadas. Novo _shared/meta_social_corpo.ts (ler eventos e montar respostas: quick replies até 13 com título de 20, link por modelo de botão no Messenger e dentro do texto no Instagram, cortes de 2000/1000) e _shared/meta_social.ts (envio pela Send API com META_PAGE_TOKEN, marcar como visto, buscar o nome). Sem o token, o envio fica desligado e só grava.
- **Banco:** migração 20261400 — wa_contatos ganha canal (padrão whatsapp) e externo_id; telefone só é obrigatório no WhatsApp; regra de identidade (com externo_id NULL bloqueado: a 1ª versão deixava passar NULL, corrigido antes de qualquer uso) e UNIQUE (canal, externo_id). Os ids de mensagem social são gravados com o prefixo do canal (sem colisão com o WhatsApp).
- **Painel:** /workspace/atendimento mostra o selo Messenger/Instagram e só oferece o link wa.me para contato de WhatsApp.
- **Prova:** 6 testes novos (metaSocialCorpo) + 12 do motor = 18/18; simulação desfeita no banco recusou contato repetido, sem identificação e com id inválido (RESULTADO 3); função publicada; GET com token errado = 403 e POST sem assinatura = 401.
- **Falta (dono):** ligar Messenger e Instagram no app da Meta, gerar o token da Página e pedir a Análise do app (passos em docs/ACOES_DO_DONO.md).

### F-408 — Aprovar postagens do Facebook e Instagram — DONE (11/12/2026)
- **Pedido:** o Claude cria as postagens da Sobre Mídia e o dono aprova uma por uma; só depois da aprovação ela sai pela API da Meta.
- **Banco:** migração 20261401 — tabela redes_postagens (legenda, imagem, plataformas, status aguardando/publicando/publicada/recusada/erro, links publicados, motivo da recusa), bucket público redes_sociais e RPCs só do dono: redes_postagens_listar, redes_postagem_editar, redes_postagem_recusar.
- **Função:** publicar-redes-sociais (confere o login e se é o dono; publica na Página do Facebook e no Instagram com o token da Meta guardado nos segredos; grava o link ou o erro).
- **Painel:** /workspace/postagens (menu "Aprovar postagens", só o dono): abas Para aprovar / Publicadas / Recusadas, editar legenda e redes, "Aprovar e publicar" com confirmação, Recusar com motivo.
- **Script:** scripts/ops/criar-postagem.mjs — o Claude prepara a imagem (corte 4:5 ou 1,91:1, JPEG), sobe e cria a postagem como aguardando. Nunca publica.
- **Prova:** postagem de teste criada pelo script, apareceu no painel com a conta de teste, recusa gravou e foi para a aba Recusadas; teste apagado (linha e imagem). Função publicada responde 401 sem login. Nada foi publicado nas redes.

### F-409 — Ligar o WhatsApp do atendimento num comando só — DONE (11/12/2026)
- **Causa:** o agente do WhatsApp (F-403) estava pronto no código, mas nada estava conectado: nenhum segredo WHATSAPP_* no Supabase, o token do usuário do sistema sem as permissões do WhatsApp, nenhuma conta do WhatsApp (WABA) visível e wa_config.ligado=false. Sem WHATSAPP_APP_SECRET, a função também recusa (401) as mensagens do Messenger e do Instagram.
- **Mudança:** scripts/ops/ligar-whatsapp.mjs — acha a WABA e o número pelo próprio token (debug_token + phone_numbers), cria o verify token (guardado só no tokens.env), grava os 4 segredos no Supabase, espera a função aceitar a verificação, aponta o webhook do app (campo messages), assina a WABA no app e liga o atendimento (wa_config.ligado, site). Nunca mostra valores. --conferir só mostra o que achou. Passos do dono reescritos em ACOES_DO_DONO.md usando o número de teste grátis da Meta.
- **Prova:** script rodado em modo --conferir: para no ponto certo (token sem whatsapp_business_messaging/management). Testes do motor e do painel de atendimento: 15/15. Verificação GET da função responde 403 sem verify token (esperado até o script rodar).
- **Falta:** o dono adicionar o produto WhatsApp no app, seu número na lista de teste, a permissão no token e a chave secreta do app; depois "ligue o WhatsApp".

### F-410 — Fábrica diária das redes: análise de concorrentes quadro a quadro + 4 postagens por dia — DONE (11/12/2026)
- **Pedido:** analisar concorrentes (mídia indoor, outdoor, corporativa) e empresas de referência, entender por que os posts mais vistos funcionam, e criar sozinho todo dia 1 vídeo + 1 imagem no feed e 1 vídeo + 1 imagem nos stories, também a partir de imagem/texto de referência do dono.
- **Mudança:**
  - Migração 20261402: tabelas redes_concorrentes, redes_concorrentes_posts e redes_referencias, e RPCs só do dono para listar, salvar e remover. redes_postagens ganhou video_url, formato (feed|story), origem e receita.
  - scripts/ops/analisar-concorrentes.mjs coleta os posts pelo business_discovery do Instagram (Graph v21).
  - scripts/ops/analisar-video.mjs analisa quadro a quadro: ffmpeg detecta os cortes, gera uma folha de quadros e transcreve; a IA (Gemini/Groq) explica gancho, cortes, ritmo, texto na tela e por que funciona.
  - scripts/ops/fabrica-diaria.mjs pega 2 receitas de concorrentes diferentes mais as referências do dono e recria a estrutura com vídeos grátis do Pexels/Pixabay e a marca Sobre Mídia. Gera o Reels, o vídeo de story e as imagens de feed e story, e põe as 4 postagens em "aguardando aprovação".
  - Workflow redes-fabrica-diaria.yml roda todo dia às 8h (11 UTC).
  - A edge function publicar-redes-sociais agora publica vídeo (Reels e vídeo do Facebook) e stories (foto e vídeo) no Facebook e no Instagram.
  - O painel /workspace/postagens mostra o vídeo, um selo Feed/Story e as abas Referências e Concorrentes.
  - criar-postagem.mjs aceita --video e --formato.
- **Limite:** só se copia a estrutura (gancho, cortes, ritmo, estilo de texto). As imagens e vídeos dos concorrentes não são reaproveitados (direito autoral).
- **Prova:**
  - Coleta real: @eletromidia, @jcdecauxbrasil, @4yousee e @mupibrasil.
  - Teste completo com --sem-enviar: as receitas vieram de @jcdecauxbrasil e @eletromidia. Saíram o Reels de 22 s, o story de 12 s e as imagens de feed e story, sem sobreposição.
  - deno check da função ok; tsc da página sem erros.
- **Falta:** o dono liberar as 3 chaves no GitHub (META_SYSTEM_TOKEN, GEMINI_API_KEY, GROQ_API_KEY) e adicionar os @ dos concorrentes locais.

### F-411 — Fábrica de redes só em mídia indoor + reel "passo a passo do sistema" — DONE
- **Pedido do dono:** focar só em mídia indoor (nada de outdoor); conteúdo mostrando o sistema funcionando: criação automática de vídeo para mercado, farmácia e padaria, passo a passo e depois o vídeo pronto (mesma fórmula do vídeo de referência que ele mandou).
- **Mudança:** `scripts/ops/fabrica-diaria.mjs` — texto da empresa agora só indoor (proíbe outdoor/LED de rua); um assunto por dia sobre o sistema (criar vídeo em 1 minuto, foto entra sozinha, locutor e música, trocar oferta pelo celular...), revezando mercado, farmácia e padaria; buscas de imagem sempre dentro de loja.
- **Reel feito:** gravação real do Passo a passo do Palco de Ofertas (conta de teste) → 5 passos com legenda vermelha → vídeo pronto em tela cheia → vídeo na TV da loja → chamada. 38 s, 1080x1920, voz grátis (edge-tts) + trilha do Studio. Colocado em /workspace/postagens aguardando aprovação.
- **Prova:** folha de quadros conferida (os passos enchem a moldura); `node --check` da fábrica ok. Nada publicado nas redes sem aprovação do dono.

### F-412 — WhatsApp do atendimento ligado no (81) 98100-6334 — DONE (11/12/2026)
- **Causa:** `ligar-whatsapp.mjs` parava com "o token não enxerga nenhuma conta": o token do usuário do sistema foi criado com acesso a todos os ativos, e aí a Meta não devolve `target_ids`. Faltava também a chave secreta do app no cofre.
- **Mudança:** o script aceita o ID fixo da conta (`--waba=ID` ou `WHATSAPP_WABA_ID`). Token e chave secreta guardados só no cofre local (tokens.env), sem aparecer em tela.
- **Prova:** `node scripts/ops/ligar-whatsapp.mjs --waba=2190380871559449` → segredos gravados no Supabase, função respondendo à verificação da Meta, webhook (campo messages) apontado, WABA assinada, "atendimento LIGADO". Número +55 81 8100-6334 verificado.
- **Falta:** teste com "oi" do celular do dono; pagamento da conta do WhatsApp na Meta (decisão do dono).

### F-413 — Central de Atendimento profissional (/atendimento) — DONE (11/12/2026)
- **Pedido do dono:** central como a das grandes empresas: o atendente vê a conversa do robô e o que já foi passado; o robô só encaminha depois de explicar e colher os detalhes, e só se for importante; ao encaminhar manda mensagem (não botão).
- **Mudança:** migração aditiva `20261403_central_atendimento.sql` (tabela `wa_atendentes`, colunas de fila/prioridade/nota/não lidas em `wa_contatos`, RPCs `wa_central_*` e `wa_painel_atendente*`); motor do `whatsapp-webhook` com triagem (explica → pede detalhes → encaminha só o importante, com motivo e resumo) e silêncio total enquanto o humano atende; nova função `whatsapp-central` (o atendente responde pelo número oficial, com checagem de dono da conversa e da janela de 24 h); página `src/pages/AtendimentoCentralPage.tsx` (filtros fila/meus/em atendimento/robô/encerrados, linha do tempo robô+cliente+atendente+eventos, resumo do robô, assumir/devolver/encerrar, prioridade, nota interna, respostas rápidas, aviso sonoro de fila nova, equipe de atendentes só para o dono).
- **Prova:** `whatsappMotor.test.ts` 17/17; funções publicadas (deploy código 0); `whatsapp-central` sem login → 401; página aberta com a conta de teste: filtros, estado vazio (0 conversas no banco ainda) e janela de Atendentes carregando sem erro.
- **Publicação:** funções no Supabase já no ar; site depende de `node scripts/ops/publicar-main.mjs` (dono).
- **Falta:** primeira conversa real para ver a fila cheia; cadastrar os atendentes (login criado na Central de Acessos).

### F-414 — Flux nas redes (posts Instagram/Facebook) + reel feito com imagens do Flux — DONE (11/12/2026)
- **Pedido do dono:** ver o Flux criando imagens para Instagram e Facebook e como se sai em vídeo.
- **Resultado:** 6 posts (3 feed 4:5, 1 Facebook 1:1, 2 stories 9:16) com fundo do Flux (`flux-1-schnell`, Cloudflare, cota grátis) + título, logo e marca por cima (sharp). O Flux **não gera vídeo**: o reel 9:16 (6 cenas, ~19 s, trilha comercial) foi montado pelo motor `criar-video.mjs` usando as imagens do Flux como fundo, com zoom/pan e textos animados.
- **Mudança no motor:** camadas de texto aceitam `w` (largura) e `tam` (fonte) — sem isso o texto 9:16 saía sobreposto/cortado. Aditivo: roteiros antigos não mudam.
- **Limite conhecido:** o Flux schnell às vezes escreve letras falsas nas telas dentro da imagem (ex. "Meenu"); títulos de verdade sempre vão por cima, nunca pedidos ao Flux.
- **Publicação:** nada postado nas redes (precisa aprovação do dono). Arquivos de teste ficam em `scratch/flux-redes/` (fora do git).

### F-415 — Atendimento humanizado por perfil, memória do contato e atendente só na Central — DONE
- **Pedido do dono:** reconhecer cliente novo e antigo, lembrar onde a conversa parou, receber como atendente humano, apresentar a SOBRE MÍDIA com botões por perfil e fazer perguntas pontuais para vender sem enrolação; deixar pronta a regra de atendente que só acessa a Central.
- **Mudança:** `supabase/functions/whatsapp-webhook/roteiro.ts` (novo: 5 perfis — gestor de mídia, anunciante, ponto parceiro, estabelecimento, representante — com intro, perguntas e fechamento, sem preço inventado); `motor.ts` (boas-vindas por nome e hora, perfil, passo a passo, "continuar de onde parou", menu de cliente); `index.ts` (lê/grava perfil, passo, respostas, cliente; `wa_e_cliente`); migração `20261404_atendimento_perfis.sql` (colunas em `wa_contatos` + RPC `wa_e_cliente`); `src/hooks/useSoAtendente.ts` + `WorkspaceLayout`/`DashboardLayout` (atendente ativo que não é dono nem ADMIN só vê `/workspace/central-atendimento`, sem menu).
- **Prova:** vitest `whatsappRoteiro.test.ts` + `whatsappMotor.test.ts` 23/23; tsc sem erro nos arquivos tocados; função publicada e respondendo (403 com token errado). Nenhuma mensagem enviada a cliente real.
- **Publicação:** commit f4bb0ef0, `publicar-main.mjs` (main), Edge Function `whatsapp-webhook` deployada.

### F-416 — Limpeza de boletos de teste e APKs de teste antigos — DONE
- **Pedido do dono:** apagar boletos antigos e versões do App sem necessidade, garantindo que as versões novas funcionam.
- **Mudança:** workflow `.github/workflows/limpar-apks-r2.yml` apagou do R2 os APKs de teste v568–v591; ficaram 5.7.10 (567, comercial), 5.8.22 (592) e 5.8.23 (593). Boletos de teste removidos do banco.
- **Prova:** v567/v592/v593 respondem 200 com sha256 conferido; v568–v591 dão 404; `contrato-player.mjs` → "CONTRATO DO PLAYER 5.7.10 ÍNTEGRO". Evidência no commit 6305bea5.
- **Publicação:** commit 6305bea5 (sem build de site).

### F-417 — Agente de criação de anúncios da SOBRE MÍDIA (Meta Ads) — DONE (aguarda papel no BM)
- **Pedido do dono:** estrutura completa de anúncios da SOBRE MÍDIA com o mesmo cartão e um agente que cria os anúncios.
- **Mudança:** `scripts/ads/criar-campanha.mjs` (sobe vídeo e cria campanha → conjunto → criativo → anúncio, tudo PAUSADO; `--objetivo mensagens|trafego`, `--orcamento` 6–200 R$/dia, `--simular`; público PE 24–60, donos de negócio/marketing) e skill `.claude/skills/criar-anuncios/SKILL.md`. Conta usada: act_914388855749666 (única do BM, cartão já cadastrado); a Meta bloqueia 2ª conta até haver gasto.
- **Prova:** `--simular` monta tudo sem gravar; criação real bloqueada só pela falta do papel "Gerenciar campanhas" do usuário de sistema "Publicador Automatico" na conta (o dono concede no BM; está em `docs/ACOES_DO_DONO.md`).
- **Publicação:** commit deste registro; nenhuma campanha criada nem dinheiro gasto.

### F-402 — Captcha Turnstile no login e cadastro do site — DONE (15/12/2026)
- **Causa:** login e cadastro do site não tinham captcha; robô podia tentar senhas ou criar contas em massa pela tela.
- **Mudança:** Edge Function `turnstile-auth` (confere o token no siteverify do Cloudflare, com `action` e `hostname`; `cadastrar` só chama o cadastro do Supabase depois do token válido) + `verify_jwt=false` em `supabase/config.toml`; `src/components/auth/TurnstileWidget.tsx` (modo Managed `interaction-only`: só aparece quando o Cloudflare suspeita de robô; desligado em dev, teste e localhost); `src/services/turnstile.service.ts`; `AuthContext.tsx` (signIn/signUp com token); `Auth.tsx` e `RepresentantesAuth.tsx` com o widget antes dos botões. Secret Key no cofre e nos segredos do Supabase.
- **Prova:** tsc sem erro nos arquivos; testes 128 e 185 passam; função responde 403 "Confirme a verificação de segurança" com token falso nas duas ações; `conferir-site` achou a Site Key no ar; em /auth o navegador automático do Claude recebeu a caixa "Confirme que é humano" (esperado para robô).
- **Publicação:** commit c42d2e21, deploy dpl_8DQspEXmfp6LpF5QyNne3szbX1XM em sobremidias.com.br.
- **Observação:** o captcha do Supabase Auth NÃO foi ligado, porque o Player 5.7.10 entra com `grant_type=password`; os endereços públicos `/token` e `/signup` do Supabase continuam sem captcha (limite conhecido, protegidos pelo limite por IP e pelo F-400).

### F-418 — Mídia ligada ao cliente (relatórios de inserção) — DONE (15/12/2026)
- **Causa:** o relatório semanal de inserções do anunciante só contava mídias de campanha; as mídias enviadas pela Biblioteca não tinham dono (cliente), então o Hotel Maxsuel recebia relatório vazio.
- **Mudança:** migração `20261405_media_cliente_id.sql` (coluna `media.cliente_id` com FK e índice; `fn_anunciante_exibicoes_base` passa a somar as mídias do cliente). `MediaUploadDialog.tsx`: dono/ADM escolhe o cliente no envio. As 8 mídias do Hotel Maxsuel foram ligadas.
- **Prova:** definição anterior e rollback em `docs/engineering/evidence/F-418_midia_do_cliente/`; telas idênticas e contrato 5.7.10 íntegro.

### F-419 — Prints das telas e comprovantes por link temporário — DONE (código) / pastas privadas aguardam o banco
- **Causa:** prints das telas (`screenshots`) e comprovantes (`proof_of_play`) eram abertos por link público permanente; qualquer pessoa com o endereço via o arquivo.
- **Mudança:** `ScreenDetails.tsx` usa `createSignedUrl` (1 h) para o print; `monitoring.ts` guarda o caminho do comprovante, não o link público. O Player 5.7.10 só ENVIA para `screenshots` (não lê), então fechar essas duas pastas não o afeta. `campanhas_midia` e `media` seguem públicas até o APK 593 (o 5.7.10 lê por link público).
- **Pendente:** migração `20261406_buckets_privados.sql` (tornar `screenshots` e `proof_of_play` privadas) quando a manutenção do Supabase terminar.

### F-420 — Login só redireciona para caminho interno (redirecionamento aberto) — DONE (15/12/2026)
- **Causa:** `/auth?redirect=` aceitava qualquer endereço; um link falso podia levar o cliente, depois do login, para um site de golpe.
- **Mudança:** `src/lib/redirecionamentoSeguro.ts` (só aceita caminho que começa com `/`; recusa `//`, `\`, esquemas como `javascript:` e caracteres de controle) usado nos 2 pontos de `Auth.tsx`.
- **Prova:** `src/tests/unit/redirecionamentoSeguro.test.ts` passa; tsc sem erro nos arquivos.
- **Dependências (avaliado):** as falhas altas restantes do `npm audit` estão em ferramentas locais (tar via Capacitor CLI, vite/esbuild, sharp) ou pedem troca de versão grande (zod 4, react-router 7); a do react-router (redirecionamento aberto) fica coberta por este F-420.

### F-421 — Envio de aviso de aprovação usado como "retransmissor" de e-mail — DONE (15/12/2026)
- **Causa:** `send-approval-notification` aceitava destinatário e texto vindos de quem chamava; dava para mandar e-mail em nome da Sobre Mídia para qualquer pessoa.
- **Mudança:** a função exige login, busca o destinatário e o conteúdo no banco pela aprovação e escapa o texto no HTML. Publicada.

### F-422 — Troca de senha revelava se o e-mail tinha conta — DONE (15/12/2026)
- **Causa:** `send-password-reset`/`handle-password-reset` respondiam diferente para e-mail cadastrado e não cadastrado (um robô descobria quais e-mails são clientes).
- **Mudança:** resposta igual nos dois casos. Publicadas.

### F-423 — Página pública de cobrança aceitava código na prévia (XSS) — DONE (15/12/2026)
- **Causa:** `public-billing-og` montava o HTML da prévia com texto do banco sem escapar.
- **Mudança:** todo texto passa por escape antes de entrar no HTML. Publicada.

### F-424 — Pastas de arquivos abertas para qualquer pessoa — DONE (15/12/2026)
- **Causa:** 7 de 8 pastas do armazenamento eram públicas e `avatars`/`media` podiam ser listadas sem login (um robô baixava a lista de arquivos dos clientes).
- **Mudança:** migração `20261406_buckets_privados.sql`: `avatars`, `redes_sociais`, `screenshots` e `proof_of_play` privadas, com limite de tamanho e tipo; listagem sem login removida de todas; leitura só para logado (e gestão Sobre Mídia nas pastas internas). O painel abre esses arquivos por link temporário (`src/lib/arquivoPrivado.ts`, `ImagemPrivada.tsx`); `publicar-redes-sociais` assina link de 24 h para a Meta baixar a peça.
- **Prova:** sonda anônima antes: link 206 e listagem com itens em `avatars`/`media`; depois: link 400 nas 4 pastas fechadas, listagem 0 em todas. `comparar-telas`: idêntica; `contrato-player`: ÍNTEGRO.
- **Fica público de propósito:** `media`, `campanhas_midia` e `escudos-times` (só o arquivo pelo endereço exato, sem listagem) porque o Player 5.7.10 em uso nas telas baixa os vídeos por link público. Fecham quando o APK 593 (5.8.23) substituir o 5.7.10.

### F-425 — Agente volta a responder após 24 h, botões com sentido e boas-vindas — DONE (15/12/2026)
- **Causa:** no WhatsApp, Instagram e Messenger, o contato que pedia atendente (`quer_humano`), era atendido por pessoa (`humano`) ou mandava "parar" (`parou`) ficava calado para sempre: o robô nunca mais respondia, mesmo dias depois. Os botões do Instagram/Messenger saíam cortados ("Tenho", "Gestor") porque o `TITULO_CURTO` usava ids que não eram os do menu (`perfil_*`), e o corte tirava palavras do fim até caber em 20 letras.
- **Mudança:** `roboVoltaAResponder` (motor.ts): passadas 24 h sem resposta da equipe ou do pedido de atendente, ou 24 h depois do "parar", o cliente que escreve é atendido na hora e o contato volta para `conversando`. `TITULO_CURTO` com os ids reais: "Tenho um negócio", "Sou gestor de mídia", "Quero anunciar", "Ser ponto parceiro", "Ser representante", "Já sou cliente". Boas-vindas nova (quem somos, como ajudo, próximo passo) no motor e em `wa_config.boas_vindas`.
- **Custo:** conversa iniciada pelo cliente não é cobrada pela Meta (janela de 24 h de atendimento); Instagram e Messenger não cobram.
- **Prova:** vitest metaSocialCorpo + whatsappMotor + whatsappRoteiro: 36 ok (novos: 4 casos do `roboVoltaAResponder`, botões ≤20 letras com mais de uma palavra). `deno check` ok.
- **Publicação:** edge function `whatsapp-webhook` publicada (commit 32d7b2c2). Contatos presos (1 Instagram, 2 WhatsApp) são liberados sozinhos na próxima mensagem.

### F-426 — Tela principal mesclada com a vitrine do Studio — DONE (15/12/2026)
- **Pedido:** o dono queria que a tela principal (sobremidias.com.br) fosse uma prévia igual à do Sobre Mídia Studio: imagens em carrossel e, na mesma tela, as opções de entrar no sistema.
- **Mudança:** `src/components/entrada/VitrineDaEntrada.tsx` (novo, carregado sob demanda) monta um banner com borda viva: à esquerda o logo, o título, Entrar, Cadastre-se e Instalar App; à direita 3 TVs em loop (a vertical com Black Friday). Embaixo, 2 carrosséis (16:9 e 9:16) com os modelos prontos do Studio. Os modelos vêm do catálogo estático (`montarPastas([])`), então o visitante não faz nenhuma consulta ao banco. `src/pages/Index.tsx` troca o bloco antigo pelo banner; "Escolha seu acesso", rede pública e rodapé ficam iguais. Se a vitrine demorar, o texto e os botões aparecem sozinhos.
- **Prova:** vitest painelCompacto + telaInicialAcessos + travaVercel: 24 ok. Navegador: 1440 px e 375 px sem rolagem para o lado; no ar, banner e carrossel presentes, 4 opções de acesso, 12 imagens carregadas.
- **Publicação:** commit 0b74931e, deploy dpl_DFG5h95EAz8d91EVmN7CFHiiYJMT (READY); `conferir-site` NO AR. Player 5.7.10 e arquivos estáticos intactos.

### F-427 — Vídeos no nível das referências do dono (redes e anúncios) — DONE (16/12/2026)
- **Pedido:** o dono mandou 2 vídeos de referência (agência e supermercado) e quer que o usuário e o agente criem vídeos nesse nível para redes e anúncios.
- **Análise:** cortes de 2–3 s; título gigante com contorno preto; palco escuro com luz e reflexo; celular e cards entrando com chicote ou zoom-blur; som em cada corte; chamada no fim. Copiado só o estilo e o ritmo, sem marca, arte nem música da referência; sem fundo de fogo e sem preço.
- **Motor do agente** (`scripts/studio/criar-video.mjs`):
  - camadas `celular`, `card`, `beneficio`, `botao`;
  - anims `chicote-esq/dir`, `zoom-blur`, `impacto`;
  - cena com `holofote`, `piso`, `moldura neon`, `icones sociais`, `particulas`;
  - sons por corte.
  - O arquivo já tinha linhas de outra sessão (`gsap.set(el,{x:0,y:0,xPercent:-50,yPercent:-50})`), que entraram juntas neste commit.
- **Roteiros:** `modelo-agencia-vitrine.json` (10 s) e `modelo-supermercado-vender-mais.json` (~19 s).
- **Studio do usuário:** `src/lib/studio/video/modelosDeVideo.ts` (2 projetos editáveis) e o botão "Modelos p/ redes" no editor de vídeo (`VideoEditorPage.tsx`).
- **Agente:** a skill `criar-video` e o manual (seção 6) explicam o padrão. Anúncios via `criar-anuncios`, sempre PAUSADOS.
- **Prova:**
  - vitest `modelosDeVideo`: 5 ok;
  - os 2 MP4 renderizados e conferidos;
  - no navegador, com a conta de teste, o botão abre a janela e o modelo carrega em 9:16 (00:18:27).
- **Publicação:**
  - commit 7c783eb8, deploy dpl_66GRiZsWe8R6MHsLGuUw39u32Hhy, READY em produção;
  - conferir-site: "Modelos p/ redes" NO AR;
  - mapa atualizado no site e no artefato.

### F-428 — Logo "Feirinha do Hortifrúti" para todos os encartes e padrão do hortifrúti — DONE (publicação aguardando liberação)
- **Pedido do dono (17/12/2026):** "Adicione essa logo, para todos os encartes e principalmente para o encarte do hortifruti." Placa de madeira com alface, fundo transparente, 1774x887.
- **Mudança:**
  - logo de promoção nova `promocao-feirinha-do-hortifruti-verde-amarelo` (receita `logos-de-promocao.mjs`, pasta `hortifruti` em `pastas-das-logos.json`): aparece na troca de logo de TODOS os encartes;
  - `logos.ts`: `LOGO_FEIRINHA_DO_HORTIFRUTI` e `logoPadraoDoSegmento` (hortifrúti abre com a Feirinha; os outros segmentos seguem com a logo oficial);
  - `encartesOficiais.ts`: modelos 1 e 2 do hortifrúti usam `logoPadraoDoSegmento`; logo `promocao-*` entra inteira como a camada "Logo do encarte" (não passa por `camadasDaLogoDoSegmento`), continua trocável.
  - Palcos não mudaram (seguem com a logo editável do segmento).
- **Prova:** vitest `studioLogos248` 50/50; encarte do hortifrúti conferido em pé (1080x1920) e deitado (1920x1080) no navegador com a conta de teste, imagens enviadas ao dono. Falha em `studioMesaDeEdicao297` é de outra sessão, não desta mudança.
- **Publicação:** commit 5d555fc4. `publicar-main.mjs` foi barrado pela checagem de permissão do modo automático: aguarda o dono liberar ou rodar.

### F-429 — Encarte oficial "Feirinha do Hortifrúti" (A4, A4 deitado, TV 16:9, Stories 9:16) + escolha Impressão ou Telas — DONE (publicação aguardando OK do dono)
- **Pedido:** fundo de hortifrúti do dono em A4 (1240×1754) para impressão e, antes de editar, o usuário escolher se é encarte para impressão ou stories/telas e redes. Depois: mais dois formatos (16:9 e 9:16).
- **Mudança:** entrada `feirinha-do-hortifruti-a4` em `encartesOficiais.ts` com um fundo exato por formato (nunca esticado), cartões brancos e a logo como camada trocável. Nova escolha "Para que é o encarte?" em `EncarteOficial.tsx` (`temEscolhaDeUso`, `opcoesDoUso`, `opcaoPadraoDoUso`): Impressão mostra só A4/A4 deitado; Telas mostra TV, totem e stories. "Editar e publicar" pede a escolha antes. Logo Feirinha trocada pela nova versão do dono.
- **Prova:** `studioUsoDoEncarte429.test.ts` (4) + studio/regra: 668 passaram (só o F-297 de outra sessão falha); tipos sem erro nos arquivos mudados; 4 artes conferidas em tamanho grande.

### F-430 — Feirinha do Hortifrúti fiel à referência do dono (logo destaque, grade 4×4, rodapé) — DONE (publicação aguardando OK do dono)
- **Pedido:** "aumente a logo, a logo tem que ser o destaque… os produtos posicionados igual a imagem de referência, cadê o rodapé do encarte?"
- **Divergência antiga (conferida):** logo pequena, produtos em 2 colunas em vez de 4×4, rodapé vazio, placa roxa e oval sem texto.
- **Mudança:** `encartesOficiais.ts` — logo grande no topo como camada trocável; placa roxa inclinada, oval "SACOLÃO / FRESQUINHO" e faixa de madeira "QUALIDADE FRESQUINHA / TODOS OS DIAS PRA VOCÊ!" com texto centralizado e editável; painel creme com cartões brancos de borda dourada (16 produtos → 4×4 em todos os formatos via `planejarAreas`); rodapé roxo com telefone à esquerda, endereço ao lado e "ACEITAMOS: VISA · elo · Mastercard · pix". Sem dados, o rodapé mostra "(00) 00000-0000" / "Seu endereço aqui" (nada inventado); com dados, usa os nomes padrão Telefone/Endereço. A4 `cartao` 1.3 → 1.15 (10 produtos sem tiras finas). Conferidor de fidelidade e spec `feirinha-1-99.spec.json` ajustados aos nomes das camadas.
- **Prova:** `conferir-fidelidade.mjs` FIDELIDADE APROVADA (exit 0) em A4, A4 deitado, 16:9 e 9:16 (logo 13,3% no A4, grade 4×4, rodapé até 100% da altura); `studioReferenciaFeirinha430.test.ts` (editável, texto centralizado, logo trocável, nada esticado) + studio/regra verdes, só o F-297 de outra sessão falha.

### F-435 — Redes sociais todo dia: estudar concorrentes, medir as nossas e criar feed, story e reels — DONE
- **Pedido:** criar todos os dias imagens e vídeos para feed, story e reels (Instagram e página do Facebook), mandar para aprovação, aprender com as aprovadas e com o desempenho, estudar sempre os vídeos dos concorrentes e recriar no mesmo formato e estratégia usando o nosso sistema; recriar também na linha dos nossos que deram mais certo.
- **Divergência antiga (conferida):** a criação diária existia, mas falhava no GitHub antes de começar (`npm ci`: "Missing: esbuild@0.28.2 from lock file", execução 50506057360 de 19/12). Por isso quase nada chegava à aprovação.
- **Mudança:** rotina das 08:00 (Brasília) em `.github/workflows/redes-fabrica-diaria.yml`, sem `npm ci`, com 3 robôs: `analisar-concorrentes.mjs` (lê os perfis ativos de `redes_concorrentes` pela via oficial do Instagram, baixa o vídeo, conta os cortes, mede o ritmo e guarda a receita e a folha de quadros na nuvem privada; diz se segue o nosso padrão e como adaptar), `desempenho-postagens.mjs` (novo: mede curtidas e comentários das nossas e analisa as melhores) e `fabrica-diaria.mjs` (refeito: 1 reel, 1 imagem de feed, 1 vídeo de story e 1 imagem de story por dia, com o ritmo da receita escolhida e telas, modelos e produtos do nosso sistema).
- **Regras gravadas:** copia-se estrutura, ritmo, gancho e estratégia; nunca a filmagem, a logo, a voz, a música ou o texto do concorrente. Só mídia indoor, nunca outdoor. Produtos só do catálogo, nunca banco de fotos nem IA. Nada é postado sem a aprovação do dono; ao aprovar, sai na hora no Instagram e no Facebook. Sem "clique aqui" nem "link"; só a foto entra sozinha, o preço é a loja que informa. Sem locução (ElevenLabs só com ordem).
- **Concorrentes acompanhados:** video_de_ofertas.app, propaganda_de_supermercados, hellieltonmarketing, lg_publicidade (este não é conta comercial: a via oficial não deixa ler). Para acrescentar: linha nova em `redes_concorrentes`.
- **Prova:** peças geradas e vistas em 20/12 (reel de 26,8 s, story de 15,4 s, imagem de feed e imagem de story).
- **Publicação:** `e45a3771` no ar. A execução 50579101498 no GitHub FALHOU (`ENOENT public/studio/motor/gsap.min.js`); correção em `a56a468d`, aguardando publicação e nova execução.

### F-436 — Frases do vídeo ajustáveis e segundo modelo de letras — DONE (publicação aguardando OK do dono)
- **Pedido:** tudo o que o usuário escolhe precisa poder ser ajustado: tamanho, largura, fonte, cores, posição com o dedo, quebra de linha por palavra; segundo modelo com letra de uma cor e borda de outra; apagar o modelo antigo.
- **Divergência antiga (conferida):** a frase 3D do vídeo era fixa e usava o modelo antigo criado pelo sistema.
- **Mudança:** controles de frase (tamanho, largura, fonte, cor, borda, posição, arrastar), quebra sempre por palavra, campo de texto define as linhas, letras 3D arredondadas com cor do rosto e da borda separadas, modelo antigo fora do vídeo.
- **Prova:** `tsc` sem erros; Vitest do assunto 41/41. Arrastar com o dedo, celular e gravação NÃO conferidos na tela.
- **Publicação:** `a8212faa`, aguardando OK. Os modelos antigos de logo (1 a 4 e 6 a 17 da imagem numerada) só saem quando o dono disser os números.

### F-437 — Concorrente por link ou nome e análise quadro a quadro — DONE (publicação aguardando OK do dono)
- **Pedido:** mandar só o link ou o nome e o sistema descobrir e analisar; vídeo destrinchado quadro a quadro; redes só com logos e fundos 3D do dono.
- **Divergência antiga (conferida):** concorrente só entrava por script com o usuário exato; a criação diária usava logos feitas pelo sistema.
- **Mudança:** `descobrir-concorrente.mjs`, migração `20261407` (fila de pedidos), campo em Aprovar postagens, robô a cada 2 h, análise quadro a quadro e `gsap.min.js` versionado.
- **Prova:** descoberta real de hellieltonmarketing (40 posts lidos) e análise de um mp4 enviado pelo dono. Migração, robô de 2 h e `--pendentes` ainda NÃO executados.
- **Publicação:** `a56a468d`, aguardando OK (site e migração juntos).

### F-438 — Modelos de vídeo por segmento — DONE (publicação aguardando OK do dono)
- **Pedido:** pasta de modelos para qualquer nicho; o usuário escolhe o segmento e depois o modelo.
- **Divergência antiga (conferida):** o editor abria uma lista única, sem segmento.
- **Mudança:** `modelosDeVideo.ts` com 3 modelos (Carrossel de Impacto, Cortes Rápidos, Vitrine) para 14 segmentos, diálogo em 2 passos, só logos, fundos e recortes do dono.
- **Prova:** Vitest 44/44, `tsc` sem erros, quadros vistos de mercado, padaria, adega e Sobre Mídia. Diálogo NÃO conferido no navegador.
- **Publicação:** `8e56a519`, aguardando OK.

### F-439 — Robô diário só com modelos que já existem — DONE
- **Pedido:** o robô não cria modelo próprio; usa os encartes, palcos e logos do sistema em todos os tamanhos e segmentos, com ênfase em hortifruti, mercado e açougue; nome do produto em cima (Poppins); balão de preço ao lado do produto.
- **Divergência antiga (conferida):** capas do robô com fundos e layouts inventados, só A4, nome embaixo e balão embaixo.
- **Mudança:** `capas-do-robo.js` monta só os modelos existentes; skill `.claude/skills/redes-diarias/SKILL.md`.
- **Prova:** Vitest 52/52, `tsc` sem erros, robô do concorrente rodado (9 contas; reel DTvtzaqD-iZ: 15 cortes em 49 s). `@lg_publicidade` segue sem leitura (não é conta comercial).
- **Publicação:** `138ddbb8`.

### F-440 — Logos antigas fora e textos 3D como modelos de texto — DONE
- **Pedido:** apagar as logos no estilo antigo; manter "texto ouro vermelho 3D" e "texto prata 3D" como modelos de texto editáveis (cor, tamanho, borda e demais edições).
- **Mudança:** só os 2 modelos de texto em /studio/logos; acentos e É corrigidos.
- **Prova:** tela conferida no navegador (computador e celular 375 px), sem erro no console.
- **Limpeza:** 9 vídeos de 20/12 que não abriam foram tirados da aprovação; os arquivos no armazenamento aguardam OK do dono para apagar.
- **Publicação:** `ec110f95`.

### F-534 — Foto pelo código de barras nas lojas — PARCIAL
- **Mudança:** só números = código de barras: vale só o item com o mesmo código; foto que já chega sem fundo não é mais recusada.
- **Falta:** publicar o Worker `cloudflare/tabloide-ia/worker.js` (busca pelo EAN exato); pede ordem do dono.

### F-535 — Farma Ofertas com 7 cores novas, só na farmácia — DONE
- **Pedido (02/01/2027):** modelo aprovado no Studio, exclusivo da farmácia, mesmo passo a passo dos outros; farmácia só com Impacto Animado, Farma Ofertas e Oferta Relâmpago.
- **Mudança:** `farmaOfertas.ts` (modelo e cores), cores no passo 1 e no editor direto, `SO_ESTES` em `modelosDeVideo.ts`; vídeo já salvo em outro modelo continua abrindo.
- **Etiqueta (dono, 02/01/2027):** o balão azul virou etiqueta sem cordão, com triângulo e furo à esquerda, inteira ao lado do produto (forma `etiqueta` em `desenhar.ts`); antes sobrava azul atrás de produto baixo.
- **Falhas achadas e corrigidas:** nome descia para cima do preço antigo com produto baixo e largo; editor mostrava um carrossel genérico enquanto criava o vídeo; controles de tocar cobriam a fila de produtos; cartão do fundo sumia sem produto; amostras de vídeo acima de 2 MB (20 recomprimidas); teste com o ano 2026 fixo.
- **Prova:** passo a passo completo no navegador (conta de teste): vídeo 16:9 criado, salvo em Meus Projetos; padaria sem o modelo.
- **Não conferido:** locução gerada neste modelo (gasta ElevenLabs).
