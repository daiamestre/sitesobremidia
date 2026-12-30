// F-508/F-510 (pedidos do dono): o cabeçalho só volta no topo de tudo, e nada sugere trocar o que a pessoa escolheu.
import { readFileSync } from 'node:fs';
import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PreviaPresa } from '@/components/studio/PreviaPresa';

const rolarPara = (y: number) => { Object.defineProperty(window, 'scrollY', { value: y, configurable: true }); window.dispatchEvent(new Event('scroll')); };
const escondido = () => document.body.classList.contains('sem-cabecalho');

describe('cabeçalho durante a edição do vídeo', () => {
  const largura = window.innerWidth;
  beforeEach(() => {
    Object.defineProperty(window, 'innerWidth', { value: 393, configurable: true });
    Object.defineProperty(document.documentElement, 'scrollHeight', { value: 4000, configurable: true });
  });
  afterEach(() => { Object.defineProperty(window, 'innerWidth', { value: largura, configurable: true }); rolarPara(0); });

  it('some ao descer, não volta ao subir no meio e só volta no topo de tudo', () => {
    render(<PreviaPresa>prévia</PreviaPresa>);
    expect(escondido()).toBe(false);
    rolarPara(600); expect(escondido()).toBe(true);
    for (const y of [500, 300, 420, 120, 20]) { rolarPara(y); expect(escondido()).toBe(true); }
    rolarPara(0); expect(escondido()).toBe(false);
  });

  it('não existe sugestão de trocar fundo ou logo', () => {
    const tela = readFileSync('src/components/studio/PalcoDeOfertas.tsx', 'utf8');
    expect(tela).not.toMatch(/sugestao-do-estilo|Sugestão para este estilo|Usar o fundo:|Usar a logo:/);
  });
});
