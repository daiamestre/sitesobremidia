# Ações do dono (só você pode fazer)

Lista guardada para quando você perguntar "o que ainda tenho que fazer". O Claude não pergunta sobre isso; só mostra quando pedido. Marque `[x]` quando fizer.

## Pendentes

- [ ] **Webhook Inter**: no Financeiro, clicar em **Cadastrar webhook Inter**.
- [ ] **Senha da conta de teste**: trocar a senha antiga.
- [ ] **Testar o APK de teste 5.8.23 (593)** numa TV (zonas v2, giro por zona, agenda por item). Se estiver bom, mandar: `node scripts/ops/publicar-player.mjs --promover 593`. Até lá, o comercial continua o 5.7.10.
- [ ] **Telas e contratos (7.9)**: ligar as telas que estão fora do ar (1 de 19 no ar) e resolver os 9 contratos suspensos.
- [ ] **Painel de LED**: informar o modelo/controladora do painel que você tem (resposta l2 ficou sem modelo).
- [ ] **Domínio próprio do R2**: quando tiver o domínio, informar para trocar os links (c1).
- [ ] **Samsung / LG**: quando tiver uma TV Samsung (Tizen) ou LG (webOS), abrir `https://<site>/tv/` no navegador dela e parear com o código. Para instalar como app: LG pelo modo desenvolvedor (`ares-install` do .ipk gerado por `node scripts/tv/empacotar.mjs`); Samsung precisa assinar o .wgt com o seu certificado Samsung no Tizen Studio (conta Samsung sua).
- [ ] **Ligar o 2FA** na sua conta de dono (Configurações → cartão "Verificação em duas etapas (2FA)" → Ligar → escanear o QR no Google/Microsoft Authenticator → digitar o código). Depois disso o login pede o código de 6 números. O Agente de Segurança aponta isso como falha alta enquanto não estiver ligado.
- [ ] **Trocar a chave service_role** no Supabase (Settings → API → gerar nova) e me avisar para atualizar o cofre local e as funções.
- [ ] **Teste real de restauração do backup**: no Supabase, restaurar um backup num projeto de teste (só você tem o acesso de cobrança).
- [ ] **E-mail de alerta do Agente (Resend 403)**: no painel do Resend, confirmar o domínio sobremidia.com.br (ou trocar o remetente). O motivo exato aparece na página Agente de Segurança.
- [ ] **OK para 2 migrações prontas**: 20261391 (visibilidade do Hotel Maxsuel) e 20261362 (preferências do cliente). Basta dizer "aplique".
- [ ] **Fechar os 6 buckets públicos**: decisão sua, porque o Player 5.7.10 usa links públicos. Recomendo só depois de promover o Player novo.
- [ ] **Atualizações grandes de pacotes** (react-router 7, vite 8, zod 4): restam 6 falhas altas que só saem com essas versões novas. Decidir quando fazer (mexe no site todo, precisa de teste completo).
- [ ] **Orçamento do R2**: definir o limite de gasto mensal.
- [ ] **Cláusula dos Termos de Uso**: aprovar o texto.
- [ ] **Arte dos temas do Cartaz Digital**: mandar as artes/fundos que quer usar.
- [ ] **Plano novo**: a mensagem "Quero que você adicione o plano de..." chegou cortada. Dizer qual plano.

## Já feitas

- [x] Repositório privado (s1), conferido no commit ac55e7e6.
- [x] Clones do ElevenLabs: decidido manter (t6).
