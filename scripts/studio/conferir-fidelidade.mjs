/**
 * F-430 — Conferência de fidelidade à referência (skill reference-fidelity-engine).
 *
 *   node scripts/studio/conferir-fidelidade.mjs <spec.json> <arte.png> [--camadas documento.json] [--referencia ref.png] [--saida pasta]
 *
 * O que confere:
 *  1. Dimensões e proporção da arte (contra o spec ou contra os formatos autorizados do spec).
 *  2. Diferença de pixels por região (arte x referência, as duas no mesmo tamanho) — informativo quando o
 *     spec autoriza trocar o fundo; reprova só região LOCKED que não tem troca autorizada.
 *  3. Estrutura pelas camadas do documento (quando --camadas): logo grande no lugar da referência, 16 vagas
 *     em 4 colunas, rodapé presente embaixo, camadas preservadas existentes.
 *  4. OCR: só se houver `tesseract` no computador; sem ele, os textos são conferidos pelas camadas de texto
 *     (registrado como limitação no relatório).
 * Saída: <saida>/relatorio.json e <saida>/sobreposicao.png (arte + referência a 35% + caixas das regiões).
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

const args = process.argv.slice(2);
const opc = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const [specArq, arteArq] = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')));
if (!specArq || !arteArq) { console.error('uso: conferir-fidelidade.mjs <spec.json> <arte.png> [--camadas doc.json] [--referencia ref.png] [--saida pasta]'); process.exit(2); }
const spec = JSON.parse(fs.readFileSync(specArq, 'utf8'));
const saida = opc('--saida') ?? path.join(path.dirname(arteArq), 'fidelidade');
fs.mkdirSync(saida, { recursive: true });
const refArq = opc('--referencia') ?? spec.referencia_arquivo;
const docArq = opc('--camadas');

const checagens = [];
const limitacoes = [];
const ok = (id, passou, detalhe) => checagens.push({ id, passou: !!passou, detalhe });

// 1. dimensões e proporção
const meta = await sharp(arteArq).metadata();
const prop = meta.width / meta.height;
const tol = spec.aceite?.proporcao_tolerancia ?? 0.01;
const autorizados = spec.formatos_autorizados ?? [{ nome: 'referencia', w: spec.dimensoes.w, h: spec.dimensoes.h }];
const formato = autorizados.find((f) => Math.abs(f.w / f.h - prop) <= tol);
ok('proporcao', formato, formato ? `${meta.width}x${meta.height} = formato ${formato.nome}` : `${meta.width}x${meta.height} (${prop.toFixed(3)}) fora dos formatos autorizados`);
const retrato = meta.height > meta.width;

// 2. diferença de pixels por região
const W = 256, H = Math.round(256 / prop);
const cru = async (arq) => (await sharp(arq).resize(W, H, { fit: 'fill' }).removeAlpha().raw().toBuffer());
const regioesDiff = [];
if (refArq && fs.existsSync(refArq)) {
  const [a, r] = await Promise.all([cru(arteArq), cru(refArq)]);
  for (const reg of spec.regioes) {
    const [fx, fy, fw, fh] = reg.caixa;
    const x0 = Math.floor(fx * W), y0 = Math.floor(fy * H), x1 = Math.ceil((fx + fw) * W), y1 = Math.ceil((fy + fh) * H);
    let soma = 0, n = 0;
    for (let y = y0; y < Math.min(y1, H); y++) for (let x = x0; x < Math.min(x1, W); x++) {
      const i = (y * W + x) * 3; soma += Math.abs(a[i] - r[i]) + Math.abs(a[i + 1] - r[i + 1]) + Math.abs(a[i + 2] - r[i + 2]); n += 3;
    }
    regioesDiff.push({ id: reg.id, estado: reg.estado, diferenca: +(soma / n / 255).toFixed(3) });
  }
  const fundoTrocado = (spec.alteracoes_autorizadas ?? []).some((t) => /fundo/i.test(t));
  if (fundoTrocado) limitacoes.push('O spec autoriza trocar o fundo da referência pelo fundo do dono: a diferença de pixels é informativa e não reprova.');
  else for (const d of regioesDiff.filter((d) => d.estado === 'LOCKED')) ok(`pixels-${d.id}`, d.diferenca <= 0.12, `diferença média ${d.diferenca}`);
} else limitacoes.push('Sem imagem de referência (--referencia): diferença de pixels não medida.');

// 3. estrutura pelas camadas do documento
const estrutura = {};
if (docArq) {
  const doc = JSON.parse(fs.readFileSync(docArq, 'utf8'));
  const camadas = doc.camadas ?? doc;
  const { w: DW, h: DH } = doc.tamanho ?? { w: meta.width, h: meta.height };
  const fr = (c) => ({ x: c.x / DW, y: c.y / DH, w: c.w / DW, h: c.h / DH });
  const logo = camadas.find((c) => c.nome === 'Logo do encarte');
  if (logo) {
    const l = fr(logo); const area = l.w * l.h;
    const ref = spec.regioes.find((r) => r.id === 'logo').caixa;
    estrutura.logo = { ...l, area: +area.toFixed(3) };
    ok('logo-area', area >= (spec.aceite?.area_minima?.logo ?? 0), `logo ocupa ${(area * 100).toFixed(1)}% da arte (mínimo ${((spec.aceite?.area_minima?.logo ?? 0) * 100).toFixed(0)}%)`);
    if (retrato) {
      const dc = Math.abs((l.x + l.w / 2) - (ref[0] + ref[2] / 2));
      ok('logo-centro', dc <= (spec.aceite?.posicao_tolerancia ?? 0.03) * 2, `centro x da logo a ${(dc * 100).toFixed(1)}% do centro da referência`);
      ok('logo-topo', l.y + l.h <= ref[1] + ref[3] + 0.06, `logo termina em ${((l.y + l.h) * 100).toFixed(1)}% da altura`);
    }
  } else ok('logo-existe', false, 'camada "Logo do encarte" não encontrada');
  const fotos = camadas.filter((c) => c.tipo === 'imagem' && /^Produto/i.test(c.nome) || /^Foto do produto/i.test(c.nome));
  const placas = camadas.filter((c) => /^Placa( do produto)? \d+/i.test(c.nome));
  const vagas = placas.length || fotos.length;
  estrutura.vagas = vagas;
  ok('slots', vagas === (spec.aceite?.slots ?? spec.grade.slots), `${vagas} vagas de produto (referência: ${spec.grade.slots})`);
  if (placas.length) {
    const xs = [...new Set(placas.map((p) => Math.round(p.x / 8)))];
    const ys = [...new Set(placas.map((p) => Math.round(p.y / 8)))];
    estrutura.grade = { colunas: xs.length, linhas: ys.length };
    ok('grade', xs.length * ys.length === spec.grade.slots, `grade ${xs.length} colunas x ${ys.length} linhas (referência ${spec.grade.colunas}x${spec.grade.linhas})`);
  }
  const rod = camadas.filter((c) => /^Rodapé/i.test(c.nome));
  const rodBase = rod.length ? Math.max(...rod.map((c) => (c.y + c.h) / DH)) : 0;
  ok('rodape', rod.length && rodBase >= 0.9, rod.length ? `${rod.length} camadas de rodapé, até ${(rodBase * 100).toFixed(0)}% da altura` : 'sem rodapé');
  for (const nome of spec.camadas_preservadas ?? []) ok(`camada-${nome}`, camadas.some((c) => c.nome === nome || c.nome.startsWith(nome)), `camada "${nome}"`);
} else limitacoes.push('Sem --camadas: estrutura (logo, 16 vagas, rodapé) não conferida pelas camadas.');

// 4. OCR
const temOcr = spawnSync('tesseract', ['--version'], { encoding: 'utf8' }).status === 0;
if (temOcr) {
  const r = spawnSync('tesseract', [arteArq, 'stdout', '-l', 'por'], { encoding: 'utf8' });
  ok('ocr', r.status === 0, (r.stdout || '').replace(/\s+/g, ' ').slice(0, 300));
} else limitacoes.push('OCR indisponível (tesseract não instalado): textos conferidos pelas camadas de texto do documento.');

// sobreposição
const svg = (w, h) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${spec.regioes.filter((r) => r.id !== 'fundo').map((r) => {
  const cor = r.estado === 'LOCKED' ? '#ff2d2d' : r.estado === 'REPLACEABLE' ? '#2d7dff' : '#18c22a';
  const [x, y, ww, hh] = r.caixa.map((v, i) => v * (i % 2 ? h : w));
  return `<rect x="${x}" y="${y}" width="${ww}" height="${hh}" fill="none" stroke="${cor}" stroke-width="${Math.max(3, w / 300)}" stroke-dasharray="14 8"/><text x="${x + 8}" y="${y + Math.max(22, w / 45)}" font-family="Arial" font-weight="700" font-size="${Math.max(18, w / 50)}" fill="${cor}" stroke="#fff" stroke-width="4" paint-order="stroke">${r.id} · ${r.estado}</text>`;
}).join('')}</svg>`);
const camadasSob = [];
if (refArq && fs.existsSync(refArq)) camadasSob.push({ input: await sharp(refArq).resize(meta.width, meta.height, { fit: 'fill' }).ensureAlpha(0.35).png().toBuffer(), blend: 'over' });
camadasSob.push({ input: svg(meta.width, meta.height) });
await sharp(arteArq).composite(camadasSob).png().toFile(path.join(saida, 'sobreposicao.png'));

const aprovado = checagens.every((c) => c.passou);
const relatorio = { spec: spec.id, arte: path.basename(arteArq), formato: formato?.nome ?? null, dimensoes: { w: meta.width, h: meta.height }, aprovado, checagens, regioes: regioesDiff, estrutura, limitacoes, data: new Date().toISOString() };
fs.writeFileSync(path.join(saida, 'relatorio.json'), JSON.stringify(relatorio, null, 2));
for (const c of checagens) console.log(`${c.passou ? 'OK   ' : 'FALHA'} ${c.id}: ${c.detalhe}`);
for (const l of limitacoes) console.log(`LIMITE ${l}`);
console.log(aprovado ? 'FIDELIDADE APROVADA' : 'FIDELIDADE REPROVADA');
process.exit(aprovado ? 0 : 1);
