# Estado do sistema SOBRE MÍDIA — onde paramos e o que falta

> **Qualquer IA, IDE ou janela nova de conversa começa por aqui.** Este arquivo diz o que o sistema já faz, onde cada coisa foi trabalhada por último e o que ainda falta para vender o sistema com segurança.
>
> Para um resumo rápido e atualizado, rode `node scripts/ops/onde-paramos.mjs`.
>
> Para retomar, o dono pode pedir: *"leia docs/ESTADO_DO_SISTEMA.md e continue a pendência P-03"* (ou outro número).

## 1. Ordem de leitura (5 minutos)

| # | Arquivo | Para quê |
|---|---|---|
| F-395..F-396 | 05/12/2026 | **Telas separadas por dono**: o dono vê "Minhas telas" (as de teste) e "Telas de {cliente}" (ex.: as 3 do gestor do Hotel Maxsuel); cliente vê só as próprias (F-396). Brecha fechada: só o dono/ADM cria tela parceira, anunciante e gestor bloqueados no banco (migração 20261393 aplicada, telas idênticas, contrato 5.7.10 íntegro) (F-395). |
| F-388..F-392 | 04/12/2026 | **Segurança do banco endurecida**: TRUNCATE retirado de visitante e logado (F-388), registro de segurança com limites e sem user_id forjado (F-389), report_error com limite de tamanho (F-390); HSTS preparado no vercel.json (F-391, sai no próximo publicar); bibliotecas com falhas conhecidas no plano (F-392). Regra do dono: cliente real Hotel Maxsuel (contrato ativo, 3 telas exclusivas); comparar com concorrentes só em funcionamento e segurança. |
| 0 | `docs/PONTO_DE_RETOMADA.md` | **o ponto EXATO da última conversa e o próximo passo — ler primeiro e atualizar ao terminar** |
| 1 | `docs/ESTADO_DO_SISTEMA.md` (este) | onde paramos, pendências numeradas e como retomar cada uma |
| 2 | `docs/DECISOES_DO_DONO.md` | regras já decididas pelo dono (não perguntar de novo) |
| 3 | `AGENTS.md` | governança: preservar o que funciona, ciclo de correção, Player e banco protegidos |
| 4 | `docs/MAPA_DO_PROJETO.md` | pedido → arquivo onde mexer |
| 5 | `docs/studio/PADRAO_DE_ENCARTES_E_PALCOS.md` | estilo e receitas de encartes, palcos e mídias |
| 5b | `docs/studio/LOGOS_E_FUNDOS_DO_DONO.md` | **logos e fundos que o dono manda: regras, receitas, fila de logos esperando publicação, meta por pasta e dúvidas abertas** |
| 6 | `scripts/ops/README.md` | comandos prontos: banco, publicar, conferir, sessão de teste, Player |
| 7 | `docs/engineering/FINDINGS_LEDGER.md` | histórico de cada correção F-NN (buscar com grep, não ler inteiro) |
| 8 | `docs/autonomia/RELATORIO_FINAL_AUTONOMIA.md` (situação final da missão) e `docs/autonomia/SOBRE_MIDIA_AUTONOMIA_RELATORIO_MESTRE.md` | Projeto Mestre "SOBRE MÍDIA Autônoma": auditoria com evidências, agentes (`REGISTRO_DE_AGENTES.md`), provedores (`PROVEDORES_DE_IA.md`), JARVIS (`JARVIS_INTEGRACAO.md`), decisões de arquitetura (`decisoes_de_arquitetura.jsonl`) e a sequência MG-AUT |

Quem usa Claude Code tem as receitas prontas em `.claude/skills/` (deploy-producao, release-player, migracao-segura, conteudo-automatico, conferir-painel, encartes-e-palcos, retomar-trabalho).

## 2. O que o sistema é (visão de uma página)

- **Painel web** (React + Vite, publicado na Vercel em `https://sitesobremidia.vercel.app`): telas, playlists, mídias, biblioteca com conteúdo automático, widgets, agenda, CRM (clientes, propostas, contratos, pedido de inserção), financeiro (PIX/Banco Inter, comissões), representantes, prospecção, BI e central de comunicação.
- **Portais por função:** dono e ADM (`/dashboard` e `/workspace`), anunciante (`/portal`), representante (`/representantes`), gestor (`/dashboard`). Cada conta vê só o que é seu.
- **Banco e servidor:** Supabase (PostgreSQL com regras de acesso, funções RPC, Edge Functions). Arquivos no Cloudflare R2. Robôs no GitHub Actions.
- **Player Android** (`native-android-player/`, Kotlin + ExoPlayer): toca as playlists nas TVs. Versão comercial 5.7.10; versões novas saem como teste. Tem launcher e ROM próprias para TV Box.
- **Sobre Mídia Studio** (`/studio`): catálogo de modelos por segmento, editor ao toque (imagem e vídeo MP4), Criador de Logos 3D, pastas de Encartes (mercado e farmácia), Palco de Ofertas (mercado e farmácia), pasta Logos, galeria pessoal, publicação direto na tela ou na playlist.
- **Cartaz Digital** (código `tabloide`): o cliente digita produto + preço e o sistema monta o cartaz com a foto real. Tem portal público de ofertas em `/ofertas/<loja>`.
- **Catálogo de produtos** (`tabloide_catalogo`): fotos oficiais das marcas, sem fundo e com código de barras. Em 08/11/2026 eram cerca de 3.264 imagens oficiais e 85 marcas no banco.
- **Agentes de IA do produto:**
  - "Trabalhar com IA" (`/dashboard/ia`, função `agente-ia`: Groq → Gemini → OpenRouter grátis; ação só depois de "Confirmar");
  - "Vídeo por agentes" (`/studio/agentes`, função `studio-orquestrador` + montagem no GitHub Actions);
  - Agente SOBRE MÍDIA do Studio (Cloudflare);
  - Creative Core com o DNA de estilo (`supabase/functions/_shared/studio/core/dna.ts`).

## 3. Últimas entregas (mais recente primeiro)

