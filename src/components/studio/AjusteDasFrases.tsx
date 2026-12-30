import { useLayoutEffect, useRef, type PointerEvent } from 'react';
import { PreviaDocumento } from '@/components/studio/PreviaDocumento';
import { TAMANHO_DOC, type Documento } from '@/lib/studio/documento';
import { cn } from '@/lib/utils';
import { letraQueCabe } from '@/lib/studio/letraQueCabe';
import { ladoDoTexto } from '@/lib/studio/letrasDeImagem';
import { TAMANHO_DA_FRASE, centroNaTela, type AjusteDaFrase } from '@/lib/studio/impacto';

/**
 * F-436 (pedido do dono): cada frase do vídeo tem o próprio campo e os próprios ajustes.
 * O CAMPO manda no desenho: as quebras de linha e os espaços digitados saem iguais no vídeo.
 */
export function CampoDaFrase({ titulo, valor, sugestao, ajuste, idTeste, aoTexto, aoAjuste, aoTocar }: {
  titulo: string; valor: string; sugestao: string; ajuste: AjusteDaFrase; idTeste: string;
  aoTexto: (v: string) => void; aoAjuste: (a: AjusteDaFrase) => void; aoTocar?: () => void;
}) {
  const mudar = (m: Partial<AjusteDaFrase>) => aoAjuste({ ...ajuste, ...m });
  const lado = ladoDoTexto((valor || sugestao).split('\n'), ajuste.alinhamento);
  const regua = (nome: string, v: number, min: number, max: number, chave: 'tamanho' | 'quebra' | 'x' | 'y', mostra: string) => (
    <label className="block text-xs text-slate-300">
      <span className="flex justify-between"><span>{nome}</span><span className="text-slate-400">{mostra}</span></span>
      <input type="range" min={min} max={max} step={0.01} value={v} aria-label={`${nome} — ${titulo}`} data-testid={`${idTeste}-${chave}`}
        onChange={(e) => mudar({ [chave]: Number(e.target.value) })} className="block h-7 w-full accent-[#FFD400]" />
    </label>
  );
  // F-498 (pedido do dono): o campo tem a altura exata do texto, uma linha dele para cada linha digitada
  const linhas = (valor || sugestao).split('\n').length;
  // Frase comprida numa linha só: a letra do campo diminui até caber, sem quebrar a linha (F-436) nem cortar a frase
  const campo = useRef<HTMLTextAreaElement | null>(null);
  useLayoutEffect(() => {
    const caber = () => {
      const c = campo.current;
      if (!c) return;
      c.style.fontSize = '16px';
      c.style.fontSize = `${letraQueCabe(c.clientWidth - 20, c.scrollWidth - 20)}px`;
    };
    caber();
    window.addEventListener('resize', caber);
    return () => window.removeEventListener('resize', caber);
  }, [valor]);
  const tamanho = ajuste.tamanho ?? 1, quebra = ajuste.quebra ?? 1;
  return (
    <div className="space-y-1 rounded-xl border border-white/10 bg-black/20 p-2.5" onFocusCapture={aoTocar} onPointerDownCapture={aoTocar}>
      <label className="block text-sm text-slate-200">{titulo}
        <textarea ref={campo} rows={linhas} maxLength={120} wrap="off" value={valor} placeholder={sugestao} onChange={(e) => aoTexto(e.target.value)} data-testid={idTeste}
          style={{ textAlign: lado }}
          className="mt-1 block w-full resize-none overflow-x-auto overflow-y-hidden whitespace-pre rounded-lg border border-white/10 bg-black/30 px-2.5 py-1 text-base font-bold leading-normal [scrollbar-width:none] uppercase text-white placeholder:text-slate-500 focus:border-[#B04DFF] focus:outline-none" />
      </label>
      {regua('Tamanho da letra', tamanho, TAMANHO_DA_FRASE.min, TAMANHO_DA_FRASE.max, 'tamanho', `${Math.round(tamanho * 100)}%`)}
      {regua('Largura', quebra, 0, 1, 'quebra', quebra >= 1 ? 'como digitado' : `${Math.round(quebra * 100)}%`)}
      <div className="grid grid-cols-2 gap-3">
        {regua('Esquerda / direita', ajuste.x ?? 0.5, 0.05, 0.95, 'x', ajuste.x === undefined ? 'padrão' : `${Math.round(ajuste.x * 100)}%`)}
        {regua('Subir / descer', ajuste.y ?? 0.5, 0.05, 0.95, 'y', ajuste.y === undefined ? 'padrão' : `${Math.round(ajuste.y * 100)}%`)}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {([['left', 'Esquerda'], ['center', 'Centro'], ['right', 'Direita']] as const).map(([id, nome]) => (
          <button key={id} type="button" aria-pressed={lado === id} onClick={() => mudar({ alinhamento: id })}
            className={cn('h-9 rounded-md px-3 text-xs font-semibold', lado === id ? 'bg-[#FFD400] text-black' : 'bg-white/10 text-white')}>{nome}</button>
        ))}
        {Object.keys(ajuste).length > 0 && <button type="button" onClick={() => aoAjuste({})} data-testid={`${idTeste}-padrao`} className="h-9 rounded-md bg-white/10 px-3 text-xs text-white">Voltar ao padrão</button>}
      </div>
    </div>
  );
}

