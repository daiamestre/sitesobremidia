---
name: agente-seguranca
description: Agente de segurança do SOBRE MÍDIA — verificação completa de falhas, brechas e tentativas de invasão (banco, contas, 2FA, funções abertas, site, pacotes, segredos, Player/OTA), relatório com nível e correção, e conserto seguro em ramo separado. Usar quando o dono pedir "verifique a segurança", "tem hacker tentando entrar?", "rode o agente de segurança", ou na tarefa agendada.
---

# Agente de segurança — SOBRE MÍDIA

## 0. Agente nativo (roda sozinho, sem o Claude) — F-394

- Dentro do SOBRE MÍDIA: pg_cron chama `fn_agente_seguranca_verificar` (banco) e a edge function `agente-seguranca` (site + alerta por e-mail/WhatsApp).
- Semanal no dia/hora da página **/workspace/seguranca** (só o dono) + vigia a cada 6 h (avisa só falha grave nova). Botão "Verificar agora".
- Histórico: tabela `seguranca_verificacoes` (180 dias). Agenda: `seguranca_agente_config`.
- O script local abaixo continua para o que o banco não vê: npm audit, segredos no git, OTA, APK e contrato do Player.

## 1. Rodar (só lê, não muda nada)

- Diário: `node scripts/ops/agente-seguranca.mjs`
- Semanal: `node scripts/ops/agente-seguranca.mjs completo` (inclui o contrato do Player 5.7.10)

Saída:
- `docs/engineering/evidence/seguranca/ultimo.json` (resumo + achados; `novo` = apareceu desde a última);
- `docs/engineering/evidence/seguranca/AAAA-MM-DD.md` (relatório);
- `docs/engineering/evidence/seguranca/base.json` (quantas contas de dono existem; se cair, é CRÍTICO).

O que confere: pacotes (npm audit), chaves no git, RLS, políticas abertas, SECURITY DEFINER sem caminho, pastas públicas, 2FA de dono/admin, contas de dono + trava `prevent_owner_deletion`, dono/admin novo em 24h, rajadas de login/troca de senha/cadastro por IP (auth.audit_log_entries), acessos negados (security_logs), funções sem login, cabeçalhos do site (HSTS, CSP...), arquivos sensíveis abertos no site, trava do certificado OTA e chave do APK fora do git.

## 2. Ler e investigar (a parte inteligente)

1. Abrir `ultimo.json`. Começar por `critico`, depois `alto`, só os `novo` primeiro.
2. Para cada um, achar a causa com o mínimo de leitura (grep, 1 consulta `node scripts/ops/sql.mjs "..."`).
3. Ataque suspeito (rajada por IP, dono/admin novo, dono sumiu): **parar tudo e avisar o dono** com o que viu. Não bloquear contas por conta própria.

## 3. Corrigir só o que é seguro

Sempre num ramo separado, sem tocar no trabalho aberto do dono:
```
git worktree add ../sm-seguranca-AAAA-MM-DD -b seguranca/auto-AAAA-MM-DD main
```
Pode: `npm audit fix` (sem `--force`) + testes + build; tirar segredo de arquivo; cabeçalho no `vercel.json` (só no ramo); corrigir texto/regra de código com teste.

**Nunca, mesmo na tarefa automática:** publicar (`publicar-main.mjs`), aplicar migração, `git push`, mexer em RLS/RBAC/RPCs do Player/pareamento/device token, apagar ou rebaixar conta de dono, desligar `prevent_owner_deletion`, gastar dinheiro (ElevenLabs etc.), mostrar segredo ou senha. Migração fica escrita em `supabase/migrations/` e vai para a lista de OK do dono.

## 4. Anotar e mostrar no mapa

- Cada falha nova vira uma linha `F-NNN` em `docs/engineering/FINDINGS_LEDGER.md` (próxima livre; a última conhecida era F-394).
- Atualizar a página do mapa (seção do Agente de segurança: data, placar, críticos/altos) — regra do projeto: toda mudança aparece no mapa.
- Fechar com: "De N verificações, X OK. Corrigido no ramo: ... Aguarda seu OK: ...".