| F | Data | O que foi feito |
|---|---|---|
| F-355..F-358 | 20–23/11/2026 | **Logos de promoção do dono (111 no ar — as 43 da fila publicadas em 23/11) e fundos de Black Friday no palco**: logo igual à original byte a byte; só dizeres de modelo saem; faixas viram texto editável e "your logo" vira logo opcional; pastas por segmento e data com capa que gira; genéricas pela cor; meta 15 por pasta; conferência lado a lado obrigatória. Tudo em `docs/studio/LOGOS_E_FUNDOS_DO_DONO.md` (P-36) |
| F-275..F-280 | 09/11/2026 | **Fotos sem cota, removedor de fundo, aprendizado dos agentes, segmentos, produto sem bloqueio e aviso que leva aos produtos (F-279/F-280); 878 bebidas gravadas com conferência dupla** — (F-275) 2ª fonte da foto oficial: lojas que vendem o produto (`marca-varejo.mjs`, 10 lojas, mais vendidos, remédio com receita fora), recorte no PC sem gastar cota (`marca-recortar-local.mjs`), selos de propaganda tirados; o site tira o fundo no navegador quando a Cloudflare não recorta; (F-276) Removedor de Fundo SOBRE MÍDIA (BiRefNet MIT no navegador, `removedorDeFundo.ts`), conferência dupla com IA (`marca-conferir-ia.mjs`), Livro de soluções na memória dos agentes (`_shared/studio/core/solucoes.ts`, semeado), filtro de não-produto (`nao-e-produto.mjs`), auditoria dos 6.631 links (0 quebrados); (F-277) encartes e palcos de 9 segmentos (`gerar-segmentos.mjs`, `segmentosDeOferta.ts`), fotos de hortifrúti (`hortifruti-fotos.mjs`), ciclo contínuo da busca (`catalogo-ciclo.mjs`); (F-278) "SUA LOGO AQUI" e redes sociais como elementos editáveis (camadas `vaga` e `redes`), ícones tirados do fundo do Mega Oferta. |
| F-263..F-270 | 08/11/2026 | **Missão SOBRE MÍDIA Autônoma (execução)** — relatório final em `docs/autonomia/RELATORIO_FINAL_AUTONOMIA.md`:
- pareamento fechado e funcionando (aplicado);
- assinatura antiga removida;
- dados da pesquisa copiados para o R2 privado;
- registro de agentes e provedores em fonte única;
- **Central de Comando** que cria produções, monta encarte oficial e transforma arte em vídeo;
- memória de estilo com consentimento (ensaiada, não aplicada);
- 7/7 ataques rejeitados;
- contrato do JARVIS.

Publicado no ar em 08/11/2026 (P-26); falta só aplicar a memória de estilo (P-24) |
| F-262 | 08/11/2026 | **Projeto Mestre "SOBRE MÍDIA Autônoma" — auditoria (MG-AUT-01) e memória (MG-AUT-02)**: relatório mestre com evidências, registro de agentes, provedores, contrato do JARVIS, decisões de arquitetura, teste de isolamento (0 vazamentos em 8 perfis) e 2 riscos P0 achados (P-19, P-20) |
| F-261 | 08/11/2026 | **Studio de vídeo por agentes no ar**: migrações aplicadas (Player 5.7.10 íntegro), memória criativa semeada, orquestrador publicado com tarefa de 1 minuto, rota `/studio/agentes` ("Vídeo por agentes"), segmento **Farmácia** próprio no Creative Core, prévia das cenas corrigida e segredo da montagem gravado: vídeo MP4 montado e aprovado de ponta a ponta (P-06 resolvida) |
| F-260 | 08/11/2026 | **Memória do sistema no repositório**: este arquivo, as decisões do dono, o padrão de encartes e palcos, o comando `onde-paramos`, as skills `retomar-trabalho` e `encartes-e-palcos`, os atalhos para outras IAs e IDEs e o DNA dos agentes do Studio |
| F-259 | 08/11/2026 | Encarte e Palco de Ofertas de **farmácia** (pastas `encartes-de-farmacia` e `palco-de-ofertas-farmacia`), logo "Ofertas de Farmácia", aviso legal dos remédios, cesta de 16 itens isentos de prescrição, fotos oficiais de Novalgina, Naldecon e Centrum |
| F-258 | 02/11/2026 | O robô de marcas pega a imagem principal da página; auditoria de imagem contra o produto |
| F-257 | 02/11/2026 | Campo único guiado para adicionar produto (nome, marca, sabor, medida, promoção, preço) |
| F-256 | 02/11/2026 | O cliente descreve o produto e o sistema traz o exato; o que falta aparece em vermelho pulsando |
| F-255 | 02/11/2026 | Catálogo com imagem oficial da marca (fonte `MARCA`) |
| F-252/253 | 01/11/2026 | Foto escolhida vira a oficial, sem fundo, inspecionada antes de entregar |
| F-249/250/251 | 01/11/2026 | Edição completa no palco e no encarte; trocar produto no editor; arte original do palco |
| F-244..F-248 | 01/11/2026 | Grade inteligente (16 a 20), estilos de balão, 7 tamanhos, balões centralizados, pasta Logos |
| F-240..F-243 | 01/11/2026 | Encartes oficiais Mega Oferta e Semana do Frango; palco com balão amarelo e 8 s por produto |
| F-229..F-237 | 31/10/2026 | Publicar na tela pela playlist dela, capas que giram, pasta de encartes, vídeo com linha do tempo, Palco de Ofertas, Logos 3D |
| F-218..F-228 | 30–31/10/2026 | Studio AI, Agente SOBRE MÍDIA na Cloudflare, "Trabalhar com IA", Creative Core |

O histórico completo de F-01 a F-259 está em `docs/engineering/FINDINGS_LEDGER.md`.

## 4. Pendências numeradas (o que falta para ficar 100% comercializável)

> **P-37 (04/12/2026): 🟥 SEGURANÇA E CLIENTE REAL.** Cliente real: só o Hotel Maxsuel (contrato ativo, 3 telas exclusivas); as outras 16 telas são teste (regra em `docs/DECISOES_DO_DONO.md` seção 8). Varredura de segurança de 04/12 e correções: F-388 em diante no FINDINGS_LEDGER. 05/12: o cliente e o contrato já estavam no banco (CTR-2026-10013, anunciante, aguardando pagamento, sem telas ligadas); não foi duplicado. Falta (🟥 dono): dizer quais 3 das 4 telas do hotel são as do contrato, para ligar em contrato_estabelecimentos.

> **P-36 (23/11/2026): 🟢 LOGOS E FUNDOS DO DONO (F-355/F-357/F-358).** Manual em `docs/studio/LOGOS_E_FUNDOS_DO_DONO.md`. Situação: **as 43 logos da fila foram PUBLICADAS em 23/11** (push para o main; a Vercel publica do main) — **111 logos no ar**, conferidas byte a byte contra o local (`lista.json` e PNGs com o mesmo SHA-256). Fila vazia. O dono continua mandando: cada logo nova entra na fila (`_fila-para-publicar.txt` + `fila/<id>.png`), passa pela receita, é commitada e espera o próximo "publique". Meta: 15 logos por pasta; 10 de 22 completas, próxima pasta Dia das Mães. Quando todas baterem a meta: lembrar o dono de mandar os FUNDOS.

