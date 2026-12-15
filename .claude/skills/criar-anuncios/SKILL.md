---
name: criar-anuncios
description: Agente de criação de anúncios da SOBRE MÍDIA no Facebook e Instagram (Meta Ads). Cria campanha, conjunto, criativo e anúncio SEMPRE PAUSADOS, com vídeo do Studio e público de donos de negócio em PE. Usar quando o dono pedir "crie um anúncio", "monta a campanha", "anuncia a Sobre Mídia".
---

# Criar anúncios — SOBRE MÍDIA

**Regra fixa:** tudo nasce **PAUSADO**. Quem liga e paga é o dono, no Gerenciador de Anúncios. Nunca ativar nem mudar orçamento de campanha ligada.

## Estrutura
- BM **Sobre Mídia** `778394132611778` → conta de anúncios `act_914388855749666` (nome antigo "Focoeofunk", já com o cartão). A BM só libera uma 2ª conta depois de ter gasto; se um dia criar, usar `META_AD_ACCOUNT=act_...`.
- Página **Sobre Mídia** + Instagram ligado (o script descobre sozinho).
- Robô: usuário do sistema "Publicador Automatico" (`META_SYSTEM_TOKEN` no cofre). Precisa da função **Anunciante/Gerenciar campanhas** na conta (o dono dá em BM → Contas de anúncios → Atribuir pessoas).

## Passos
1. **Vídeo:** fazer com a skill `criar-video` (9:16 para Reels/Stories, 15 a 30 s, chamada para ação no fim).
2. **Simular:** `node scripts/ads/criar-campanha.mjs <video.mp4> --simular` (mostra conta, página, Instagram e estimativa; não cria nada).
3. **Criar (pausado):**
   ```
   node scripts/ads/criar-campanha.mjs <video.mp4> --objetivo mensagens --orcamento 40 --nome "Sobre Mídia · Mensagens · <tema>"
   ```
   - `mensagens`: abre conversa no Messenger/Instagram (os agentes de atendimento respondem).
   - `trafego`: leva para https://sobremidias.com.br.
   - `--texto` e `--titulo` trocam a legenda e o título.
4. Entregar ao dono os IDs e o link do Gerenciador que o script imprime. Ele revisa e liga.

## Público padrão
Pernambuco (região 463), 24 a 60 anos, comportamento "donos de pequenas empresas" **ou** interesse em marketing/publicidade. Mudar só no topo do script.

## Não fazer
- Nunca anunciar em nome de cliente sem pedido; nunca usar foto/marca de terceiro sem licença.
- Nunca digitar cartão: o cartão é cadastrado pelo dono em BM → Cobrança.
