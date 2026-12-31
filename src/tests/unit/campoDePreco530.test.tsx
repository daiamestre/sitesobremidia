// F-530: digitar o preço tecla a tecla chega ao balão exatamente como foi digitado.
import { useState } from 'react';
import { describe, it, expect } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { CampoDePreco } from '@/components/studio/CampoDePreco';

let atual: number | null = null;
function Tela({ inicial }: { inicial: number | null }) {
  const [v, setV] = useState(inicial); atual = v;
  return <CampoDePreco valor={v} aoMudar={setV} aria-label="p" />;
}
describe('campo de preço', () => {
  for (const [inicial, digitado, valor, final] of [[23.99, '24,95', 24.95, '24,95'], [null, '1.299,90', 1299.9, '1299,90'], [5, '0,99', 0.99, '0,99'], [5, '12', 12, '12,00'], [5, '7.5', 7.5, '7,50']] as const) {
    it(`${digitado}`, () => {
      render(<Tela inicial={inicial} />);
      const c = screen.getByLabelText('p') as HTMLInputElement;
      fireEvent.focus(c); fireEvent.change(c, { target: { value: '' } });
      for (const t of digitado) { const antes = c.value; fireEvent.change(c, { target: { value: antes + t } }); expect(c.value).toBe(antes + t); }
      expect(atual).toBe(valor);
      fireEvent.blur(c); expect(c.value).toBe(final);
    });
  }
  it('apagar tudo deixa sem preço', () => {
    render(<Tela inicial={9} />); const c = screen.getByLabelText('p') as HTMLInputElement;
    fireEvent.change(c, { target: { value: '' } }); expect(atual).toBeNull(); fireEvent.blur(c); expect(c.value).toBe('');
  });
});
