---
name: criar-video
description: Criar vídeo profissional de graça no SOBRE MÍDIA (motor Playwright+FFmpeg já do projeto, mesmo perfil do Player). Serve para os 3 planos — Plano A (conteúdo do player/Biblioteca), Plano B (reel 9:16 de venda do produto para Instagram/Facebook) e Plano C (editor automático do Claude). Usar quando o dono pedir "crie um vídeo", "faz um reel", "monta um vídeo de venda" ou qualquer vídeo novo.
---

# Criar vídeo (os 3 planos, mesma estrutura, de graça)

O motor é **um só** e já existe no projeto: `scripts/studio/criar-video.mjs`. Ele abre um HTML animado **com GSAP** no Chromium (Playwright), roda uma **timeline GSAP determinística** quadro a quadro (`window.quadro` faz `tl.seek(t)`), grava, e o FFmpeg encoda no **mesmo perfil que o Player toca** (H.264 High 4.1 / yuv420p / 30 fps / faststart). Tudo **grátis**, sem Remotion. É a mesma técnica dos vídeos profissionais (HyperFrames) e do motor de produto/preço (`montagem.mjs`), só que com **cena livre e animação poderosa**. GSAP fica offline em `public/studio/motor/gsap.min.js`.

Os 3 planos usam ESTE motor — muda só o roteiro:
- **Plano A — conteúdo do player/Biblioteca:** formato `16:9`, cenas de aviso/informação/oferta que entram na Biblioteca.
- **Plano B — venda do produto (redes):** formato `9:16`, reel curto vendendo o "painel/mídia indoor" para Instagram/Facebook.
- **Plano C — editor automático:** é esta skill. O Claude escreve o roteiro JSON e roda o motor.

## Regra de produto (obrigatória)
**Regra do dono (16/12/2026), vale para TODO vídeo, encarte e arte:** produto mostrado é SEMPRE o recorte sem fundo que já está no catálogo do sistema. Nunca buscar produto no Pixabay, Pexels, Wikimedia, Openverse, Google ou qualquer outro banco, nem gerar produto com IA. Se o produto não existe no catálogo, pedir a foto pelo fluxo de pedidos de foto e avisar o dono; nunca trocar por outro parecido.

## Como criar (poucos passos)

1. **Escrever o roteiro JSON** (ver formato abaixo). Guardar em `scripts/studio/roteiros/<nome>.json`. Modelos prontos: `plano-a-conteudo.json`, `plano-b-venda.json`, `modelo-divulgacao-cliente.json` (9:16, divulgar o negócio de um cliente), `modelo-institucional.json` (16:9, o que é a SOBRE MÍDIA) e `modelo-shorts-dica.json` (9:16, dica em 3 passos para Shorts/Reels).
2. **Rodar o motor:**
   ```
   node scripts/studio/criar-video.mjs scripts/studio/roteiros/<nome>.json --saida <pasta_de_saida>
   ```
   Sai `final.mp4` na pasta. **Vários formatos de uma vez:** `--formatos 9:16,4:5,16:9` (uma subpasta por formato: `9x16/`, `4x5/`, `16x9/`, `1x1/`). Teste rápido sem vídeo (só confere as cenas em PNG): acrescentar `--sem-video`.
3. **Conferir** com ffprobe (codec h264 / profile High / pix_fmt yuv420p) e **entregar** o MP4 ao dono (`SendUserFile`). Só publicar na Biblioteca/redes se o dono pedir.

## Formato do roteiro

