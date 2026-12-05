<!-- Regras completas (antes ficavam no CLAUDE.md e carregavam em toda mensagem). Ler só o trecho do assunto, quando precisar. -->

# SOBRE MÍDIA — atalhos (curto de propósito: carrega em toda mensagem)

- Responder e explicar **sempre em português do Brasil**, inclusive nos avisos de progresso.
- **TRAVA DE CRÉDITOS (ordem do dono, 26/11):** seguir `docs/ECONOMIA_DE_CREDITOS.md`. UMA conversa por vez, sem mandar mensagem para outra sessão sem o dono pedir; conversa nova a cada tarefa grande; imagem só quando precisa (pequena); ler só trechos.
- **Continuar de onde parou:** SÓ quando o dono pedir ("lembre", "continue de onde parei"): ler `docs/PONTO_DE_RETOMADA.md`. Nunca no início automático (dono, 26/11/2026).
- **Onde paramos / o que falta:** `node scripts/ops/onde-paramos.mjs` e `docs/ESTADO_DO_SISTEMA.md`; regras já decididas: `docs/DECISOES_DO_DONO.md`. Ao terminar, atualizar os dois e o FINDINGS_LEDGER (skill `retomar-trabalho`).
- Governança: `AGENTS.md`. Sempre corrigir, commitar e publicar (Vercel + Supabase; OTA quando for Player).
- **Vercel é plano GRÁTIS (limite de 10 GB de funções):** enviar sempre com `node scripts/ops/publicar-main.mjs` (trava de teto diário), juntar várias correções num envio só, nunca criar função nova em `api/`.
- **Onde mexer em cada pedido:** `docs/MAPA_DO_PROJETO.md`. Leia a linha do assunto, não o projeto inteiro.
- Comandos prontos (SQL, deploy, conferir site, comparar telas, sessão de teste, publicar Player): `scripts/ops/README.md`. **Chaves/API: cofre `~/.sobremidia-secrets/tokens.env`** (os scripts leem sozinhos; nunca mostrar nem commitar valores). Resumo de acesso: `docs/PONTO_DE_RETOMADA.md` seção 5.
- **NENHUMA CHAVE VAI PARA O GITHUB NEM APARECE EM LUGAR NENHUM (ordem do dono, 05/12).** Quatro travas, todas por `scripts/ops/barrar-segredos.mjs`, que nunca mostra o valor achado:
  1. ganchos `.githooks/pre-commit` e `pre-push`, ligados com `git config core.hooksPath .githooks` (refazer em clone novo);
  2. etapa "🔐 Nenhuma chave no código" do CI, a cada push e PR;
  3. `publicar-mapa.mjs`, que confere o mapa antes de enviar;
  4. gancho do Claude (`.claude/settings.json` → `scripts/ops/guarda-cofre.mjs`), que impede exibir o cofre na conversa.
  
  Nunca usar `--no-verify`. Chave nova vai só no cofre e é lida por `process.env`/`segredos.mjs`. Se a trava acusar engano, o certo é ajustar o detector com teste (`src/tests/unit/barrarSegredos.test.ts`), nunca pular a trava.
