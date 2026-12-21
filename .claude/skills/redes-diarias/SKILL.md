---
name: redes-diarias
description: Criação diária de feed, story e reels (Instagram e Facebook) do SOBRE MÍDIA às 8h — robô que estuda os concorrentes e monta as peças SÓ com os encartes, palcos, logos e fundos que já existem no sistema, e manda tudo para a aprovação. Usar quando o dono pedir "rode a criação diária", "o robô do concorrente", "vídeos do dia", "peças para aprovação" ou mexer em fabrica-diaria/capas-do-dia.
---

# Criação diária das redes — regras do dono (não mudar sem ordem dele)

## Onde fica
- Agendamento: `.github/workflows/redes-fabrica-diaria.yml` (cron `0 11 * * *` = 8h de Brasília).
  Passos: `scripts/ops/analisar-concorrentes.mjs --analisar 4` → `scripts/ops/desempenho-postagens.mjs --analisar 2` → `scripts/ops/fabrica-diaria.mjs`.
- Peças do dia: `scripts/ops/capas-do-dia.mjs` (`segmentoDoDia`, `folhasDoDia`).
- Modelos de vídeo: `src/lib/studio/video/modelosDeVideo.ts`, `produtosDoSegmento.ts`, `capasDoRobo.ts`.
- A nuvem NÃO tem esbuild nem three: o TS vai pronto em `public/studio/motor/capas-do-robo.js`.
  **Mudou modelo, encarte, palco ou texto 3D → rodar `node scripts/studio/gerar-motor-das-capas.mjs` e commitar o .js.**
  Nunca sobrescrever `public/studio/motor/sobremidia-motor.js` nem `gsap.min.js`.
- Aprovação: tabela `redes_postagens` → aba `/workspace/postagens`. Nada é postado sem o dono aprovar.

## O que o robô pode e não pode
1. **Só usa o que já existe:** encartes oficiais, palcos de ofertas, logos e fundos do dono, recortes sem fundo do catálogo.
   **Proibido** criar encarte, palco, layout, apresentação ou modelo próprio. Layout inventado = peça reprovada e apagada.
2. **Concorrente é só referência de VÍDEO:** estrutura, ritmo e cortes (2–3 s). Nunca copiar arte, música, voz ou logo deles.
3. **Mostrar TODAS as opções do sistema:** todos os encartes, todos os tamanhos (TV, rede social, impressão — A4 NÃO é regra),
   todos os palcos e todos os segmentos, em rodízio. **Ênfase diária em hortifrúti, mercado e açougue.**
4. **Produtos:** só recortes sem fundo do catálogo. Nunca Pixabay, Pexels, outro banco, `/studio/fotos/*` ou IA.
5. **Nome do produto:** sempre EM CIMA do produto, em Poppins (mesmo modelo de texto de sempre), no tamanho do produto,
   a uma distância média. Não mudar essa regra.
6. **Balão de preço:** sempre na LATERAL do produto, nunca embaixo.
7. **Texto 3D:** só os modelos editáveis "Ouro + vermelho 3D" e "Prata 3D" (cor do texto, tamanho, cor da borda e todas as edições),
   para o nome da loja e o texto de começo e fim. As logos antigas desse estilo foram retiradas: não usar.
8. Logos do sistema tipo "ofertas padaria/farmácia/açougue" não entram em vídeo de rede social.
9. Nunca gastar ElevenLabs sem ordem do dono.

## Conferir antes de entregar
- `npx vitest run src/tests/unit/modelosDeVideo.test.ts src/tests/unit/capasEmVideo303.test.ts src/tests/unit/encartesProdutos231.test.tsx src/tests/unit/encartesModernos236.test.ts`
- Rodar o robô local (`node scripts/ops/fabrica-diaria.mjs`) e olhar quadros do vídeo (nome em cima, balão na lateral, sem tela vazia).
- Peça com defeito: tirar da aprovação e apagar do storage (guardar cópia local antes; perguntar antes de apagar a cópia local).
- Publicar só com `node scripts/ops/publicar-main.mjs`. Atualizar o mapa do sistema.
