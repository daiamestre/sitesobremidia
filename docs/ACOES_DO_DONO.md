# Ações do dono (só você pode fazer)

Lista guardada para quando você perguntar "o que ainda tenho que fazer". O Claude não pergunta sobre isso; só mostra quando pedido. Marque `[x]` quando fizer.

## Pendentes

- [x] **Foto de perfil de avisos@ e cobranca@ — FEITO em 10/12**: as duas contas Google estão criadas, com a foto Sm. Teste controlado de 10/12 às 01:54: envio pelo cobranca@ e pelo avisos@ aceito pelo Resend; recebimento em cobranca@ entregue no Gmail pelo ImprovMX. Logo nos provedores (BIMI, F-406): o arquivo já está no ar em https://sobremidias.com.br/bimi/logo-sm.svg. TXT `default._bimi` salvo no Registro.br em 10/12 às 09:33 (grátis: vale para Yahoo/AOL). Decisão sua (10/12): nada pago, então o certificado VMC/CMC não será comprado; fica só o que é grátis.

- [ ] **Testar o APK de teste 5.8.23 (593)** numa TV (zonas v2, giro por zona, agenda por item). Se estiver bom, mandar: `node scripts/ops/publicar-player.mjs --promover 593`. Até lá, o comercial continua o 5.7.10.
- [ ] **Telas e contratos (7.9)** (conferido em 05/12): das 19 telas só 1 esteve online nos últimos 10 min e 7 nunca mandaram a versão do app: ligar as TVs. Contratos: nenhum ativo no sistema (17 aguardando assinatura, 6 aguardando pagamento, 1 cancelado; não há contrato suspenso). Contrato do Hotel Maxsuel: já está registrado como **CTR-2026-10013** (anunciante, modelo oficial v2, R$ 522/mês PIX, permuta, 15/09/2026 a 15/09/2027), aguardando pagamento, sem a assinatura da empresa e sem telas ligadas. As 3 telas do contrato são as que o hotel cadastrou na conta de gestor: D'casa útilidades, Recepção Hotel Maxsuel e TOTEM HOTEL MAXSUEL (as outras 3 são cópias de teste suas). Falta seu OK para ligar essas 3 ao contrato e dizer se ele deve ficar ativo (ativo pode gerar cobrança).
- [ ] **Painel de LED**: informar o modelo/controladora do painel que você tem (resposta l2 ficou sem modelo).
- [ ] **Domínio próprio do R2**: quando tiver o domínio, informar para trocar os links (c1).
- [ ] **Samsung / LG**: quando tiver uma TV Samsung (Tizen) ou LG (webOS), abrir `https://<site>/tv/` no navegador dela e parear com o código. Para instalar como app: LG pelo modo desenvolvedor (`ares-install` do .ipk gerado por `node scripts/tv/empacotar.mjs`); Samsung precisa assinar o .wgt com o seu certificado Samsung no Tizen Studio (conta Samsung sua).
- [ ] **Chave service_role: NÃO trocar agora.** Trocar a chave antiga muda também a chave que o Player 5.7.10 usa e derrubaria todas as telas. Só depois que o Player novo (que vai usar a chave nova) estiver em todas as telas.
- [ ] **Backup do banco** (05/12): backup diário próprio, criptografado, no R2 (todo dia às 03:00, guarda 14 dias), roda com este computador ligado. Plano do Supabase: decidido em 15/12 ficar no **grátis** até o sistema crescer com clientes.
- [x] **Captcha na entrada (8.12): FEITO em 15/12.** Turnstile no ar no login e cadastro do site (só aparece para quem parece robô). Secret Key no cofre e no Supabase. O captcha do login do Supabase continua desligado de propósito por causa do Player 5.7.10. A checagem de senhas vazadas (HIBP) só existe no plano Pro do Supabase (fica para depois).
- [x] **E-mails do sistema (8.2) — RESOLVIDO em 09/12**: sobremidias.com.br verificado no Resend (registros DKIM e SPF no Registro.br), chave nova só de envio no cofre e no Supabase, remetentes avisos@ e cobranca@sobremidias.com.br, SMTP do login no Resend (limite de 30 por hora, antes 2). Testes entregues para a conta de teste: aviso, cobrança e "esqueci a senha". Nada a fazer de você.
- [x] **Cobranças paradas na fila (8.2) — RESOLVIDO em 09/12**: os 1.086 lembretes antigos (eram testes) foram apagados, com cópia guardada. E-mails do login e os 18 modelos do sistema agora em português, com a marca SOBRE MÍDIA; 8 testes entregues no seu Gmail.
- [x] **DMARC (reforço de entrega no Gmail) — RESOLVIDO em 09/12**: `_dmarc` = `v=DMARC1; p=reject; sp=reject;` e SPF da raiz `v=spf1 -all`: ninguém consegue mandar e-mail se passando pelo domínio. Desde 10/12 há um vigia (F-406): se algum e-mail nosso for recusado, chega um alerta no seu e-mail (no máximo 1 por hora). Nada a fazer de você.
- [ ] **Fechar os 6 buckets públicos**: decisão sua, porque o Player 5.7.10 usa links públicos. Recomendo só depois de promover o Player novo.
- [ ] **Atualizações grandes de pacotes** (react-router 7, vite 8, zod 4): restam 6 falhas altas que só saem com essas versões novas. Decidir quando fazer (mexe no site todo, precisa de teste completo).
- [ ] **Orçamento do R2**: definir o limite de gasto mensal.
- [ ] **Cláusula dos Termos de Uso**: aprovar o texto.
- [ ] **Arte dos temas do Cartaz Digital**: mandar as artes/fundos que quer usar.
- [ ] **Plano novo**: a mensagem "Quero que você adicione o plano de..." chegou cortada. Dizer qual plano.
- [ ] **WhatsApp — atendentes humanos**: o WhatsApp já está ligado e respondendo (número oficial, nome "Sobre Mídia" aprovado). Falta de você só preencher preços e o número do atendente humano no painel /workspace/atendimento.
- [ ] **Atendimento no Instagram e no Messenger (F-407) — ligado e testado em 15/12**: o mesmo agente do WhatsApp responde nos dois. **Feito por mim:** token da Página no Supabase; app assinado para Página (mensagens e botões) e Instagram (mensagens); webhook testado (verificação OK, mensagem assinada aceita, assinatura falsa recusada); **ícone do app enviado e salvo**; privacidade, termos, exclusão de dados, domínio e categoria gravados. **Instagram testado de verdade** (sua própria mensagem respondida, envio OK; ainda nenhum cliente de fora). **Clique em anúncio** sem mensagem escrita agora também recebe o cumprimento com o menu (15/12). **App PUBLICADO em 15/12** (saiu de "Não publicado"; a Meta confirmou "Seu app já está disponível ao público"). As permissões estão em **Acesso Padrão**. Falta de você:
  1. **Teste com quem não é do projeto:** pedir a um amigo (sem função no app) mandar "oi" no Direct da @sobremidiadesigner e no Messenger da Página Sobre Mídia. Se ele receber resposta, o atendimento ao público está completo. Se não receber, falta o passo 2. Mesmo teste vale para quem vem de anúncio.
  2. **Só se o passo 1 falhar (decisão de 15/12: NÃO vender o app por enquanto):** Acesso Avançado / a Meta exige antes virar **Provedor de Tecnologia** (decisão **irreversível**; empresa já verificada) e depois enviar a **Análise do app** com o roteiro de `docs/meta/REVISAO_DO_APP_META.md` (textos prontos + vídeos que você grava). Só eu faço com o seu OK.
