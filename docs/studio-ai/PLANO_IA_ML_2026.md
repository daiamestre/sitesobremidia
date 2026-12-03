# Plano de IA / ML — 2026 (curto e realista)

Auditoria de 02/12/2026. Nota atual da área: **40 → ~55** depois dos ganhos rápidos deste lote; a meta é chegar a **80** com os itens P1 a P4.

## O que existe hoje

| Onde | O que faz | Provedor | Proteções que já existem |
|---|---|---|---|
| `supabase/functions/studio-ai` | Gera e edita imagem (Studio AI) e analisa a referência | OpenAI (pago) e Cloudflare FLUX/Llama (grátis na cota) | Login, perfil, empresa habilitada, **teto mensal em USD**, créditos com reserva e **estorno**, chave de idempotência, prompt de 5 a 4000 letras, referência de até 4 MB, timeout de 20 a 120 s |
| `supabase/functions/agente-ia` | "Trabalhar com IA": perguntas sobre telas, cobranças e Studio, com ações que pedem confirmação | Groq, Gemini e OpenRouter (grátis, com troca automática) | Login, escopo por empresa, **60 perguntas/hora por pessoa**, no máximo 2 criações por pergunta, pergunta de até 2000 letras, histórico de 10 mensagens × 4000 letras, registro em `agente_ia_registros` |
| `supabase/functions/studio-locucao` | Locução e clonagem de voz | ElevenLabs (**pago**) | Login, **teto diário de letras**, reserva de créditos, resposta 429 clara |
| `supabase/functions/studio-orquestrador` + `_shared/ia/provedores.ts` | Produções do Studio (texto, visão, imagem, montagem) | Cloudflare, Groq, Gemini, OpenRouter e FFmpeg (GitHub Actions) | Timeout por chamada; só provedores grátis na cota |
| `supabase/functions/analisar-midia` | Análise da mídia enviada (rótulos) | Analisador próprio | Timeout de 125 s |
| `src/modules/crm/services/ai.service.ts` | "Copilot Executivo" e IA do anunciante | **Nenhum: as respostas estão fixas no código** | — |

**Chaves:** nenhuma chave de IA chega ao navegador. Não existe `VITE_*KEY` de IA, e as chamadas aos provedores acontecem só nas Edge Functions. Está OK.

## Problemas encontrados (por gravidade)

1. **Dado inventado (grave).** `AIService.askExecutiveCopilot` devolve texto pronto com números falsos ("MRR projetado R$ 165.000", "Av. Paulista #04 ROI 3.8x", "18 players", "99.9% de Uptime") e diz que vêm do "Gemini AI Engine". Ele é usado pela tela de IA do CRM (rota `ia`, AIDashboard), pelo `copilot.service`, pelo `aiPointSearch.service` e por **todo o `anuncianteAi.service`** (títulos, CTA, textos do anunciante). Por isso o anunciante pode receber como texto de anúncio uma frase de "MRR projetado". *Não corrigido aqui porque `src/modules/crm` é área de outro agente.*
2. Erro das funções aparecia cru, em inglês ("Failed to send a request to the Edge Function" ou "non-2xx status code") quando faltava internet ou o servidor caía. **Corrigido neste lote.**
3. O "Trabalhar com IA" guarda as últimas 40 mensagens no `localStorage`. Nelas há respostas com cobranças e clientes, e quem usa um computador compartilhado vê tudo.
4. Não há painel de custo e uso de IA por empresa. O teto existe, mas ninguém vê o quanto falta.
5. Não há avaliação de qualidade: nenhuma das respostas do agente ou das artes geradas tem nota nem retorno.

## Plano (em ordem, cada item pequeno)

| # | O quê | Quem | Custo |
|---|---|---|---|
| P1 | Copilot Executivo: **parar de inventar**. Ou chama o `agente-ia` (que já lê dados reais com o login da pessoa), ou mostra "IA ainda não disponível aqui". Na IA do anunciante, usar só os modelos de texto prontos (CTA etc.) ou o `agente-ia`, nunca o texto fixo. | agente do CRM | grátis |
| P2 | "Trabalhar com IA": guardar a conversa em `sessionStorage` (some ao fechar a aba) e ter um botão "Limpar conversa" | site | grátis |
| P3 | Cartão "Uso de IA do mês" (gasto em USD × teto, créditos, perguntas/hora) usando `studio_ai_jobs` e `agente_ia_registros` | site | grátis |
| P4 | Botões 👍/👎 nas respostas do agente e nas artes, gravando no registro que já existe, para escolher modelo e prompt com dado real | site + migração aditiva | grátis |
| P5 | ML de verdade só quando houver dados: sugerir horário e tela pelos logs de exibição (prova de exibição v2) | depois de P4 | grátis |

## Regras que continuam valendo

- Nada de chave de IA no navegador e nada de função nova em `api/`.
- **ElevenLabs, OpenAI e qualquer serviço pago só com ordem do dono.** Provedores grátis primeiro, com troca automática.
- Toda função de IA precisa ter login, limite por pessoa ou empresa, timeout e erro claro em português.
- IA nunca inventa número: sem dado real, a tela diz "sem dados".

## Feito neste lote

- `src/lib/erroDaFuncao.ts`: lê o erro de qualquer Edge Function e mostra a mensagem do servidor ou uma frase clara (sem internet, sessão expirada, sem acesso, muitos pedidos, serviço fora). Está ligado ao Studio AI, ao Trabalhar com IA, ao Painel de Locução e ao Editor de Áudio. Testes em `src/tests/unit/erroDaFuncao.test.ts`.