> **P-33 (12/11/2026):** ✅ NO AR — Studio: escolha do modelo antes da edição e pasta por segmento (F-298/F-299), locutor ElevenLabs com 5 vozes (F-300/F-301), sistema fluido no tablet (F-302), capas em vídeo leve e Biblioteca de Loop só owner/ADM (F-303/F-305), vídeo criado vai a Meus Projetos/publicar/baixar (F-304), passo a passo de criação + "Editar direto" (F-306/F-307), fundo da arte trocável e com movimento (F-308), lista mista promoção/preço normal sem aviso e barra do passo a passo no rodapé (F-309), Acervo de envios e criações por segmento, só dono/ADM (F-310), leitor de código de barras com câmera ao vivo ou câmera do aparelho (foto), pistola e bipe (F-311/F-313), lateral da edição do encarte de volta no tablet (F-314), exportar e baixar vídeo em qualquer aparelho (F-315), e passo a passo do vídeo em 4 etapas com locução automática e prévia em tamanho real (F-312). Falta (🟥 dono): a cláusula dos Termos de Uso para o Acervo. ✅ (04/12/2026) no celular o "vídeo pronto" abre numa janela de largura inteira (botão "Ver vídeo pronto" reabre).

> **P-34 (16/11/2026):** 🟢 FASE 1 NO AR (F-316: trilhas, sirene/whoosh/impacto, chamas, estrelas, câmera, explosão no preço, faixa diagonal, abertura e fechamento, vídeo entregue pronto) · fases 2 e 3 a seguir. Antes: AGUARDA O DONO — vídeo no padrão do concorrente: análise completa de como ele monta os vídeos (Konva + Mediabunny + ElevenLabs; preço que estoura, estrela, faíscas, brilho, faixa diagonal, câmera na mão, brasas, música que abaixa com a voz, whoosh e limitador) em `docs/ANALISE_DE_CONCORRENTES.md` (parte "Como o concorrente cria os vídeos"). Ordem sugerida: 1) pacote impacto no palco (itens 1–8, tudo grátis); 2) Mediabunny + AAC em WebAssembly + gravação em 2 partes; 3) MP3 para carro de som e selos de campanha nossos.

> **P-34 fase 2 (16/11/2026):** ✅ NO AR — F-317 (logos 3D de campanha caindo do céu, quebrando a parede e pegando fogo; faixa Alerta de Oferta para a direita; sem "YOUR LOGO"), F-318 (locutor no estilo impacto: "Só essa semana, preço baixo é aqui!") e **F-319: EFEITOS REAIS** — 14 filmagens gratuitas do Pixabay (explosões, bola de fogo, fogo subindo, parede e linha de fogo, brasas, fumaça, raio, vidro rachando e estilhaçando, confete) em `public/studio/efeitos/`, aplicadas com recorte do preto pela placa de vídeo (WebGL), bordas esfumadas e explosão em elipse; cada efeito é um elemento editável (cartão "Efeito": trocar pela galeria, começo, laço, velocidade, recorte/luz/luz forte, espelhar); o MP4 lê os quadros dos efeitos em sequência pelo WebCodecs (`video/decodificarEfeito.ts`). Botão "Efeitos reais" no painel de impacto (padrão ligado). Ficha das licenças: `docs/licencas/EFEITOS_PIXABAY.md`.

> **F-355 (20/11/2026): LOGOS DE PROMOÇÃO do dono na galeria.** Cada logo enviada passa por `node scripts/studio/logos-de-promocao.mjs <imagem> <id> "<Nome>"`. **REGRA DO DONO: a logo entra EXATAMENTE como ele mandou. É o mesmo arquivo, byte por byte, sem recorte e sem mudança de cor, por fora ou por dentro, em NENHUMA logo.** O script grava a logo e a miniatura em `public/studio/logos/promocao` e refaz `src/lib/studio/logosDePromocao.ts`. Elas entram primeiro em LOGOS_OFICIAIS e aparecem para todos no "Trocar logo" (vídeo, palcos e encartes). A primeira foi "Oferta do Dia!". Em 22/11/2026 entraram mais 65, num envio só, e agora são 68. **Exceção pedida pelo dono:** nas logos com dizeres de modelo ("YOUR LOGO HERE", "ALPHA BACKGROUND", xadrez) só esses dizeres saem (`scripts/studio/espaco-da-logo.mjs`, conferido pixel a pixel). As 6 com faixa ou espaço (`scripts/studio/espacos-das-logos.json`) abrem "seu nome e sua logo" no Trocar logo: o texto começa com o nome da empresa, a logo do usuário é opcional e tudo vira uma imagem só (o texto fica preso na logo). O texto segue o formato e o estilo de cada faixa; a logo do usuário aparece só no miolo branco. As logos ficam em PASTAS por segmento e por data comemorativa (`src/lib/studio/pastasDeLogos.ts` e `scripts/studio/pastas-das-logos.json`).

> **F-354 (20/11/2026): produto com VERSO ou VARIAÇÕES.** O "+foto" de cada produto na lista põe até 2 fotos a mais, também sem fundo. No vídeo elas aparecem lado a lado, levemente sobrepostas, como as 3 caixas de leite Italac da referência. Cada foto é um elemento editável ('Produto', 'Produto 2', 'Produto 3'). Com uma foto só, o produto aparece sozinho como sempre.

> **F-353 (20/11/2026): PADRÃO de criação de vídeo igual ao concorrente (pedido do dono, com 2 vídeos de referência).**
> - **Passo a passo em 4 etapas**, sem a etapa "Edição do vídeo":
>   1. Logo e fundo: logo da promoção, fundo, balão de preço, como o vídeo começa e frases do início e do fim;
>   2. Sua empresa: nome e logo;
>   3. Produtos;
>   4. Locutor e música: locução, música de fundo e som de dinheiro. Depois, "Criar meu vídeo".
> - **Fogo:** saiu do fundo (chamas, brasas, parede de fogo) e do preço (explosão), inclusive nos vídeos salvos antes. O fogo na logo fica desligado por padrão.
> - **Abertura:** começa com a logo da PROMOÇÃO (ou a do cliente, ou a logo 3D da campanha) caindo e batendo no fundo, com a mesma batida e o mesmo som de impacto para toda logo.
> - **Som de dinheiro** (caixa registradora) a cada produto, opcional.
> - **Frases do início e do fim** em letra 3D (`fraseEm3D`, Archivo Black com volume).
> - **Balões novos:** estrela OFERTA!!! com o preço num oval (referência) e 5 variações no ESTILOS_DE_BALAO. São escolhidos no passo 1 e trocados na edição ("Trocar o balão de preço").
> - **Logos dos vídeos de referência:** 52 logos separadas, sem fundo, em `Downloads/SITECODIGOSOBREMIDIA/logos-do-video-de-referencia`, para o dono analisar.
> - **F-352 (junto):**
>   - o motor só grava o MP4 depois de TODAS as fotos das cenas carregarem (cena vazia = produto sumido);
>   - o Palco desenhado mostra fundos e título no passo 1;
>   - a logo da empresa entra no "SUA LOGO AQUI".
> - **Falta (próximo):** o fundo animado da referência (amarelo, faixas zebradas e partículas) como modelo novo, e o cabeçalho com a logo da promoção e a da loja nos produtos.

