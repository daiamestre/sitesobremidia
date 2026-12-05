/**
 * F-401 (8.11) — Backup diário PRÓPRIO do banco de produção para o R2 (o Supabase do plano atual não guarda backup).
 *
 *   node scripts/ops/backup-banco.mjs              → faz o backup de hoje e confere (restauração de teste)
 *   node scripts/ops/backup-banco.mjs --conferir   → só confere o backup mais recente
 *
 * Como funciona:
 *  - Lê cada tabela (public, auth.users/identities/mfa_factors, storage.buckets/objects) pela rota do sql.mjs,
 *    em páginas de 2.000 linhas pela posição física (ctid), e grava uma linha JSON por registro.
 *  - Guarda também o esquema vivo: funções, políticas RLS, gatilhos, índices, restrições e colunas.
 *  - Cada arquivo é compactado (gzip) e CRIPTOGRAFADO (AES-256-GCM) antes de subir: o bucket do R2 tem leitura
 *    pública, então sem a chave ninguém lê. A chave fica só no cofre (BACKUP_BANCO_CHAVE; criada sozinha na 1ª vez).
 *    Sem a chave não há como restaurar: guarde uma cópia dela fora deste computador.
 *  - Mantém os últimos 14 dias em backups/banco/AAAA-MM-DD/ e apaga os mais antigos.
 *  - Conferência: baixa tudo de volta, decifra, confere o sha256 e a contagem de linhas de cada tabela e
 *    RESTAURA a tabela screens dentro de uma transação desfeita (prova que os dados voltam para o banco).
 * Nunca escreve nada no banco: só SELECT, e o teste de restauração termina em RAISE EXCEPTION (desfeito).
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { carregarSegredos } from './segredos.mjs';
import { sql as sqlBruto } from './sql.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const COFRE = path.join(os.homedir(), '.sobremidia-secrets/tokens.env');
const BUCKET = 'sobremidia-assets';
const PREFIXO = 'backups/banco/';
const DIAS = 14;
const PAGINA = 2000;
const EXTRAS = ['auth.users', 'auth.identities', 'auth.mfa_factors', 'storage.buckets', 'storage.objects'];

carregarSegredos();
for (const k of ['CF_R2_ACCESS_KEY_ID', 'CF_R2_SECRET_ACCESS_KEY', 'CF_R2_S3_ENDPOINT', 'SUPABASE_ACCESS_TOKEN']) {
  if (!process.env[k]) { console.error(`Falta ${k} no cofre — backup BLOQUEADO.`); process.exit(2); }
}
if (!process.env.BACKUP_BANCO_CHAVE) {
  // 1ª vez: cria a chave e grava só no cofre (nunca na tela nem no repositório).
  const chave = crypto.randomBytes(32).toString('base64');
  fs.appendFileSync(COFRE, `\nBACKUP_BANCO_CHAVE=${chave}\n`);
  process.env.BACKUP_BANCO_CHAVE = chave;
  console.log('Chave nova do backup criada no cofre (BACKUP_BANCO_CHAVE).');
}
const CHAVE = Buffer.from(process.env.BACKUP_BANCO_CHAVE, 'base64');
if (CHAVE.length !== 32) { console.error('BACKUP_BANCO_CHAVE inválida (precisa de 32 bytes em base64).'); process.exit(2); }

const require = createRequire(path.join(RAIZ, 'package.json'));
const { S3Client, PutObjectCommand, GetObjectCommand, ListObjectsV2Command, DeleteObjectsCommand } = require('@aws-sdk/client-s3');
const s3 = new S3Client({ region: 'auto', endpoint: process.env.CF_R2_S3_ENDPOINT, maxAttempts: 5,
  requestChecksumCalculation: 'WHEN_REQUIRED', responseChecksumValidation: 'WHEN_REQUIRED',
  credentials: { accessKeyId: process.env.CF_R2_ACCESS_KEY_ID, secretAccessKey: process.env.CF_R2_SECRET_ACCESS_KEY } });

const espera = (ms) => new Promise((r) => setTimeout(r, ms));
async function sql(texto) {
  for (let i = 0; ; i++) {
    try { return await sqlBruto(texto); } catch (e) {
      if (i >= 5 || !/429|rate|too many|throttl|timeout|ECONNRESET|fetch failed|50[234]|gateway|upstream/i.test(String(e.message))) throw e;
      await espera(2000 * (i + 1));
    }
  }
}
const cifrar = (buf) => {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', CHAVE, iv);
  const corpo = Buffer.concat([c.update(buf), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), corpo]);
};
const decifrar = (buf) => {
  const d = crypto.createDecipheriv('aes-256-gcm', CHAVE, buf.subarray(0, 12));
  d.setAuthTag(buf.subarray(12, 28));
  return Buffer.concat([d.update(buf.subarray(28)), d.final()]);
};
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const nomeArq = (t) => t.replace(/[^a-z0-9_.]/gi, '_');

async function enviar(chave, corpo, tipo = 'application/octet-stream') {
  await s3.send(new PutObjectCommand({ Bucket: BUCKET, Key: chave, Body: corpo, ContentType: tipo,
    ContentMD5: crypto.createHash('md5').update(corpo).digest('base64') }));
}
async function baixar(chave) {
  const r = await s3.send(new GetObjectCommand({ Bucket: BUCKET, Key: chave }));
  return Buffer.from(await r.Body.transformToByteArray());
}
async function listar(prefixo) {
  const chaves = []; let token;
  do {
    const r = await s3.send(new ListObjectsV2Command({ Bucket: BUCKET, Prefix: prefixo, ContinuationToken: token }));
    for (const o of r.Contents ?? []) chaves.push(o.Key);
    token = r.IsTruncated ? r.NextContinuationToken : undefined;
  } while (token);
  return chaves;
}

async function tabelas() {
  const extras = EXTRAS.map((t) => `'${t}'`).join(',');
  const r = await sql(`select n.nspname||'.'||c.relname t from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where c.relkind in ('r','p') and (n.nspname='public' or n.nspname||'.'||c.relname in (${extras})) order by 1`);
  return r.map((x) => x.t);
}

async function esquema() {
  const q = {
    funcoes: `select p.oid::regprocedure::text nome, pg_get_functiondef(p.oid) def from pg_proc p join pg_namespace n on n.oid=p.pronamespace
              where n.nspname='public' and p.prokind in ('f','p') order by 1`,
    politicas: `select schemaname, tablename, policyname, permissive, roles::text, cmd, qual, with_check from pg_policies where schemaname in ('public','storage') order by 1,2,3`,
    gatilhos: `select c.relname tabela, t.tgname nome, pg_get_triggerdef(t.oid) def from pg_trigger t join pg_class c on c.oid=t.tgrelid
               join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and not t.tgisinternal order by 1,2`,
    indices: `select tablename, indexname, indexdef from pg_indexes where schemaname='public' order by 1,2`,
    restricoes: `select conrelid::regclass::text tabela, conname nome, pg_get_constraintdef(oid) def from pg_constraint
                 where connamespace='public'::regnamespace order by 1,2`,
    colunas: `select table_name, column_name, data_type, udt_name, is_nullable, column_default, ordinal_position
              from information_schema.columns where table_schema='public' order by 1,7`,
    rls: `select relname tabela, relrowsecurity ligado, relforcerowsecurity forcado from pg_class where relnamespace='public'::regnamespace and relkind='r' order by 1`,
  };
  const out = {};
  for (const [k, v] of Object.entries(q)) out[k] = await sql(v);
  return out;
}

async function lerTabela(t) {
  const [s, n] = t.split('.');
  const nome = `"${s}"."${n}"`;
  const linhas = []; let pos = '(0,0)';
  for (;;) {
    const r = await sql(`select ctid::text c, to_jsonb(x) r from ${nome} x where ctid > '${pos}'::tid order by ctid limit ${PAGINA}`);
    for (const l of r) linhas.push(JSON.stringify(l.r));
    if (r.length < PAGINA) break;
    pos = r[r.length - 1].c;
  }
  return linhas;
}

async function fazerBackup(dia) {
  const base = `${PREFIXO}${dia}/`;
  const lista = await tabelas();
  const manifesto = { versao: 1, criado_em: new Date().toISOString(), projeto: 'producao', cifra: 'aes-256-gcm(iv12|tag16|dados) sobre gzip', tabelas: {} };
  let total = 0; let bytes = 0;
  for (const t of lista) {
    const linhas = await lerTabela(t);
    const bruto = Buffer.from(linhas.join('\n'), 'utf8');
    const cifrado = cifrar(zlib.gzipSync(bruto, { level: 9 }));
    await enviar(`${base}dados/${nomeArq(t)}.jsonl.gz.enc`, cifrado);
    manifesto.tabelas[t] = { linhas: linhas.length, sha256: sha(bruto), bytes_cifrados: cifrado.length };
    total += linhas.length; bytes += cifrado.length;
  }
  const esq = Buffer.from(JSON.stringify(await esquema()), 'utf8');
  const esqCif = cifrar(zlib.gzipSync(esq, { level: 9 }));
  await enviar(`${base}esquema.json.gz.enc`, esqCif);
  manifesto.esquema = { sha256: sha(esq), bytes_cifrados: esqCif.length };
  manifesto.resumo = { tabelas: lista.length, linhas: total, bytes_cifrados: bytes + esqCif.length };
  // O manifesto vai por último: backup sem manifesto = incompleto (a conferência acusa).
  await enviar(`${base}manifesto.json`, Buffer.from(JSON.stringify(manifesto, null, 1)), 'application/json');
  return manifesto;
}

async function conferir(dia) {
  const base = `${PREFIXO}${dia}/`;
  const man = JSON.parse((await baixar(`${base}manifesto.json`)).toString('utf8'));
  const falhas = [];
  let screens = null;
  for (const [t, info] of Object.entries(man.tabelas)) {
    const bruto = zlib.gunzipSync(decifrar(await baixar(`${base}dados/${nomeArq(t)}.jsonl.gz.enc`)));
    const n = bruto.length ? bruto.toString('utf8').split('\n').length : 0;
    if (sha(bruto) !== info.sha256 || n !== info.linhas) falhas.push(`${t}: esperado ${info.linhas}, voltou ${n}`);
    if (t === 'public.screens') screens = bruto.toString('utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  }
  const esq = zlib.gunzipSync(decifrar(await baixar(`${base}esquema.json.gz.enc`)));
  if (sha(esq) !== man.esquema.sha256) falhas.push('esquema: sha256 diferente');

  // Restauração de verdade, desfeita no fim: copia a estrutura de screens, insere as linhas do backup e conta.
  let restauracao = 'pulada (sem screens)';
  if (screens) {
    const json = JSON.stringify(screens).replace(/'/g, "''");
    try {
      await sql(`do $$ declare v int; begin
        create temp table restaura_screens (like public.screens) on commit drop;
        insert into restaura_screens select * from jsonb_populate_recordset(null::public.screens, '${json}'::jsonb);
        select count(*) into v from restaura_screens r join public.screens s using (id);
        raise exception 'RESTAURADO % de % (ids batem: %)', (select count(*) from restaura_screens), ${screens.length}, v;
      end $$`);
    } catch (e) {
      const m = String(e.message).match(/RESTAURADO (\d+) de (\d+) \(ids batem: (\d+)\)/);
      restauracao = m ? `screens: ${m[1]} de ${m[2]} linhas voltaram ao banco (transação desfeita)` : `ERRO: ${String(e.message).slice(0, 200)}`;
      if (!m || m[1] !== m[2]) falhas.push(`restauração de screens: ${restauracao}`);
    }
  }
  return { dia, tabelas: Object.keys(man.tabelas).length, linhas: man.resumo.linhas, falhas, restauracao };
}

async function limparAntigos() {
  const chaves = await listar(PREFIXO);
  const dias = [...new Set(chaves.map((k) => k.slice(PREFIXO.length, PREFIXO.length + 10)))].filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
  const velhos = dias.slice(0, Math.max(0, dias.length - DIAS));
  for (const d of velhos) {
    const alvo = chaves.filter((k) => k.startsWith(`${PREFIXO}${d}/`));
    for (let i = 0; i < alvo.length; i += 1000) {
      await s3.send(new DeleteObjectsCommand({ Bucket: BUCKET, Delete: { Objects: alvo.slice(i, i + 1000).map((Key) => ({ Key })) } }));
    }
  }
  return velhos;
}

async function ultimoDia() {
  const chaves = (await listar(PREFIXO)).filter((k) => k.endsWith('/manifesto.json'));
  return chaves.map((k) => k.slice(PREFIXO.length, PREFIXO.length + 10)).sort().pop();
}

const inicio = Date.now();
const LOG = path.join(RAIZ, 'docs/engineering/evidence/F-401_backup_banco/ultimo.json');
try {
  let feito = null;
  if (!process.argv.includes('--conferir')) {
    const dia = new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 10); // dia de Brasília
    feito = await fazerBackup(dia);
    console.log(`Backup ${dia}: ${feito.resumo.tabelas} tabelas, ${feito.resumo.linhas} linhas, ${(feito.resumo.bytes_cifrados / 1048576).toFixed(1)} MB cifrados.`);
  }
  const dia = await ultimoDia();
  if (!dia) throw new Error('nenhum backup no R2');
  const c = await conferir(dia);
  const apagados = feito ? await limparAntigos() : [];
  const res = { ok: c.falhas.length === 0, conferido: c, apagados, segundos: Math.round((Date.now() - inicio) / 1000), em: new Date().toISOString() };
  fs.mkdirSync(path.dirname(LOG), { recursive: true });
  fs.writeFileSync(LOG, JSON.stringify(res, null, 1));
  console.log(res.ok ? `CONFERIDO ${dia}: ${c.tabelas} tabelas, ${c.linhas} linhas íntegras; ${c.restauracao}.` : `FALHAS: ${c.falhas.join(' | ')}`);
  process.exit(res.ok ? 0 : 1);
} catch (e) {
  console.error(`BACKUP FALHOU: ${String(e.message).slice(0, 300)}`);
  process.exit(1);
}