- [x] **Verificação da empresa na Meta — FEITO**: em 15/12 a empresa "Sobre Mídia" (BM 778394132611778) aparece como **Verificado**. A Meta **não pede mais documentos** (CCMEI e Cartão CNPJ já não são necessários). Os PDFs da sócia não vão para o projeto.
- [ ] **Anúncios na Meta — robô com acesso, nada criado nem gasto (15/12)**: a BM **Sobre Mídia** tem uma única conta de anúncios, **Sobre Mídia** (act_914388855749666, antes "Focoeofunk"), com o cartão Mastercard. A Meta não deixa criar uma 2ª conta até ter histórico de gasto, por isso a estrutura fica nessa conta. **Feito por mim em 15/12:** o usuário do sistema **Publicador Automatico** recebeu **Gerenciar campanhas** na conta (conferido pela API). O agente (`scripts/ads/criar-campanha.mjs` + skill criar-anuncios) cria tudo sempre **pausado**. Falta de você:
  1. ~~Renomear a conta~~ — **FEITO por mim em 15/12**: agora se chama "Sobre Mídia" (conferido pela API).
  2. Pedir a 1ª campanha: eu monto pausada (sugestão R$ 40/dia, donos de negócio em PE) e você só liga depois de ver.
- [x] **Código do teste de cobrança (E2E_COBRANCA_CODIGO) — FEITO em 15/12**: segredo gravado no GitHub (Actions).
- [x] **Limpeza de dados de teste (8.8) — FEITO em 15/12 (F-416)**: boletos de teste apagados e 24 APKs de teste antigos removidos do R2. Ficaram 5.7.10 (comercial), 5.8.22 e 5.8.23, conferidos no ar (download e assinatura batem); contrato do Player 5.7.10 íntegro.
- [ ] **Aparelho com ROM própria (8.13)**: depende do hardware (TV box) que você escolher comprar.
- [ ] **Redes da equipe de vídeo (8.14)**: conectar Instagram, Facebook e YouTube para publicar os vídeos e medir resultados (a equipe já cria os vídeos e entrega o MP4).
- [x] **Segundo cérebro (8.15)**: feito em 05/12. Fica só no projeto, em docs/cerebro/ (índice + 5 gavetas + AGORA.md gerado por scripts/ops/atualizar-cerebro.mjs).