> **F-351 (20/11/2026): produtos SEM FUNDO em toda arte (ordem do dono).**
> - **Causa:** 61.761 fotos do catálogo vêm pelo passa-foto com `s=1` (a Cloudflare tira o fundo). A cota grátis do mês das transformações acabou, e o passa-foto devolvia a foto ORIGINAL (`X-Passa-Foto: original`), com fundo branco, guardada 30 dias. O site só tirava o fundo ao adicionar o produto no editor; capas, palcos, prévias e vídeos desenhavam a original.
> - **Correção:**
>   - `carregarImagem` (`src/lib/studio/desenhar.ts`, por onde passa toda arte): foto que pede sem fundo e chegou com fundo tem o fundo liso tirado no aparelho, com a mesma inspeção da nuvem (`finalizarRecorte`). O resultado fica guardado no aparelho (Cache Storage `sm-produto-sem-fundo-v1`), um recorte por vez;
>   - o passa-foto guarda a original só 1 h.
> - **Amostra real:** 14 de 16 fotos aleatórias do catálogo recortadas (uma já vinha sem fundo, uma não carregou na origem), inclusive embalagens brancas.
> - **Pendente:** fotos com fundo NÃO liso (cenário) continuam com fundo até a cota voltar. Gravar recortes definitivos no R2 para todo o catálogo ocupa cerca de 9 GB dos 10 GB grátis: decisão do dono.

> **F-350 (20/11/2026): fundo PRETO no vídeo feito no iPhone, corrigido e BLINDADO.**
> - **Causa:** as brasas (filmagem de fundo preto na tela inteira, logo acima do fundo) são misturadas no modo "clarear"; o Safari do iPhone ignora a mistura ao desenhar um vídeo no canvas e a filmagem cobria o fundo de preto. Os produtos continuavam aparecendo.
> - **Correção:** em todo navegador o quadro do vídeo passa por uma tela comum (a "ponte") antes da mistura; o recorte do preto pela placa de vídeo (WebGL) só é usado se provar que o preto fica transparente.
> - **Blindagem:**
>   - `blindagemFundoDoVideo350.test.ts`: todo modelo, nos dois formatos e em todas as cenas, com fundo visível, embaixo de tudo, arquivo existente, fundo trocado chegando ao vídeo, nada opaco por cima;
>   - `scripts/ops/testar-fundo-do-video.mjs`: Chrome + Safari/WebKit, mede o preto da prévia e do vídeo criado. Com `SIMULAR_IPHONE=1` o código antigo dava 37–72% de preto e o novo dá 0–20%;
>   - `publicar-main.mjs`: envio que mexe no Studio só sai se os testes do vídeo passarem.

> **F-349 (19/11/2026): vídeo com locução pelo passo a passo corrigido e reordenado.** No celular a prévia ocupava a tela inteira (a regra geral `.grid > * { max-width: 100% }` anulava o tamanho dela) e o iPhone dava zoom ao tocar num campo. Agora:
> - etapas: 1) Logo e fundo (logo da promoção, logo 3D que abre o vídeo, fundo, formato) · 2) Sua empresa (nome e a logo DA EMPRESA, que fecha o vídeo) · 3) Produtos · 4) Edição do vídeo (só música, frases da abertura e do fechamento e efeitos) · 5) Locução;
> - no fim o vídeo é montado sozinho no padrão de impacto, e a tela de edição muda qualquer coisa (o cartão "Fundo, logo e botão" tem "Sua empresa: Trocar");
> - prévia com 170 px no celular; `maximum-scale=1` só no iOS (sem zoom ao tocar em campo, a pinça continua);
> - a prévia tenta de novo a imagem que falhou (fundo preto no iPhone com internet lenta).
> Não consegui reproduzir no Chrome do PC o "vídeo sem o fundo escolhido": o fundo trocado chegou ao vídeo nos testes. Aguarda o dono conferir no iPhone.

> **F-348 (19/11/2026): edição da voz refeita como profissional.** O dono reprovou a v1: acelerada 1,5×, palavras cortadas e frases atropeladas. Agora:
> - não acelera e não corta palavra (folga e fim real do som seguido pela energia);
> - só edita as pausas de 0,22 s ou mais: o respiro e o ruído viram silêncio e a pausa fica em 0,30/0,20/0,18 s.
> Vale no botão "Clonar voz" (`clonarVoz.ts` `editarPausas`) e em `scripts/studio/tratar-voz.mjs` (com `--ja-convertido`, limpa uma voz já convertida sem gastar).
> TESTE 3 (o Teste 1 limpo): 34,4 s → 29,4 s, transcrição 100% certa, timbre 0,73. Aguarda o dono ouvir.

> **F-347 (19/11/2026): "Clonar voz" no Editor de Áudio (owner/ADM).** O dono grava a voz no editor, toca no clipe, toca em "Clonar voz", escolhe a voz ("Sérgio Vaz", a A3 NOVA) e o sistema faz tudo:
> 1. limpa (passa-alta e estalos) no aparelho;
> 2. acha as palavras (`studio-locucao`, ação `palavras`);
> 3. tira respiros e espaços e acelera até o ritmo do locutor;
> 4. converte (ação `clonar`, ElevenLabs fala→fala com limpeza);
> 5. dá o acabamento de rádio e põe numa FAIXA NOVA embaixo, no mesmo ponto, para comparar com a gravação original.
> - Voz nova para clonar = uma linha em `VOZES_PARA_CLONAR` (`clonarVoz.ts`) e uma no servidor.
> - Até 5 min por vez; respeita a reserva de créditos.
> - Teste completo: 32/32 (servidor simulado, sem gastar). Teste real das 2 ações: 200/200.
> - Corrigido junto: o aviso do microfone (F-345) aparecia 2× no celular e faltava no computador.

