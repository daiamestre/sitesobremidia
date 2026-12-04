# SOBRE MÍDIA (curto de propósito: carrega em toda mensagem)

- Responder sempre em português do Brasil, curto.
- **MEMÓRIA SÓ QUANDO O DONO PEDIR** ("lembre", "continue de onde parei"): aí ler `docs/PONTO_DE_RETOMADA.md`. Nunca ler memória, histórico ou documentos por conta própria ao iniciar.
- **Economia:** ler só o trecho necessário; imagem só se preciso; não mandar mensagem a outra sessão nem abrir agentes sem o dono pedir. Regras: `docs/ECONOMIA_DE_CREDITOS.md`.
- **Começar do zero e trabalhar sozinho:** toda conversa nova parte só do pedido. Achar o arquivo com grep (ou a linha do MAPA), ler o trecho, corrigir, testar só o assunto e entregar, sem pedir licença para cada passo. Perguntar só o que muda o resultado, e antes de publicar, apagar ou gastar dinheiro. Conferir antes de entregar.
- **Poucos passos:** juntar comandos num só; nada de ler documento inteiro, explorar o projeto ou abrir agentes.
- Segredos só em `~/.sobremidia-secrets/tokens.env` (nunca mostrar nem commitar). Nunca gastar ElevenLabs sem ordem. Player 5.7.10 é o comercial: APK novo só como teste.
- Publicar só por `node scripts/ops/publicar-main.mjs`; nunca criar função em `api/`.
- **Ler só se o pedido for do assunto:** onde mexer → `docs/MAPA_DO_PROJETO.md` (só a linha); arte/vídeo/áudio do Studio → `docs/studio/MANUAL_DE_CRIACAO_DO_STUDIO.md` (só a seção); logos/fundos → `docs/studio/LOGOS_E_FUNDOS_DO_DONO.md`; fotos de produto → `docs/studio/PROCURA_DE_PRODUTOS.md`; demais regras → `docs/REGRAS_COMPLETAS.md`, `docs/DECISOES_DO_DONO.md`, `docs/ESTADO_DO_SISTEMA.md`, `AGENTS.md`.
- **Ações do dono:** o que só ele faz fica em `docs/ACOES_DO_DONO.md`. Não perguntar sobre isso; mostrar a lista só quando ele perguntar "o que falta eu fazer".
- **MAPA DO SISTEMA SEMPRE ATUALIZADO:** toda mudança, melhoria, implementação ou estrutura nova é publicada na página do mapa (https://claude.ai/artifact/DF1QsY3LL47ce8WaWf7cHh): o que é, como funciona, pontos fortes, o que falta melhorar. O mapa também fica no site, só para o dono: menu lateral → Mapa Sobre Mídia (abaixo de Configurações), em /workspace/mapa; atualizar com node scripts/ops/publicar-mapa.mjs <arquivo.html>.
