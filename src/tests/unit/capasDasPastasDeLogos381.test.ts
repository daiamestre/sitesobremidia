// F-381 (pedido do dono): a capa de cada pasta de logos nunca passa a mesma logo que outra capa — prioridade para as do segmento.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { LOGOS_OFICIAIS } from '@/lib/studio/logos';
import { PASTAS_DE_LOGOS, capasDasPastas, logosDaPastaDe, pastasDaLogo } from '@/lib/studio/pastasDeLogos';

describe('F-381: capas das pastas de logos sem repetir', () => {
  const capas = capasDasPastas(LOGOS_OFICIAIS);
  it('cada logo está na capa de UMA pasta só, e só em pasta onde ela existe', () => {
    const ids = Object.values(capas).flat().map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const [p, ls] of Object.entries(capas)) for (const l of ls) expect(pastasDaLogo(l)).toContain(p);
  });
  it('a logo do próprio segmento fica na capa da pasta dela; toda pasta com logos tem capa', () => {
    for (const l of LOGOS_OFICIAIS) if (l.pasta && !(l.cores ?? []).length) expect(capas[l.pasta]?.map((x) => x.id)).toContain(l.id);
    const semCapa = PASTAS_DE_LOGOS.filter((p) => logosDaPastaDe(LOGOS_OFICIAIS, p.id).length && !(capas[p.id] ?? []).length).map((p) => p.id);
    expect(semCapa).toEqual([]);
  });
  it('a tela usa as capas exclusivas', () => {
    expect(fs.readFileSync('src/components/studio/PastaDeLogos.tsx', 'utf8')).toContain('capa={capas[p.id] ?? []}');
  });
});