- [x] **Fábrica diária das redes (F-410) — FEITO em 13/12**: as 3 chaves (META_SYSTEM_TOKEN, GEMINI_API_KEY e GROQ_API_KEY) foram gravadas no GitHub com sua autorização; o robô roda sem depender do seu PC.
- [ ] **Concorrentes e referências (F-410)**: em /workspace/postagens → aba **Concorrentes**, adicionar o @ do Instagram das empresas da sua cidade e das que você quer copiar o estilo (só contas comerciais aparecem). Na aba **Referências**, mandar imagem e/ou texto de como quer as postagens.
- [ ] **Nome "Sobre Mídia" no WhatsApp no lugar do número**: a foto, o "sobre", a descrição e o site já estão no perfil (11/12), e o nome "Sobre Mídia" já foi aprovado pela Meta. Quem não salvou o contato ainda vê o número porque a empresa não é verificada. Para resolver: business.facebook.com → Configurações → Central de Segurança → **Verificação da empresa** (CNPJ, comprovante de endereço, site). Depois de verificada, dá para pedir o selo de **conta comercial oficial** no Gerenciador do WhatsApp → número → Configurações → Perfil.

## Já feitas

- [x] Migração 20261391 aplicada em 06/12 (cliente do Hotel Maxsuel vê as 4 telas vinculadas: 10 → 14; telas idênticas antes/depois, contrato 5.7.10 íntegro). A 20261362 já estava no ar.
- [x] Migração 20261393 aplicada em 05/12 (só o dono cria tela parceira; anunciante e gestor bloqueados no banco).
- [x] Webhook Inter: conferido em 05/12, botão verde (endereço e token certos).
- [x] Senha da conta de teste: conferida em 05/12. A senha antiga que ficou no histórico do código não entra mais na conta; a atual (só no tokens.env) nunca foi exposta. Não precisa trocar.
- [x] Repositório privado (s1), conferido no commit ac55e7e6.
- [x] Clones do ElevenLabs: decidido manter (t6).
