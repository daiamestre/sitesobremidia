# Segundo cérebro da SOBRE MÍDIA (8.15)

A memória organizada do projeto num lugar só. Fica **em segundo plano**: nenhuma conversa lê esta pasta sozinha.
Só se abre quando o dono pede ("lembre", "continue de onde parei", "o que sabemos sobre X").

**Como usar:** abra este índice, escolha a gaveta do assunto e leia só ela. Cada gaveta é curta e aponta
para o documento completo, que só se lê no trecho necessário (grep).

| Gaveta | Arquivo | Para quê |
|---|---|---|
| 0 | [AGORA.md](AGORA.md) | foto automática de hoje: últimos commits, últimas correções F-NN, quantas ações esperam o dono |
| 1 | [1-O_SISTEMA.md](1-O_SISTEMA.md) | o que é a SOBRE MÍDIA em uma página |
| 2 | [2-ONDE_FICA_CADA_COISA.md](2-ONDE_FICA_CADA_COISA.md) | qual documento guarda o quê (mapa da memória) |
| 3 | [3-DECISOES_E_REGRAS.md](3-DECISOES_E_REGRAS.md) | o que o dono já decidiu e as regras que nunca se quebram |
| 4 | [4-COMO_RETOMAR.md](4-COMO_RETOMAR.md) | passo a passo para uma conversa nova continuar sem perder nada |
| 5 | [5-O_QUE_NAO_ENTRA.md](5-O_QUE_NAO_ENTRA.md) | o que nunca vai para a memória (segredos, dados de clientes) |
| 6 | [6-A_EMPRESA.md](6-A_EMPRESA.md) | a empresa em volta do sistema: caminho do cliente, oferta e regras dos agentes (plano em [../plano-empresa/PLANO_ESTRUTURA_EMPRESA.md](../plano-empresa/PLANO_ESTRUTURA_EMPRESA.md)) |

**Arquivo morto (só guardar, nunca ler):** `docs/plano-empresa/IMPLEMENTACOES_FEITAS.md` registra tudo o que foi construído. Só se acrescenta no fim.

**Atualizar:** `node scripts/ops/atualizar-cerebro.mjs` regrava o AGORA.md (roda em segundos, sem gastar nada).
As gavetas 1 a 5 só mudam quando muda uma decisão, uma regra ou um documento.
Decidido pelo dono em 05/12/2026: o cérebro fica **só no projeto** (docs/cerebro/), sem app de notas.
