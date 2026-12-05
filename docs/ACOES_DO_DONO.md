# Ações do dono (só você pode fazer)

Lista guardada para quando você perguntar "o que ainda tenho que fazer". O Claude não pergunta sobre isso; só mostra quando pedido. Marque `[x]` quando fizer.

## Pendentes

- [ ] **Testar o APK de teste 5.8.23 (593)** numa TV (zonas v2, giro por zona, agenda por item). Se estiver bom, mandar: `node scripts/ops/publicar-player.mjs --promover 593`. Até lá, o comercial continua o 5.7.10.
- [ ] **Telas e contratos (7.9)** (conferido em 05/12): das 19 telas só 1 esteve online nos últimos 10 min e 7 nunca mandaram a versão do app: ligar as TVs. Contratos: nenhum ativo no sistema (17 aguardando assinatura, 6 aguardando pagamento, 1 cancelado; não há contrato suspenso). Contrato do Hotel Maxsuel: já está registrado como **CTR-2026-10013** (anunciante, modelo oficial v2, R$ 522/mês PIX, permuta, 15/09/2026 a 15/09/2027), aguardando pagamento, sem a assinatura da empresa e sem telas ligadas. As 3 telas do contrato são as que o hotel cadastrou na conta de gestor: D'casa útilidades, Recepção Hotel Maxsuel e TOTEM HOTEL MAXSUEL (as outras 3 são cópias de teste suas). Falta seu OK para ligar essas 3 ao contrato e dizer se ele deve ficar ativo (ativo pode gerar cobrança).
- [ ] **Painel de LED**: informar o modelo/controladora do painel que você tem (resposta l2 ficou sem modelo).
- [ ] **Domínio próprio do R2**: quando tiver o domínio, informar para trocar os links (c1).
- [ ] **Samsung / LG**: quando tiver uma TV Samsung (Tizen) ou LG (webOS), abrir `https://<site>/tv/` no navegador dela e parear com o código. Para instalar como app: LG pelo modo desenvolvedor (`ares-install` do .ipk gerado por `node scripts/tv/empacotar.mjs`); Samsung precisa assinar o .wgt com o seu certificado Samsung no Tizen Studio (conta Samsung sua).
- [ ] **Chave service_role: NÃO trocar agora.** Trocar a chave antiga muda também a chave que o Player 5.7.10 usa e derrubaria todas as telas. Só depois que o Player novo (que vai usar a chave nova) estiver em todas as telas.
- [ ] **Backup do banco** (conferido em 05/12): o Supabase mostra 0 backups e PITR desligado, então não há backup para restaurar. Decisão sua: assinar o plano Pro do Supabase (backup diário, cerca de US$ 25/mês). Independente disso, eu construo um backup diário próprio para o R2.
- [ ] **E-mail de alerta do Agente (Resend 403)**: no painel do Resend, confirmar o domínio sobremidia.com.br (ou trocar o remetente). O motivo exato aparece na página Agente de Segurança.
- [ ] **OK para 2 migrações prontas**: 20261391 (visibilidade do Hotel Maxsuel) e 20261362 (preferências do cliente). Basta dizer "aplique".
- [ ] **Fechar os 6 buckets públicos**: decisão sua, porque o Player 5.7.10 usa links públicos. Recomendo só depois de promover o Player novo.
- [ ] **Atualizações grandes de pacotes** (react-router 7, vite 8, zod 4): restam 6 falhas altas que só saem com essas versões novas. Decidir quando fazer (mexe no site todo, precisa de teste completo).
- [ ] **Orçamento do R2**: definir o limite de gasto mensal.
- [ ] **Cláusula dos Termos de Uso**: aprovar o texto.
- [ ] **Arte dos temas do Cartaz Digital**: mandar as artes/fundos que quer usar.
- [ ] **Plano novo**: a mensagem "Quero que você adicione o plano de..." chegou cortada. Dizer qual plano.
- [ ] **WhatsApp da Meta**: mandar os dados da conta WhatsApp Business (sem eles nenhum aviso por WhatsApp sai). Conferido: o segredo não existe no Supabase.
- [ ] **Código do teste de cobrança (E2E_COBRANCA_CODIGO)**: sem ele o teste automático de cobrança fica pulado. Conferido: não existe no Supabase.

## Já feitas

- [x] Migração 20261393 aplicada em 05/12 (só o dono cria tela parceira; anunciante e gestor bloqueados no banco).
- [x] Webhook Inter: conferido em 05/12, botão verde (endereço e token certos).
- [x] Senha da conta de teste: conferida em 05/12. A senha antiga que ficou no histórico do código não entra mais na conta; a atual (só no tokens.env) nunca foi exposta. Não precisa trocar.
- [x] Repositório privado (s1), conferido no commit ac55e7e6.
- [x] Clones do ElevenLabs: decidido manter (t6).
