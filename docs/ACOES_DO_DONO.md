# Ações do dono (só você pode fazer)

Lista guardada para quando você perguntar "o que ainda tenho que fazer". O Claude não pergunta sobre isso; só mostra quando pedido. Marque `[x]` quando fizer.

## Pendentes

- [ ] **Testar o APK de teste 5.8.23 (593)** numa TV (zonas v2, giro por zona, agenda por item). Se estiver bom, mandar: `node scripts/ops/publicar-player.mjs --promover 593`. Até lá, o comercial continua o 5.7.10.
- [ ] **Telas e contratos (7.9)** (conferido em 05/12): das 19 telas só 1 esteve online nos últimos 10 min e 7 nunca mandaram a versão do app: ligar as TVs. Contratos: nenhum ativo no sistema (17 aguardando assinatura, 6 aguardando pagamento, 1 cancelado; não há contrato suspenso). Contrato do Hotel Maxsuel: já está registrado como **CTR-2026-10013** (anunciante, modelo oficial v2, R$ 522/mês PIX, permuta, 15/09/2026 a 15/09/2027), aguardando pagamento, sem a assinatura da empresa e sem telas ligadas. As 3 telas do contrato são as que o hotel cadastrou na conta de gestor: D'casa útilidades, Recepção Hotel Maxsuel e TOTEM HOTEL MAXSUEL (as outras 3 são cópias de teste suas). Falta seu OK para ligar essas 3 ao contrato e dizer se ele deve ficar ativo (ativo pode gerar cobrança).
- [ ] **Certificado vencido de www.sobremidia.com.br**: o endereço com www aponta para outro servidor (nginx, Locaweb) cujo certificado venceu em 12/09/2026; quem abre vê aviso de segurança. Renovar na hospedagem ou apontar o www para a Vercel.
- [ ] **Painel de LED**: informar o modelo/controladora do painel que você tem (resposta l2 ficou sem modelo).
- [ ] **Domínio próprio do R2**: quando tiver o domínio, informar para trocar os links (c1).
- [ ] **Samsung / LG**: quando tiver uma TV Samsung (Tizen) ou LG (webOS), abrir `https://<site>/tv/` no navegador dela e parear com o código. Para instalar como app: LG pelo modo desenvolvedor (`ares-install` do .ipk gerado por `node scripts/tv/empacotar.mjs`); Samsung precisa assinar o .wgt com o seu certificado Samsung no Tizen Studio (conta Samsung sua).
- [ ] **Chave service_role: NÃO trocar agora.** Trocar a chave antiga muda também a chave que o Player 5.7.10 usa e derrubaria todas as telas. Só depois que o Player novo (que vai usar a chave nova) estiver em todas as telas.
- [ ] **Backup do banco** (05/12): o Supabase não tem backup (plano grátis). Já criei um backup diário próprio, criptografado, no R2 (todo dia às 03:00, guarda 14 dias). Ele só roda com **este computador ligado e com você logado**. Falta de você: (1) guardar uma cópia da chave `BACKUP_BANCO_CHAVE` (está no seu tokens.env) fora deste computador, num lugar seguro (pendrive ou gerenciador de senhas): sem ela o backup não abre; (2) decidir se assina o plano Pro do Supabase (cerca de US$ 25/mês) para ter também o backup deles.
- [ ] **Captcha e senhas vazadas na entrada (8.12)**: a trava de 5 tentativas já está no site. Para fechar de vez: criar uma conta grátis no Cloudflare Turnstile e me mandar as chaves (aí eu ligo o captcha no login). A checagem de senhas vazadas (HIBP) só existe no plano Pro do Supabase.
- [ ] **E-mails do sistema não chegam a ninguém (8.2)**: o Resend está em modo de teste (domínio não verificado) e só manda para o e-mail da própria conta; 114 avisos falharam por isso (inclui o alerta do Agente de Segurança). Falta de você: (1) no painel do Resend, verificar o domínio sobremidia.com.br (colocar os registros DNS que ele mostra); (2) me dizer o remetente que quer (ex.: avisos@sobremidia.com.br) para eu gravar o segredo EMAIL_FROM. Depois disso não precisa mudar código.
- [ ] **Cobranças paradas na fila (8.2)**: cerca de 1.100 lembretes de cobrança (25/08 a 14/11) estão esperando e nenhum robô os envia. Não liguei porque mandaria cobranças antigas a clientes. Decidir: descartar os antigos e ligar só daqui para frente, ou deixar desligado.
- [ ] **OK para a migração 20261391** (o cliente do Hotel Maxsuel passa a ver as 4 telas vinculadas): provada em 05/12 sem gravar nada (10 → 14 telas; outro cliente continua com 10). Basta dizer "aplique". A 20261362 (preferências do cliente) já está no ar; só falta registrá-la no histórico, se você quiser.
- [ ] **Fechar os 6 buckets públicos**: decisão sua, porque o Player 5.7.10 usa links públicos. Recomendo só depois de promover o Player novo.
- [ ] **Atualizações grandes de pacotes** (react-router 7, vite 8, zod 4): restam 6 falhas altas que só saem com essas versões novas. Decidir quando fazer (mexe no site todo, precisa de teste completo).
- [ ] **Orçamento do R2**: definir o limite de gasto mensal.
- [ ] **Cláusula dos Termos de Uso**: aprovar o texto.
- [ ] **Arte dos temas do Cartaz Digital**: mandar as artes/fundos que quer usar.
- [ ] **Plano novo**: a mensagem "Quero que você adicione o plano de..." chegou cortada. Dizer qual plano.
- [ ] **WhatsApp da Meta**: mandar os dados da conta WhatsApp Business (sem eles nenhum aviso por WhatsApp sai). Conferido: o segredo não existe no Supabase.
- [ ] **Código do teste de cobrança (E2E_COBRANCA_CODIGO)**: o código já existe e foi testado em 05/12: DUP-467443 (fatura da própria Sobre Midia, já paga, não chama o Inter). Os 2 testes públicos passaram no ar. Falta só gravar no GitHub (Settings → Secrets → Actions) o segredo `E2E_COBRANCA_CODIGO` = `DUP-467443`, ou dizer "grave o segredo" para o Claude rodar `gh secret set E2E_COBRANCA_CODIGO --body DUP-467443`.
- [ ] **Limpeza de dados de teste (8.8)**: lista conferida em 05/12 (nada apagado): 20 boletos inválidos na fila do Inter (03/12 a 05/12) e 24 versões de teste antigas do APK (5.7.11 a 5.8.21), mantendo 5.8.22 e 5.8.23. O evento AUDIT_TEST já não existe. Preciso do seu OK para apagar (não tem volta).
- [ ] **Aparelho com ROM própria (8.13)**: depende do hardware (TV box) que você escolher comprar.
- [ ] **Redes da equipe de vídeo (8.14)**: conectar Instagram, Facebook e YouTube para publicar os vídeos e medir resultados (a equipe já cria os vídeos e entrega o MP4).
- [x] **Segundo cérebro (8.15)**: feito em 05/12. Fica só no projeto, em docs/cerebro/ (índice + 5 gavetas + AGORA.md gerado por scripts/ops/atualizar-cerebro.mjs).

## Já feitas

- [x] Migração 20261393 aplicada em 05/12 (só o dono cria tela parceira; anunciante e gestor bloqueados no banco).
- [x] Webhook Inter: conferido em 05/12, botão verde (endereço e token certos).
- [x] Senha da conta de teste: conferida em 05/12. A senha antiga que ficou no histórico do código não entra mais na conta; a atual (só no tokens.env) nunca foi exposta. Não precisa trocar.
- [x] Repositório privado (s1), conferido no commit ac55e7e6.
- [x] Clones do ElevenLabs: decidido manter (t6).
