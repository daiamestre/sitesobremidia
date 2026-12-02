/**
 * Job de isolamento (CI ou local). Roda os testes de vazamento entre perfis no banco e FALHA (exit 1) se algum perfil
 * enxergar o que não deve. Nada é gravado: cada teste termina em RAISE EXCEPTION 'RESULTADO ...' e a transação é desfeita.
 *
 *   node scripts/ops/job-isolamento.mjs
 *   node scripts/ops/job-isolamento.mjs --simular supabase/migrations/2026xxxx_a.sql [outra.sql ...]
 *       → aplica as migrações DENTRO da mesma transação do teste (que é desfeita) para provar o efeito antes de publicar.
 *
 * Token: SUPABASE_ACCESS_TOKEN do ambiente (CI: secret do GitHub) ou de ~/.sobremidia-secrets/tokens.env (local).
 * Nunca imprime o token.
 *
 * Testes:
 *   scripts/ops/teste-isolamento.sql            → toda contagem "x/y" tem de ter x = 0.
 *   scripts/ops/teste-isolamento-campanhas.sql  → "VAZAMENTOS=0 QUEBRAS=0".
 */
import fs from 'node:fs';
import { carregarSegredos, REF } from './segredos.mjs';

const TESTES = ['scripts/ops/teste-isolamento.sql', 'scripts/ops/teste-isolamento-campanhas.sql'];

function token() {
  // Arquivo local vence variável velha do Windows (mesma regra de segredos.mjs); no CI não há arquivo e vale o ambiente.
  try { carregarSegredos(); } catch { /* CI sem arquivo local */ }
  if (!process.env.SUPABASE_ACCESS_TOKEN) { console.error('falta SUPABASE_ACCESS_TOKEN (ambiente ou tokens.env)'); process.exit(2); }
  return process.env.SUPABASE_ACCESS_TOKEN;
}

async function rodar(texto) {
  const r = await fetch(`https://api.supabase.com/v1/projects/${REF()}/database/query`, {
    method: 'POST', headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: texto }),
  });
  return r.text();
}

function avaliar(arquivo, corpo) {
  let msg = corpo;
  try { msg = JSON.parse(corpo).message ?? corpo; } catch { /* texto puro */ }
  const i = msg.indexOf('RESULTADO');
  if (i < 0) return { ok: false, texto: `sem RESULTADO (erro antes do teste):\n${msg}` };
  const texto = msg.slice(i).replace(/\nCONTEXT:[\s\S]*$/, '').trim();
  let ok = true;
  if (arquivo.endsWith('teste-isolamento.sql')) {
    for (const m of texto.matchAll(/=(\d+)\/\d+/g)) if (Number(m[1]) > 0) ok = false;
  } else {
    const m = /VAZAMENTOS=(\d+)(?: QUEBRAS=(\d+))?/.exec(texto);
    ok = !!m && Number(m[1]) === 0 && Number(m[2] ?? 0) === 0;
  }
  return { ok, texto };
}

const args = process.argv.slice(2);
const simular = args[0] === '--simular' ? args.slice(1) : [];
const prefixo = simular.map((f) => {
  const s = fs.readFileSync(f, 'utf8');
  if (/^\s*(BEGIN|COMMIT|ROLLBACK)\s*;/im.test(s)) { console.error(`${f}: tem BEGIN/COMMIT próprio — não dá para simular junto`); process.exit(2); }
  return `-- simulado: ${f}\n${s}\n;\n`;
}).join('');
if (simular.length) console.log(`Simulando (desfeito no fim): ${simular.join(', ')}`);

let falhou = false;
for (const t of TESTES) {
  const { ok, texto } = avaliar(t, await rodar(prefixo + fs.readFileSync(t, 'utf8')));
  console.log(`\n== ${t}: ${ok ? 'OK (0 vazamentos)' : 'FALHOU'}\n${texto}`);
  if (!ok) falhou = true;
}
console.log(falhou ? '\nISOLAMENTO QUEBRADO' : '\nISOLAMENTO ÍNTEGRO');
process.exitCode = falhou ? 1 : 0; // exitCode: process.exit com fetch aberto derruba o libuv no Windows
