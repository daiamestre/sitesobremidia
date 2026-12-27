// SOBRE MÍDIA STUDIO — F-436: transforma uma fonte em LETRAS VETORIAIS (desenho de cada letra em JSON).
// O vídeo desenha a letra direto pelo traço: não depende de a fonte carregar e aceita qualquer cor de letra e de borda.
// Uso: node scripts/studio/letras-vetoriais.mjs <pasta-das-fontes-grossas> [só-este-id]
// A Fredoka do projeto é variável e o opentype.js erra acentos quando o peso muda. Antes de rodar, gere as versões
// fixas no peso 700 com fontTools: instancer wght=700 wdth=100 → FredokaGrossa.ttf; wdth=75 → FredokaGrossaEstreita.ttf.
// Depois una os traços sobrepostos (fontTools.ttLib.removeOverlaps + skia-pathops); sem isso o brilho risca o "A" por dentro.
import fs from 'node:fs';
import opentype from 'opentype.js';

const PASTA = process.argv[2], SO = process.argv[3];
if (!PASTA) { console.error('Informe a pasta com FredokaGrossa.ttf e FredokaGrossaEstreita.ttf'); process.exit(1); }
const FONTES = {
  'letras-arredondadas': `${PASTA}/FredokaGrossa.ttf`,
  'letras-arredondadas-estreitas': `${PASTA}/FredokaGrossaEstreita.ttf`,
  'letras-arredondadas-altas': 'public/studio/fontes/Anton.ttf',
  'letras-metal': 'public/studio/fontes/Fredoka.ttf', // F-440: ouro vermelho e prata 3D (a mesma letra do modelo aprovado pelo dono)
  'letras-quadradas': 'public/studio/fontes/BlackOpsOne.ttf', // F-446: letra quadrada de metal riscado (frase do modelo Explosão de fogo, igual à referência)
  // F-477: letras dos textos profissionais aprovados pelo dono (Google Fonts, licença OFL/Apache: uso comercial livre)
  'aprovada-montserrat': `${PASTA}/Montserrat.ttf`, 'aprovada-caprasimo': `${PASTA}/Caprasimo.ttf`, 'aprovada-teko': `${PASTA}/Teko.ttf`,
  'aprovada-luckiest': `${PASTA}/LuckiestGuy.ttf`, 'aprovada-pacifico': `${PASTA}/Pacifico.ttf`, 'aprovada-sniglet': `${PASTA}/Sniglet.ttf`,
  'aprovada-lemon': `${PASTA}/Lemon.ttf`, 'aprovada-titan': `${PASTA}/TitanOne.ttf`, 'aprovada-alfaslab': `${PASTA}/AlfaSlabOne.ttf`,
  'aprovada-shrikhand': `${PASTA}/Shrikhand.ttf`,
};
// F-477: a manuscrita e a fofinha escrevem com minúsculas, como no modelo aprovado
const COM_MINUSCULAS = new Set(['aprovada-pacifico', 'aprovada-sniglet', 'aprovada-shrikhand']);
const SINAIS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑ0123456789$%!?.,:;-+/&()*"\'#@=ªº°|_'];
const n = (v) => Math.round(v * 10) / 10;
for (const [id, arq] of Object.entries(FONTES)) {
  if (SO && SO !== id && !(SO === 'aprovadas' && id.startsWith('aprovada-'))) continue;
  const buf = fs.readFileSync(arq);
  const f = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  const k = 200 / f.charToGlyph('H').getBoundingBox().y2, letras = {}, faltam = [];
  for (const ch of COM_MINUSCULAS.has(id) ? [...SINAIS, ...'abcdefghijklmnopqrstuvwxyzáàâãäéèêëíìîïóòôõöúùûüçñ'] : SINAIS) {
    const g = f.charToGlyph(ch);
    if (!g || g.index === 0) { faltam.push(ch); continue; }
    const p = g.getPath(0, 0, f.unitsPerEm), b = p.getBoundingBox(); // y para baixo, linha de base em 0
    const X = (x) => n((x - b.x1) * k), Y = (y) => n((y - b.y1) * k);
    const d = p.commands.map((c) => c.type === 'Z' ? 'Z' : c.type === 'Q' ? `Q${X(c.x1)} ${Y(c.y1)} ${X(c.x)} ${Y(c.y)}`
      : c.type === 'C' ? `C${X(c.x1)} ${Y(c.y1)} ${X(c.x2)} ${Y(c.y2)} ${X(c.x)} ${Y(c.y)}` : `${c.type}${X(c.x)} ${Y(c.y)}`).join('');
    letras[ch] = { x: 0, y: 0, w: n((b.x2 - b.x1) * k), h: n((b.y2 - b.y1) * k), e: 1, b: n(-b.y2 * k), esq: [], dir: [], l: n(b.x1 * k), a: n(g.advanceWidth * k), d };
  }
  // F-446: no "!" da letra quadrada o vão entre o traço e o ponto é estreito e a borda 3D o fecha ("VALER!" virava "VALERI"):
  // traço mais curto e vão largo, para o ponto ficar sempre separado
  if (id === 'letras-quadradas' && letras['!']) letras['!'].d = 'M65.6 112L5.2 112L0 0L70.8 0L65.6 112M68.7 200L2.1 200L2.1 146L68.7 146L68.7 200';
  const saida = `src/lib/studio/letras/${id}.json`;
  fs.writeFileSync(saida, JSON.stringify({ cap: 200, espaco: n((f.charToGlyph(' ').advanceWidth || 250) * k + 56) /* a borda 3D ocupa parte do espaço: sem a folga as palavras grudam */, letras }));
  console.log(id, Object.keys(letras).length, 'letras', Math.round(fs.statSync(saida).size / 1024) + ' KB', 'faltam:', faltam.join('') || 'nenhuma', 'mais alta:', Math.max(...Object.values(letras).map((l) => l.h)));
}
