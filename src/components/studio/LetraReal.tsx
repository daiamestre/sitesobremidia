/**
 * F-497 (pedido do dono, 30/12/2026): na lista de modelos de texto, cada nome aparece escrito com a LETRA REAL do modelo,
 * a mesma que sai no vídeo. Quem monta é `fraseDeLetras` e quem desenha é `prepararTexto3D`, os dois do vídeo gravado:
 * a lista nunca fica diferente do resultado. Um desenho por vez, para não travar o celular.
 */
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { linhasDoTexto } from '@/lib/studio/documento';
import type { ImpactoResolvido } from '@/lib/studio/impacto';
import { fraseDeLetras } from '@/lib/studio/palco';
import { prepararTexto3D, texto3DPronto } from '@/lib/studio/texto3d';

type EstiloDaFrase = Parameters<typeof fraseDeLetras>[5];
const CAIXA = { x: 0, y: 0, w: 340, h: 130 };

/** O nome em até 2 linhas parecidas, para a letra caber grande no botão estreito do celular */
export function nomeEmLinhas(nome: string): string {
  const p = nome.trim().split(/\s+/);
  if (p.length < 2 || nome.length <= 10) return p.join(' ');
  let melhor = 1, menor = Infinity;
  for (let k = 1; k < p.length; k++) {
    const maior = Math.max(p.slice(0, k).join(' ').length, p.slice(k).join(' ').length);
    if (maior < menor) { menor = maior; melhor = k; }
  }
  return `${p.slice(0, melhor).join(' ')}\n${p.slice(melhor).join(' ')}`;
}

/** A camada de texto da amostra: exatamente a que o vídeo usaria com este modelo, estas cores e este fundo */
export function amostraDaLetra(modelo: ImpactoResolvido['modeloDeTexto'], nome: string, estilo: EstiloDaFrase, corTema = '#c40f24', corBotao?: string) {
  return fraseDeLetras('amostra', nomeEmLinhas(nome), CAIXA, { w: CAIXA.w, h: CAIXA.h }, corTema, { ...estilo, modeloDeTexto: modelo }, {}, '', corBotao);
}

let fila: Promise<unknown> = Promise.resolve();
function naFila(tarefa: () => Promise<void>) {
  fila = fila.then(() => new Promise((r) => setTimeout(r, 0))).then(tarefa).catch(() => undefined);
}

export function LetraReal({ modelo, nome, estilo, corTema, corBotao, className }: {
  modelo: ImpactoResolvido['modeloDeTexto']; nome: string; estilo: EstiloDaFrase; corTema?: string; corBotao?: string; className?: string;
}) {
  const tela = useRef<HTMLCanvasElement>(null);
  const [pronta, setPronta] = useState(false);
  const camada = amostraDaLetra(modelo, nome, estilo, corTema, corBotao);
  const atual = useRef(camada);
  atual.current = camada;
  const chave = JSON.stringify(camada, (k, v) => (k === 'id' ? undefined : v));
  useEffect(() => {
    let vivo = true;
    // espera um instante: arrastar o seletor de cor não redesenha a lista a cada passo
    const espera = setTimeout(() => naFila(async () => {
      const c = atual.current;
      if (!vivo || c.tipo !== 'texto' || !c.estilo3d) return;
      const linhas = linhasDoTexto(c);
      await prepararTexto3D(linhas, c.estilo3d, c.w, c.h, c.opcoesLetras);
      const arte = texto3DPronto(linhas, c.estilo3d, c.w, c.h, c.opcoesLetras), cv = tela.current;
      if (!vivo || !arte || !cv) return;
      cv.width = arte.width; cv.height = arte.height;
      cv.getContext('2d')?.drawImage(arte, 0, 0);
      setPronta(true);
    }), 150);
    return () => { vivo = false; clearTimeout(espera); };
  }, [chave]);
  return (
    <span className={cn('relative flex items-center justify-center', className)} data-testid={`letra-real-${modelo}`} data-pronta={pronta}>
      <canvas ref={tela} role="img" aria-label={nome} className={cn('max-h-full max-w-full object-contain', !pronta && 'hidden')} />
      {!pronta && <span className="text-sm font-bold text-white/70">{nome}</span>}
    </span>
  );
}