```json
{
  "titulo": "Nome do vídeo",
  "formato": "16:9",            // 16:9 player/YouTube · 9:16 Reels/Shorts/Stories · 1:1 e 4:5 feed
  "fps": 30,
  "trilha": "public/studio/trilhas/alguma.mp3",   // opcional (sem = silêncio)
  "cenas": [
    {
      "duracao_s": 4,
      "camera": "zoom-in",      // zoom-in · zoom-out · pan-esq · pan-dir · parado
      "fundo": "public/studio/palco/acougue-em-oferta-01.webp", // opcional: imagem cobre a tela
      "cor": "#0b1020",         // opcional: cor de fundo quando não há imagem
      "veu": true,              // escurece o fundo p/ o texto ler bem (padrão quando há fundo)
      "efeito": "brilho",       // varredura de luz na cena ("none" = sem)
      "marca": "SOBRE MÍDIA",   // rodapé da marca; "marca": false tira
      "camadas": [              // MODO PODEROSO (recomendado): cada peça anima sozinha
        { "tipo": "texto", "classe": "mega", "texto": "MEGA <span class='destaque'>OFERTA</span>",
          "x": "50%", "y": "42%", "anim": "sobe-forte", "inicio": 0.1, "palavras": true, "enfase": "pulsa", "saida": "some" },
        { "tipo": "imagem", "src": "public/studio/fotos/costela.webp", "x": "50%", "y": "70%", "w": "48%", "anim": "pop", "inicio": 0.6 },
        { "tipo": "pilula", "texto": "40% OFF", "x": "50%", "y": "88%", "anim": "girar", "inicio": 1.0, "enfase": "flutua" }
      ],
      "html": "<div class='titulo'>…</div>"   // MODO SIMPLES (1 camada): alternativa às camadas
    }
  ]
}
```

### Camadas (modo poderoso)
Cada camada tem `tipo` (`texto` | `titulo` | `pilula` | `imagem`), posição `x`/`y` (e `w` na imagem), e animação:
- **`anim` (entrada):** `aparece` `sobe` `sobe-forte` `desce` `esq` `dir` `pop` `zoom` `girar`
- **`inicio`:** segundo em que a camada entra (escalonar dá ritmo)
- **`palavras: true`:** cada palavra entra em sequência (efeito "cinético", forte em título)
- **`enfase` (loop):** `pulsa` | `flutua` — chama atenção enquanto a cena roda
- **`saida`:** `some` | `cai` | `encolhe`
- **`camera` da cena:** `zoom-in` `zoom-out` `pan-esq` `pan-dir` `parado`
- **`efeito: "brilho"`:** passada de luz (bom em CTA/preço)

### Nível das referências do dono (F-427) — reels para redes e anúncios
Padrão "agência" e "supermercado" que o dono mandou: **corte a cada 2–3 s**, título gigante com contorno preto, palco escuro com luz, celular/cards entrando com chicote, som em cada corte e chamada no fim.
- **Camadas novas:** `celular` (`telas`: lista de imagens/textos que trocam com zoom-blur) · `card` (produto com foto e nome) · `beneficio` (`texto`, `destaque`, `icone`, `tam`) · `botao` (estilo WhatsApp; `texto`, `tam`).
- **Anims novas:** `chicote-esq` `chicote-dir` `zoom-blur` `impacto`.
- **Cena:** `holofote: true` (luz girando) · `piso: true` (reflexo no chão) · `moldura: "neon"` · `icones: "sociais"` (curtidas/corações) · `particulas` (`fumaca` | `estilhacos` | brilho).
- **Sons por corte:** no roteiro, `"sons": [{ "src": "public/studio/sons/whoosh.mp3", "inicio": 2.4, "vol": 0.8 }]` (sirene, whoosh, impacto).
- **Modelos prontos:** `modelo-agencia-vitrine.json` (10 s, vitrine da empresa) e `modelo-supermercado-vender-mais.json` (~19 s, setores + CTA). Copiar e trocar textos/fotos/logo do cliente.
- **No Studio do usuário:** editor de vídeo (`/studio/video`) → botão **"Modelos p/ redes"** abre os mesmos 2 modelos editáveis (`src/lib/studio/video/modelosDeVideo.ts`).
- **Regras do dono:** sem fundo de fogo, sem preço (salvo pedido), música só livre/licenciada; copiar estilo e ritmo, **nunca** a marca, a arte ou a música da referência.
- **Anúncio:** depois do MP4 conferido, usar a skill `criar-anuncios` — campanha sempre **PAUSADA**; postar nas redes só com OK do dono.

### Classes de texto prontas
- `.mega` — gigante (chamada principal) · `.titulo` — título grande · `.sub` — linha de apoio
- `.destaque` — amarelo p/ realçar uma palavra (`<span class='destaque'>…</span>`)
- `.pilula` — etiqueta vermelha de oferta/CTA · `.lista` com `<ul><li>` — lista com ✔ verde (benefícios no Plano B)