> **F-346 (19/11/2026): tratamento obrigatório da voz antes de clonar/converter** (`node scripts/studio/tratar-voz.mjs <gravação> <saída.mp3> [--silabas=7.6]`): limpeza, corte de respiros e pausas pelas palavras transcritas, ritmo do locutor, conversão com limpeza e acabamento de rádio. Teste 1 do dono (34,5 s) → 17,2 s sem nenhum silêncio, timbre 0,83 (sem tratar: 0,74). Aguarda o dono escolher entre o ritmo 1,5 vez e o 1,3 vez.

> **F-345 (19/11/2026): gravar pelo microfone no Editor de Áudio.** O pedido de permissão não aparecia: no iPhone a sessão de áudio ficava em "só tocar" (F-330). Agora ela passa a "tocar e gravar" antes de pedir o microfone. Se o microfone está bloqueado, sem aparelho, em uso, num navegador sem suporte ou dentro do Instagram/WhatsApp, abre um AVISO NA TELA com o passo a passo de cada aparelho e o botão "Tentar de novo". Teste completo: 31/31.

> **F-344 (19/11/2026): 6ª voz do locutor, "Sérgio Vaz — Eletro" (a voz do dono com a pegada do locutor de impacto).** Cada frase é gerada GRITADA/empolgada numa voz expressiva (`eleven_v3` com marcações) e convertida, fala em fala, para o clone fiel do dono (`0H07ueWLEXSuNIPyW7Y0`). Fica guardada no R2 e não gasta de novo. Conta 3× nas travas de créditos. Amostra: `public/studio/locucao/dono-eletro.mp3` (a "A3 NOVA" aprovada). Teste no ar: frase de 68 letras, timbre 0,73 (A3 original: 0,76).
> - Pendente (dono): apagar os clones que não serão usados (A `uFTtUWgD3EU56FvwZdlP`, Impacto `6GZeFI45IgTyIV4lojrV`). Fidelidade maior só com o clone profissional (plano Creator, pago).

> **F-328 (18/11/2026): a Biblioteca de Áudios (Salvos e Rascunhos) fica no sistema da SOBRE MÍDIA, na conta de cada um, e abre em qualquer aparelho.**
> - Salvar limpa a tela.
> - "Nova edição" guarda a de agora como rascunho.
> - 30 min parado vira rascunho, com o botão "Voltar a editar de onde parei".

> **F-326 (18/11/2026):** a linha amarela inteira (e o triângulo ▼ no topo dela) pega o cursor; levando até a borda, o áudio vem acompanhando.

> **F-325 (18/11/2026): cortar na linha amarela e arrastar a parte.**
> - "Cortar" corta o clipe no cursor. Toque numa parte para escolher, apagar ou segurar e arrastar.
> - **Para onde a parte pode ir:**
>   - para outra faixa;
>   - para a área "Solte aqui para criar uma faixa nova";
>   - para cima de áudio: entra no meio e empurra o resto;
>   - para o fim, com a tela rolando sozinha na borda.

> **F-324 (18/11/2026): cursor e dedo no Editor de Áudio.**
> - **Linha amarela:** acompanha o som tocando, e a tela anda junto.
> - **Dedo:** deslizar rola o áudio; segurar ~0,4 s e arrastar marca o trecho (ou move/apara pela barra/borda); toque rápido põe o cursor.
> - **Triângulo ▼ na linha:** arrasta o cursor; segurando na borda, o resto do áudio vai aparecendo.

> **F-323 (18/11/2026): Editor de Áudio no celular e marca "Editado no SOBRE MÍDIA Studio".**
> - **Celular (até 767 px):** tela de app, com topo enxuto (Salvar, Pasta e Baixar) e a linha do tempo no meio.
>   - Controles fixos embaixo: Voltar, tocar e Avançar, e as abas Cortes, Adicionar, Efeitos e Faixa, com botões grandes e com nome.
>   - Os efeitos e os ajustes da faixa e do clipe abrem em folhas que sobem de baixo.
>   - Dois dedos: zoom de pinça e rolagem.
> - **Marca:** todo MP3/WAV baixado leva nas informações do arquivo "Editado no SOBRE MÍDIA Studio" (nome, data, versão e código da edição), e o editor reconhece ao abrir.
>   - Sem declarar direitos autorais e sem disfarçar o conteúdo.

> **F-322 (18/11/2026): Pasta de Áudios no Editor de Áudio.**
> - **Salvar:** com o nome do áudio e o nome das faixas; salvar por cima cria uma nova versão; também dá para salvar como novo.
> - **Pasta:** abrir para reeditar, renomear, duplicar, baixar em MP3 e apagar.
> - **Onde fica:** neste aparelho (IndexedDB).
> - **Recusado:** o mecanismo pedido para esconder a origem de áudios de terceiros e registrá-los como originais da SOBRE MÍDIA (direitos autorais) não foi feito.

> **F-321 (18/11/2026): Editor de Áudio no Studio, só owner/ADM.** Fica em `/studio/editor-de-audio`, no menu lateral.
> - **Edição:** várias faixas; cortes (tesoura, cortar trecho, dividir, apagar, manter trecho, silenciar, inserir silêncio); copiar, colar e duplicar; mover e aparar clipes.
> - **Botões:** setinhas Voltar/Avançar; enviar áudio do aparelho; gravar pelo microfone; sons e trilhas do Studio.
> - **Efeitos:** 27, com prévia.
> - **Mixagem:** volume, posição, mudo e solo por faixa; fades por clipe; medidor.
> - **Baixar:** MP3 (128/192/320) ou WAV (16/24/32 bits), do projeto inteiro ou da seleção.
> - **Salvamento:** a edição fica salva no aparelho.

> **F-320 (16/11/2026): impacto igual ao do concorrente.**
> - **Sons:** a sirene, a logo batendo e a parede de concreto foram medidos no áudio do concorrente (canal lateral L−R, sem a voz) e refeitos.
>   - Sirene e subida são sintetizadas por nós.
>   - As batidas são gravações do Pixabay + o nosso grave.
>   - Método e números: `docs/SONS_DO_CONCORRENTE.md`.
> - **Fundo Alerta de Oferta:** sem as fitas e o botão gravados; fica uma fita só em cada lugar.
> - **Logo:** o fogo atrás da logo esfuma na base, e os cacos de vidro reais entram no lugar das listras de rachadura.
> - **Abertura:** no tempo do concorrente; a logo bate em 1,6 s.
> - **Locutor:** voz de rádio e o jeito impacto na geração.
> - **Fala recém-gerada:** não some mais do MP4.
> - **Ainda falta:** um som próprio para a bola de fogo; os dois vídeos que o dono disse ter enviado não chegaram.

