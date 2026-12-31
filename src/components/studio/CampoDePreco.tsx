/**
 * F-530 (pedido do dono): o preço no balão é exatamente o digitado. Enquanto a pessoa digita, o campo guarda o texto dela
 * ("24,9" não vira "24,90" no meio); ao sair, mostra o preço arrumado.
 */
import { useState, type InputHTMLAttributes } from 'react';
import { lerValor, precoParaTexto } from '@/lib/tabloide/parseProdutos';

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'onBlur'> { valor: number | null | undefined; aoMudar: (valor: number | null) => void }

export function CampoDePreco({ valor, aoMudar, ...resto }: Props) {
  const [rascunho, setRascunho] = useState<string | null>(null);
  return (
    <input {...resto} inputMode="decimal" value={rascunho ?? precoParaTexto(valor ?? null)}
      onChange={(e) => { const t = e.target.value.replace(/[^\d.,]/g, ''); setRascunho(t); aoMudar(lerValor(t)); }}
      onBlur={() => setRascunho(null)} />
  );
}
