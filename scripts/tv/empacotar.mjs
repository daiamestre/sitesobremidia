#!/usr/bin/env node
/**
 * Empacota o player leve das TVs (public/tv/) como app instalável:
 *   - Samsung Tizen: .wgt (zip) — ainda precisa ser assinado no Tizen Studio para instalar.
 *   - LG webOS: .ipk (ar + control.tar.gz + data.tar.gz), igual ao ares-package.
 * Sem dependências: zip, tar e ar escritos aqui com o zlib do Node.
 * O config.js (endereço + chave PÚBLICA) sai do .env; a saída fica em tv-apps/saida/ (fora do git).
 *
 * Uso: node scripts/tv/empacotar.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SAIDA = path.join(RAIZ, 'tv-apps', 'saida');
const ler = (p) => fs.readFileSync(path.join(RAIZ, p));

// ---------- dados ----------
function lerEnv() {
  const env = { ...process.env };
  for (const nome of ['.env', '.env.production', '.env.local']) {
    const p = path.join(RAIZ, nome);
    if (!fs.existsSync(p)) continue;
    for (const linha of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
      const m = linha.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
  return env;
}

const env = lerEnv();
const url = env.VITE_SUPABASE_URL || '';
const key = env.VITE_SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_ANON_KEY || '';
if (!/^https:\/\//.test(url) || !key) {
  console.error('Faltam VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY no .env');
  process.exit(1);
}
// trava: só chave pública (anon) pode ir para a TV
try {
  const papel = JSON.parse(Buffer.from(key.split('.')[1], 'base64').toString('utf8')).role;
  if (papel && papel !== 'anon') { console.error('A chave do .env não é pública (role=' + papel + '). Abortado.'); process.exit(1); }
} catch { /* chave no formato novo sb_publishable_ */ }
if (/^sb_secret_/.test(key)) { console.error('Chave secreta no lugar da pública. Abortado.'); process.exit(1); }

const playerJs = ler('public/tv/player.js');
const versaoPlayer = (playerJs.toString('utf8').match(/VERSAO\s*=\s*'tv-([0-9.]+)'/) || [])[1];
if (!versaoPlayer) { console.error('VERSAO não encontrada em public/tv/player.js'); process.exit(1); }
const configJs = Buffer.from('window.SM_TV_CONFIG=' + JSON.stringify({ url, key }) + ';\n');
const indexHtml = ler('public/tv/index.html').toString('utf8');
const icone = ler('public/pwa-192x192.png');
const comVersao = (b) => Buffer.from(b.toString('utf8').split('{{VERSAO}}').join(versaoPlayer));

