#!/usr/bin/env node
// Barra qualquer chave/senha antes de ir para o GitHub (ou para o mapa/site).
// Nunca imprime o valor achado: só arquivo, linha e o tipo.
//   node scripts/ops/barrar-segredos.mjs --staged          (gancho pre-commit)
//   node scripts/ops/barrar-segredos.mjs --push            (gancho pre-push; lê refs no stdin)
//   node scripts/ops/barrar-segredos.mjs --range A..B      (CI)
//   node scripts/ops/barrar-segredos.mjs --file x.html     (antes de publicar mapa/página)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// Arquivos que nunca entram no repositório, tenham o conteúdo que tiverem.
const ARQUIVO_PROIBIDO = [
  /(^|\/)\.env(\.[^/]+)?$/i,
  /(^|\/)tokens\.env$/i,
  /\.(pem|key|p12|pfx|keystore|jks)$/i,
  /(^|\/)keystore\.properties$/i,
  /(^|\/)(credentials|service[-_]?account)[^/]*\.json$/i,
  /(^|\/)id_(rsa|ed25519|ecdsa)[^/]*$/i,
  /(^|\/)sb_keys\.json$/i,
];
const ARQUIVO_LIBERADO = [/(^|\/)\.env\.example$/i];

const PADROES = [
  ['chave privada', /-----BEGIN (?:RSA |EC |DSA |OPENSSH |ENCRYPTED )?PRIVATE KEY-----/],
  ['token Supabase (sbp_)', /\bsbp_[a-f0-9]{40}\b/],
  ['chave secreta Supabase (sb_secret_)', /\bsb_secret_[A-Za-z0-9_-]{20,}/],
  ['chave OpenAI/Anthropic (sk-)', /\bsk-(?:ant-|proj-)?[A-Za-z0-9_-]{20,}/],
  ['chave ElevenLabs (sk_)', /\bsk_[a-f0-9]{40,}\b/],
  ['token GitHub', /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{50,})/],
  ['chave AWS', /\bAKIA[0-9A-Z]{16}\b/],
  ['chave Google', /\bAIza[0-9A-Za-z_-]{35}\b/],
  ['token Slack', /\bxox[baprs]-[A-Za-z0-9-]{10,}/],
  ['chave Groq', /\bgsk_[A-Za-z0-9]{40,}/],
  ['chave OpenRouter', /\bsk-or-v1-[a-f0-9]{40,}/],
  ['chave Resend', /\bre_[A-Za-z0-9]{8,}_[A-Za-z0-9]{16,}/],
];

