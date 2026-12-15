/**
 * Publica Edge Function(s) no Supabase lendo o token por dentro (nunca imprime segredo).
 *   node scripts/ops/publicar-funcao.mjs <nome> [<nome> ...] [--com-jwt]
 * Padrão: --no-verify-jwt (a função confere o login sozinha). fetch-rss: usar --com-jwt.
 */
import { spawnSync } from 'node:child_process';
import { exigir, REF } from './segredos.mjs';

exigir('SUPABASE_ACCESS_TOKEN');
const args = process.argv.slice(2);
const comJwt = args.includes('--com-jwt');
const nomes = args.filter((a) => !a.startsWith('--'));
if (!nomes.length) { console.error('uso: node scripts/ops/publicar-funcao.mjs <nome> [...] [--com-jwt]'); process.exit(2); }
let falhou = 0;
for (const nome of nomes) {
  const cmd = ['supabase', 'functions', 'deploy', nome, '--project-ref', REF()];
  if (!comJwt && nome !== 'fetch-rss') cmd.push('--no-verify-jwt');
  const r = spawnSync('npx', cmd, { stdio: 'inherit', shell: process.platform === 'win32', env: process.env });
  console.log(`${nome}: ${r.status === 0 ? 'PUBLICADA' : 'FALHOU'}`);
  if (r.status !== 0) falhou++;
}
process.exit(falhou ? 1 : 0);