// ---------- crc32 / zip ----------
const TAB = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
function crc32(buf) { let c = 0xffffffff; for (const b of buf) c = TAB[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }

function zip(arquivos) {
  const partes = []; const central = []; let pos = 0;
  const dosHora = 0, dosData = ((2026 - 1980) << 9) | (1 << 5) | 1; // data fixa: pacote reprodutível
  for (const [nome, dados] of arquivos) {
    const nomeB = Buffer.from(nome, 'utf8');
    const comp = zlib.deflateRawSync(dados, { level: 9 });
    const crc = crc32(dados);
    const loc = Buffer.alloc(30);
    loc.writeUInt32LE(0x04034b50, 0); loc.writeUInt16LE(20, 4); loc.writeUInt16LE(0x0800, 6); loc.writeUInt16LE(8, 8);
    loc.writeUInt16LE(dosHora, 10); loc.writeUInt16LE(dosData, 12); loc.writeUInt32LE(crc, 14);
    loc.writeUInt32LE(comp.length, 18); loc.writeUInt32LE(dados.length, 22); loc.writeUInt16LE(nomeB.length, 26); loc.writeUInt16LE(0, 28);
    const cen = Buffer.alloc(46);
    cen.writeUInt32LE(0x02014b50, 0); cen.writeUInt16LE(20, 4); cen.writeUInt16LE(20, 6); cen.writeUInt16LE(0x0800, 8); cen.writeUInt16LE(8, 10);
    cen.writeUInt16LE(dosHora, 12); cen.writeUInt16LE(dosData, 14); cen.writeUInt32LE(crc, 16);
    cen.writeUInt32LE(comp.length, 20); cen.writeUInt32LE(dados.length, 24); cen.writeUInt16LE(nomeB.length, 28);
    cen.writeUInt32LE(pos, 42);
    partes.push(loc, nomeB, comp); central.push(cen, nomeB);
    pos += loc.length + nomeB.length + comp.length;
  }
  const cenBuf = Buffer.concat(central);
  const fim = Buffer.alloc(22);
  fim.writeUInt32LE(0x06054b50, 0); fim.writeUInt16LE(arquivos.length, 8); fim.writeUInt16LE(arquivos.length, 10);
  fim.writeUInt32LE(cenBuf.length, 12); fim.writeUInt32LE(pos, 16);
  return Buffer.concat([...partes, cenBuf, fim]);
}

// ---------- tar (ustar) / ar ----------
const MTIME = Math.floor(Date.UTC(2026, 0, 1) / 1000);
function octal(n, tam) { return n.toString(8).padStart(tam - 1, '0') + '\0'; }
function tar(entradas) { // [nome, dados|null(pasta)]
  const blocos = [];
  for (const [nome, dados] of entradas) {
    const pasta = dados === null;
    const h = Buffer.alloc(512);
    if (Buffer.byteLength(nome) > 100) throw new Error('nome longo demais no tar: ' + nome);
    h.write(nome, 0, 'utf8');
    h.write(octal(pasta ? 0o755 : 0o644, 8), 100); h.write(octal(0, 8), 108); h.write(octal(0, 8), 116);
    h.write(octal(pasta ? 0 : dados.length, 12), 124); h.write(octal(MTIME, 12), 136);
    h.write('        ', 148); h.write(pasta ? '5' : '0', 156);
    h.write('ustar\0', 257); h.write('00', 263); h.write('root', 265); h.write('root', 297);
    let soma = 0; for (const b of h) soma += b;
    h.write(soma.toString(8).padStart(6, '0') + '\0 ', 148);
    blocos.push(h);
    if (!pasta) { blocos.push(dados); const resto = dados.length % 512; if (resto) blocos.push(Buffer.alloc(512 - resto)); }
  }
  blocos.push(Buffer.alloc(1024));
  return zlib.gzipSync(Buffer.concat(blocos), { level: 9 });
}
function ar(arquivos) {
  const partes = [Buffer.from('!<arch>\n')];
  for (const [nome, dados] of arquivos) {
    const h = nome.padEnd(16) + String(MTIME).padEnd(12) + '0'.padEnd(6) + '0'.padEnd(6) + '100644'.padEnd(8) + String(dados.length).padEnd(10) + '`\n';
    partes.push(Buffer.from(h, 'ascii'), dados);
    if (dados.length % 2) partes.push(Buffer.from('\n'));
  }
  return Buffer.concat(partes);
}

// ---------- Samsung Tizen (.wgt) ----------
fs.mkdirSync(SAIDA, { recursive: true });
const indexTizen = Buffer.from(indexHtml.replace('<script src="config.js"></script>',
  '<script src="$WEBAPIS/webapis/webapis.js"></script>\n<script src="config.js"></script>'));
const tizen = [
  ['config.xml', comVersao(ler('tv-apps/tizen/config.xml'))],
  ['index.html', indexTizen],
  ['config.js', configJs],
  ['player.js', playerJs],
  ['icon.png', icone],
];
const pastaTizen = path.join(SAIDA, 'tizen');
fs.rmSync(pastaTizen, { recursive: true, force: true }); fs.mkdirSync(pastaTizen, { recursive: true });
for (const [n, d] of tizen) fs.writeFileSync(path.join(pastaTizen, n), d);
const wgt = path.join(SAIDA, `sobremidia-tv-${versaoPlayer}.wgt`);
fs.writeFileSync(wgt, zip(tizen));

// ---------- LG webOS (.ipk) ----------
const appinfo = JSON.parse(comVersao(ler('tv-apps/webos/appinfo.json')).toString('utf8'));
const id = appinfo.id;
const base = `./usr/palm/applications/${id}/`;
const app = [
  ['appinfo.json', Buffer.from(JSON.stringify(appinfo, null, 2))],
  ['index.html', Buffer.from(indexHtml)],
  ['config.js', configJs],
  ['player.js', playerJs],
  ['icon.png', icone],
  ['largeIcon.png', icone],
];
const packageinfo = Buffer.from(JSON.stringify({ app: id, id, loc_name: appinfo.title, package_format_version: 2, vendor: appinfo.vendor, version: appinfo.version }, null, 2));
const tamanho = app.reduce((s, [, d]) => s + d.length, 0) + packageinfo.length;
const data = tar([
  ['./', null], ['./usr/', null], ['./usr/palm/', null], ['./usr/palm/applications/', null], [base, null],
  ...app.map(([n, d]) => [base + n, d]),
  ['./usr/palm/packages/', null], [`./usr/palm/packages/${id}/`, null],
  [`./usr/palm/packages/${id}/packageinfo.json`, packageinfo],
]);
const control = tar([['./', null], ['./control', Buffer.from([
  `Package: ${id}`, `Version: ${appinfo.version}`, 'Section: misc', 'Priority: optional', 'Architecture: all',
  `Installed-Size: ${tamanho}`, 'Maintainer: SOBRE MIDIA', 'Description: SOBRE MIDIA Player TV',
  'webOS-Package-Format-Version: 2', 'webOS-Packager-Version: sobremidia-1', '',
].join('\n'))]]);
const ipk = path.join(SAIDA, `${id}_${appinfo.version}_all.ipk`);
fs.writeFileSync(ipk, ar([['debian-binary', Buffer.from('2.0\n')], ['control.tar.gz', control], ['data.tar.gz', data]]));

const kb = (p) => (fs.statSync(p).size / 1024).toFixed(1) + ' KB';
console.log(`Player TV ${versaoPlayer}`);
console.log(`  Samsung: ${path.relative(RAIZ, wgt)} (${kb(wgt)}) — assinar no Tizen Studio antes de instalar`);
console.log(`  LG:      ${path.relative(RAIZ, ipk)} (${kb(ipk)}) — ares-install -d <tv> <arquivo>`);
