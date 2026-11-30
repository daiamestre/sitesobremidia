---
name: llm-fallback
description: Nunca ficar travado no limite do Claude. Quando o plano/créditos do Claude acabarem (usage limit / 429), um roteador local (localhost:3001) faz o Claude Code continuar usando LLMs GRÁTIS (Groq, Gemini, OpenRouter, Cloudflare), trocando de provedor sozinho. Usar quando o dono pedir "liga o fallback", "acabou o crédito", "usa outra LLM" ou o Claude parar por limite.
---

# Fallback de LLM grátis (continuar quando o crédito do Claude acabar)

É a mesma ideia do vídeo do @igao.ia (FreeLLMAPI: roteador em `localhost:3001` que junta provedores grátis e troca sozinho no 429), **mas feito aqui e auditável** — sem rodar `curl | bash` de domínio estranho na máquina do dono. As chaves saem só de `~/.sobremidia-secrets/tokens.env`.

## Como funciona
- `scripts/ops/roteador-llm.mjs` sobe um servidor local que fala a **mesma API do Claude** (`POST /v1/messages`).
- O Claude Code é apontado pra ele com `ANTHROPIC_BASE_URL=http://localhost:3001`.
- O roteador repassa o pedido pro **1º provedor grátis**; se der **429/limite/erro**, cai no **próximo** sozinho (ordem em `provedores.json`).
- Traduz os dois lados (Messages ⇄ Chat Completions), inclusive **ferramentas (tool use)** e **streaming**.

## Ligar com 1 toque (o botão)
Ícone **`LLM GRATIS`** na Área de Trabalho (`Desktop\LLM GRATIS.cmd`, cópia de `claude-free.cmd`): duplo-clique → sobe o roteador, aponta o Claude e já abre o Claude grátis. Dentro, diga **"continue de onde parei"**. Fechar a janela = voltar ao normal.

## Ligar na mão (Windows PowerShell)
```powershell
. .\.claude\skills\llm-fallback\ligar.ps1   # sobe o roteador + aponta o Claude pra ele (nesta janela)
claude                                        # agora roda nos provedores grátis
```
Voltar ao Claude normal:
```powershell
. .\.claude\skills\llm-fallback\desligar.ps1
```

## Provar que está no ar
```powershell
Invoke-RestMethod http://localhost:3001/health   # lista os provedores ligados
```

## Provedores (já com chave no cofre do dono)
Ordem em `.claude/skills/llm-fallback/provedores.json` (edite modelo/ordem à vontade):
1. **groq-120b** — `openai/gpt-oss-120b` (forte e rápido) ✅ testado
2. **groq-qwen** — `qwen/qwen3.8-27b` (mesma chave; outro modelo forte se o 1º cair)
3. **groq-20b** — `openai/gpt-oss-20b` (mesma chave; leve e rápido)
4. **cloudflare** — `@cf/meta/llama-3.3-70b-instruct-fp8-fast` ✅ testado
5. **gemini** — `gemini-flash-latest` (Google; às vezes 503 ocupado → cai pro próximo)
6. **openrouter-nemotron** — `nvidia/nemotron-3-ultra-550b-a55b:free` (gigante, grátis; pool compartilhado)
7. **openrouter-gemma** — `google/gemma-4-31b-it:free` (último recurso; costuma dar 429)

> **Mais tokens grátis (rumo aos ~9 milhões do vídeo):** o bolo cresce com mais CONTAS, não com mais modelos da mesma chave. Crie conta grátis em Mistral, Cerebras, SambaNova ou GitHub Models, cole a chave no cofre (`~/.sobremidia-secrets/tokens.env`) e me avise — eu ligo o provedor na hora.

> Nomes de modelo grátis mudam toda hora (o antigo `llama-3.3-70b` do groq e o `gemini-2.0-flash` saíram). Se um der 404, rodar `node scripts/ops/roteador-llm.mjs` e ver no log qual caiu; conferir o id vivo em `/openai/v1/models` do provedor e trocar aqui.

Para somar mais (os 87 provedores do vídeo): é só acrescentar um objeto no `provedores.json` com `base` (endpoint OpenAI-compatível), `chave` (nome da variável no cofre) e `modelo`.

## Limites honestos (ler antes de confiar cego)
- É uma **rede de segurança pra não travar**, não é o Opus. Modelos grátis são bem mais fracos em tarefa agêntica longa (muitas ferramentas, código complexo). Bom pra continuar tarefas leves/médias.
- **Imagem** é ignorada no fallback (modelos grátis costumam não aceitar).
- O streaming é sintetizado (resposta aparece depois que o modelo termina) — confiável, mas sem sair letra a letra.
- Chaves **nunca** vão pra tela/commit; só de `~/.sobremidia-secrets/tokens.env`.

## Segurança — por que NÃO usei o `curl | bash` do vídeo
`curl -fsSL https://freellmapi.co/install.sh | bash` roda um script de terceiro direto na máquina, sem ler. Risco de código malicioso/roubo de chave. Aqui o roteador é um arquivo só, no repo, que dá pra ler inteiro. Se um dia quiser o projeto oficial, primeiro **baixar e ler** o `install.sh`, conferir o repo `tashfeenahmed/freellmapi` no GitHub, e só então decidir.
