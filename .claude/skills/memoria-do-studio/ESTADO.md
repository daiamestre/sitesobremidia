# ESTADO DO TRABALHO DO STUDIO — atualizado em 28/12/2026

`G` = `~/Downloads/SITECODIGOSOBREMIDIA/referencias-de-video/studio-28-12` (só no PC do dono, fora do git).

## 1. TODOS OS PEDIDOS DO DONO NESTA CONVERSA (os mais novos primeiro)

### Ainda não entregues
1. **Objetos reais do segmento misturados com as moedas**: "frutas se for hortifruti, pão ou croasant se for padaria, alimentos produtos se for mercado, esses objetos é reais e não pode ser criado em 2D ou em desenho, tem que ser objetos ultra realista".
2. **Lugares das logos no modelo novo**: "No lugar da logo oferta relâmpago o user pode colocar qualquer logo, e na do estabelecimento, o user vai colocar a logo dele e o nome do estabelecimento".
3. **Modelo novo de vídeo a partir de 4 vídeos**: mesma composição e estilo (apresentação do produto, efeitos do produto, da precificação e de tudo) virando modelo do nosso sistema. O usuário escolhe as cores dos fundos; a cor padrão segue o segmento, "hortifruti é na cor verde e amarelo". Um dos 4 é anúncio para donos de supermercado (encarte de papel é descartável, digital é o futuro); os outros 3 são modelos de produtos.
4. **Fundos 31 a 36**: "Também quero a versão do 31 a 36 nos fundos do site, quando finalizar publique por seguimento".
5. **Efeitos e trocas dos fundos dos concorrentes** recriados e usados nos nossos fundos criados.
6. **Dois tipos de cada fundo**: "Essas versões vai ter 2 tipo para o user escolher o melhor fundo"; "separe os fundos por seguimento"; "Essas 3 versões estão aprovadas" (código pronto, não publicado).
7. **Pergunta sem resposta**: "Como podemos continuar usando ela ? A ia do claudflare ?" (resposta pronta na seção 6).
8. Ajustar nos fundos Tipo 2 o que saiu errado ou faltou em relação à referência: mesmos objetos, composição e detalhes.

### Já entregues
- Regra permanente de prompt preciso (tamanho, largura, formato, nome dos objetos) para fundo ultrarrealista com IA grátis (F-479, commit local, não publicado).
- Dos textos 3D antigos fica só o "Texto prata 3D"; os outros 8 saíram (F-478, commit local, não publicado).
- 17 estilos de texto aprovados, editáveis, com as amostras dos 7 modelos (F-477, NO AR).
- 7 modelos de vídeo, início do Studio, tela de tamanho com 2 cartões e grade de 2 (NO AR). Narração pronta: não gerar de novo.

### Pausados ou esperando o dono (não insistir)
- Tela exclusiva do anunciante: PAUSADA.
- TV: ele envia 6 fundos em 1920×1080 (Black Friday fita, BF fita selos, Natal azul, Natal verde, Fogo vermelho, Neon vermelho). Nunca recriar esses nem usar fundo de stories em 16:9.
- Aprovação de "Queima de Estoque" e "Concreto quebrando" na TV.
- Textos A ("Letras 3D do segmento", `oferta-amarela`) e B ("Letras arredondadas 3D", `letras-arredondadas`): não mexer até ele responder.
- Corredor vermelho e pódio de Natal A/B: enviados, sem aprovação expressa.
- Abertura 16:9 do palco clássico (`vinhetaDoPalco`): frase pequena e fora do eixo; corrigir só se ele concordar.

## 2. CORREÇÕES E REGRAS DELE
- Resposta curta, em pt-BR. Não parar no meio, não gastar crédito à toa, resultado profissional. Ele costuma acompanhar pelo celular: arquivos por SendUserFile (até 30 MiB cada).
- Produtos e objetos flutuantes: só recortes reais do catálogo do sistema. Nunca Pixabay, Pexels ou IA para produto; IA só para FUNDO. IA paga ou ElevenLabs só com um sim dele para cada uso.
- Nada em 2D ou desenhado; nada de arco neon nos fundos; fumaça cinza; não inventar texto 3D; tremida/"zonzo" na troca de produto foi descartada nos modelos atuais; não alterar os 7 modelos aprovados.
- "O modelo de vídeo é sempre o mesmo": o usuário troca fundo, logos, produtos e balões, nunca o estilo. Nunca trocar o que o usuário escolheu.
- Dos concorrentes: usar tema, composição, cores e movimento; nunca copiar logo, mascote, produto ou texto deles, nem dar a imagem deles à IA.
- Publicar só por `node scripts/ops/publicar-main.mjs`. Commitar só os arquivos da seção 3; nunca stash, reset ou trocar de branch. Conta de teste: só `e2e-owner@sobremidia.com.br`. Segredos: usar só os scripts que leem a chave por dentro.

