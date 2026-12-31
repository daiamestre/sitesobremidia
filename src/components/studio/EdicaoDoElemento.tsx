import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { mostrarAbaixoDaPrevia } from './PreviaPresa';
import { CampoDaFrase } from './AjusteDasFrases';
import { impactoResolvido, type ImpactoDoPalco } from '@/lib/studio/impacto';
import { nomeDoGrupo, soToque, type EstiloDoElemento } from '@/lib/studio/video/posicoesPorProduto';

const CORES = ['#ffffff', '#000000', '#FFD400', '#E30613', '#FF6A00', '#00A651', '#0057FF', '#B04DFF'];
const NOMES = ['Branco', 'Preto', 'Amarelo', 'Vermelho', 'Laranja', 'Verde', 'Azul', 'Roxo'];
const TEXTOS = ['frase-inicio', 'frase-fim', 'nome', 'preco', 'ofertas', 'faixa', 'letreiro', 'fita', 'aviso'];

/** F-505 e F-506 (pedido do dono): a edição do texto tocado na prévia abre embaixo dela, com texto, tamanho, largura, posição e cor */
export function EdicaoDoElemento({ frases, grupo, estilo, aoEstilo, impacto, segmento, loja, aoImpacto, textoDaFaixa, aoTextoDaFaixa, mexido, aoVoltar, aoFechar }: {
  grupo: string; estilo: EstiloDoElemento; aoEstilo: (e: EstiloDoElemento | null) => void;
  /** F-529: o que sai no vídeo com o campo vazio */ frases?: { textoAbertura: string; textoFechamento: string };
  impacto?: ImpactoDoPalco; segmento: Parameters<typeof impactoResolvido>[1]; loja: string; aoImpacto: (m: Partial<ImpactoDoPalco>) => void;
  textoDaFaixa: string; aoTextoDaFaixa: (v: string) => void; mexido: boolean; aoVoltar: () => void; aoFechar: () => void;
}) {
  const quadro = useRef<HTMLDivElement>(null);
  useEffect(() => { mostrarAbaixoDaPrevia(quadro.current); }, []);
  const base = grupo.split('#')[0];
  const i = impactoResolvido(impacto, segmento, loja);
  const frase = base === 'frase-inicio' || base === 'frase-fim';
  const botao = 'h-9 rounded-md bg-white/10 px-3 text-xs text-white';
  return (
    <div ref={quadro} className="space-y-2 rounded-xl border border-[#FFD400]/60 bg-black/20 p-2.5" data-testid="edicao-do-elemento">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-sm font-semibold text-white">{nomeDoGrupo(grupo)}</p>
        <button type="button" aria-label="Fechar edição" onClick={aoFechar} className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-white/10 text-white"><X className="h-4 w-4" /></button>
      </div>
      {base === 'frase-inicio' && <CampoDaFrase titulo="Texto" idTeste="edicao-frase" valor={impacto?.textoAbertura ?? ''} sugestao={(frases ?? i).textoAbertura} ajuste={i.ajusteAbertura}
        aoTexto={(v) => aoImpacto({ textoAbertura: v })} aoAjuste={(a) => aoImpacto({ ajusteAbertura: a })} />}
      {base === 'frase-fim' && <CampoDaFrase titulo="Texto" idTeste="edicao-frase" valor={impacto?.textoFechamento ?? ''} sugestao={(frases ?? i).textoFechamento} ajuste={i.ajusteFechamento}
        aoTexto={(v) => aoImpacto({ textoFechamento: v })} aoAjuste={(a) => aoImpacto({ ajusteFechamento: a })} />}
      {base === 'faixa' && <input value={textoDaFaixa} maxLength={60} placeholder="Alerta de Ofertas" aria-label="Texto da faixa amarela" data-testid="edicao-texto-faixa" onChange={(e) => aoTextoDaFaixa(e.target.value)}
        className="h-10 w-full rounded-lg border border-white/10 bg-black/30 px-2.5 text-base text-white" />}
      {TEXTOS.includes(base) && (
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {CORES.map((c, n) => (
              <button key={c} type="button" aria-label={NOMES[n]} aria-pressed={estilo.cor === c} data-testid={`cor-${c.slice(1)}`} onClick={() => aoEstilo({ cor: c })}
                className={`h-8 w-8 rounded-full border-2 ${estilo.cor === c ? 'border-[#FFD400] ring-2 ring-[#FFD400]' : 'border-white/30'}`} style={{ background: c }} />
            ))}
          </div>
          <div className="flex gap-4 text-xs text-slate-300">
            <label className="flex items-center gap-2">Outra cor<input type="color" value={estilo.cor ?? '#ffffff'} data-testid="edicao-cor" onChange={(e) => aoEstilo({ cor: e.target.value })} className="h-8 w-10 rounded bg-transparent" /></label>
            <label className="flex items-center gap-2">Borda<input type="color" value={estilo.borda ?? '#000000'} data-testid="edicao-borda" onChange={(e) => aoEstilo({ borda: e.target.value })} className="h-8 w-10 rounded bg-transparent" /></label>
          </div>
        </div>
      )}
      {!frase && !soToque(grupo) && (
        <label className="block text-xs text-slate-300"><span className="flex justify-between"><span>Tamanho</span><span className="text-slate-400">{Math.round((estilo.escala ?? 1) * 100)}%</span></span>
          <input type="range" min={0.5} max={1.6} step={0.01} value={estilo.escala ?? 1} aria-label="Tamanho" data-testid="edicao-tamanho" onChange={(e) => aoEstilo({ escala: Number(e.target.value) })} className="block h-7 w-full accent-[#FFD400]" /></label>
      )}
      <div className="flex flex-wrap gap-1.5">
        {Object.keys(estilo).length > 0 && <button type="button" onClick={() => aoEstilo(null)} data-testid="edicao-padrao" className={botao}>Voltar ao padrão</button>}
        {mexido && <button type="button" onClick={aoVoltar} data-testid="retornar-elemento" className={botao}>Retornar ao lugar</button>}
      </div>
    </div>
  );
}
