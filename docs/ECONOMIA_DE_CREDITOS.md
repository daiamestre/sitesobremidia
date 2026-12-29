# Economia de créditos (ordem do dono, 26/11/2026)

## Causa MEDIDA nos registros do Claude
- Conversas gigantes: "Acesso ao projeto de mídia" com 943 mil tokens e "BASE DE CÓDIGO" com 734 mil. O resumo automático só
  entrava em 97% de 1 milhão. Cada passo (cada ferramenta usada) relê a conversa inteira: 350 milhões de tokens lidos em 72 h.
- Voltar a uma conversa depois de ~1 h parada regrava a conversa inteira: 684 mil e 937 mil tokens em 26/11, num pedido só.
- A memória inicial era ≈1% (5 mil tokens). Encurtar só o "onde paramos" não resolvia.

## Trava (em `.claude/settings.json`)
- `autoCompactWindow: 300000`: a conversa é resumida em ≈300 mil tokens, não em 970 mil. Era 150 mil até 29/12/2026; sobrava pouco espaço após cada resumo e as sessões paravam com "Autocompact is thrashing". Não voltar para 150 mil.
- `autoMemoryEnabled: false` e sem gancho no início: memória só quando o dono pedir.

## Regras para a IA
1. Conversa nova a cada assunto; não voltar a conversa longa depois de pausa.
2. Uma conversa por vez; nenhuma mensagem a outra sessão nem agente sem o dono pedir.
3. Poucos passos: juntar comandos; ler trechos; imagem pequena e só se preciso.
4. Testes do assunto; bateria completa uma vez, antes de publicar.
5. Não consultar tarefa em segundo plano; respostas curtas.
6. Memória privada (só se o dono pedir): `~/.claude/projects/…sobremidiadesigner-main/memory/MEMORY.md`.
