import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { intervaloDoDesenho, segundoDeEntrada } from '@/lib/studio/video/previaNaHora';
import { darAVez } from '@/lib/studio/video/motor';

const ler = (f: string) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const previa = ler('src/components/studio/PreviaDoMotor.tsx');

describe('F-496 trocar peça não gera o vídeo de novo', () => {
  it('só o botão Gerar vídeo monta o arquivo', () => {
    expect(previa.match(/montarPrevia\(/g)).toHaveLength(1);
    const gerar = previa.slice(previa.indexOf('const gerar = '), previa.indexOf('const alternar = '));
    expect(gerar).toContain('montarPrevia(');
    expect(previa.match(/\bgerar\b(?=[}(])/g)).toHaveLength(1); // ligado apenas ao toque
    expect(previa).toMatch(/onClick=\{gerar\}[^>]*data-testid="gerar-video"|data-testid="gerar-video"[^>]*onClick=\{gerar\}/s);
  });
  it('cada escolha troca no vídeo que já está tocando', () => {
    expect(previa).toContain('trocarAoVivo(atual.current, chave, base, c.signal)');
  });
  it('trocar logo, fundo ou balão continua no mesmo segundo do vídeo', () => {
    expect(segundoDeEntrada({} as never, 30, { base: 'fita-9x16', tempo: 12 } as never, 'fita-9x16')).toBe(12);
  });
  it('o desenho ao vivo nunca ocupa mais que metade do aparelho', () => {
    expect(intervaloDoDesenho(5)).toBe(33);
    expect(intervaloDoDesenho(100)).toBe(200);
  });
  it('gerar não depende do relógio do navegador', async () => {
    await expect(darAVez()).resolves.toBeUndefined();
    const m = ler('src/lib/studio/video/motor.ts');
    const laco = m.slice(m.indexOf('let respiro'), m.indexOf('await enc.flush()'));
    expect(laco).not.toContain('setTimeout');
  });
});
