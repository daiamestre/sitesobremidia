/**
 * SOBRE MÍDIA — ROTEADOR DE LLM (fallback grátis para o Claude Code).
 *
 * Para que serve: quando o plano/limite do Claude estourar ("usage limit"/429), o Claude Code
 * continua funcionando trocando sozinho para provedores de LLM GRÁTIS (Groq, Gemini, OpenRouter,
 * Cloudflare). Este roteador roda LOCAL (http://localhost:3001), fala a MESMA API do Claude
 * (/v1/messages) e repassa para o próximo provedor disponível. Se um der 429/erro, cai no seguinte.
 *
 * Igual à ideia do vídeo (FreeLLMAPI), mas FEITO AQUI e AUDITÁVEL — sem rodar "curl | bash" de
 * domínio estranho. As chaves saem só de ~/.sobremidia-secrets/tokens.env (nunca vão pra tela/commit).
 *
 * Uso:
 *   node scripts/ops/roteador-llm.mjs            # sobe em localhost:3001
 *   node scripts/ops/roteador-llm.mjs --porta 3001
 *   node scripts/ops/roteador-llm.mjs --config caminho/provedores.json
 *
 * Ligar no Claude Code (a skill .claude/skills/llm-fallback faz isso):
 *   ANTHROPIC_BASE_URL=http://localhost:3001  ANTHROPIC_AUTH_TOKEN=local  claude
 *
 * NÃO precisa de nenhuma dependência (usa http + fetch nativos do Node 24).
 */
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import url from 'node:url';

const RAIZ = path.resolve(url.fileURLToPath(import.meta.url), '../../..');
const COFRE = path.join(os.homedir(), '.sobremidia-secrets', 'tokens.env');

// ---- lê as chaves do cofre (só nomes conhecidos; nunca imprime valores) ----
function lerCofre() {
  const env = { ...process.env };
  try {
    const txt = fs.readFileSync(COFRE, 'utf8');
    for (const linha of txt.split(/\r?\n/)) {
      const m = linha.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  } catch { /* sem cofre: usa só process.env */ }
  return env;
}

function trocarVars(str, env) {
  return String(str).replace(/\$\{([A-Z0-9_]+)\}/g, (_, k) => env[k] || '');
}

// ---- config de provedores (ordem = prioridade) ----
function lerConfig(caminho, env) {
  const cfg = JSON.parse(fs.readFileSync(caminho, 'utf8'));
  cfg.provedores = (cfg.provedores || [])
    .map((p) => ({ ...p, base: trocarVars(p.base, env), _chave: env[p.chave] }))
    .filter((p) => {
      if (!p._chave) { console.warn(`[roteador] pulando "${p.nome}": falta a chave ${p.chave} no cofre`); return false; }
      return true;
    });
  return cfg;
}

// ---- tradução: Messages (Anthropic) -> Chat Completions (OpenAI) ----
function sistemaTexto(sys) {
  if (!sys) return '';
  if (typeof sys === 'string') return sys;
  return sys.map((b) => (typeof b === 'string' ? b : b.text || '')).join('\n');
}

function anthropicParaOpenAI(body, prov) {
  const msgs = [];
  const sys = sistemaTexto(body.system);
  if (sys) msgs.push({ role: 'system', content: sys });

  for (const m of body.messages || []) {
    const conteudo = m.content;
    if (typeof conteudo === 'string') { msgs.push({ role: m.role, content: conteudo }); continue; }

    const textos = [];
    const toolCalls = [];
    for (const bloco of conteudo || []) {
      if (bloco.type === 'text') textos.push(bloco.text);
      else if (bloco.type === 'tool_use') toolCalls.push({ id: bloco.id, type: 'function', function: { name: bloco.name, arguments: JSON.stringify(bloco.input || {}) } });
      else if (bloco.type === 'tool_result') {
        const txt = Array.isArray(bloco.content)
          ? bloco.content.map((c) => (typeof c === 'string' ? c : c.text || JSON.stringify(c))).join('\n')
          : (typeof bloco.content === 'string' ? bloco.content : JSON.stringify(bloco.content));
        msgs.push({ role: 'tool', tool_call_id: bloco.tool_use_id, content: txt });
      }
      // imagens: provedores grátis geralmente não aceitam — ignoradas com aviso textual
      else if (bloco.type === 'image') textos.push('[imagem omitida no fallback grátis]');
    }
    if (m.role === 'assistant' && toolCalls.length) {
      msgs.push({ role: 'assistant', content: textos.join('\n') || null, tool_calls: toolCalls });
    } else if (textos.length) {
      msgs.push({ role: m.role, content: textos.join('\n') });
    }
  }

  const payload = { model: prov.modelo, messages: msgs, max_tokens: body.max_tokens || 2048 };
  if (typeof body.temperature === 'number') payload.temperature = body.temperature;
  if (body.tools?.length) {
    payload.tools = body.tools.map((t) => ({ type: 'function', function: { name: t.name, description: t.description || '', parameters: t.input_schema || { type: 'object', properties: {} } } }));
    if (body.tool_choice?.type === 'tool') payload.tool_choice = { type: 'function', function: { name: body.tool_choice.name } };
    else if (body.tool_choice?.type === 'any') payload.tool_choice = 'required';
    else if (body.tool_choice?.type === 'auto') payload.tool_choice = 'auto';
  }
  return payload;
}

// ---- tradução: resposta OpenAI -> resposta Anthropic ----
function openaiParaAnthropic(resp, prov) {
  const msg = resp.choices?.[0]?.message || {};
  const fim = resp.choices?.[0]?.finish_reason;
  const content = [];
  if (msg.content) content.push({ type: 'text', text: msg.content });
  for (const tc of msg.tool_calls || []) {
    let input = {};
    try { input = JSON.parse(tc.function.arguments || '{}'); } catch { input = { _raw: tc.function.arguments }; }
    content.push({ type: 'tool_use', id: tc.id || `toolu_${Math.random().toString(36).slice(2)}`, name: tc.function.name, input });
  }
  if (!content.length) content.push({ type: 'text', text: '' });
  const stop = fim === 'tool_calls' ? 'tool_use' : fim === 'length' ? 'max_tokens' : 'end_turn';
  return {
    id: resp.id || `msg_${Math.random().toString(36).slice(2)}`,
    type: 'message', role: 'assistant',
    model: `fallback/${prov.nome}/${prov.modelo}`,
    content, stop_reason: stop, stop_sequence: null,
    usage: { input_tokens: resp.usage?.prompt_tokens || 0, output_tokens: resp.usage?.completion_tokens || 0 }
  };
}

// ---- monta o fluxo SSE do Anthropic a partir da resposta pronta ----
function* eventosSSE(anthropic) {
  const env = (tipo, dado) => `event: ${tipo}\ndata: ${JSON.stringify(dado)}\n\n`;
  yield env('message_start', { type: 'message_start', message: { ...anthropic, content: [], stop_reason: null, usage: { input_tokens: anthropic.usage.input_tokens, output_tokens: 0 } } });
  for (let i = 0; i < anthropic.content.length; i++) {
    const bloco = anthropic.content[i];
    if (bloco.type === 'text') {
      yield env('content_block_start', { type: 'content_block_start', index: i, content_block: { type: 'text', text: '' } });
      yield env('content_block_delta', { type: 'content_block_delta', index: i, delta: { type: 'text_delta', text: bloco.text } });
    } else {
      yield env('content_block_start', { type: 'content_block_start', index: i, content_block: { type: 'tool_use', id: bloco.id, name: bloco.name, input: {} } });
      yield env('content_block_delta', { type: 'content_block_delta', index: i, delta: { type: 'input_json_delta', partial_json: JSON.stringify(bloco.input) } });
    }
    yield env('content_block_stop', { type: 'content_block_stop', index: i });
  }
  yield env('message_delta', { type: 'message_delta', delta: { stop_reason: anthropic.stop_reason, stop_sequence: null }, usage: { output_tokens: anthropic.usage.output_tokens } });
  yield env('message_stop', { type: 'message_stop' });
}

// ---- chama um provedor (OpenAI-compatível) ----
async function chamarProvedor(prov, payload) {
  const r = await fetch(`${prov.base.replace(/\/$/, '')}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${prov._chave}`, 'HTTP-Referer': 'https://sobremidia', 'X-Title': 'SobreMidia' },
    body: JSON.stringify(payload)
  });
  const texto = await r.text();
  if (!r.ok) { const e = new Error(`${prov.nome} HTTP ${r.status}`); e.status = r.status; e.corpo = texto.slice(0, 300); throw e; }
  return JSON.parse(texto);
}

