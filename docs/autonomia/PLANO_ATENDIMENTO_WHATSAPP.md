# Atendimento automático por WhatsApp (F-403)

Construído em 08/12/2026. Fica **parado** até o dono ligar o número na Meta e preencher os segredos.

## O que é
Robô que responde o WhatsApp oficial da SOBRE MÍDIA 24 h, na nuvem (Supabase), de graça, sem o computador do dono ligado e sem o Claude.

- O número **não** vai no app WhatsApp Business da Play Store: fica ligado à **Cloud API oficial da Meta**.
- O "aplicativo" de atendimento é o painel **/workspace/atendimento** (abre no celular e no PC, só o dono vê).

## Como funciona
1. A Meta chama a função `whatsapp-webhook` (confere a assinatura `X-Hub-Signature-256`; mensagem repetida é ignorada).
2. O motor (`supabase/functions/whatsapp-webhook/motor.ts`, puro e testado) decide, nesta ordem:
   - "parar" → para de responder até o cliente escrever "menu"/"oi";
   - "atendente/humano" → botão que abre o WhatsApp do atendente (outro número, `wa.me`);
   - menu com botões e lista (6 opções) e respostas fixas do roteiro;
   - **memória**: busca por sentido (gte-small + pgvector) nas respostas aprovadas;
   - pergunta nova → **IA grátis** (`textoGratis`) responde e a resposta vira **memória pendente**, que o dono aprova no painel (ou aprovação automática, se ligada);
   - sem resposta → mensagem "fora do menu" com botão para atendente.
3. Tudo fica gravado em `wa_contatos` e `wa_mensagens`; o painel mostra conversas, memórias pendentes, preços e configuração.

## Travas
- Memória nunca guarda dado pessoal (CPF, e-mail, telefone, endereço).
- Preço só por `{{chave}}` preenchida em `wa_variaveis` no painel; a IA não inventa valor.
- Sem recontato pela API (só responde dentro da janela de 24 h aberta pelo cliente: grátis).
- Aviso de conversa nova só no painel.

## Arquivos
- Banco: `supabase/migrations/20261399_atendimento_whatsapp.sql` (tabelas `wa_*`, RLS fechada, RPCs `wa_painel_*` só do dono, 5 respostas iniciais).
- Função: `supabase/functions/whatsapp-webhook/` (`index.ts` + `motor.ts`); envio em `_shared/whatsapp.ts` e `_shared/whatsapp_corpo.ts`.
- Painel: `src/pages/workspace/AtendimentoWhatsAppPage.tsx` (menu lateral → Atendimento WhatsApp, logo abaixo de Mensagens).
- Testes: `src/tests/unit/whatsappMotor.test.ts`, `src/tests/unit/menuAtendimentoWhatsApp.test.tsx`.

## O que falta
1. Aplicar a migração, publicar a função e o site (com OK do dono).
2. Dono: ligar o número na Meta (passo a passo em `docs/ACOES_DO_DONO.md`).
3. Preencher preços e o número do atendente no painel e ligar.