- Receitas (skills): `deploy-producao`, `release-player`, `migracao-segura`, `conteudo-automatico`, `conferir-painel`, `encartes-e-palcos`, `retomar-trabalho`.
- **Player 5.7.10 = versão comercial (canal estável).** APK novo sai SEMPRE como teste (`publicar-player.mjs`), nunca vai sozinho aos aparelhos; só o dono aprova a promoção (`--promover`). Painel/servidor nunca quebram o 5.7.10: `node scripts/ops/contrato-player.mjs`. Funcionamento formal: `docs/OPERACAO_DO_SISTEMA.md`.
- **CRIAR/EDITAR/MOSTRAR arte, vídeo ou áudio do Studio: ler ANTES `docs/studio/MANUAL_DE_CRIACAO_DO_STUDIO.md`** (regras de ouro). **Produto NUNCA com fundo** (nem prévia, capa ou miniatura, F-359) e **nunca maquete feita à mão**: só o desenhista real (`prepararDocumento` + `desenharDocumento`).
- **REGRA do dono (obrigatória em todo encarte, atual ou novo):** todo balão de preço e todo botão com texto e valor organizados e CENTRALIZADOS. Balão só por `ESTILOS_DE_BALAO` (`src/lib/studio/palco.ts`); rodar `src/tests/unit/regraBaloesCentralizados.test.ts`.
- **REGRA do dono (toda tela de edição de encarte ou modelo, atual ou nova):** ferramentas completas por padrão, sem o dono precisar pedir: tocar em qualquer elemento (produto, nome, balão, botão, logo, faixa) e poder mover, aumentar, girar, trocar, mudar texto, fonte, cor e movimento (o movimento escolhido repete 2 vezes), trocar logo pela pasta Logos e trocar produto (lista, galeria ou IA). Base: `components/studio/editor` (Palco + Paineis); elemento novo é um objeto só. Teste: `src/tests/unit/studioEdicaoCompleta249.test.ts`.
- **REGRA do dono (toda voz gravada, F-346/F-347):** tratar ANTES de clonar/converter (limpar, sem respiro, sem espaço, ritmo do locutor). No Editor de Áudio: botão "Clonar voz" (`src/lib/studio/audio/clonarVoz.ts`); fora dele: `scripts/studio/tratar-voz.mjs`.
- **Logos e fundos que o dono manda (F-355/F-357):** regras, fila e meta em `docs/studio/LOGOS_E_FUNDOS_DO_DONO.md`. Logo entra IGUAL à original; **mesma frase/mesma logo em outra COR NÃO é repetida: entra separada por cor, nunca descartar**; só dizeres de modelo saem; faixas viram texto editável; publicar só no "adicione as logos"; conferir lado a lado (`scripts/studio/conferir-logo.mjs`).
- **Foto de produto:** site OFICIAL da marca → sites PARCEIROS (lojas que vendem a marca) → pedido de foto; nunca foto aleatória nem IA em embalado. Manual: `docs/studio/PROCURA_DE_PRODUTOS.md`.
- Player Android: `docs/PLAYER_REFERENCIA.md`. Histórico de correções: `docs/engineering/FINDINGS_LEDGER.md` (buscar com grep, não ler inteiro).
- **REGRA do dono (04/12/2026):** cliente real é só o **Hotel Maxsuel** (contrato ativo, 3 telas exclusivas); as outras 16 telas são teste. **Nunca** comparar com concorrentes por telas, clientes ou contratos; comparar só em estrutura, funções, funcionalidades, ecossistema, segurança e plano anti-hacker. **Toda falha de segurança vista: anotar (FINDINGS_LEDGER), planejar, corrigir e mostrar na página.** Detalhe em `docs/DECISOES_DO_DONO.md` seção 8.

## MAPA DO SISTEMA SEMPRE ATUALIZADO (04/12/2026)

Ordem do dono: tudo o que for mexido no sistema — correções, melhorias, novas implementações e novas estruturas — é publicado na página do mapa do sistema (https://claude.ai/artifact/DF1QsY3LL47ce8WaWf7cHh) na mesma entrega. Cada estrutura no mapa explica: o que é, como funciona, pontos fortes, pontos críticos a melhorar e o que já foi feito. A entrega fecha com "de N objetivos, X feitos, faltam Y". O agente de segurança (tarefas agendadas diária 03:00 e domingo 04:00) também atualiza a seção de segurança do mapa. O mapa também fica no site, só para o dono: menu lateral → Mapa Sobre Mídia (abaixo de Configurações), em /workspace/mapa; atualizar com node scripts/ops/publicar-mapa.mjs <arquivo.html>.
