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

## Análise do concorrente → criação (ordem do dono, 21/12/2026)
**Agente 1 (análise) — nunca deixar passar um efeito.**
1. Folha de contato: 1 quadro a cada 0,25 s no vídeo inteiro (`ffmpeg -vf fps=4,scale=270:-1,tile=8x6`), e mais 1 por 0,1 s nos cortes.
2. Ficha por vídeo, segundo a segundo, com:
   - TODOS os efeitos: entrada, saída, troca, partículas, clarão, tremor, desfoque, câmera e luz;
   - TODOS os textos: palavra por palavra, cor, borda, 3D, como entra e como sai;
   - preço (etiqueta e preço antigo riscado), posição do produto, logo, fundo e sons nas batidas.
3. Marcar cada item da ficha:
   - **[TEMOS]**: diz qual efeito ou animação do sistema usar;
   - **[DÁ]**: diz o que programar no motor;
   - **[FALTA]**: diz qual arquivo ou ferramenta precisa.
4. Mandar a ficha inteira ao agente 2. Guardar no scratchpad, nunca commitar vídeo de concorrente.

**Agente 2 (criação) — antes de criar.**
1. Responder item por item da ficha: faço igual, faço aproximado (explicar a diferença) ou não faço.
2. Se tiver **qualquer [FALTA]**, PARAR e AVISAR O DONO ANTES: o que falta, onde conseguir de graça (Pixabay com licença livre, sem IA, ou Blender) e o tamanho do download. Pedir licença para baixar.
3. Nunca entregar o vídeo sem um efeito sem avisar. Nunca trocar um efeito por outro sem avisar.
4. Entregar com a comparação lado a lado (referência × modelo) nos mesmos tempos.

Efeitos de arquivo: ficam em `public/studio/efeitos/`, com a licença anotada em `docs/licencas/EFEITOS_PIXABAY.md`.
O que nem o Pixabay tem (luva 3D, texto metálico com reflexo real) se renderiza no **Blender** (grátis, comandado por Python: `blender -b -P script.py`), num fundo preto, e entra como efeito.

## Conferir antes de entregar
- `npx vitest run src/tests/unit/modelosDeVideo.test.ts src/tests/unit/capasEmVideo303.test.ts src/tests/unit/encartesProdutos231.test.tsx src/tests/unit/encartesModernos236.test.ts`
- Rodar o robô local (`node scripts/ops/fabrica-diaria.mjs`) e olhar quadros do vídeo (nome em cima, balão na lateral, sem tela vazia).
- Peça com defeito: tirar da aprovação e apagar do storage (guardar cópia local antes; perguntar antes de apagar a cópia local).
- Publicar só com `node scripts/ops/publicar-main.mjs`. Atualizar o mapa do sistema.