> **P-35 (16/11/2026):** 🟡 A FAZER — "Chamada de Impacto" no padrão dos vídeos do Instagram do concorrente (campanha sem produto ou com produtos, frases no ritmo do locutor, palavra gigante, selo 3D da campanha, cenários escuros). A estrutura e o plano estão em docs/ANALISE_DE_CONCORRENTES.md (parte "vídeos de impacto do Instagram").

> **P-32 (10/11/2026):** ✅ NO AR: F-288 a F-293 (F-293: editor de encartes com a barra de movimento e a edição de vídeo embaixo da arte, igual ao palco). Hortifrúti: 113 com foto conferida (novos 10/11: banana maçã, banana ouro, lima da pérsia, maçã argentina, pera portuguesa, maracujá doce, jaca, abóbora paulista). Sem foto boa (viram pedido para os agentes, nunca foto errada): uva niágara, caju, maxixe, banana da terra, limão cravo, alho roxo, pimenta de cheiro, pimenta dedo-de-moça, pimenta biquinho, ervilha torta — os bancos de imagens não têm essas variedades brasileiras e as lojas só têm fotos com sombra/baixa resolução. Ferramentas: `hortifruti-fotos.mjs buscar/gravar --so=`, `hortifruti-candidatos.mjs`, `hortifruti-folha.mjs`, `hortifruti-simular.mjs`, `hortifruti-intrusos.mjs` (sempre conferência humana antes de gravar). **F-295 (10/11):** o sistema procura sozinho a foto do produto descrito (Worker /procurar em 16 lojas + agentes no GitHub a cada 2 h, sem PC e sem Claude); embalado sem foto aprovada vira pedido, sem imagem de IA. Conferir a rotina "Pedidos de foto (agentes na nuvem)" no GitHub Actions depois do 1º disparo. **F-296 (10/11):** encartes e palcos donos de si (nada do mercado na edição dos outros; flash/luz/brilho na cor do encarte, girada pelo tom); modelos de antes intactos; desenhos novos como modelo 2 na GALERIA DE MODELOS de cada segmento (farmácia + 9). **F-297 (10/11):** palco de ofertas como MESA DE EDIÇÃO de vídeo (uma visualização só, lateral na altura da arte, linha do tempo de largura inteira embaixo, tudo à vista no computador, tablet e celular). O editor de encartes (/studio/editor) ainda tem a linha do tempo embaixo da arte, no formato antigo: aplicar a mesma mesa só se o dono pedir. **F-298 (11/11):** a pasta abre na ESCOLHA DE MODELO (palco e encartes; `?modelo=`), a edição não tem galeria nem cartão de dica e a lateral ficou legível no celular. **F-299 (11/11):** uma pasta por segmento (Encartes + Palco de Ofertas dentro), capas em loop e "Editar este modelo" direto na edição. **F-303 (12/11):** capas em VÍDEO leve (43 MP4, média 248 KB) + pasta Biblioteca de Loop; modelo mudou → `gravar-capas.mjs --so=<id>`. **F-302 (11/11):** sistema fluido no tablet M10 (regente das animações + modo leve automático; `?leve=1` força). **F-300/F-301 (11/11):** LOCUTOR (ElevenLabs Starter, 5 vozes, função studio-locucao, teto diário) e exportação quadro a quadro (Full HD/60 qps/4K). Pendente: análise do QR Ofertas e do concorrente de vídeo (etapa 3 do pedido de 11/11).

