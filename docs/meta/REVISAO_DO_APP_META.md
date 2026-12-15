# Revisão do app na Meta — "Sobre Mídia Atendimento" (F-407)

App id 1176720934828464 · Página 1522787934243447 · Instagram @sobremidiadesigner.
**15/12: app PUBLICADO** (Ao vivo), empresa verificada, permissões em **Acesso Padrão** (todas "Pronto para teste", chamadas de teste feitas). Acesso Padrão pode bastar para as contas da própria empresa; se alguém sem função no app não receber resposta, precisa do **Acesso Avançado** por esta revisão. Para atender páginas de **outras empresas** (vender o app) também precisa dela. **Decisão do dono (15/12): não vender o app por enquanto**; o app só atende a Página e o Instagram da Sobre Mídia (anúncios e mensagens diretas). Esta revisão fica guardada para depois.

## O que já está pronto (15/12)
- Política de privacidade, termos e exclusão de dados no ar e gravados no app:
  sobremidias.com.br/privacidade.html · /termos.html · /exclusao-de-dados.html
- Domínio do app: sobremidias.com.br · Categoria: Bots do Messenger para empresas.
- Webhook (Supabase `whatsapp-webhook`) assinado para `page` (messages, messaging_postbacks) e `instagram` (messages); Página assinada no app.
- Token da Página no Supabase (META_PAGE_TOKEN); leitura das conversas do Instagram funcionando.

## Falta antes de enviar
- Ícone e verificação da empresa: **feitos**.
- **Virar Provedor de Tecnologia** (só com OK do dono, **irreversível**): no painel novo, Casos de uso → Personalizar → Ações → "Adicionar à análise do app" abre esse aviso. Sem aceitar, nenhuma permissão entra na análise.
- Gravar os vídeos abaixo.

## Permissões a pedir e texto de uso (colar em cada uma)
| Permissão | Texto para a Meta |
|---|---|
| pages_messaging | A Sobre Mídia usa um assistente automático para responder, pelo Messenger da nossa Página, clientes que perguntam sobre anúncios em telas de mídia indoor (preços, pontos, como anunciar). Quando o cliente pede, a conversa passa para um atendente humano no nosso painel. |
| instagram_manage_messages | O mesmo assistente responde as mensagens do Direct do nosso perfil @sobremidiadesigner, com as mesmas informações e passagem para atendente humano. |
| instagram_basic | Ler o nome e o id do nosso perfil do Instagram ligado à Página para identificar o canal no painel de atendimento. |
| pages_manage_metadata | Assinar a nossa Página no webhook do app para receber as mensagens. |
| pages_show_list / pages_read_engagement | Listar e ler a nossa Página para obter o token e mostrar o nome do cliente na conversa. |
| business_management | Gerenciar os ativos da nossa própria empresa (Página e Instagram) pelo usuário do sistema. |

Uso: só nas contas da própria Sobre Mídia. Nada é publicado, nada é vendido a terceiros, dados apagados a pedido (página de exclusão).

## Instruções para o revisor (colar no campo "instruções de teste")
1. Envie uma mensagem (ex.: "Oi, quero anunciar") para a Página Sobre Mídia no Messenger ou para @sobremidiadesigner no Instagram Direct.
2. O assistente responde em segundos com as opções de anúncio.
3. Escreva "falar com atendente": a conversa é marcada para atendimento humano.
4. Escreva "EXCLUIR MEUS DADOS": o pedido de exclusão é registrado (ver sobremidias.com.br/exclusao-de-dados.html).

## Vídeos (screencast, 1 por permissão, celular na vertical, até 1 min)
- **Messenger:** abrir o Messenger → Página Sobre Mídia → mandar "Oi, quero anunciar" → mostrar a resposta → abrir o painel /workspace/atendimento e mostrar a mesma conversa.
- **Instagram:** igual, pelo Direct da @sobremidiadesigner.
- **Exclusão:** mandar "EXCLUIR MEUS DADOS" e mostrar a confirmação.
Gravar depois do teste com a sua conta (o agente precisa responder de verdade no vídeo).
