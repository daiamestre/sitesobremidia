import { describe, expect, it } from 'vitest';
import { redirecionamentoSeguro } from '@/lib/redirecionamentoSeguro';

describe('redirecionamentoSeguro (F-420)', () => {
  it('aceita caminhos internos', () => {
    expect(redirecionamentoSeguro('/dashboard')).toBe('/dashboard');
    expect(redirecionamentoSeguro('/workspace/mapa?x=1')).toBe('/workspace/mapa?x=1');
  });
  it('recusa endereços de fora e truques', () => {
    for (const v of ['https://mal.com', '//mal.com', '/\\mal.com', '\\\\mal.com', '/javascript:alert(1)', 'javascript:alert(1)', '/\tmal', '', null, undefined]) {
      expect(redirecionamentoSeguro(v as string)).toBeNull();
    }
  });
});
