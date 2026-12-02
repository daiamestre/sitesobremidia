/**
 * Linter: função SECURITY DEFINER sem search_path fixo (risco de sequestro por objeto com o mesmo nome em outro schema).
 *
 *   node scripts/ops/linter-search-path.mjs                    → banco VIVO (só leitura). Exit 1 se achar alguma.
 *   node scripts/ops/linter-search-path.mjs --gerar            → também imprime a migração de correção (só
 *                                                                ALTER FUNCTION ... SET search_path) para salvar em
 *                                                                supabase/migrations/<timestamp>_search_path.sql e simular.
 *   node scripts/ops/linter-search-path.mjs --arquivos [desde] → migrações do repositório a partir de <desde>
 *                                                                (padrão 20261367; sem banco, serve no CI).
 *
 * Base: em 02/12/2026 o banco vivo tinha 0 funções SECURITY DEFINER sem search_path (as antigas foram corrigidas fora
 * dos arquivos), por isso o modo --arquivos só confere as migrações novas.
 * Também acusa search_path com "$user". Token: ~/.sobremidia-secrets/tokens.env ou ambiente. Nunca imprime o token.
 */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const RE_FUNCAO = /create\s+(?:or\s+replace\s+)?function\s+([\w."]+)\s*\(([\s\S]*?)\)\s*returns([\s\S]*?)\bas\s+(\$\w*\$|')/gi;

function lintArquivos(desde) {
  const dir = 'supabase/migrations';
  const achados = [];
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.sql') && x >= desde).sort()) {
    const s = fs.readFileSync(path.join(dir, f), 'utf8');
    for (const m of s.matchAll(RE_FUNCAO)) {
      if (/security\s+definer/i.test(m[3]) && !/set\s+search_path/i.test(m[3])) achados.push(`${f}: ${m[1]}`);
    }
  }
  if (achados.length) console.log(`SECURITY DEFINER sem SET search_path (migrações >= ${desde}):\n${achados.join('\n')}`);
  else console.log(`OK: nenhuma função SECURITY DEFINER sem search_path nas migrações >= ${desde}.`);
  return achados.length;
}

async function lintBanco() {
  const { sql } = await import('./sql.mjs');
  const { carregarSegredos } = await import('./segredos.mjs');
  try { carregarSegredos(); } catch { /* CI: usa o ambiente */ }
  const linhas = await sql(`
    select p.oid::regprocedure::text as funcao,
           (select c from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%' limit 1) as sp
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where p.prosecdef and n.nspname not in ('pg_catalog', 'information_schema')
       and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')
     order by 1`);
  const semSp = linhas.filter((l) => !l.sp);
  const comUser = linhas.filter((l) => l.sp && l.sp.includes('$user'));
  console.log(`SECURITY DEFINER no banco (fora de extensões): ${linhas.length}`);
  console.log(`  sem search_path: ${semSp.length}`);
  for (const l of semSp) console.log(`    ${l.funcao}`);
  console.log(`  search_path com "$user": ${comUser.length}`);
  for (const l of comUser) console.log(`    ${l.funcao}  (${l.sp})`);
  const corrigir = [...semSp, ...comUser];
  if (args.includes('--gerar') && corrigir.length) {
    console.log('\n-- ===== migração sugerida (só ALTER FUNCTION; não muda corpo nem permissão) =====');
    console.log('-- ROLLBACK: ALTER FUNCTION <f> RESET search_path;');
    for (const l of corrigir) console.log(`ALTER FUNCTION ${l.funcao} SET search_path TO 'public', 'pg_temp';`);
  }
  return corrigir.length;
}

const i = args.indexOf('--arquivos');
const problemas = i >= 0 ? lintArquivos(/^\d+$/.test(args[i + 1] ?? '') ? args[i + 1] : '20261367') : await lintBanco();
// exitCode (não process.exit): process.exit com fetch aberto derruba o libuv no Windows.
process.exitCode = problemas ? 1 : 0;