## 3. ESTADO DO CÓDIGO (branch `release/player-5.2.4`)
**Commits locais não publicados:** `c211a651` (F-478), `5e3e94ce` e `941f130e` (F-479).

**F-480 pronto e sem commit:** `src/lib/studio/palco.ts`, `src/components/studio/PalcoDeOfertas.tsx`, `src/lib/studio/video/criacao.ts`, `src/tests/unit/studioFarmacia259.test.ts`, `src/tests/unit/frasesAjustaveis436.test.ts` e 48 webp em `public/studio/palco/` (`natal-laranja|natal-painel-vermelho|natal-verde|amarelo-fitas|preto-sirene|oferta-maluca` × `-1/-2` × `-{v,h}(-st).webp`). Todo o resto do `git status` é de outros: não commitar.

**Verificado no F-480:** tsc passou; testes do palco passaram; 48 imagens vistas. **Falta:** rodar de novo o teste 436; `capasEmVideo303` falha porque faltam 12 capas (`node scripts/studio/gravar-capas.mjs`, em segundo plano, depois do F-481); eslint; conferência visual do palco (caixas do balão e do botão).

**F-481 (efeitos), F-482 (31–36) e F-483 (modelo novo): nenhuma linha escrita ainda.** Só a análise está pronta.

## 4. O QUE FALTA FAZER, NA ORDEM

### 4.1 F-481: efeitos e trocas nos nossos fundos
**FEITO e conferido em vídeo (28/12):** `efeitosDosFundos.ts`, `transicoesPro.ts` (5 trocas novas), `efeitosDeTela.ts` (3 luzes), 2 ganchos em `modelosDeVideo.ts`. Falta só acrescentar os fundos 31 a 36 no mesmo mapa.
Vale quando o fundo novo é escolhido SEM modelo de vídeo; respeitar `opcoes.movimento.transicao/transicoes` escolhidas à mão.

| Fundo | Parado | Troca |
|---|---|---|
| natal-laranja | pontos de luz, estrelas douradas piscando | tranco vertical com desfoque e brilho (`chicote-vertical`/`glitter-dourado`), preço cai gigante |
| natal-painel-vermelho | pontos de luz | clarão branco → chuva de bokeh dourado → produto entra girando (~0,6 s) |
| natal-verde | pontos dourados caindo | coluna vertical de luz dourada com glitter |
| amarelo-fitas | poucos pontos, selo pulsando | faixa diagonal vermelha com bordas amarelas, da direita para a esquerda |
| preto-sirene | luz de sirene pulsando, brasas | clarão laranja/branco que revela a cena |
| oferta-maluca | carinhas flutuando | portas brancas batendo com desfoque, ou carinha gigante (3D, nossa) cruzando a tela |
| 33 e 36 | brasas | explosão de fogo em tela cheia (`comTrocasDeImpacto` 'fogo') |
| 31 / 32 / 34 / 35 | dados, LED pulsando, brasas | fogo / energia / energia / cacos |

Onde mexer:
- `src/lib/studio/video/transicoesPro.ts`: ids novos depois da linha `chicote-vertical` em `TRANSICOES_PRO`; `case` novos antes de `case 'cubo-3d': {` em `desenharTransicaoPro`. Usar `F.c` (fundo), `A.c` (sai), `B.c` (entra), `partes.fundo()/frente()`, `tela(i,W,H)` com i fora de 0–2, 4, 16, 17; `rnd`, `pico`, `entraSai`. Só função de `p`.
- `src/lib/studio/video/modelosDeVideo.ts` (ou `efeitosDosFundos.ts` novo): `comEfeitosDoFundo(p, fundoId, opcoes, formato)`. Chave = id sem `-1/-2`. Efeito parado com `efeitoReal(...)` repetindo, atrás da camada 'Produto', opacidade baixa. Copiar os clipes como `comTrocasDeImpacto` (l.280) faz.
- Gancho 1: fim de `projetoDoModeloDeVideo` (~l.932), quando `!estilo && !encarte`. Gancho 2: `projetoNoModelo` (~l.1177), no `if (!e) return projetoDoCarrossel(...)`.

