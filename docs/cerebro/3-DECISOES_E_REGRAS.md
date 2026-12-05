# 3. Decisões e regras que nunca se quebram

Resumo. A palavra final é `docs/DECISOES_DO_DONO.md` e `docs/REGRAS_COMPLETAS.md`.

**Forma de trabalhar**
- Português do Brasil, curto. Trabalhar sozinho até terminar tudo que não depende do dono; o que depende dele vai para `docs/ACOES_DO_DONO.md`.
- Perguntar só antes de publicar em rede social, apagar dados ou gastar dinheiro.
- Toda mudança vai para o mapa do sistema (página + site).

**Publicação**
- Publicar só por `node scripts/ops/publicar-main.mjs`. Nunca criar função em `api/`.
- Nunca `--no-verify`, `git add -A`, `reset --hard`, `clean -fd`. Commitar só os arquivos da tarefa.

**Player e banco**
- Player 5.7.10 é o comercial; APK novo só como teste.
- Estruturas protegidas (playlist do Player, RLS, RBAC, pareamento): só com a receita `migracao-segura` e prova antes e depois.

**Contas e dados**
- Testar só com a conta de teste `e2e-owner@`. Nunca contas pessoais, nunca digitar senha.
- Não mexer na empresa do Hotel Maxsuel nem ativar o contrato CTR-2026-10013 sem ordem.
- Não mandar cobrança ou e-mail real sem ordem. Nunca gastar ElevenLabs sem ordem.
- 2FA é só opção em Configurações, não é meta (05/12/2026).