> **P-31 (09/11/2026, PRÓXIMO PROJETO):** SOBRE MÍDIA em **computadores e telões de LED** (indoor/outdoor, qualquer processador de vídeo, várias telas sincronizadas). Fase 1 começou: página `/led` no ar (F-281). Plano em `docs/PROJETO_TELOES_LED.md` (Fase 1: Player para PC com Modo LED; Fase 2: sincronismo e videowall; Fase 3: controladoras assíncronas).
>
> **P-30 (09/11/2026):** ✅ (a) limpeza aplicada com autorização do dono; ✅ P-24 aplicada; ✅ fila de pedidos de foto (F-284). Restam: (a') títulos de artigo no catálogo (~344 linhas com ? : !), já ignorados pela busca;  `node scripts/ops/sql.mjs @scripts/ops/limpeza-catalogo-276.sql` — tira ~140 itens que não são produto (roupas, sacolas, chaveiros, "Your browser is disabled"); a trava automática do Claude recusou apagar em massa no banco. (b) DISCO DO PC CHEIO (C: 223 GB, ~0,4 GB livres em 09/11): liberar espaço fora do projeto; a busca contínua só volta com folga (≥ 10 GB). (c) Iniciar o ciclo: `node scripts/ops/catalogo-ciclo.mjs` (roda sem parar). (d) Bebidas: 1.460 produtos em conferência dupla; gravar com `node scripts/ops/marca-varejo-lote.mjs ../marcas --fase=filtrar` e `--fase=gravar` (só grava o que a IA aprovou).

Situação: 🟥 depende do dono · 🟧 dá para fazer já · 🟨 melhoria planejada.

### Catálogo de produtos
- **P-01 🟧 Marcas lidas e ainda não preparadas:** Start Química, Copobras, Strawplast, Foxlux, Dom Cândido e menores (`../marcas-v2/lista/comparacao.json`, campo `novas`). Retomar pela seção "COMO RETOMAR" de `docs/MISSAO_CATALOGO_DE_PRODUTOS.md`:
  1. `marca-preparar-lote`;
  2. conferir em tamanho grande;
  3. montar a `fila.json`;
  4. `marca-gravar-fila`;
  5. `consolidar-marcas`.
- **P-02 🟧 Cerca de 1.311 marcas sem site lido** (lista em `../marcas/lista/consolidado.json`, fora do repositório). A ordem é Pernambuco primeiro, depois saúde e farmácia. Use `scripts/ops/marca-descobrir-sites.mjs` e depois `marca-lote.mjs`.
- **P-03 🟧 Farmácia sem foto oficial:** Sensodyne (só achamos o site estrangeiro), Dorflex, Eno, Sonrisal e Cataflam (os sites só têm arte de página). Procure a página brasileira com a embalagem; nunca use a embalagem de fora.
- **P-04 🟥 Recortes F-253 prontos esperando gravação** (`../recortes-F-253`): a gravação foi barrada pela trava da ferramenta de IA e cabe ao dono.
- **P-05 🟥 Domínio próprio para o R2** (`r2.dev` não serve para produção). Decisões sobre Google Drive como entrada, contato com a GS1 Brasil e advogado ficam com o dono.

### Studio
- **P-06 ✅ resolvida em 08/11/2026 (F-261): Studio de vídeo por agentes completo no ar.** Feito:
  - aplicadas as migrações `20261349`, `20261350` e `20261357`;
  - memória semeada com `node scripts/studio/semear-conhecimento.mjs`;
  - orquestrador publicado e rota `/studio/agentes` ligada;
  - `STUDIO_SEGREDO` gravado no cofre, no servidor e no GitHub, com autorização do dono.

  Prova: pedido → plano → cenários → montagem no GitHub Actions (1 min 51 s) → MP4 1920×1080, 15 s, H.264 High, controle de qualidade aprovado. Se mudar o DNA ou os segmentos: rodar a semente de novo e republicar o `studio-orquestrador`.
- **P-07 🟥 "Editar com ChatGPT"** só funciona com saldo na conta OpenAI. A cota grátis de imagem da Cloudflare dá cerca de 2 imagens por dia; acima disso é preciso o plano pago (Workers Paid).
- **P-08 🟨 Encartes A4** (12 modelos) usam o editor do Cartaz Digital, que não gira nem arrasta produto a produto. Falta levar para o editor do Studio (`components/studio/editor`) para cumprir a regra de edição completa.
- **P-09 🟨 Mais fundos oficiais:** o dono enviará mais artes de encarte e de palco; cada uma é ADICIONADA seguindo `docs/studio/PADRAO_DE_ENCARTES_E_PALCOS.md`. Próximos segmentos naturais: açougue, hortifruti, padaria e pet.
- **P-10 🟨 Cartaz Digital:** as seções de Temas estão vazias esperando as artes do dono. Também faltam as logos 3D de cabeçalho que ele enviaria.

### Player Android
- **P-11 🟥 Versão de teste 5.8.22** (launcher, TV em pé, desvincular aparelho) espera teste em aparelho e aprovação para `--promover`. O 5.7.10 segue como comercial.
- **P-12 🟥 ROM Sobre Mídia v1.14** (TV Box RK3228A) gerada e ainda não testada em aparelho.
- **P-13 🟥 Zonas da tela** (Player 5.7.0 com divisão de tela) prontas, mas não publicadas; esperam teste em aparelho.
- **P-14 🟧 Fluidez no totem:** a playlist de teste de fluidez (1080p × 720p) ainda não foi medida no aparelho real. Apague a playlist temporária depois.

### Segurança e conta (decisões do dono)
- **P-15 🟨 Repositório público → privado (dono decidiu: privado).** Conferido em 03/12/2026: nada quebra ao trocar.
  - TVs baixam o APK do R2 (nenhuma linha de app_releases aponta para o GitHub); o workflow do APK usa `github.token`; Studio e mídias disparam Actions com GITHUB_TOKEN; o Android não usa GitHub.
  - Actions em privado: ~754 min/mês medidos (limite grátis 2.000). `scripts/systemAudit.mjs` aceita GH_TOKEN e trata 404 como esperado.
  - Falta só o dono: GitHub → Settings → Danger Zone → Change visibility → Private.
- **P-16 🟥 Perfil GESTOR** é tratado como equipe em 28 regras de acesso. Se o "Gestor de Mídias" for cliente pagante, precisa virar perfil externo.
- **P-17 🟥 Vercel:** reduzir a retenção de publicações no painel da Vercel. Gerar chave nova do Supabase direto no cofre.

### Ideias aprovadas e ainda não feitas
- **P-18 🟨** Vídeo-tabela de preços para TV; busca de lojas por CEP e segmento no portal de ofertas; foto pela câmera para produto sem cadastro.

### SOBRE MÍDIA Autônoma (Projeto Mestre, F-262 — detalhes em `docs/autonomia/SOBRE_MIDIA_AUTONOMIA_RELATORIO_MESTRE.md`)
- **P-19 ✅ resolvida em 08/11/2026 (F-263): códigos de pareamento fechados.**
  - A tabela não tem acesso direto; o vínculo exige a regra de "alterar tela" e registra recusa e vínculo em `security_logs`.
  - O pareamento por código, que nunca completava, passou a funcionar (provado no navegador).
  - Prova repetível: `node scripts/ops/sql.mjs @scripts/ops/teste-pareamento.sql | node scripts/ops/resultado-sql.mjs` (22 OK).
- **P-20 🟨 PARCIAL (F-264): cópia da pesquisa de marcas.**
  - Os 723 arquivos de dados (2.483 marcas, lotes dos 398 sites, comparações) estão ÍNTEGROS no R2 privado `sobremidia-assets/backups/pesquisa-marcas/`.
  - 🟥 Faltam as 13.996 imagens (8,49 GB): passariam da cota grátis do R2 (já usa 5,40 GB de 10 GB), cerca de US$ 0,06/mês; depende do orçamento do dono.
  - Com o orçamento liberado: `node scripts/ops/backup-pesquisa-marcas.mjs enviar` e depois `… verificar`.
- **P-21 ✅ resolvida em 08/11/2026 (F-263):** a função antiga de assinatura (chave mestra sem login, nunca publicada) foi removida do repositório; o fluxo é `fn_assinar_contrato`.
- **P-22 ✅ no código (F-266):** a Central de Comando cria, lista e acompanha produções reais do Studio. No ar desde 08/11/2026 (P-26).
- **P-23 ✅ no código (F-267):** `montar_encarte` monta o encarte ou palco oficial com os preços escritos pela pessoa, e `animar_arte` transforma uma arte em vídeo (MP4 1920×1080 provado). No ar desde 08/11/2026. Não há renderização do encarte no servidor; a composição é no navegador.
- **P-24 🟥 PARCIAL (F-268): memória de estilo com consentimento.**
  - Código e Central prontos; ensaio 14/14.
  - Falta APLICAR a migração `supabase/migrations/20261362_preferencias_do_cliente.sql`: a trava da ferramenta exige a autorização do dono.
  - Depois, `node scripts/ops/sql.mjs @scripts/ops/teste-preferencias.sql | node scripts/ops/resultado-sql.mjs` tem de dar 14 OK.
  - ✅ Tela "Meu estilo" / "Estilo do cliente" pronta (F-271) em /studio/configuracoes: guarda só com consentimento, desliga e apaga. Enquanto a migração não estiver aplicada, mostra "A memória de estilo está sendo liberada" em vez de erro (provado no navegador).
  - A aplicação da migração foi barrada DE NOVO pela trava automática do Claude Code ("Production Deploy") em 08/11/2026, mesmo com a autorização total do dono. Para liberar: o dono roda o comando acima no próprio terminal ou libera a regra de permissão do Bash para `node scripts/ops/sql.mjs` nas configurações do Claude Code.
- **P-25 🟨 PARCIAL:**
  - provedores unificados (F-265) e ataques 7/7 (F-269) feitos;
  - injeção por imagem ou anexo não testada;
  - JARVIS: contrato completo, integração aguardando o JARVIS existir (F-270).
- **P-26 ✅ publicada em 08/11/2026, a pedido do dono:**
  - commits enviados (release e main);
  - `agente-ia` e `studio-orquestrador` publicadas;
  - site no ar com a Central de Comando, o encarte pelo link e a arte em vídeo.

  Prova no ar:
  - `CENTRAL_URL=…/functions/v1/agente-ia node scripts/ops/testar-injecao.mjs` deu 7/7 rejeitados;
  - campanhas "Segunda-feira" e "Terça-feira", que antes caíam em erro, foram planejadas;
  - `conferir-site.mjs` encontrou "Central de Comando" no ar.
- **P-27 ✅ resolvida em 08/11/2026 (pedido do dono):** as 12.194 fotos da cópia de segurança da pesquisa foram APAGADAS do R2 (7,82 GB); ficam só os 725 arquivos de dados. As fotos originais estão no PC (../marcas e ../marcas-v2). O R2 voltou a cerca de 5,4 GB, dentro dos 10 GB grátis.
- **P-28 ✅ FOTO DO PRODUTO POR LINK no ar (F-272/F-273):**
  - o passa-foto foi publicado (Worker `sobremidia-tabloide-ia`, rota `/foto`, 127 sites permitidos);
  - `catalogo-por-link.mjs converter --aplicar`: 3.180 das 3.268 cópias de marca do catálogo agora vêm por link (as 88 restantes ficam com a cópia; desfazer: `voltar`). As cópias do R2 (`catalogo/marcas`, 2,82 GB) NÃO foram apagadas: projetos antigos ainda apontam para elas;
  - marca nova entra SEMPRE por link: `marca-oficial.mjs gravar` (padrão link; `--copia` envia ao R2) e `marca-gravar-grupo.mjs` (site com várias marcas). Marca nova fora da lista: `catalogo-por-link.mjs hosts` + `publicar-worker-ia.mjs`.
- **P-29 🟨 MISSÃO CATÁLOGO — varredura rápida (F-273/F-274), em andamento:**
  - **leitor rápido de lojas oficiais:** `marca-loja.mjs` (Shopify, VTEX, WooCommerce: nome exato, peso, EAN);
  - **foto com fundo:** `marca-recortar-link.mjs` (passa-foto s=1 + inspeção `qualidadeRecorte.ts`);
  - **lote:** `marca-varredura.mjs` (loja, senão site) + `marca-preparar-varredura.mjs`; gravação por link: `marca-gravar-grupo.mjs`;
  - **robots.txt:** passou a respeitar curingas (antes `/*.atom` virava "proíbe tudo" e 49 sites foram pulados);
  - **resultado em 09/11/2026:** o catálogo de fotos oficiais chegou a 6.758 produtos de 221 marcas (6.661 por link; 1.011 com código de barras), depois de tirar 638 linhas de kits e combos. Lojas: suplementos (Max Titanium, Atlhetica, Vitafor, Nutrify, 3VS, Soldiers, Iridium, Probiótica, Bold, Integralmédica, Growth), Lavitan, Melitta, Pilão. Sites: Hinode, Lola, Cacau Show, Hypera (Buscopan, Benegrip, Engov, Epocler, Doril, Gelol, Coristina, Descon, Cepacol…), Arcor, Purina, Monange, Flora, Piracanjuba, Frescatto, Coca-Cola, Centrum, Hipoglós, Benalet e outras;
  - kits, combos, roupas e acessórios são recusados pelo nome; páginas institucionais também; a conferência é feita por amostra nas folhas;
  - **⛔ cota da Cloudflare Images acabou em 08/11/2026** (5.000 transformações diferentes por mês, no plano grátis). As transformações já feitas continuam servindo; as novas voltam à foto original. Ficam PENDENTES de recorte, para quando a cota renovar (01/12/2026) ou o dono ativar o plano pago, as fotos com fundo de Melitta (114), Jequiti, Dailus (400), Chalesco (556), Muriel (267), Ourolux (320), Embelleze, Superbom, Contém 1g, Vizzela, Mustela, Café Orfeu, Desinchá, Águas Prata, Pamplona, Frescatto, Rayovac, Ninho e outras. Para retomar: `node scripts/ops/marca-recortar-link.mjs ../marcas/<pasta>` em cada pasta com `com-fundo.json`, depois conferência e `marca-gravar-grupo.mjs`;
  - **retomado em 03/12/2026 (cota renovada):** 17 pastas recortadas (Águas Prata, Riberalves, Mustela, Jequiti, Pamplona, Caxamar, Café Orfeu, Superbom, Vizzela, Contém 1g, Desinchá, Muriel, Dailus, Melitta, Ourolux, Chalesco, Novex), conferidas por IA (`marca-conferir-ia.mjs`: 717 de 1.904 recortes locais aprovados; recusados em `recusados.txt` de cada pasta) e **1.338 produtos gravados por link**. Fotos apagadas pelo site da marca (origem 404, ficam de fora): Chalesco 192, Melitta 3. Ainda pendentes de recorte: Frescatto, Rayovac, Ninho e as demais pastas com `com-fundo.json` sem `prontos.json`;

  - **sites que bloqueiam robôs** (não contornar): Buscopan.com.br, Aspirina, Bepantol, Redoxon, Dramin, Tylenol, Listerine, Band-Aid, Cimed, Nestlé, Barilla, Grupo Petrópolis.
- **P-36 🟥 LOGOS E FUNDOS DO DONO (F-355/F-357/F-358), espera o dono:** 43 logos da fila PUBLICADAS em 23/11/2026 (111 no ar). O dono continua mandando logos: cada uma vai para a fila, passa pela receita, é commitada e espera o próximo "publique". Meta 15 por pasta: 10 de 22 completas, próxima Dia das Mães; quando todas baterem, lembrar o dono dos FUNDOS. Ponto exato: `docs/PONTO_DE_RETOMADA.md`; manual: `docs/studio/LOGOS_E_FUNDOS_DO_DONO.md`.
- **F-428 (17/12/2026):** logo Feirinha do Hortifrúti em todos os encartes e padrão do hortifrúti (commit 5d555fc4); publicação aguardando liberação do dono.