### 4.2 Conferir e publicar por segmento (AUTORIZADO pelo dono)
Conferir 2 ou 3 fundos no palco, capas, testes (blocos de até 8–10 arquivos), `npx tsc --noEmit -p tsconfig.app.json`, eslint; commit só dos nossos; publicar; conferir no ar (`node scripts/ops/conferir-site.mjs "texto"`); atualizar o mapa (`node scripts/ops/publicar-mapa.mjs`; F-479 a F-483 ainda não estão nele). Os prontos vão primeiro, 31–36 depois. Avisar que o F-478 vai junto: arte salva com um dos 8 textos antigos abre com um texto aprovado parecido; vídeo já exportado não muda.

### 4.3 F-483: modelo novo (ex.: id `video-oferta-relampago`, 8º modelo)
**Andamento (28/12):** objetos 3D e frutas em `public/studio/objetos/` (gerador `scripts/studio/objetos/objetos3d.py`), moeda girando em `public/studio/efeitos/moeda-girando.mp4`, montagem em `src/lib/studio/video/ofertaRelampago.ts`. Não publicar antes da aprovação das amostras.
Vídeos em `G/videos-modelo-novo/`: v1 = anúncio do encarte de papel; v2 = mercadinho azul+amarelo; v3 = padaria marrom+amarelo; v4 = hortifruti verde+amarelo.
- **Composição (fração de 1080×1920):** metade de cima na cor do segmento com raios de luz e pontos suaves; metade de baixo amarelo-ouro, borda em onda branca/dourada (y .42–.50); segunda onda no pé (y .88–1) com texto legal pequeno. Pílula branca da loja no alto à esquerda (logo redonda + nome, x .05–.45, y .10–.15). Logo da campanha no alto à direita, levemente girada (x .55–.95, y .07–.21). Moedas de ouro, raios amarelos atrás do produto, dados vermelhos %/$ desfocados nos cantos e objetos reais do segmento, tudo flutuando e girando. Produto x .2–.8, y .2–.5. Selo estrela alternando de lado ("SÓ HOJE", "ECONOMIZE"). Nome em caixa alta arredondada (y .52–.55). Preço vermelho 3D enorme (y .57–.77; R$ pequeno, centavos sobrescritos), unidade sob os centavos. Pílula de localização embaixo à direita (y .82).
- **Tempos:** 0–2,6 s abertura (logo grande no centro, faixa, selo "8 OFERTAS", 1º produto inclinado, clarão); 2,6–3,0 passagem com desfoque; 3,0–4,4 produto sozinho com selo; 4,4 nome e selo entram, 2 moedas girando no lugar do preço; 5,75 preço DE bate grande; 6,75 risco vermelho; 7,0 encolhe para cima; 7,25 POR estoura; 7,5 unidade. Cerca de 5 s por produto. Troca de ~0,4 s: conteúdo velho sai com desfoque vertical sobre fundo contínuo, produto novo cai de cima, nome abre da esquerda em 0,5 s, moedas ~1,3 s e o preço bate. Cena do calendário 3D (~3,2 s, "SÓ ATÉ SÁBADO", carrinho, "ENQUANTO DURAR O ESTOQUE"). Fechamento (~4,8 s): logo da campanha, calendário, logo e nome da loja, pílulas de endereço e entrega.
- **Encaixes que já existem em `OpcoesDoPalco`:** `logoDoPalco` (campanha), `logoDaLoja` + `loja` (estabelecimento). Criar só `cores?: {cor1; cor2}` e a tela em `PalcoDeOfertas.tsx`/`AssistenteDeCriacao.tsx`. Padrões: mercado azul+amarelo, padaria marrom+amarelo, hortifruti verde+amarelo, outros pela cor do segmento.
- **Peças próprias e realistas no Blender** (`~/Blender/blender-5.3.1-windows-x64/blender.exe`, sem CUDA, em segundo plano): moeda $ girando, raio, dado, calendário, carrinho, selo, faixa.
- **Objetos do segmento:** `public/studio/recortes/*.webp` e `produtosDoCatalogo(segmento)` em `src/lib/studio/video/produtosDoSegmento.ts`. Faltam frutas, verduras e croissant soltos: procurar recortes reais no catálogo do sistema.
- Ver em `desenhar.ts` se o fundo recebe o tempo absoluto do vídeo. Fazer 9:16 primeiro. Amostras de mercado, padaria e hortifruti; **ENVIAR PARA APROVAÇÃO antes de publicar este modelo**.