export type QualFrase = 'abertura' | 'fechamento';

/** F-436 (pedido do dono): a frase parada na prévia, para ARRASTAR COM O DEDO até o lugar. O documento é o mesmo do vídeo gravado. */
export function PreviaDaFrase({ doc, qual, aoQual, aoMover, aoVerVideo }: {
  doc: Documento; qual: QualFrase; aoQual: (q: QualFrase) => void; aoMover: (x: number, y: number) => void; aoVerVideo?: () => void;
}) {
  const quadro = useRef<HTMLDivElement | null>(null);
  const pega = useRef<{ dx: number; dy: number } | null>(null);
  const espera = useRef<number | null>(null);
  const ultimo = useRef<{ x: number; y: number } | null>(null);
  const { w: W, h: H } = TAMANHO_DOC[doc.formato];
  const c = doc.camadas.find((k) => k.nome === (qual === 'abertura' ? 'Frase da abertura' : 'Frase do fechamento'));
  const ponto = (e: PointerEvent) => {
    const r = quadro.current!.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
  };
  const dentroX = (v: number) => Math.round(centroNaTela(v, c?.w ?? 0, W) * 1000) / 1000;
  const dentroY = (v: number) => Math.round(centroNaTela(v, c?.h ?? 0, H) * 1000) / 1000;
  const mover = (e: PointerEvent) => {
    if (!pega.current) return;
    const p = ponto(e);
    ultimo.current = { x: dentroX(p.x + pega.current.dx), y: dentroY(p.y + pega.current.dy) };
    // um redesenho por quadro da tela, para o dedo não engasgar no celular
    espera.current ??= requestAnimationFrame(() => { espera.current = null; if (ultimo.current) aoMover(ultimo.current.x, ultimo.current.y); });
  };
  const soltar = () => { pega.current = null; };
  return (
    <div className="space-y-1.5" data-testid="previa-da-frase">
      <div className="flex gap-1.5">
        {([['abertura', 'Frase do início'], ['fechamento', 'Frase do fim']] as const).map(([id, nome]) => (
          <button key={id} type="button" aria-pressed={qual === id} onClick={() => aoQual(id)} data-testid={`ver-frase-${id}`}
            className={cn('h-10 flex-1 rounded-md px-2 text-xs font-semibold', qual === id ? 'bg-[#FFD400] text-black' : 'bg-white/10 text-white')}>{nome}</button>
        ))}
      </div>
      <div ref={quadro} className="relative overflow-hidden">
        <PreviaDocumento doc={doc} animar={false} sempre />
        {c && (
          <div role="button" tabIndex={0} aria-label="Arraste a frase para mudar de lugar" data-testid="arrastar-frase"
            className="absolute cursor-move touch-none select-none rounded-md border-2 border-dashed border-[#FFD400]"
            style={{ left: `${(c.x / W) * 100}%`, top: `${(c.y / H) * 100}%`, width: `${(c.w / W) * 100}%`, height: `${(c.h / H) * 100}%` }}
            onPointerDown={(e) => { const p = ponto(e); pega.current = { dx: (c.x + c.w / 2) / W - p.x, dy: (c.y + c.h / 2) / H - p.y }; e.currentTarget.setPointerCapture(e.pointerId); }}
            onPointerMove={mover} onPointerUp={soltar} onPointerCancel={soltar}
            onKeyDown={(e) => {
              const passo = { ArrowLeft: [-0.01, 0], ArrowRight: [0.01, 0], ArrowUp: [0, -0.01], ArrowDown: [0, 0.01] }[e.key];
              if (passo) { e.preventDefault(); aoMover(dentroX((c.x + c.w / 2) / W + passo[0]), dentroY((c.y + c.h / 2) / H + passo[1])); }
            }} />
        )}
      </div>
      <p className="text-center text-[11px] text-slate-400">Arraste a frase com o dedo para mudar de lugar.</p>
      {aoVerVideo && <button type="button" onClick={aoVerVideo} data-testid="ver-o-video" className="h-11 w-full rounded-xl bg-white/10 text-sm font-semibold text-white">▶ Ver o vídeo</button>}
    </div>
  );
}
