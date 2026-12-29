# Plano: dois produtos que se conectam (pedido do dono, 29/12/2026)

## A ideia em uma frase
Um login só. O que o cliente vê depende do que ele assinou, não do "tipo de login".

| | Produto 1: Studio | Produto 2: Telas |
|---|---|---|
| Para quem | Quem só quer criar para redes sociais | Quem quer anunciar em telas |
| O que faz | Cria vídeos e artes e salva no aparelho | Tudo do Studio + publica em telas |
| Onde anuncia | Não publica em telas | Pontos parceiros ou a própria tela |
| Primeira tela | Studio | Studio, com o botão "Minhas telas" |
| Cobrança | Mensalidade do Studio | Mensalidade de Telas (inclui o Studio) |

## Caminho do cliente
1. Página de vendas → escolhe "Criar para minhas redes" ou "Anunciar em telas".
2. Cadastro → paga o PIX da mensalidade → acesso liberado.
3. Entra direto no Studio.
4. Cliente do Studio vê cards animados: "Publique suas mídias em telas da Sobre Mídia" e "Anuncie nas telas da Sobre Mídia na sua região".
5. O card abre a tela exclusiva: como funciona, própria tela ou telas parceiras, valor, botão de assinar.
6. Pagou → o mesmo login ganha o painel de Telas. Nada do que ele criou se perde.

## O que já existe e será reaproveitado
- Studio completo, com "Baixar no aparelho".
- Portal do anunciante (`/portal`): pontos parceiros, playlists, financeiro, minha rede.
- Publicar em tela com análise e PIX (`PublicarDialog`).
- PIX com confirmação automática e contas a receber.
- Compra de créditos de IA: mesmo formato que a mensalidade vai usar.
- Criação de tela só depois do pagamento (hoje só para gestor).

## O que falta
- Mensalidade: hoje "assinaturas" é assinatura de contrato e "planos" é duração de contrato.
- Acesso por produto (Studio / Telas) e bloqueio por atraso.
- Primeira tela = Studio.
- Cards e tela de upgrade.
- Anunciante criar a própria tela depois de pagar.
- Página de vendas com os dois produtos.

## Partes (uma termina antes de a outra começar)
1. **Base:** planos com preço editável pelo dono, mensalidades e regra de acesso no banco.
2. **Entrada:** cadastro escolhendo o produto e primeira tela = Studio.
3. **Studio limitado:** cliente só-Studio cria e salva; publicar em tela dá lugar ao convite. A trava também fica no servidor.
4. **Upgrade:** cards animados e tela exclusiva.
5. **Pagamento:** PIX da mensalidade, liberação, aviso de vencimento e bloqueio.
6. **Painel de Telas:** criar a própria tela, pontos parceiros e receber mídias do Studio.
7. **Vendas:** página pública com os dois produtos e o mapa atualizado.

## Regras de segurança
- Quem já é cliente não perde nada: anunciante atual continua com Studio e Telas.
- Sem preço definido pelo dono, o plano não aparece para venda.
- Atraso bloqueia criar e publicar; os projetos salvos nunca são apagados.
- Banco e perfis pela skill `migracao-segura`, testados antes com transação desfeita.

## Decisões do dono (29/12/2026) — REGRA
- **Studio: R$ 49,99 por mês.**
- **Tela própria: R$ 19,99 por mês cada**, somada ao Studio numa cobrança só (2 telas = R$ 89,97).
- **Telas parceiras:** paga o valor definido em cada tela parceira.
- **Liberação:** sozinha, na hora em que o PIX é confirmado.
- **Recorrência:** PIX novo gerado todo mês, com aviso ao cliente.
- **Atraso:** bloqueia depois de 2 dias, com avisos por e-mail e WhatsApp. Nada é apagado.
- **Prazo:** funcionando antes de janeiro, para anunciar no Facebook e no Instagram.
