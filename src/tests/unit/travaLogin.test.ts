import { describe, it, expect, beforeEach } from 'vitest';
import { minutosBloqueado, registrarFalha, limparFalhas, MAX_FALHAS, JANELA_MS } from '@/lib/travaLogin';

describe('travaLogin (F-400 / 8.12)', () => {
  beforeEach(() => localStorage.clear());
  it('libera até 4 falhas e trava na 5ª', () => {
    const t0 = 1_000_000;
    for (let i = 0; i < MAX_FALHAS - 1; i++) registrarFalha('A@x.com', t0 + i);
    expect(minutosBloqueado('a@x.com', t0 + 10)).toBe(0);
    registrarFalha('a@x.com', t0 + 5);
    expect(minutosBloqueado('a@x.com', t0 + 10)).toBe(15);
  });
  it('solta depois da janela de 15 min', () => {
    for (let i = 0; i < MAX_FALHAS; i++) registrarFalha('b@x.com', i);
    expect(minutosBloqueado('b@x.com', JANELA_MS + 1)).toBe(0);
  });
  it('entrada certa limpa as falhas e não afeta outro e-mail', () => {
    for (let i = 0; i < MAX_FALHAS; i++) registrarFalha('c@x.com', i);
    expect(minutosBloqueado('d@x.com', 10)).toBe(0);
    limparFalhas('c@x.com');
    expect(minutosBloqueado('c@x.com', 10)).toBe(0);
  });
});