function corpo(req) {
  return new Promise((ok) => { let d = ''; req.on('data', (c) => (d += c)); req.on('end', () => ok(d)); });
}

export function criarServidor({ config, log = console.log } = {}) {
  return http.createServer(async (req, res) => {
    const u = new URL(req.url, 'http://x');
    if (u.pathname === '/health' || u.pathname === '/') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ ok: true, provedores: config.provedores.map((p) => p.nome) }));
    }
    if (!u.pathname.endsWith('/v1/messages') && u.pathname !== '/v1/messages') {
      res.writeHead(404); return res.end('nao encontrado');
    }
    let body;
    try { body = JSON.parse(await corpo(req)); } catch { res.writeHead(400); return res.end('json invalido'); }
    const stream = !!body.stream;

    const erros = [];
    for (const prov of config.provedores) {
      try {
        const payload = anthropicParaOpenAI(body, prov);
        const resp = await chamarProvedor(prov, payload);
        const anthropic = openaiParaAnthropic(resp, prov);
        log(`[roteador] ok via ${prov.nome} (${prov.modelo})${erros.length ? ` — depois de ${erros.length} queda(s)` : ''}`);
        if (stream) {
          res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
          for (const ev of eventosSSE(anthropic)) res.write(ev);
          return res.end();
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify(anthropic));
      } catch (e) {
        erros.push(`${prov.nome}:${e.status || e.message}`);
        const limite = e.status === 429 || e.status === 402 || e.status >= 500;
        log(`[roteador] ${prov.nome} falhou (${e.status || e.message})${limite ? ' — trocando de provedor' : ''}`);
        // em erro de limite/servidor: tenta o próximo. Em erro "duro" (400/401) também tenta o próximo.
        continue;
      }
    }
    res.writeHead(502, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ type: 'error', error: { type: 'all_providers_failed', message: `todos os provedores falharam: ${erros.join(' | ')}` } }));
  });
}

// ---- CLI ----
if (import.meta.url === url.pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const pega = (f, d) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : d; };
  const env = lerCofre();
  const configPath = pega('--config', path.join(RAIZ, '.claude', 'skills', 'llm-fallback', 'provedores.json'));
  const config = lerConfig(configPath, env);
  const porta = +pega('--porta', config.porta || 3001);
  if (!config.provedores.length) { console.error('[roteador] nenhum provedor com chave no cofre — nada a servir.'); process.exit(1); }
  criarServidor({ config }).listen(porta, () => {
    console.log(`[roteador] no ar em http://localhost:${porta} — provedores: ${config.provedores.map((p) => p.nome).join(' > ')}`);
    console.log('[roteador] ligar no Claude:  $env:ANTHROPIC_BASE_URL="http://localhost:' + porta + '"; $env:ANTHROPIC_AUTH_TOKEN="local"; claude');
  });
}