## Recriar um vídeo de referência (fiel, grátis, sem copiar)
`scripts/studio/recriar-referencia.mjs <arquivo.mp4 | URL> --saida <pasta>` mede a **estrutura** da referência (cortes de cena, duração/ritmo de cada cena, quadros-chave e, se houver Whisper, a fala) e grava `briefing.json` + `roteiro-rascunho.json`. O Claude então troca textos/fundos pelos **assets do dono** (`public/studio/...`) mantendo o ritmo, e roda `criar-video.mjs`.
- URL só baixa se `yt-dlp` estiver instalado; senão o dono manda o arquivo.
- **Nunca republicar o vídeo de terceiro.** Recriação = mesmo estilo/estrutura/ritmo/mensagem com material do dono. Produtos: só recortes sem fundo do catálogo do sistema (nunca banco de imagens).

### Onde cada formato vai
- **Instagram/Facebook Reels e Stories:** 9:16, de 15 a 30 s · **feed:** 4:5 (ocupa mais tela) ou 1:1
- **YouTube Shorts:** 9:16, até 60 s · **YouTube normal e Player:** 16:9

## Equipe de 8 agentes de vídeo (papéis, nesta ordem)
Não são programas separados: são os 8 chapéus que o Claude veste, um por vez, em todo vídeo. Cada um só passa para o próximo com a sua conferência feita.
1. **Estrategista:** define objetivo (vender, divulgar cliente, conteúdo), público, onde vai passar e o modelo de roteiro. Sai: 1 frase de objetivo + formato(s) + duração.
2. **Roteirista:** copia o modelo mais parecido de `scripts/studio/roteiros/` e escreve as cenas. Regra: uma ideia por cena, texto curto (lido em 2 s), chamada para ação na última cena.
3. **Diretor de arte:** escolhe fundos, logos e fotos do dono (`public/studio/palco|logos|fotos`, regras em `docs/studio/LOGOS_E_FUNDOS_DO_DONO.md`) e a trilha de `public/studio/trilhas/`. Nunca usar marca ou foto de terceiro sem licença.
4. **Editor:** roda o motor (`--formatos` quando for para mais de uma rede) e confere as cenas com `--sem-video` antes do vídeo final.
5. **Legendas e locução:** legenda com Whisper local (grátis). Voz com ElevenLabs **só com ordem do dono**.
6. **Revisor de qualidade e marca:** ffprobe (h264 · High · yuv420p · 30 fps), olha 1 quadro de cada cena, confere ortografia, logo, telefone e preços. Achou erro, volta ao passo do erro.
7. **Publicador:** entrega o MP4 ao dono (`SendUserFile`). Publicar nas redes ou na Biblioteca **só com o OK do dono**.
8. **Analista de resultados:** depois que o dono conectar as contas (Instagram/Facebook/YouTube), lê visualizações e cliques e diz qual modelo repetir. Sem as contas, fica parado.

## Integração com o Studio (mesma estrutura)
- **Fundos e logos do dono:** usar os arquivos de `public/studio/palco/`, `public/studio/logos/`, `public/studio/fotos/` como `fundo`. Regras em `docs/studio/LOGOS_E_FUNDOS_DO_DONO.md`.
- **Trilhas/sons:** `public/studio/trilhas/` e `public/studio/sons/` (nunca gastar ElevenLabs sem ordem do dono).
- **Produto com preço:** continua no motor antigo `montagem.mjs` (tem conferência de preço por OCR). Este motor é para cena livre.
- **Publicar:** só por `node scripts/ops/publicar-main.mjs`; nunca criar função em `api/`.

## Ferramentas grátis que dá para somar (quando o dono pedir)
- **Legenda automática:** Whisper local (`github.com/openai/whisper`) gera `.srt`; dá para gravar como cena ou queimar com FFmpeg.
- **Vídeo de referência:** `yt-dlp` (`github.com/yt-dlp/yt-dlp`) baixa referência; **nunca** republicar vídeo de terceiro — usar só material do dono e produtos do catálogo sem fundo.
- **Roteiro a partir de vídeo:** rea-video (`github.com/JuneYaooo/rea-video`) e youtube-agent-skill (`github.com/Jakeschincariol/youtube-agent-skill`).
