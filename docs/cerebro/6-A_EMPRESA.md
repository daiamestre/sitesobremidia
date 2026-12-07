# 6 · A empresa em volta do sistema (onda 10)

O que a SOBRE MÍDIA vende, para quem e como o cliente chega até a venda. É a base que o agente do WhatsApp,
o agente de tráfego e o agente de postagens leem antes de falar com alguém. Plano completo:
[../plano-empresa/PLANO_ESTRUTURA_EMPRESA.md](../plano-empresa/PLANO_ESTRUTURA_EMPRESA.md).

## O caminho do cliente

1. Vê um anúncio, um post ou um vídeo no Instagram, Facebook, Google/YouTube ou TikTok (tráfego 10.5–10.7, 10.16, 10.17; postagens 10.11–10.12; criativos 10.15).
2. Abre a página **/conheca**: vídeo do dono que não pausa e um botão de WhatsApp que aparece no fim.
3. Clica e chega ao WhatsApp com um código `SM-XXXX`, que liga a conversa à visita (origem, utm, até onde viu o vídeo).
4. O agente do WhatsApp (10.2) responde, tira dúvidas e manda a proposta. Quem não fecha recebe o recontato (10.3).
5. O dono acompanha tudo em /workspace/leads (10.4).

## Onde fica cada coisa

| O quê | Onde |
|---|---|
| Página de vendas | `src/pages/PaginaVendas.tsx`, rota `/conheca` |
| Número do WhatsApp e vídeo | `VITE_WHATSAPP_VENDAS`, `VITE_VSL_URL`, `VITE_VSL_CTA_SEGUNDOS` (Vercel) · `src/config/paginaVendas.ts` |
| Leads, conversas, funil, peças | migração `20261397_empresa_crm_leads.sql` (tabelas `leads`, `lead_mensagens`, `vendas_eventos`, `marketing_pecas`; só o dono lê) |
| Registro de eventos da página | função `fn_registrar_evento_vendas` (única porta aberta, máx. 60 eventos por lead por hora) |

## A oferta (o dono responde; os agentes só usam o que estiver aqui)

Enquanto um item estiver em branco, os agentes não inventam: dizem que o dono confirma e avisam o dono.

| Pergunta | Resposta do dono |
|---|---|
| Planos vendidos (nome e o que inclui) | |
| Preço de cada plano e forma de pagamento | |
| Cidades atendidas | |
| Prazo para instalar a tela | |
| Garantia e fidelidade | |
| Quem é o cliente ideal (segmentos) | |
| Número de WhatsApp de vendas | |
| Link do vídeo da página | |
| Horário em que o dono atende pessoalmente | |
| O que o agente nunca pode prometer | |

## Regras dos agentes

- Postagem e anúncio só saem com o OK do dono em cada peça (status `aprovada`).
- Dinheiro de tráfego: o dono define o limite; o agente nunca passa dele.
- Dados de clientes nunca vão para a memória (ver [5-O_QUE_NAO_ENTRA.md](5-O_QUE_NAO_ENTRA.md)).

## Os 5 setores da empresa (referência 1 do dono, 07/12)
Modelo "empresa de uma pessoa só": os agentes fazem e o dono só aprova. Detalhe em `docs/plano-empresa/PLANO_ESTRUTURA_EMPRESA.md` (Estrutura 6).
- **Atendimento e vendas:** captura de leads (/conheca), atendente e vendedor (WhatsApp, Direct, Messenger, comentários), sucesso do cliente, prospector B2B.
- **Conteúdo e anúncios:** social media, copywriter, designer de capas, editor de vídeo (motor criar-video) e anúncios em Meta, Google e TikTok, sempre pausados com teto até o OK.
- **Números:** de qual anúncio veio cada venda, financeiro, retrospectiva semanal que vira a pauta da próxima.
- **Operações:** resumo do dia às 7h no WhatsApp do dono, com o botão Aprovar.
- **Engenharia:** Claude + testes.
- **Ritmo:** de madrugada responde; segunda entrega a semana para aprovar; dia útil 7h resumo; toda semana retrospectiva.
