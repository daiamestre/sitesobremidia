# Ações do dono (só você pode fazer)

Lista guardada para quando você perguntar "o que ainda tenho que fazer". O Claude não pergunta sobre isso; só mostra quando pedido. Marque `[x]` quando fizer.

## Pendentes

- [x] **Foto de perfil de avisos@ e cobranca@ — FEITO em 10/12**: as duas contas Google estão criadas, com a foto Sm. Teste controlado de 10/12 às 01:54: envio pelo cobranca@ e pelo avisos@ aceito pelo Resend; recebimento em cobranca@ entregue no Gmail pelo ImprovMX. Opcional e pago: BIMI (logo em todos os provedores, certificado de cerca de US$ 1.000 por ano).

- [ ] **Testar o APK de teste 5.8.23 (593)** numa TV (zonas v2, giro por zona, agenda por item). Se estiver bom, mandar: `node scripts/ops/publicar-player.mjs --promover 593`. Até lá, o comercial continua o 5.7.10.
- [ ] **Telas e contratos (7.9)** (conferido em 05/12): das 19 telas só 1 esteve online nos últimos 10 min e 7 nunca mandaram a versão do app: ligar as TVs. Contratos: nenhum ativo no sistema (17 aguardando assinatura, 6 aguardando pagamento, 1 cancelado; não há contrato suspenso). Contrato do Hotel Maxsuel: já está registrado como **CTR-2026-10013** (anunciante, modelo oficial v2, R$ 522/mês PIX, permuta, 15/09/2026 a 15/09/2027), aguardando pagamento, sem a assinatura da empresa e sem telas ligadas. As 3 telas do contrato são as que o hotel cadastrou na conta de gestor: D'casa útilidades, Recepção Hotel Maxsuel e TOTEM HOTEL MAXSUEL (as outras 3 são cópias de teste suas). Falta seu OK para ligar essas 3 ao contrato e dizer se ele deve ficar ativo (ativo pode gerar cobrança).
- [ ] **Certificado vencido de www.sobremidia.com.br**: o endereço com www aponta para outro servidor (nginx, Locaweb) cujo certificado venceu em 12/09/2026; quem abre vê aviso de segurança. Renovar na hospedagem ou apontar o www para a Vercel.
- [ ] **Painel de LED**: informar o modelo/controladora do painel que você tem (resposta l2 ficou sem modelo).
- [ ] **Domínio próprio do R2**: quando tiver o domínio, informar para trocar os links (c1).
- [ ] **Samsung / LG**: quando tiver uma TV Samsung (Tizen) ou LG (webOS), abrir `https://<site>/tv/` no navegador dela e parear com o código. Para instalar como app: LG pelo modo desenvolvedor (`ares-install` do .ipk gerado por `node scripts/tv/empacotar.mjs`); Samsung precisa assinar o .wgt com o seu certificado Samsung no Tizen Studio (conta Samsung sua).
- [ ] **Chave service_role: NÃO trocar agora.** Trocar a chave antiga muda também a chave que o Player 5.7.10 usa e derrubaria todas as telas. Só depois que o Player novo (que vai usar a chave nova) estiver em todas as telas.
- [ ] **Backup do banco** (05/12): o Supabase não tem backup (plano grátis). Já criei um backup diário próprio, criptografado, no R2 (todo dia às 03:00, guarda 14 dias). Ele só roda com **este computador ligado e com você logado**. Falta de você: (1) guardar uma cópia da chave `BACKUP_BANCO_CHAVE` (está no seu tokens.env) fora deste computador, num lugar seguro (pendrive ou gerenciador de senhas): sem ela o backup não abre; (2) decidir se assina o plano Pro do Supabase (cerca de US$ 25/mês) para ter também o backup deles.
- [ ] **Captcha e senhas vazadas na entrada (8.12)**: a trava de 5 tentativas já está no site. Para fechar de vez: criar uma conta grátis no Cloudflare Turnstile e me mandar as chaves (aí eu ligo o captcha no login). A checagem de senhas vazadas (HIBP) só existe no plano Pro do Supabase.
- [x] **E-mails do sistema (8.2) — RESOLVIDO em 09/12**: sobremidias.com.br verificado no Resend (registros DKIM e SPF no Registro.br), chave nova só de envio no cofre e no Supabase, remetentes avisos@ e cobranca@sobremidias.com.br, SMTP do login no Resend (limite de 30 por hora, antes 2). Testes entregues para a conta de teste: aviso, cobrança e "esqueci a senha". Nada a fazer de você.
- [x] **Cobranças paradas na fila (8.2) — RESOLVIDO em 09/12**: os 1.086 lembretes antigos (eram testes) foram apagados, com cópia guardada. E-mails do login e os 18 modelos do sistema agora em português, com a marca SOBRE MÍDIA; 8 testes entregues no seu Gmail.
- [x] **DMARC (reforço de entrega no Gmail) — RESOLVIDO em 09/12**: registro TXT `_dmarc.sobremidias.com.br` = `v=DMARC1; p=none;` criado no Registro.br.
- [ ] **Fechar os 6 buckets públicos**: decisão sua, porque o Player 5.7.10 usa links públicos. Recomendo só depois de promover o Player novo.
- [ ] **Atualizações grandes de pacotes** (react-router 7, vite 8, zod 4): restam 6 falhas altas que só saem com essas versões novas. Decidir quando fazer (mexe no site todo, precisa de teste completo).
- [ ] **Orçamento do R2**: definir o limite de gasto mensal.
- [ ] **Cláusula dos Termos de Uso**: aprovar o texto.
- [ ] **Arte dos temas do Cartaz Digital**: mandar as artes/fundos que quer usar.
- [ ] **Plano novo**: a mensagem "Quero que você adicione o plano de..." chegou cortada. Dizer qual plano.
- [ ] **WhatsApp da Meta (atendimento automático F-403 já construído, só falta o número)**: use um número **novo** (chip só da empresa) que **não** esteja no app WhatsApp nem no WhatsApp Business da Play Store (o número fica ligado à API; o atendimento você acompanha no painel /workspace/atendimento, no celular ou no PC). Passos: (1) em developers.facebook.com, criar um app do tipo Empresa e adicionar o produto **WhatsApp**; (2) em WhatsApp → Configuração da API, adicionar o número e confirmar pelo SMS; (3) em business.facebook.com, fazer a **verificação da empresa** (CNPJ); (4) em Configurações do negócio → Usuários do sistema, criar um usuário de sistema administrador, dar acesso ao app e gerar um **token permanente** com as permissões whatsapp_business_messaging e whatsapp_business_management; (5) anotar o **Phone number ID** (tela Configuração da API) e o **Chave secreta do app** (Configurações do app → Básico); (6) me mandar "grave os segredos do WhatsApp": eu gravo no Supabase WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_APP_SECRET e um WHATSAPP_VERIFY_TOKEN que eu crio (você cola os valores no seu tokens.env, nunca no chat); (7) em WhatsApp → Configuração → Webhook, colar a URL https://bhwsybgsyvvhqtkdqozb.supabase.co/functions/v1/whatsapp-webhook e o verify token, e assinar o campo **messages**; (8) no painel /workspace/atendimento, preencher os preços e o número do atendente humano e clicar em Ligar.
- [ ] **Código do teste de cobrança (E2E_COBRANCA_CODIGO)**: o código já existe e foi testado em 05/12: DUP-467443 (fatura da própria Sobre Midia, já paga, não chama o Inter). Os 2 testes públicos passaram no ar. Falta só gravar no GitHub (Settings → Secrets → Actions) o segredo `E2E_COBRANCA_CODIGO` = `DUP-467443`, ou dizer "grave o segredo" para o Claude rodar `gh secret set E2E_COBRANCA_CODIGO --body DUP-467443`.
- [ ] **Limpeza de dados de teste (8.8)**: lista conferida em 05/12 (nada apagado): 20 boletos inválidos na fila do Inter (03/12 a 05/12) e 24 versões de teste antigas do APK (5.7.11 a 5.8.21), mantendo 5.8.22 e 5.8.23. O evento AUDIT_TEST já não existe. Preciso do seu OK para apagar (não tem volta).
- [ ] **Aparelho com ROM própria (8.13)**: depende do hardware (TV box) que você escolher comprar.
- [ ] **Redes da equipe de vídeo (8.14)**: conectar Instagram, Facebook e YouTube para publicar os vídeos e medir resultados (a equipe já cria os vídeos e entrega o MP4).
- [x] **Segundo cérebro (8.15)**: feito em 05/12. Fica só no projeto, em docs/cerebro/ (índice + 5 gavetas + AGORA.md gerado por scripts/ops/atualizar-cerebro.mjs).

## Já feitas

- [x] Migração 20261391 aplicada em 06/12 (cliente do Hotel Maxsuel vê as 4 telas vinculadas: 10 → 14; telas idênticas antes/depois, contrato 5.7.10 íntegro). A 20261362 já estava no ar.
- [x] Migração 20261393 aplicada em 05/12 (só o dono cria tela parceira; anunciante e gestor bloqueados no banco).
- [x] Webhook Inter: conferido em 05/12, botão verde (endereço e token certos).
- [x] Senha da conta de teste: conferida em 05/12. A senha antiga que ficou no histórico do código não entra mais na conta; a atual (só no tokens.env) nunca foi exposta. Não precisa trocar.
- [x] Repositório privado (s1), conferido no commit ac55e7e6.
- [x] Clones do ElevenLabs: decidido manter (t6).
