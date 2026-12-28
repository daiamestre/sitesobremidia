---
name: memoria-do-studio
description: Memória do trabalho do Studio do SOBRE MÍDIA (fundos, efeitos, trocas, modelos de vídeo, textos 3D). Diz o que já foi usado, aprovado e descartado, o que estava sendo feito, o que falta e como fazer. Usar quando o dono pedir "continue", "lembre", "o que já usamos", "o que estava fazendo", "passe para a nova sessão", e ao encerrar uma etapa do Studio.
---

# Memória do Studio

## Ao começar
1. Leia `ESTADO.md` (nesta pasta): pedidos do dono, situação do código, o que falta, na ordem, e como fazer cada item.
2. Confira antes de confiar: `git log --oneline -5` e `git status --short -- src/lib/studio src/components/studio public/studio/palco`. Se o código e o `ESTADO.md` divergirem, vale o código: corrija o arquivo.
3. Comece pelo primeiro item não feito da seção 4. Não refaça o que está em "Já usado" nem pergunte o que já está decidido.
4. Só UMA sessão mexe no Studio por vez.
5. Sessão na nuvem não tem os commits não enviados, a pasta `G`, o Blender nem as chaves de publicar. Se faltar algo, diga ao dono o que falta; nunca recrie nem invente.

## Já usado e aprovado (reaproveitar)
| O quê | Como / onde |
|---|---|
| Fundo ultrarrealista com IA grátis (FLUX, Cloudflare) | `node scripts/studio/criar-fundo-ia.mjs --receita <id> --quantas 2`; receitas em `receitas-fundos-ia.json`. Prompt em inglês, longo: parede e material → cada objeto por região, com quantidade, tamanho, altura, material e luz → partículas → final fixo. Sem imagem-guia. Duas versões, comparar objeto por objeto. Cota renova às 21h |
| Colocar fundo no sistema | `node scripts/studio/fundo-do-dono-palco.mjs <img em pé> <id> [deitada]` e registro em `src/lib/studio/palco.ts` |
| Dois tipos por fundo | `FUNDOS_EM_DOIS_TIPOS` em `palco.ts` (`<id>-1` e `<id>-2`), separados por segmento |
| 7 modelos de vídeo | `src/lib/studio/video/modelosDeVideo.ts`: encarte-explosivo, explosao-de-cinema, explosao-de-fogo, festa-de-ofertas, natal-vermelho, onda-de-choque, vidro-quebrando. Não alterar |
| Trocas de cena | `src/lib/studio/video/transicoesPro.ts` e `comTrocasDeImpacto` (fogo, energia, cacos) |
| Efeitos reais | `public/studio/efeitos/` por `efeitoReal(...)` |
| Textos | 17 estilos aprovados e o "Texto prata 3D" |
| Produtos | recortes do catálogo do sistema |
| Peças 3D | Blender, em segundo plano |
| Capas | `node scripts/studio/gravar-capas.mjs` (só as que faltam) |

## Já tentado e descartado (não repetir)
- Arcos de neon nos fundos.
- Fundo feito por molde da imagem do concorrente (`envio3`: ficou mais simples).
- Os 8 textos 3D antigos e textos 3D inventados.
- Tremida ou "zonzo" na troca de produto.
- Fumaça colorida: tem de ser cinza.
- Objeto em 2D, desenhado, de banco de imagens ou feito por IA.
- Fundo de stories esticado para TV 16:9.

## Ao terminar cada etapa (ou antes de trocar de sessão)
1. Em `ESTADO.md`: tire o que foi feito da lista do que falta, passe para "Já entregues" com o commit e se está no ar, anote pedido novo com as palavras do dono e troque a data do título.
2. Nesta página: ferramenta ou jeito novo aprovado vai para "Já usado e aprovado"; o que ele recusou vai para "Já tentado e descartado".
3. Arquivo de pasta temporária que ainda vai ser usado: copiar para `G`.
4. Nunca gravar senha, chave ou e-mail pessoal nestes arquivos.