### 4.4 F-482: fundos 31 a 36 (vídeos `r31`–`r36.mp4` em `Downloads/SITECODIGOSOBREMIDIA/referencias-de-video`)
Seis receitas novas em `receitas-fundos-ia.json`:
- 31 `black-corredor-vermelho`: corredor escuro, molduras de LED vermelho, dados pretos com $ vermelho, pódio redondo escuro.
- 32 `black-palco-azul`: palco/túnel azul, painéis de LED, grade metálica em cima, pódio metálico, carinhas desfocadas.
- 33 `black-fogo-fitas`: colmeia vermelho-escura, fitas amarelas e pretas em cima e embaixo, fogo e fumaça.
- 34 `industrial-anel-led`: malha de metal azulada, anel de LED laranja no centro, vigas com LED laranja.
- 35 `semana-imbativel-carbono`: carbono/hexágono vermelho-escuro, brasas, % e carinhas flutuando, pódio.
- 36 `black-tubo-vermelho`: sala escura, brasas, tubo de LED vermelho/branco no canto de baixo, % metálicos.

Gerar com `node scripts/studio/criar-fundo-ia.mjs --receita <id> --quantas 2` depois das 21h; comparar objeto por objeto; instalar com `node scripts/studio/fundo-do-dono-palco.mjs <imagem em pé> <id>`; separar por segmento; publicar.

### 4.5 Rodada das 21h
A sessão antiga tem uma tarefa esperando 28/12 21h05 (Brasília) para gerar 1 imagem de cada uma das 7 receitas em `scratch/fundos-ia/r2-<id>-11.jpg`. Ela depende do PC ligado e do app aberto. Não gerar em dobro: conferir os arquivos depois das 21h25; só se não existirem, rodar. Os ids da tarefa já foram conferidos com as receitas.

O que corrigir no Tipo 2: laranja (parede mais viva, estrela mais à esquerda), painel vermelho (estrelas maiores, menos verde em cima), verde (falta a estrela dourada embaixo à esquerda), amarelo (o mais fraco: fitas baixas, bordas esfumaçadas), preto sirene (faixas mais longas e regulares), maluca (mais carinhas). Tipo 1 = `G/fundos-ia/envio2/`, Tipo 2 = `G/fundos-ia/envio4/`. O dono ainda não viu o Tipo 2 de amarelo-fitas e oferta-maluca: enviar.

## 5. COMO FOI ENTENDIDO (dizer a ele no fechamento, em uma linha)
- "Essas 3 versões" = primeira rodada (Tipo 1), rodada precisa (Tipo 2) e a versão mais simples por molde (`G/fundos-ia/envio3`), que ficou de fora e pode virar Tipo 3.
- "31 a 36" = os fundos dos vídeos r31 a r36.
- Cachorro/gato (r18) e Papai Noel (r22) ficaram de fora porque é o lugar do produto.

## 6. RESPOSTA PENDENTE: IA da Cloudflare
- Grátis: 10.000 neurônios por dia, renova às 21h de Brasília (https://developers.cloudflare.com/workers-ai/platform/pricing/). Uma imagem nossa em pé gasta cerca de 208: até umas 48 por dia, divididas com a IA do próprio sistema (em 28/12 deu umas 21).
- Sem parar: plano Workers Paid, mínimo de US$ 5 por mês (https://developers.cloudflare.com/workers/platform/pricing/), mantém a cota grátis e cobra US$ 0,011 por 1.000 neurônios extras (menos de R$ 0,02 por imagem). Quem ativa é ele, no painel da Cloudflare. Recomendação: continuar no grátis.
- Como usar: mandar uma referência e dizer "crie um fundo como este". Até as 21h o sistema pode avisar que a cota de imagens por IA acabou por hoje.

## 7. OFERECER NO FIM
Uma versão Sobre Mídia do anúncio "encarte de papel é descartável, o digital é o futuro" (personagem e texto nossos).
