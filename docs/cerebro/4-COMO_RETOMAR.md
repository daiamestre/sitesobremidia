# 4. Como uma conversa nova retoma

1. Só quando o dono pedir ("continue", "lembre", "onde paramos"). Sem pedido, parte só do pedido do dia.
2. Ler `AGORA.md` (foto de hoje) e `docs/PONTO_DE_RETOMADA.md` seções 1 a 4.
3. Se for uma pendência numerada: grep "P-NN" em `docs/ESTADO_DO_SISTEMA.md`.
4. Achar o arquivo pela linha do `docs/MAPA_DO_PROJETO.md`, ler só o trecho, corrigir, testar só o assunto.
5. Ao terminar: commit dos arquivos da tarefa, `node scripts/ops/publicar-main.mjs`, mapa atualizado
   (`node scripts/ops/publicar-mapa.mjs <arquivo.html>` + a página), e `node scripts/ops/atualizar-cerebro.mjs`.

Receita completa: `.claude/skills/retomar-trabalho/`.
