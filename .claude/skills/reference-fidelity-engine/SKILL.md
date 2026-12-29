---
name: reference-fidelity-engine
version: 1.0.0
description: Motor de fidelidade à referência do SOBRE MÍDIA. Usar SEMPRE que o dono mandar uma imagem, encarte, arte, vídeo ou layout de referência e pedir "igual", "fiel", "exatamente igual a imagem", "do jeito da referência", ou trocar produtos/textos/logo mantendo o resto. A referência é a fonte da verdade; nada é redesenhado sem autorização.
capabilities: [reference_fidelity, visual_analysis, layout_spec, visual_diff]
actions:
  - analyze_reference
  - lock_regions
  - write_reference_spec
  - reproduce_from_spec
  - compare_fidelity
  - report_limitations
---

# Reference Fidelity Engine — SOBRE MÍDIA

**Regra absoluta:** a referência manda. Sem autorização do dono é PROIBIDO: redesenhar, reorganizar, mudar proporção, fundo, tipografia, cores, posições ou detalhes; tirar ou inventar elementos; trocar produto real por outro.
Pode mudar só o que o dono autorizou (normalmente: produtos, preços, nomes, logo do cliente, contato).

## A. Análise (persona FORENSIC)
Antes de qualquer linha de código, medir a referência (sharp/olho em tamanho grande):
dimensões e proporção; grade de colunas e margens; hierarquia (o que é destaque e quanto ocupa em %);
cada elemento com caixa em fração da arte (`x,y,w,h` de 0 a 1); cores (hex), tipografia (família, peso, caixa alta), contorno, sombra, textura, luz, decoração; camadas (fundo, cabeçalho, logo, placas, faixa, cartões, rodapé, selos).

## B. Travamento
Cada região recebe um estado:
- **LOCKED** — não pode mudar (fundo, cabeçalho, molduras, rodapé, decoração, proporção).
- **EDITABLE** — mesmo lugar e estilo, só o texto muda (preço, nome, telefone, endereço, chamadas).
- **REPLACEABLE** — o conteúdo é trocado por outro do mesmo tipo (foto do produto do catálogo sem fundo, logo do cliente).

## C. Especificação (o contrato que viaja o fluxo inteiro)
Arquivo `docs/studio/referencias/<id>.spec.json`:
```json
{ "id": "...", "referencia": "caminho/da/imagem", "dimensoes": {"w":1024,"h":1536,"proporcao":"2:3"},
  "regioes": [ {"id":"logo","estado":"REPLACEABLE","caixa":[0.25,0.04,0.55,0.22],"camada":"imagem","hierarquia":1,
               "estilo":{"cores":["#..."],"fonte":"...","contorno":"...","sombra":"..."}} ],
  "grade": {"colunas":4,"linhas":4,"slots":16,"caixa":[0.04,0.33,0.92,0.52]},
  "camadas_preservadas": [], "camadas_substituidas": [], "alteracoes_autorizadas": [],
  "aceite": { "proporcao_tolerancia": 0.01, "posicao_tolerancia": 0.03, "area_minima": {"logo":0.08}, "slots": 16 } }
```
Nenhuma persona pode resumir, simplificar ou descartar o spec recebido. O pacote de handoff (`orchestrator-core` §3) leva `SPEC: <caminho>` junto.

## D. Prioridade de execução (do mais fiel ao menos fiel)
1. edição localizada sobre a própria referência/fundo do dono;
2. camadas (fundo do dono + camadas editáveis do Studio);
3. sobreposição (overlay) de texto/forma;
4. SVG/desenho vetorial;
5. composição programática;
6. IA generativa — só se nada acima resolver e com ordem do dono (produto NUNCA por IA nem banco de imagens: só recorte sem fundo do catálogo).

## Protocolo de encarte
Identificar: tamanho, fundo, cabeçalho, logo, títulos, placas/tags, grade de slots, rodapé, efeitos.
- Fundo = o fundo do dono, sem esticar (`ajuste` cobre/conter, nunca deformar).
- Logo = camada `imagem` trocável, no tamanho e lugar do spec (logo da referência costuma ser o destaque).
- Preço e nome = texto real editável (`etiquetaDePreco`, `nomeDoProduto`, balão por `ESTILOS_DE_BALAO`).
- Mesma quantidade de slots e mesma grade da referência; rodapé sempre presente, com texto de exemplo editável quando o cliente ainda não preencheu (nunca inventar telefone/domínio real).
- Regras do Studio continuam valendo: tudo editável ao toque, texto de balão centralizado, nada esticado.

## Regra do dono: quadro a quadro, nunca no olho (28/12/2026, vale para TODOS os modelos)

1. Todo vídeo de referência é separado quadro a quadro (30 por segundo) e medido: troca de cena, entrada e impacto do produto, impacto do preço, selo, moedas, tremor da tela e fundo. Anotar de cada um o instante, o deslocamento, o tamanho e o giro.
2. É proibido concluir "não mexe", "parecido" ou "igual" só olhando. Sem número medido, não há conclusão.
3. Antes de enviar, medir o NOSSO vídeo nos mesmos instantes, comparar as duas tabelas e montar os quadros lado a lado (concorrente | nosso). O que estiver diferente é corrigido antes de enviar.

## Protocolo de vídeo
Spec de reprodução (não só um prompt): cenas (início/fim em s), transições, câmera, tempo de cada elemento, elementos permanentes × temporários, textos e posições. Motor: `scripts/studio/criar-video.mjs` (skill `criar-video`); estrutura medida com `recriar-referencia.mjs` quando houver vídeo.

## Fluxo de personas (orquestrador)
FORENSIC (análise + travamento) → ARCHITECT (spec JSON) → UI/UX (composição fiel, hierarquia) → BUILDER (implementa pela prioridade D) → QA (comparação + aceite) → RELEASE (commit/publicação só com OK do dono).
Cada etapa recebe e devolve o mesmo spec; divergência em região LOCKED volta para BUILDER antes da entrega.

## Controle de fidelidade (QA)
Ferramenta: `node scripts/studio/conferir-fidelidade.mjs <spec.json> <arte.png> [--saida pasta]`
- confere dimensão e proporção; posição/área de cada região; diferença de pixels por região LOCKED; quantidade de slots;
- gera `relatorio.json` + `sobreposicao.png` (referência × resultado);
- critérios separados: LOCKED (diferença baixa, posição na tolerância), EDITABLE (posição/estilo), REPLACEABLE (caixa e área), NOVO (só se autorizado).
- OCR de preço quando houver (`montagem.mjs`).

## Relato de limitação
Se algo não puder ficar igual (fonte que não temos, efeito que o fundo não traz, logo de terceiro), **dizer qual elemento e por quê**. Nunca chamar de "fiel" uma criação diferente.

## Homologação registrada
Feirinha (referência "Feirinha do 1,99"): `docs/studio/referencias/feirinha-1-99.spec.json`, teste `src/tests/unit/studio/referenciaFeirinha430.test.ts`, ledger F-430.
