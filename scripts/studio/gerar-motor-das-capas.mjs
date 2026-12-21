#!/usr/bin/env node
// Junta o motor do Studio num arquivo só para o robô diário (na nuvem o robô não instala os pacotes do site).
// Rodar sempre que mudar palco, encarte, balão, nome do produto ou modelosDeVideo: node scripts/studio/gerar-motor-das-capas.mjs
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

// a capa não usa banco nem conta: o cliente do Supabase fica de fora do arquivo público
const semBanco = { name: 'sem-banco', setup(b) {
  b.onResolve({ filter: /supabase/ }, (a) => ({ path: a.path, namespace: 'vazio' }));
  b.onLoad({ filter: /.*/, namespace: 'vazio' }, () => ({ contents: 'const nada = new Proxy(function () {}, { get: (_, k) => (k === "then" ? undefined : nada), apply: () => nada }); module.exports = { supabase: nada, createClient: () => nada };', loader: 'js' }));
} };
const SAIDA = 'public/studio/motor/capas-do-robo.js';
const r = await build({
  entryPoints: ['src/lib/studio/video/capasDoRobo.ts'], outfile: SAIDA, bundle: true, format: 'iife', globalName: 'CAPAS', minify: true, metafile: true,
  target: 'es2022', alias: { '@': path.resolve('src') }, define: { 'import.meta.env': '{}', 'process.env.NODE_ENV': '"production"' }, logLevel: 'error', plugins: [semBanco],
  external: ['@huggingface/*', '@imgly/*'],
});
const pesados = Object.entries(r.metafile.outputs[SAIDA].inputs).sort((a, b) => b[1].bytesInOutput - a[1].bytesInOutput).slice(0, 6).map(([k, v]) => `${k} ${Math.round(v.bytesInOutput / 1024)}k`);
console.log(`${SAIDA}: ${Math.round(fs.statSync(SAIDA).size / 1024)} KB`); if (process.argv.includes('--detalhe')) console.log(pesados.join('\n'));