const JWT = /eyJ[A-Za-z0-9_-]{8,}\.(eyJ[A-Za-z0-9_-]{8,})\.[A-Za-z0-9_-]{8,}/g;
// Senha/segredo escrito direto no código: NOME_SECRETO = 'valor'
const ATRIBUICAO = /\b([A-Za-z0-9_]*(?:PASSWORD|PASSWD|SENHA|SECRET|SEGREDO|TOKEN|API_?KEY|PRIVATE_?KEY|ACCESS_?KEY)[A-Za-z0-9_]*)\b["']?\s*[:=]\s*["'`]([^"'`\s]{8,})["'`]/gi;
const PARECE_EXEMPLO = /^(?:[x*.]+|<.*>)$|^(your|seu|sua|example|exemplo|changeme|placeholder|dummy|fake|teste?|test|redacted|process\.env|import\.meta|\$\{)/i;

function entropia(s) {
  const n = {};
  for (const c of s) n[c] = (n[c] || 0) + 1;
  return Object.values(n).reduce((h, k) => h - (k / s.length) * Math.log2(k / s.length), 0);
}

// Valores reais do cofre (~/.sobremidia-secrets/tokens.env). Só comparação local; nunca sai daqui.
const NAO_SECRETO = /(_URL|_ENDPOINT|_EMAIL|^EMAIL_FROM|_PROJECT_REF|_PROJECT_ID|_TEAM_ID|_ACCOUNT_ID|^MODAL_PROFILE)$/;
export function lerCofre(arquivo = path.join(os.homedir(), '.sobremidia-secrets', 'tokens.env')) {
  try {
    return fs.readFileSync(arquivo, 'utf8').split(/\r?\n/)
      .map((l) => l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/))
      .filter(Boolean)
      .map(([, nome, v]) => [nome, v.replace(/^["']|["']$/g, '')])
      .filter(([nome, v]) => v.length >= 10 && !NAO_SECRETO.test(nome));
  } catch { return []; }
}

/** Procura segredos em linhas de texto. Devolve [{linha, tipo}] — nunca o valor. */
export function acharSegredos(texto, cofre = []) {
  const achados = [];
  texto.split(/\r?\n/).forEach((l, i) => {
    const linha = i + 1;
    for (const [tipo, re] of PADROES) if (re.test(l)) achados.push({ linha, tipo });
    for (const m of l.matchAll(JWT)) {
      let papel = '';
      try { papel = JSON.parse(Buffer.from(m[1], 'base64url').toString()).role || ''; } catch { /* não é JWT de verdade */ }
      if (papel !== 'anon') achados.push({ linha, tipo: `JWT${papel ? ` (${papel})` : ''}` });
    }
    for (const m of l.matchAll(ATRIBUICAO)) {
      const v = m[2];
      if (PARECE_EXEMPLO.test(v) || v.includes("/") || !/\d/.test(v) || !/[A-Za-z]/.test(v) || v.length < 12 || entropia(v) < 3.3) continue;
      achados.push({ linha, tipo: `valor secreto escrito em ${m[1]}` });
    }
    for (const [nome, v] of cofre) if (l.includes(v)) achados.push({ linha, tipo: `valor real de ${nome} (cofre)` });
  });
  return achados;
}

export function arquivoProibido(nome) {
  const n = nome.replace(/\\/g, '/');
  return !ARQUIVO_LIBERADO.some((r) => r.test(n)) && ARQUIVO_PROIBIDO.some((r) => r.test(n));
}

/** Lê um diff unificado (-U0) e devolve {arquivo: [{linha, texto}]} só das linhas adicionadas. */
export function linhasAdicionadas(diff) {
  const out = {};
  let arq = null; let n = 0;
  for (const l of diff.split('\n')) {
    if (l.startsWith('+++ ')) { arq = l === '+++ /dev/null' ? null : l.slice(4).replace(/^b\//, ''); continue; }
    const h = l.match(/^@@ -\d+(?:,\d+)? \+(\d+)/);
    if (h) { n = Number(h[1]); continue; }
    if (arq && l.startsWith('+') && !l.startsWith('+++')) { (out[arq] ||= []).push({ linha: n, texto: l.slice(1) }); n++; }
  }
  return out;
}

/** Junta tudo: nomes de arquivo + conteúdo adicionado. */
export function examinar(arquivos, diff, cofre) {
  const problemas = [];
  for (const a of arquivos) if (arquivoProibido(a)) problemas.push(`${a}: arquivo de chave/senha não pode ir para o GitHub`);
  for (const [a, linhas] of Object.entries(linhasAdicionadas(diff))) {
    for (const { linha, texto } of linhas) {
      for (const f of acharSegredos(texto, cofre)) problemas.push(`${a}:${linha}: ${f.tipo}`);
    }
  }
  return problemas;
}

const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 512 * 1024 * 1024 });
const ZERO = /^0+$/;

function main() {
  const [modo, arg] = process.argv.slice(2);
  const cofre = lerCofre();
  let problemas = [];
  if (modo === '--file') {
    problemas = acharSegredos(fs.readFileSync(arg, 'utf8'), cofre).map((f) => `${arg}:${f.linha}: ${f.tipo}`);
  } else if (modo === '--staged') {
    const nomes = git('diff', '--cached', '--name-only', '--diff-filter=ACMR').split('\n').filter(Boolean);
    problemas = examinar(nomes, git('diff', '--cached', '-U0', '--no-color', '--no-ext-diff', '--diff-filter=ACMR'), cofre);
  } else if (modo === '--range' || modo === '--push') {
    const intervalos = [];
    if (modo === '--range') intervalos.push([arg]);
    else {
      for (const l of fs.readFileSync(0, 'utf8').split('\n').filter(Boolean)) {
        const [, local, , remoto] = l.split(' ');
        if (!local || ZERO.test(local)) continue; // apagando ramo
        intervalos.push(ZERO.test(remoto) ? [local, '--not', '--remotes'] : [`${remoto}..${local}`]);
      }
    }
    for (const iv of intervalos) {
      const commits = git('rev-list', ...iv).split('\n').filter(Boolean);
      for (const c of commits) {
        const nomes = git('diff-tree', '--no-commit-id', '--name-only', '-r', '--root', '--diff-filter=ACMR', c).split('\n').filter(Boolean);
        const diff = git('show', '--format=', '-U0', '--no-color', '--no-ext-diff', '--diff-filter=ACMR', '-m', '--first-parent', c);
        problemas.push(...examinar(nomes, diff, cofre).map((p) => `${c.slice(0, 8)} ${p}`));
      }
    }
  } else {
    console.error('uso: barrar-segredos.mjs --staged | --push | --range A..B | --file arquivo');
    process.exit(2);
  }
  if (problemas.length) {
    console.error('\n⛔ BARRADO: achei chave/senha. Nada foi enviado. (o valor não é mostrado)');
    for (const p of [...new Set(problemas)]) console.error('   - ' + p);
    console.error('\nTire o segredo do arquivo e leia do cofre (~/.sobremidia-secrets/tokens.env ou process.env).\n');
    process.exit(1);
  }
  console.log('✓ sem chaves/senhas');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
