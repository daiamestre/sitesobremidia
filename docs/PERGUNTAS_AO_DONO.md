# Perguntas ao dono e plano de trabalho sozinho (03/12/2026)

Página para responder (salva sozinha): https://claude.ai/artifact/DXxXw1o92CXp7c2uMKXNCR
Acompanhamento: https://claude.ai/artifact/DF1QsY3LL47ce8WaWf7cHh

**Regra:** pergunta sem resposta segue a opção recomendada (marcada na página). As respostas ficam em `respostas/dono` no banco da página; o Claude lê antes de cada frente.

## 1. Onde está o backlog

- 29 de 36 itens prontos. Cartão/NFS-e Inter fica manual e fora da meta.
- Faltam:
  - 2.14 Programática
  - 7.2 Zonas v2
  - 7.4 Relatório do portal
  - 7.6 IA (sem uso desde 08/11)
  - 7.7 APK testado numa TV
  - 7.8 Marketplace
  - 7.9 Operação: 1 de 19 telas no ar, 0 campanhas, 9 contratos suspensos

## 2. Bugs conhecidos (faço sem perguntar)

1. `contratoDocumento.service` ~2772 lê campos de `pontos` que não existem.
2. `financeiro.service` 512/515 chama a RPC `fn_gerar_numero_recebivel_atomo`, que não existe.
3. `financeiro.service` 134: o insert vai sem `public_identifier`.
4. `producao.service` 121–122 usa colunas que não existem.
5. `ExpansaoPage` 191: `statusDocumento` nunca é devolvido.
6. `prospeccao.service` 280/284: falta o `userId`.
7. RLS ligada sem nenhuma policy em 4 tabelas: `user_roles`, `players`, `financeiro_lancamentos`, `conciliacoes`. Vou simular antes de aplicar (skill migracao-segura).
8. Testes antigos: 12 falhas no vitest e uns 58 erros de tipo em `src/tests`.

## 3. Perguntas (44) e a opção que vale se não houver resposta

| Área | Pergunta | Padrão |
|---|---|---|
| Como trabalho | g1 prioridade | bugs e segurança primeiro, depois relatório, IA, zonas |
| | g2 publicar sem perguntar | sim, dentro do limite diário |
| | g3 o que é 100% | no ar e testado, sem depender de você |
| | g4 “agora não” sai da meta | sim |
| Relatório do portal | r1 métricas, r2 formato, r3 e-mail, r4 quem vê | exibições/tempo/telas; tela + PDF; e-mail mensal; anunciante e equipe |
| IA | i1 onde, i2 quem usa, i3 gasto | Studio e textos; equipe interna; só grátis |
| Player | z1 zonas v2, z2 quem testa, z3 aparelho, z4 ROM v1.14, z5 totem | código pronto e testado em APK de teste; você testa na TV |
| Operação | o1 1 de 19 telas, o2 9 suspensos, o3 telas vazias | lista para você agir; suspensão automática continua; tela vazia mostra conteúdo automático |
| Assinatura | a1 OTP / ICP / os dois | OTP |
| Segurança | s1 repo privado, s2 reescrever histórico, s3 GESTOR externo, s4 migração P-24 | você decide (tem ação sua) |
| Marketplace / Programática | m1–m3, p1 | adiado até ter telas no ar |
| Custos | c1 domínio R2, c2 custo R2, c3 limpeza Vercel | manter; limpar deploys velhos |
| Studio | t1–t10 | seguir manual do Studio; nada de ElevenLabs sem ordem |
| Widgets | w1 | os que já existem, polidos |
| Outras TVs / LED | l1 Samsung/LG, l2 LED | depois do Android estável |

O texto completo de cada pergunta e as opções estão na página.

## 4. O que faço sozinho, nesta ordem

1. Corrigir os bugs 1 a 6 e as 4 tabelas sem policy.
2. Arrumar os testes antigos (vitest e tipos).
3. 7.4 Relatório do portal, com os padrões acima.
4. 7.6 IA, só nos lugares grátis.
5. 7.2 Zonas v2, só código e APK de teste (o comercial continua 5.7.10).
6. Recortes do Studio (P-29).
7. Publicar por `scripts/ops/publicar-main.mjs` e conferir no ar.
8. Mostrar só o que ficou com você.

## 5. Só você pode fazer

- Clicar em **Cadastrar webhook Inter** no Financeiro.
- Trocar a senha antiga da conta de teste.
- Tornar o repositório privado, se escolher isso (s1).
- Apagar os clones do ElevenLabs, se escolher isso (t6).
- Testar o APK de teste numa TV (7.7).
- Ligar as telas e cuidar dos contratos suspensos (7.9).
