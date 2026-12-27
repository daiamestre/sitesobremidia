/**
 * SOBRE MÍDIA STUDIO — ferramentas do editor de camadas (F-221, reorganizado no F-224 para tablet e celular).
 * Cada elemento escolhido mostra BOTÕES grandes (Texto, Cor, Formatar, Ajustes, Enquadrar, Efeitos, Posição…) e cada
 * botão abre um CARTÃO compacto com os controles daquele assunto, com o valor em % ao lado de cada régua.
 * Também a lista de CAMADAS (ordem, mostrar/ocultar, travar, duplicar, apagar).
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  AlignCenter, AlignLeft, AlignRight, ArrowDown, ArrowUp, ChevronsDown, ChevronsUp, Circle, Copy, Crop, Eye, EyeOff, Image as ImageIcon, Layers,
  Clapperboard, Film, ImagePlus, List, Lock, Share2, LockOpen, Minus, Move, Palette, PaintBucket, Plus, Shapes, Sparkles, Square, SunMedium, Ticket, Trash2, Type, Pilcrow, Flame,
} from 'lucide-react';
import { FONTES_STUDIO, fonteDoStudio } from '@/lib/studio/fontes';
import { PALETA, corHex, coresDoDocumento, coresRecentes, lembrarCor } from '@/lib/studio/cores';
import { ANIMACOES, CONTINUAS, SAIDAS, duracaoDoVideo, type Animacao, type TipoDeAnimacao } from '@/lib/studio/animacao';
import { EFEITOS_REAIS, NOMES_DOS_GRUPOS, efeitoPorId, posterDoEfeito, type GrupoDoEfeito } from '@/lib/studio/efeitosReais';
import { REDES_SOCIAIS, linhasDoTexto, type CamadaEfeito, type Camada, type CamadaForma, type CamadaImagem, type CamadaItens, type CamadaRedes, type CamadaSelo, type CamadaTexto, type Degrade, type Documento, type Sombra } from '@/lib/studio/documento';
import { ESTILOS_TEXTO_3D, estiloTexto3D, modeloDeTextoAtual } from '@/lib/studio/texto3d';
import { CORES_DO_MODELO, FONTES_ARREDONDADAS, temCorPropria } from '@/lib/studio/letrasDeImagem';
import { ehTextoAprovado, usaSegunda } from '@/lib/studio/textosAprovados';
import { cn } from '@/lib/utils';

export const campo = 'w-full rounded-lg border border-white/10 bg-[#0f0428] px-2.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#8A2EFF] focus:outline-none';
export const Rot = ({ t, children, className }: { t: string; children: ReactNode; className?: string }) => (
  <label className={cn('block space-y-1', className)}><span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{t}</span>{children}</label>
);
const hex = (c: string | null | undefined) => corHex(c) ?? '#000000';

/** Cor: amostra (abre a paleta do aparelho), código e bolinhas com as últimas cores usadas, as da arte e a paleta. */
export function Cor({ t, valor, onChange, doc }: { t: string; valor: string; onChange: (v: string) => void; doc?: Documento }) {
  const [recentes, setRecentes] = useState(coresRecentes);
  const espera = useRef<ReturnType<typeof setTimeout>>();
  const guardar = (c: string) => { lembrarCor(c); setRecentes(coresRecentes()); };
  const escolher = (c: string) => { onChange(c); guardar(c); };
  useEffect(() => () => clearTimeout(espera.current), []);
  const atual = corHex(valor);
  const daArte = doc ? coresDoDocumento(doc).filter((c) => !recentes.includes(c)) : [];
  const Bolinha = ({ c }: { c: string }) => (
    <button type="button" onClick={() => escolher(c)} aria-label={`Cor ${c}`} title={c}
      className={cn('h-7 w-7 shrink-0 rounded-full border-2 transition', atual === c ? 'border-[#22d3ee] scale-110' : 'border-white/20 hover:scale-110')} style={{ background: c }} />
  );
  return (
    <div className="space-y-1.5">
      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{t}</span>
      <div className="flex items-center gap-2">
        <input type="color" value={hex(valor)} aria-label={t}
          onChange={(e) => { const v = e.target.value; onChange(v); clearTimeout(espera.current); espera.current = setTimeout(() => guardar(v), 700); }}
          className="h-10 w-10 shrink-0 cursor-pointer rounded-lg border border-white/15 bg-transparent" />
        <input value={atual ?? valor} onChange={(e) => { const v = e.target.value.trim(); if (/^#[0-9a-f]{6}$/i.test(v)) escolher(v.toLowerCase()); }}
          maxLength={7} aria-label={`${t} (código)`} className={cn(campo, 'min-w-0 max-w-[6.75rem] flex-1 px-2 font-mono uppercase')} />
      </div>
      {recentes.length > 0 && <div className="flex flex-wrap gap-1.5" aria-label="Últimas cores usadas">{recentes.map((c) => <Bolinha key={`r${c}`} c={c} />)}</div>}
      {daArte.length > 0 && <div className="flex flex-wrap gap-1.5" aria-label="Cores da arte">{daArte.map((c) => <Bolinha key={`a${c}`} c={c} />)}</div>}
      <div className="flex flex-wrap gap-1.5" aria-label="Paleta">{PALETA.map((c) => <Bolinha key={`p${c}`} c={c} />)}</div>
    </div>
  );
}
function Num({ t, valor, onChange, min, max, passo = 1 }: { t: string; valor: number; onChange: (v: number) => void; min?: number; max?: number; passo?: number }) {
  return <Rot t={t}><input type="number" inputMode="decimal" value={Math.round(valor * 100) / 100} min={min} max={max} step={passo} onChange={(e) => { const v = Number(e.target.value); if (Number.isFinite(v)) onChange(v); }} className={campo} /></Rot>;
}
/** Tamanho com − e + (fácil no dedo). */
function Tamanho({ valor, onChange, min = 8, max = 600 }: { valor: number; onChange: (v: number) => void; min?: number; max?: number }) {
  const passo = valor >= 100 ? 10 : valor >= 40 ? 4 : 2;
  const v = (n: number) => onChange(Math.min(max, Math.max(min, Math.round(n))));
  return (
    <div className="space-y-1">
      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Tamanho</span>
      <div className="flex items-center gap-1">
        <button type="button" onClick={() => v(valor - passo)} aria-label="Diminuir" className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 hover:bg-white/5"><Minus className="h-4 w-4" /></button>
        <input type="number" inputMode="numeric" value={Math.round(valor)} onChange={(e) => { const n = Number(e.target.value); if (Number.isFinite(n)) v(n); }} className={cn(campo, 'w-16 text-center')} aria-label="Tamanho" />
        <button type="button" onClick={() => v(valor + passo)} aria-label="Aumentar" className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 hover:bg-white/5"><Plus className="h-4 w-4" /></button>
      </div>
    </div>
  );
}
/**
 * Régua com o nome à esquerda e o valor (em %, °, px…) à direita.
 * F-290 (pedido do dono): ROLAR a lateral com o dedo NÃO mexe na régua. Ela só muda quando o dedo anda para o LADO (arrastar)
 * ou num toque parado; se o dedo começa a andar para cima/baixo, é rolagem e a régua fica como estava. Teclado: setas, Home, End.
 */
export function Faixa({ t, valor, onChange, min, max, passo = 1, sufixo = '', mostrar }: { t: string; valor: number; onChange: (v: number) => void; min: number; max: number; passo?: number; sufixo?: string; mostrar?: string }) {
  const trilho = useRef<HTMLDivElement>(null);
  const gesto = useRef<{ x: number; y: number; id: number; modo: 'espera' | 'arrasta' | 'rola' } | null>(null);
  const limitar = (v: number) => Math.min(max, Math.max(min, Math.round(v / passo) * passo));
  const noPonto = (clientX: number) => {
    const r = trilho.current?.getBoundingClientRect();
    if (!r || r.width <= 0) return;
    onChange(limitar(min + ((clientX - r.left) / r.width) * (max - min)));
  };
  const p = max > min ? Math.min(1, Math.max(0, (valor - min) / (max - min))) : 0;
  return (
    <div className="block">
      <span className="flex items-center justify-between text-[11px] font-semibold text-slate-300">{t}<span className="rounded-md bg-[#5D1BFF]/30 px-1.5 py-0.5 font-mono text-[11px] text-white">{mostrar ?? `${Math.round(valor * 100) / 100}${sufixo}`}</span></span>
      <div ref={trilho} role="slider" tabIndex={0} aria-label={t} aria-valuemin={min} aria-valuemax={max} aria-valuenow={valor}
        className="relative h-7 w-full cursor-pointer select-none outline-none focus-visible:ring-2 focus-visible:ring-[#8A2EFF] rounded-full" style={{ touchAction: 'pan-y' }}
        onPointerDown={(e) => {
          gesto.current = { x: e.clientX, y: e.clientY, id: e.pointerId, modo: e.pointerType === 'mouse' ? 'arrasta' : 'espera' };
          if (e.pointerType === 'mouse') { e.currentTarget.setPointerCapture(e.pointerId); noPonto(e.clientX); }
        }}
        onPointerMove={(e) => {
          const g = gesto.current;
          if (!g || g.id !== e.pointerId || g.modo === 'rola') return;
          if (g.modo === 'espera') {
            const dx = Math.abs(e.clientX - g.x), dy = Math.abs(e.clientY - g.y);
            if (dy > 6 && dy >= dx) { g.modo = 'rola'; return; }
            if (dx > 6 && dx > dy) { g.modo = 'arrasta'; e.currentTarget.setPointerCapture(e.pointerId); } else return;
          }
          noPonto(e.clientX);
        }}
        onPointerUp={(e) => { const g = gesto.current; if (g && g.id === e.pointerId && g.modo === 'espera') noPonto(e.clientX); gesto.current = null; }}
        onPointerCancel={() => { gesto.current = null; }}
        onKeyDown={(e) => {
          const k = e.key;
          if (k === 'ArrowRight' || k === 'ArrowUp') { e.preventDefault(); onChange(limitar(valor + passo)); }
          else if (k === 'ArrowLeft' || k === 'ArrowDown') { e.preventDefault(); onChange(limitar(valor - passo)); }
          else if (k === 'Home') { e.preventDefault(); onChange(min); }
          else if (k === 'End') { e.preventDefault(); onChange(max); }
        }}>
        <span className="absolute left-0 right-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-white/80" />
        <span className="absolute left-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-[#8A2EFF]" style={{ width: `${p * 100}%` }} />
        <span className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#8A2EFF] shadow" style={{ left: `${p * 100}%` }} />
      </div>
    </div>
  );
}
export function Chave({ t, ligado, onChange }: { t: string; ligado: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={ligado} onClick={() => onChange(!ligado)}
      className={cn('flex w-full items-center justify-between rounded-lg border px-3 py-2 text-sm', ligado ? 'border-[#8A2EFF] bg-[#5D1BFF]/25 text-white' : 'border-white/10 text-slate-300 hover:bg-white/5')}>
      {t}<span className={cn('relative h-5 w-9 rounded-full transition', ligado ? 'bg-[#8A2EFF]' : 'bg-white/15')}><span className={cn('absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all', ligado ? 'left-[18px]' : 'left-0.5')} /></span>
    </button>
  );
}
const Grupo = ({ t, children }: { t: string; children: ReactNode }) => (
  <div className="space-y-2 border-t border-white/5 pt-3 first:border-0 first:pt-0"><p className="text-[11px] font-bold text-[#B04DFF]">{t}</p>{children}</div>
);
export const Segmento = ({ ativo, onClick, children, rotulo }: { ativo: boolean; onClick: () => void; children: ReactNode; rotulo: string }) => (
  <button type="button" onClick={onClick} aria-pressed={ativo} aria-label={rotulo} title={rotulo}
    className={cn('flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border text-xs', ativo ? 'border-[#8A2EFF] bg-[#5D1BFF]/40 text-white' : 'border-white/10 text-slate-200 hover:bg-white/5')}>{children}</button>
);

function EditorDegrade({ d, cor, onChange }: { d: Degrade | null | undefined; cor: string; onChange: (d: Degrade | null) => void }) {
  return (
    <>
      <Chave t="Degradê" ligado={!!d} onChange={(v) => onChange(v ? { de: hex(cor), para: '#ffffff', angulo: 90 } : null)} />
      {d && (
        <div className="space-y-2">
          <Cor t="Cor inicial" valor={d.de} onChange={(v) => onChange({ ...d, de: v })} />
          <Cor t="Cor final" valor={d.para} onChange={(v) => onChange({ ...d, para: v })} />
          <Faixa t="Ângulo" valor={d.angulo} min={0} max={360} sufixo="°" onChange={(v) => onChange({ ...d, angulo: v })} />
        </div>
      )}
    </>
  );
}

function EditorSombra({ s, onChange }: { s: Sombra | null | undefined; onChange: (s: Sombra | null) => void }) {
  return (
    <>
      <Chave t="Sombra / brilho (neon)" ligado={!!s} onChange={(v) => onChange(v ? { cor: 'rgba(0,0,0,.45)', desfoque: 24, dx: 0, dy: 8 } : null)} />
      {s && (
        <div className="space-y-2">
          <Cor t="Cor da sombra" valor={s.cor} onChange={(v) => onChange({ ...s, cor: v })} />
          <Faixa t="Desfoque" valor={s.desfoque} min={0} max={120} sufixo="px" onChange={(v) => onChange({ ...s, desfoque: v })} />
          <div className="grid grid-cols-2 gap-3">
            <Faixa t="Deslocar →" valor={s.dx} min={-60} max={60} sufixo="px" onChange={(v) => onChange({ ...s, dx: v })} />
            <Faixa t="Deslocar ↓" valor={s.dy} min={-60} max={60} sufixo="px" onChange={(v) => onChange({ ...s, dy: v })} />
          </div>
        </div>
      )}
    </>
  );
}

// ───────────────────────────────────────────────────────────── botões de cada tipo de elemento
export type Aba = 'efeito' | 'logo' | 'redes' | 'texto' | 'cor' | 'formatar' | 'efeitos' | 'ajustes' | 'enquadrar' | 'forma' | 'posicao' | 'camadas' | 'fundo' | 'animar' | 'video';
export interface DefAba { id: Aba; nome: string; I: typeof Type }
const A = (id: Aba, nome: string, I: typeof Type): DefAba => ({ id, nome, I });

/** Os cartões que cada tipo de elemento oferece (o primeiro abre sozinho ao escolher o elemento). */
export function abasDe(c: Camada | null): DefAba[] {
  const fim = [A('animar', 'Animar', Clapperboard), A('efeitos', 'Efeitos', Sparkles), A('posicao', 'Posição', Move), A('camadas', 'Camadas', Layers)];
  if (!c) return [A('fundo', 'Fundo', PaintBucket), A('video', 'Vídeo', Film), A('camadas', 'Camadas', Layers)];
  switch (c.tipo) {
    case 'texto': return [A('texto', 'Texto', Type), A('cor', 'Cor', Palette), A('formatar', 'Formatar', Pilcrow), ...fim];
    case 'imagem': return [A('ajustes', 'Ajustes', SunMedium), A('enquadrar', 'Enquadrar', Crop), ...fim];
    case 'forma': return [A('cor', 'Cor', Palette), A('forma', 'Formato', Shapes), ...fim];
    case 'selo': return [A('texto', 'Texto', Type), A('cor', 'Cor', Palette), ...fim];
    case 'itens': return [A('texto', 'Itens', List), A('cor', 'Cor', Palette), ...fim];
    // F-278: a vaga da logo abre o cartão para pôr a logo; a linha das redes abre o cartão das redes e nomes
    case 'vaga': return [A('logo', 'Sua logo', ImagePlus), A('posicao', 'Posição', Move), A('camadas', 'Camadas', Layers)];
    case 'redes': return [A('redes', 'Redes sociais', Share2), A('cor', 'Cor', Palette), ...fim];
    // F-319: o efeito real (fogo, explosão, fumaça…): trocar, quando aparece, repetir, velocidade e força
    case 'efeito': return [A('efeitos', 'Efeito', Flame), A('animar', 'Animar', Clapperboard), A('posicao', 'Posição', Move), A('camadas', 'Camadas', Layers)];
  }
}

interface CartaoProps {
  aba: Aba;
  c: Camada | null;
  doc: Documento;
  mudar: (patch: Partial<Camada>) => void;
  mudarFundo: (cor: string) => void;
  mover: (para: 'cima' | 'baixo' | 'topo' | 'fundo') => void;
  camadas: ReactNode;
  /** cartão do vídeo (ver animação, criar, salvar e publicar) — montado pelo editor */
  video?: ReactNode;
  textoRef?: React.Ref<HTMLTextAreaElement>;
  /** F-278: abre a pasta Logos / envio do aparelho para colocar a logo no lugar da vaga */
  adicionarLogo?: () => void;
  /** F-308: trocar o fundo da arte (galeria, imagem própria, só cor) e o movimento dele — aparece no cartão "Fundo" */
  fundoDaArte?: ReactNode;
}

/** O cartão do botão escolhido. */
export function CartaoDaAba({ aba, c, doc, mudar, mudarFundo, mover, camadas, video, textoRef, adicionarLogo, fundoDaArte }: CartaoProps) {
  if (aba === 'camadas') return <>{camadas}</>;
  if (aba === 'video') return <>{video}</>;
  if (aba === 'animar' && c) return <AnimarCamada c={c} doc={doc} mudar={mudar} />;
  if (aba === 'fundo' || !c) return fundoDaArte ? <>{fundoDaArte}</> : <Cor t="Cor de fundo da arte" valor={doc.fundo} onChange={mudarFundo} doc={doc} />;
  const m = <T extends Camada>(p: Partial<T>) => mudar(p as Partial<Camada>);
  if (aba === 'posicao') return <PropsPosicao c={c} doc={doc} mudar={mudar} mover={mover} />;
  if (c.tipo === 'vaga') return (
    <div className="space-y-2" data-testid="cartao-vaga-logo">
      <button type="button" onClick={adicionarLogo} className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#5D1BFF] text-sm font-bold text-white hover:bg-[#8A2EFF]" data-testid="vaga-adicionar-logo"><ImagePlus className="h-5 w-5" />Adicionar logo</button>
      <p className="text-[11px] text-slate-400">Escolha uma logo da pasta Logos ou envie do aparelho (galeria ou arquivos). O quadrado pontilhado some e fica só a sua logo. Antes disso, você pode arrastar o quadrado para onde quiser.</p>
    </div>
  );
  if (c.tipo === 'redes' && aba === 'redes') return <PropsRedes c={c} m={m} />;
  if (c.tipo === 'efeito') return <PropsEfeito c={c} m={m} doc={doc} />;
  if (c.tipo === 'redes') return (
    <div className="space-y-3">
      <Cor t="Cor dos ícones e dos nomes" valor={c.cor} onChange={(v) => m<CamadaRedes>({ cor: v })} doc={doc} />
      <Cor t="Cor do detalhe (f do Facebook, play do YouTube)" valor={c.destaque} onChange={(v) => m<CamadaRedes>({ destaque: v })} doc={doc} />
    </div>
  );
  if (aba === 'efeitos') {
    return (
      <div className="space-y-3">
        {c.tipo === 'texto' && <EfeitosTexto c={c} m={m} />}
        <EditorSombra s={c.sombra} onChange={(s) => mudar({ sombra: s })} />
      </div>
    );
  }
  if (c.tipo === 'texto' && aba === 'cor' && (c.letreiro || c.fundo?.cheio)) {
    // F-249: faixa com letreiro e botão: a cor do fundo deles e, na faixa, a velocidade
    return (
      <div className="space-y-3">
        <CorTexto c={c} m={m} doc={doc} />
        {c.letreiro && <Cor t="Cor da faixa" valor={c.letreiro.fundo} onChange={(v) => m<CamadaTexto>({ letreiro: { ...c.letreiro!, fundo: v } })} doc={doc} />}
        {c.letreiro && <Faixa t="Velocidade do texto" valor={c.letreiro.velocidade} min={0} max={400} sufixo=" px/s" onChange={(v) => m<CamadaTexto>({ letreiro: { ...c.letreiro!, velocidade: v } })} />}
        {c.fundo?.cheio && <Cor t="Cor do botão" valor={c.fundo.cor} onChange={(v) => m<CamadaTexto>({ fundo: { ...c.fundo!, cor: v } })} doc={doc} />}
        {c.fundo?.cheio && c.fundo.borda && <Cor t="Cor da borda do botão" valor={c.fundo.borda.cor} onChange={(v) => m<CamadaTexto>({ fundo: { ...c.fundo!, borda: { ...c.fundo!.borda!, cor: v } } })} doc={doc} />}
      </div>
    );
  }
  switch (c.tipo) {
    case 'texto': return aba === 'cor' ? <CorTexto c={c} m={m} doc={doc} /> : aba === 'formatar' ? <FormatarTexto c={c} m={m} /> : <PropsTexto c={c} m={m} textoRef={textoRef} />;
    case 'imagem': return aba === 'enquadrar' ? <EnquadrarImagem c={c} m={m} /> : <AjustesImagem c={c} m={m} />;
    case 'forma': return aba === 'forma' ? <FormatoForma c={c} m={m} /> : <CorForma c={c} m={m} doc={doc} />;
    case 'selo': return aba === 'cor' ? <CorSelo c={c} m={m} doc={doc} /> : <PropsSelo c={c} m={m} />;
    case 'itens': return aba === 'cor' ? <CorItens c={c} m={m} doc={doc} /> : <PropsItens c={c} m={m} />;
    default: return null;
  }
}

/**
 * F-319: o cartão do EFEITO REAL — a galeria com as filmagens (toque para trocar), o segundo em que começa, repetir em laço
 * (e por quanto tempo), velocidade, força da luz e espelhar. Mover, aumentar e girar: arrastando na arte (cartão Posição).
 */
function PropsEfeito({ c, m, doc }: { c: CamadaEfeito; m: (p: Partial<CamadaEfeito>) => void; doc: Documento }) {
  const total = Math.max(1, duracaoDoVideo(doc));
  const atual = efeitoPorId(c.efeito);
  const grupos = [...new Set(EFEITOS_REAIS.map((e) => e.grupo))] as GrupoDoEfeito[];
  return (
    <div className="space-y-3" data-testid="cartao-efeito-real">
      <p className="text-[11px] text-slate-400">Filmagem real de efeito{atual ? `: ${atual.nome}` : ''}. Toque em outra para trocar; arraste na arte para mudar o lugar e o tamanho.</p>
      {grupos.map((g) => (
        <div key={g} className="space-y-1">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{NOMES_DOS_GRUPOS[g]}</span>
          <div className="grid grid-cols-3 gap-1.5">
            {EFEITOS_REAIS.filter((e) => e.grupo === g).map((e) => (
              <button key={e.id} type="button" onClick={() => m({ efeito: e.id, repetir: e.laco ? c.repetir : false, nome: c.nome })} data-testid={`efeito-${e.id}`}
                className={cn('overflow-hidden rounded-lg border-2 bg-black text-left', e.id === c.efeito ? 'border-[#FFD400]' : 'border-white/10 hover:border-white/40')}>
                <img src={posterDoEfeito(e.id)} alt="" className="aspect-video w-full object-cover" loading="lazy" />
                <span className="block truncate px-1 py-0.5 text-[10px] font-semibold text-white">{e.nome}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
      <Faixa t="Começa no segundo" valor={c.inicio} min={0} max={Math.round(total * 10) / 10} passo={0.05} sufixo=" s" onChange={(v) => m({ inicio: v })} />
      {atual?.laco && (
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-200">
          <input type="checkbox" checked={c.repetir} onChange={(e) => m({ repetir: e.target.checked })} data-testid="efeito-repetir" />Repetir sem parar (laço)
        </label>
      )}
      {c.repetir && <Faixa t="Por quanto tempo (0 = até o fim)" valor={c.duracao ?? 0} min={0} max={Math.round(total * 10) / 10} passo={0.1} sufixo=" s" onChange={(v) => m({ duracao: v || null })} />}
      <Faixa t="Velocidade" valor={c.velocidade ?? 1} min={0.25} max={2.5} passo={0.05} sufixo="×" onChange={(v) => m({ velocidade: v })} />
      <Faixa t="Transparência" valor={Math.round(c.opacidade * 100)} min={0} max={100} sufixo="%" onChange={(v) => m({ opacidade: v / 100 })} />
      <div className="flex flex-wrap gap-1.5">
        {([['chave', 'Recorte real (padrão)'], ['screen', 'Luz suave'], ['lighter', 'Luz mais forte'], ['clara', 'Explosão clara']] as const).map(([k, nome]) => (
          <button key={k} type="button" aria-pressed={(c.mistura ?? 'chave') === k} onClick={() => m({ mistura: k })} data-testid={`efeito-mistura-${k}`}
            className={cn('min-h-8 rounded-lg border px-2.5 py-1 text-xs font-semibold', (c.mistura ?? 'chave') === k ? 'border-[#FFD400] bg-[#FFD400]/15 text-[#FFD400]' : 'border-white/10 text-slate-300')}>{nome}</button>
        ))}
        <button type="button" aria-pressed={!!c.espelhar} onClick={() => m({ espelhar: !c.espelhar })} data-testid="efeito-espelhar"
          className={cn('min-h-8 rounded-lg border px-2.5 py-1 text-xs font-semibold', c.espelhar ? 'border-[#FFD400] bg-[#FFD400]/15 text-[#FFD400]' : 'border-white/10 text-slate-300')}>Espelhar</button>
      </div>
    </div>
  );
}

/**
 * F-278: escolher quais redes aparecem (todas, algumas ou só uma) e o nome de cada uma, que aparece embaixo do ícone.
 * A ordem é a da lista; desmarcar tira a rede da linha.
 */
function PropsRedes({ c, m }: { c: CamadaRedes; m: (p: Partial<CamadaRedes>) => void }) {
  const ativa = new Map(c.redes.map((r) => [r.rede, r.nome]));
  const trocar = (rede: CamadaRedes['redes'][number]['rede'], ligar: boolean) => {
    const lista = REDES_SOCIAIS.filter((r) => (r.rede === rede ? ligar : ativa.has(r.rede))).map((r) => ({ rede: r.rede, nome: ativa.get(r.rede) ?? '' }));
    m({ redes: lista });
  };
  const nomear = (rede: CamadaRedes['redes'][number]['rede'], nome: string) => m({ redes: c.redes.map((r) => (r.rede === rede ? { ...r, nome: nome.slice(0, 40) } : r)) });
  return (
    <div className="space-y-2" data-testid="cartao-redes">
      <p className="text-[11px] text-slate-400">Marque as redes que aparecem e escreva o nome de cada uma (ex.: @minhaloja). O nome fica embaixo do ícone.</p>
      {REDES_SOCIAIS.map((r) => {
        const ligada = ativa.has(r.rede);
        return (
          <div key={r.rede} className="flex items-center gap-2">
            <label className="flex w-32 shrink-0 items-center gap-2 text-sm text-white"><input type="checkbox" checked={ligada} onChange={(e) => trocar(r.rede, e.target.checked)} className="h-4 w-4 accent-[#8A2EFF]" data-testid={`rede-${r.rede}`} />{r.nome}</label>
            <input value={ativa.get(r.rede) ?? ''} disabled={!ligada} onChange={(e) => nomear(r.rede, e.target.value)} placeholder={ligada ? 'nome (opcional)' : ''} className={cn(campo, 'py-1.5 disabled:opacity-40')} data-testid={`rede-nome-${r.rede}`} />
          </div>
        );
      })}
      <div className="flex gap-2 pt-1">
        <button type="button" onClick={() => m({ redes: REDES_SOCIAIS.slice(0, 4).map((r) => ({ rede: r.rede, nome: ativa.get(r.rede) ?? '' })) })} className="flex-1 rounded-lg border border-white/15 py-1.5 text-xs text-white hover:bg-white/5">Padrão (4 redes)</button>
        <button type="button" onClick={() => m({ redes: [] })} className="flex-1 rounded-lg border border-rose-400/40 py-1.5 text-xs text-rose-300 hover:bg-rose-500/10">Tirar todas</button>
      </div>
    </div>
  );
}

/** F-225: movimento do elemento no vídeo (como as animações do Canva). */
function AnimarCamada({ c, doc, mudar }: { c: Camada; doc: Documento; mudar: (p: Partial<Camada>) => void }) {
  return (
    <div className="space-y-3">
      <MovimentoDoElemento c={c} doc={doc} mudar={mudar} />
      <p className="text-[11px] text-slate-400">A arte continua sendo uma imagem. Com animação, use o botão <b>Vídeo</b> (toque fora dos elementos) para ver o movimento e criar o vídeo.</p>
    </div>
  );
}

/** linha de opções que rola para o lado (não ocupa a tela) */
function LinhaDeOpcoes({ t, children }: { t: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{t}</p>
      <div className="flex gap-1.5 overflow-x-auto pb-1" role="radiogroup" aria-label={t}>{children}</div>
    </div>
  );
}
const Chip = ({ ativo, onClick, children, testid }: { ativo: boolean; onClick: () => void; children: ReactNode; testid?: string }) => (
  <button type="button" role="radio" aria-checked={ativo} onClick={onClick} data-testid={testid}
    className={cn('h-8 shrink-0 rounded-full border px-3 text-[11px] font-semibold', ativo ? 'border-[#FFD400] bg-[#FFD400]/15 text-[#FFD400]' : 'border-white/10 text-slate-200 hover:bg-white/5')}>{children}</button>
);

/**
 * F-290 — MOVIMENTO DO ELEMENTO (pedido do dono): entrada, ATÉ DOIS movimentos contínuos juntos (ex.: pulsar e balançar), saída
 * no fim do tempo e, quando passado `aoPadrao`, o botão "Movimento padrão" (volta ao movimento com que a arte nasceu).
 */
export function MovimentoDoElemento({ c, doc, mudar, aoPadrao }: { c: Camada; doc: Documento; mudar: (p: Partial<Camada>) => void; aoPadrao?: () => void }) {
  const a = c.animacao ?? null;
  const total = duracaoDoVideo(doc);
  const cont = (t: TipoDeAnimacao | null | undefined) => !!t && CONTINUAS.includes(t);
  const entrada = a && !cont(a.tipo) ? a.tipo : null;
  const mov1 = a ? (cont(a.tipo) ? a.tipo : a.depois ?? null) : null;
  const mov2 = a?.depois2 ?? null;
  const saida = a?.saida ?? null;
  const montar = (e: TipoDeAnimacao | null, m1: TipoDeAnimacao | null, m2: TipoDeAnimacao | null, s: Animacao['saida']) => {
    if (!e && !m1 && !m2 && !s) return mudar({ animacao: null });
    const atraso = a?.atraso ?? 0.3, duracao = a?.duracao ?? 0.8;
    if (e) return mudar({ animacao: { tipo: e, atraso, duracao, depois: m1, depois2: m2, saida: s } });
    if (m1) return mudar({ animacao: { tipo: m1, atraso, duracao, depois: null, depois2: m2, saida: s } });
    if (m2) return mudar({ animacao: { tipo: m2, atraso, duracao, depois: null, depois2: null, saida: s } });
    return mudar({ animacao: { tipo: 'surgir', atraso: 0, duracao: 0.1, depois: null, depois2: null, saida: s } });
  };
  const entradas = ANIMACOES.filter((x) => !x.continua && (!x.so || x.so.includes(c.tipo)));
  const continuas = ANIMACOES.filter((x) => x.continua && (!x.so || x.so.includes(c.tipo)));
  return (
    <div className="space-y-2" data-testid="movimento-do-elemento">
      {aoPadrao && (
        <button type="button" onClick={aoPadrao} className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-[#25D366]/50 bg-[#25D366]/10 text-xs font-bold text-[#7dffb0] hover:bg-[#25D366]/20" data-testid="movimento-padrao">
          Movimento padrão
        </button>
      )}
      <LinhaDeOpcoes t="Entrada">
        <Chip ativo={!entrada} onClick={() => montar(null, mov1, mov2, saida)}>Nenhuma</Chip>
        {entradas.map((x) => <Chip key={x.id} ativo={entrada === x.id} onClick={() => montar(x.id, mov1, mov2, saida)} testid={`mov-entrada-${x.id}`}>{x.nome}</Chip>)}
      </LinhaDeOpcoes>
      <LinhaDeOpcoes t="Movimento 1 (fica se mexendo)">
        <Chip ativo={!mov1} onClick={() => montar(entrada, null, mov2, saida)}>Nenhum</Chip>
        {continuas.map((x) => <Chip key={x.id} ativo={mov1 === x.id} onClick={() => montar(entrada, x.id, mov2 === x.id ? null : mov2, saida)} testid={`mov-1-${x.id}`}>{x.nome}</Chip>)}
      </LinhaDeOpcoes>
      <LinhaDeOpcoes t="Movimento 2 (junto com o 1)">
        <Chip ativo={!mov2} onClick={() => montar(entrada, mov1, null, saida)}>Nenhum</Chip>
        {continuas.filter((x) => x.id !== mov1).map((x) => <Chip key={x.id} ativo={mov2 === x.id} onClick={() => montar(entrada, mov1, x.id, saida)} testid={`mov-2-${x.id}`}>{x.nome}</Chip>)}
      </LinhaDeOpcoes>
      <LinhaDeOpcoes t="Saída (no fim)">
        <Chip ativo={!saida} onClick={() => montar(entrada, mov1, mov2, null)}>Nenhuma</Chip>
        {SAIDAS.map((x) => <Chip key={x.id} ativo={saida?.tipo === x.id} onClick={() => montar(entrada, mov1, mov2, { tipo: x.id, duracao: saida?.duracao ?? 0.6 })} testid={`mov-saida-${x.id}`}>{x.nome}</Chip>)}
      </LinhaDeOpcoes>
      {a && (
        <div className="grid gap-2 sm:grid-cols-2">
          <Faixa t="Começa em" valor={a.atraso} min={0} max={Math.max(0, total - 0.5)} passo={0.1} mostrar={`${a.atraso.toFixed(1)} s`} onChange={(v) => mudar({ animacao: { ...a, atraso: v } })} />
          {entrada && <Faixa t="Velocidade da entrada" valor={a.duracao} min={0.2} max={3} passo={0.1} mostrar={`${a.duracao.toFixed(1)} s`} onChange={(v) => mudar({ animacao: { ...a, duracao: v } })} />}
          {saida && <Faixa t="Velocidade da saída" valor={saida.duracao} min={0.2} max={2} passo={0.1} mostrar={`${saida.duracao.toFixed(1)} s`} onChange={(v) => mudar({ animacao: { ...a, saida: { ...saida, duracao: v } } })} />}
        </div>
      )}
    </div>
  );
}

function PropsPosicao({ c, doc, mudar, mover }: { c: Camada; doc: Documento; mudar: (p: Partial<Camada>) => void; mover: CartaoProps['mover'] }) {
  const { w: W, h: H } = doc.formato === '16:9' ? { w: 1920, h: 1080 } : { w: 1080, h: 1920 };
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-1.5" aria-label="Alinhar na arte">
        {([['Esquerda', { x: 0 }], ['Centro', { x: Math.round((W - c.w) / 2) }], ['Direita', { x: W - c.w }],
          ['Topo', { y: 0 }], ['Meio', { y: Math.round((H - c.h) / 2) }], ['Base', { y: H - c.h }]] as const).map(([n, p]) => (
          <button key={n} type="button" onClick={() => mudar(p)} className="h-10 rounded-lg border border-white/10 text-xs text-slate-200 hover:bg-white/5">{n}</button>
        ))}
      </div>
      <div className="grid grid-cols-4 gap-1.5" aria-label="Ordem">
        <Segmento ativo={false} onClick={() => mover('topo')} rotulo="Para a frente de tudo"><ChevronsUp className="h-4 w-4" /></Segmento>
        <Segmento ativo={false} onClick={() => mover('cima')} rotulo="Trazer para a frente"><ArrowUp className="h-4 w-4" /></Segmento>
        <Segmento ativo={false} onClick={() => mover('baixo')} rotulo="Mandar para trás"><ArrowDown className="h-4 w-4" /></Segmento>
        <Segmento ativo={false} onClick={() => mover('fundo')} rotulo="Para trás de tudo"><ChevronsDown className="h-4 w-4" /></Segmento>
      </div>
      <Faixa t="Girar" valor={c.rot} min={-180} max={180} sufixo="°" onChange={(v) => mudar({ rot: v })} />
      <Faixa t="Transparência" valor={Math.round(c.opacidade * 100)} min={0} max={100} sufixo="%" onChange={(v) => mudar({ opacidade: v / 100 })} />
      <div className="grid grid-cols-4 gap-1.5">
        <Num t="X" valor={c.x} onChange={(v) => mudar({ x: v })} />
        <Num t="Y" valor={c.y} onChange={(v) => mudar({ y: v })} />
        <Num t="Largura" valor={c.w} min={8} onChange={(v) => mudar({ w: Math.max(8, v) })} />
        <Num t="Altura" valor={c.h} min={8} onChange={(v) => mudar({ h: Math.max(8, v) })} />
      </div>
    </div>
  );
}

const Fonte = ({ valor, onChange }: { valor: string; onChange: (v: string) => void }) => (
  <Rot t="Fonte">
    <select value={valor} onChange={(e) => onChange(e.target.value)} className={campo} data-testid="studio-fonte">
      {FONTES_STUDIO.map((x) => <option key={x.id} value={x.id} className="bg-[#140632]">{x.nome}</option>)}
    </select>
  </Rot>
);

function PropsTexto({ c, m, textoRef }: { c: CamadaTexto; m: (p: Partial<CamadaTexto>) => void; textoRef?: React.Ref<HTMLTextAreaElement> }) {
  const f = fonteDoStudio(c.fonte);
  return (
    <div className="space-y-3">
      <Rot t="Texto"><textarea ref={textoRef} value={c.texto} onChange={(e) => m({ texto: e.target.value })} rows={3} className={cn(campo, 'resize-y text-base')} data-testid="studio-texto" /></Rot>
      <Rot t="Modelo 3D (letras iguais à foto)">
        <select value={modeloDeTextoAtual(c.estilo3d ?? undefined) ?? ''} onChange={(e) => m({ estilo3d: e.target.value || null })} className={campo} aria-label="Modelo 3D">
          <option value="" className="bg-[#140632]">Nenhum (texto normal)</option>
          {ESTILOS_TEXTO_3D.filter((e) => !e.antigo || e.id === modeloDeTextoAtual(c.estilo3d ?? undefined)).map((e) => <option key={e.id} value={e.id} className="bg-[#140632]">{e.nome}</option>)}
        </select>
      </Rot>
      {estiloTexto3D(c.estilo3d ?? undefined) && (() => {
        const modelo = modeloDeTextoAtual(c.estilo3d ?? undefined)!, metal = temCorPropria(modelo);
        const pad = CORES_DO_MODELO[modelo] ?? CORES_DO_MODELO['oferta-amarela'];
        const op = c.opcoesLetras ?? {};
        const mudar = (p: Partial<NonNullable<CamadaTexto['opcoesLetras']>>) => m({ opcoesLetras: { ...op, ...p } });
        const ls = linhasDoTexto(c);
        return (
          <>
            <Cor t="Cor da letra" valor={op.cor ?? pad.cor} onChange={(v) => mudar({ cor: v })} />
            <Cor t={metal ? 'Cor da borda' : 'Cor do contorno'} valor={op.contorno ?? pad.borda ?? '#000000'} onChange={(v) => mudar({ contorno: v })} />
            {metal && op.contorno && <button type="button" onClick={() => mudar({ contorno: null, contorno2: null })} className="min-h-9 rounded-md bg-white/10 px-3 text-xs">Tirar a borda</button>}
            <Rot t="Frase principal (maior)">
              <select
                value={Array.isArray(op.destaque) ? 'auto' : typeof op.destaque === 'number' ? String(op.destaque) : (op.destaque ?? 'auto')}
                onChange={(e) => { const v = e.target.value; mudar({ destaque: v === 'auto' || v === 'igual' ? v : Number(v) }); }}
                className={campo} aria-label="Frase principal"
              >
                <option value="auto" className="bg-[#140632]">Automática (preço ou frase forte)</option>
                <option value="igual" className="bg-[#140632]">Todas do mesmo tamanho</option>
                {ls.length > 1 && ls.map((l, i) => <option key={i} value={String(i)} className="bg-[#140632]">{`Linha ${i + 1}: ${l.slice(0, 24)}`}</option>)}
              </select>
            </Rot>
            {ls.length > 1 && (op.destaque !== 'igual' || usaSegunda(modelo, 'n', 1)) && (
              <>
                <Cor t="Cor das frases menores" valor={op.cor2 ?? pad.cor2} onChange={(v) => mudar({ cor2: v })} />
                <Cor t="Borda das frases menores" valor={op.contorno2 ?? op.contorno ?? pad.borda2 ?? '#000000'} onChange={(v) => mudar({ contorno2: v })} />
              </>
            )}
            {((metal && !ehTextoAprovado(modelo)) || modelo === 'letras-arredondadas') && (
              <Rot t="Letra do modelo">
                <select value={op.fonte ?? (metal ? '' : 'letras-arredondadas')} onChange={(e) => mudar({ fonte: e.target.value || undefined })} className={campo} aria-label="Letra do modelo">
                  {metal && <option value="" className="bg-[#140632]">Letra do modelo (original)</option>}
                  {FONTES_ARREDONDADAS.map((l) => <option key={l.id} value={l.id} className="bg-[#140632]">{l.nome}</option>)}
                </select>
              </Rot>
            )}
          </>
        );
      })()}
      <Fonte valor={c.fonte} onChange={(v) => m({ fonte: v, peso: undefined })} />
      <div className="flex flex-wrap items-end gap-3">
        <Tamanho valor={c.tamanho} onChange={(v) => m({ tamanho: v })} />
        {f.pesos.length > 1 && (
          <Rot t="Peso" className="min-w-[130px] flex-1">
            <select value={c.peso ?? Math.max(...f.pesos)} onChange={(e) => m({ peso: Number(e.target.value) })} className={campo} aria-label="Peso">
              {f.pesos.map((p) => <option key={p} value={p} className="bg-[#140632]">{p === 900 ? 'Black' : p >= 800 ? 'Extra negrito' : p >= 700 ? 'Negrito' : p >= 600 ? 'Seminegrito' : 'Médio'}</option>)}
            </select>
          </Rot>
        )}
      </div>
    </div>
  );
}

function CorTexto({ c, m, doc }: { c: CamadaTexto; m: (p: Partial<CamadaTexto>) => void; doc: Documento }) {
  const duas = c.corUltimaLinha !== undefined && c.corUltimaLinha !== null;
  return (
    <div className="space-y-3">
      <Cor t={duas ? 'Cor das primeiras linhas' : 'Cor do texto'} valor={c.cor} onChange={(v) => m({ cor: v })} doc={doc} />
      <Chave t="Última linha em outra cor" ligado={duas} onChange={(v) => m({ corUltimaLinha: v ? '#ffd21f' : null })} />
      {duas && <Cor t="Cor da última linha" valor={c.corUltimaLinha!} onChange={(v) => m({ corUltimaLinha: v })} doc={doc} />}
      <EditorDegrade d={c.degrade} cor={c.cor} onChange={(d) => m({ degrade: d })} />
      {c.degrade && <p className="text-[11px] text-amber-200">Com o degradê ligado, ele manda na cor do texto. Desligue para usar uma cor só.</p>}
    </div>
  );
}

function FormatarTexto({ c, m }: { c: CamadaTexto; m: (p: Partial<CamadaTexto>) => void }) {
  return (
    <div className="space-y-3">
      <div className="flex gap-1.5">
        {([['left', AlignLeft, 'Alinhar à esquerda'], ['center', AlignCenter, 'Centralizar'], ['right', AlignRight, 'Alinhar à direita']] as const).map(([a, I, r]) => (
          <Segmento key={a} ativo={c.alinhamento === a} onClick={() => m({ alinhamento: a })} rotulo={r}><I className="h-4 w-4" /></Segmento>
        ))}
        <Segmento ativo={c.italico} onClick={() => m({ italico: !c.italico })} rotulo="Itálico"><span className="text-sm italic">I</span></Segmento>
        <Segmento ativo={c.maiusculas} onClick={() => m({ maiusculas: !c.maiusculas })} rotulo="Tudo maiúsculo"><span className="text-xs font-bold">AA</span></Segmento>
      </div>
      <Faixa t="Espaço entre letras" valor={c.espacamento} min={-0.1} max={0.5} passo={0.01} mostrar={`${Math.round(c.espacamento * 100)}%`} onChange={(v) => m({ espacamento: v })} />
      <Faixa t="Altura da linha" valor={c.entrelinha} min={0.7} max={2} passo={0.05} mostrar={`${Math.round(c.entrelinha * 100)}%`} onChange={(v) => m({ entrelinha: v })} />
    </div>
  );
}

function EfeitosTexto({ c, m }: { c: CamadaTexto; m: (p: Partial<CamadaTexto>) => void }) {
  return (
    <>
      <Chave t="Contorno" ligado={!!c.contorno} onChange={(v) => m({ contorno: v ? { cor: '#000000', largura: Math.max(2, Math.round(c.tamanho * 0.03)) } : null })} />
      {c.contorno && <div className="space-y-2"><Cor t="Cor do contorno" valor={c.contorno.cor} onChange={(v) => m({ contorno: { ...c.contorno!, cor: v } })} /><Faixa t="Espessura" valor={c.contorno.largura} min={1} max={40} sufixo="px" onChange={(v) => m({ contorno: { ...c.contorno!, largura: v } })} /></div>}
      <Chave t="Caixa / pílula atrás" ligado={!!c.fundo} onChange={(v) => m({ fundo: v ? { cor: '#ffd21f', raio: 40, margem: Math.round(c.tamanho * 0.8) } : null })} />
      {c.fundo && <div className="space-y-2"><Cor t="Cor da caixa" valor={c.fundo.cor} onChange={(v) => m({ fundo: { ...c.fundo!, cor: v } })} /><Faixa t="Cantos" valor={c.fundo.raio} min={0} max={120} sufixo="px" onChange={(v) => m({ fundo: { ...c.fundo!, raio: v } })} /><Faixa t="Margem" valor={c.fundo.margem} min={0} max={160} sufixo="px" onChange={(v) => m({ fundo: { ...c.fundo!, margem: v } })} /></div>}
    </>
  );
}

function CorForma({ c, m, doc }: { c: CamadaForma; m: (p: Partial<CamadaForma>) => void; doc: Documento }) {
  return (
    <div className="space-y-3">
      <Cor t="Cor" valor={c.cor} onChange={(v) => m({ cor: v })} doc={doc} />
      <button type="button" onClick={() => m({ cor: 'rgba(0,0,0,0)', degrade: null })} className="h-10 w-full rounded-lg border border-white/10 text-xs text-slate-300 hover:bg-white/5">Sem preenchimento</button>
      <EditorDegrade d={c.degrade} cor={c.cor} onChange={(d) => m({ degrade: d })} />
    </div>
  );
}

function FormatoForma({ c, m }: { c: CamadaForma; m: (p: Partial<CamadaForma>) => void }) {
  return (
    <div className="space-y-3">
      <div className="flex gap-1.5">
        <Segmento ativo={c.forma === 'retangulo'} onClick={() => m({ forma: 'retangulo' })} rotulo="Retângulo"><Square className="h-4 w-4" />Retângulo</Segmento>
        <Segmento ativo={c.forma === 'elipse'} onClick={() => m({ forma: 'elipse' })} rotulo="Círculo"><Circle className="h-4 w-4" />Círculo</Segmento>
      </div>
      {c.forma === 'retangulo' && <Faixa t="Cantos arredondados" valor={c.raio} min={0} max={Math.round(Math.min(c.w, c.h) / 2)} sufixo="px" onChange={(v) => m({ raio: v })} />}
      <Faixa t="Inclinação" valor={c.inclinacao} min={-45} max={45} sufixo="°" onChange={(v) => m({ inclinacao: v })} />
      <Chave t="Borda" ligado={!!c.borda} onChange={(v) => m({ borda: v ? { cor: '#ffffff', largura: 6 } : null })} />
      {c.borda && <div className="space-y-2"><Cor t="Cor da borda" valor={c.borda.cor} onChange={(v) => m({ borda: { ...c.borda!, cor: v } })} /><Faixa t="Espessura" valor={c.borda.largura} min={1} max={60} sufixo="px" onChange={(v) => m({ borda: { ...c.borda!, largura: v } })} /></div>}
    </div>
  );
}

function AjustesImagem({ c, m }: { c: CamadaImagem; m: (p: Partial<CamadaImagem>) => void }) {
  return (
    <div className="space-y-2">
      <Faixa t="Brilho" valor={c.brilho} min={30} max={200} sufixo="%" onChange={(v) => m({ brilho: v })} />
      <Faixa t="Contraste" valor={c.contraste} min={30} max={200} sufixo="%" onChange={(v) => m({ contraste: v })} />
      <Faixa t="Saturação" valor={c.saturacao} min={0} max={250} sufixo="%" onChange={(v) => m({ saturacao: v })} />
      <Faixa t="Desfoque" valor={c.desfoque} min={0} max={30} sufixo="px" onChange={(v) => m({ desfoque: v })} />
      {/* F-288: trocar a cor da imagem (fundo, fita da logo) */}
      <Faixa t="Cor (tom)" valor={c.matiz ?? 0} min={-180} max={180} sufixo="°" onChange={(v) => m({ matiz: v })} />
      <button type="button" onClick={() => m({ brilho: 100, contraste: 100, saturacao: 100, desfoque: 0, matiz: 0 })} className="h-10 w-full rounded-lg border border-white/10 text-xs hover:bg-white/5">Restaurar ajustes</button>
    </div>
  );
}

function EnquadrarImagem({ c, m }: { c: CamadaImagem; m: (p: Partial<CamadaImagem>) => void }) {
  return (
    <div className="space-y-2">
      <Faixa t="Zoom" valor={c.zoom} min={1} max={4} passo={0.05} mostrar={`${Math.round(c.zoom * 100)}%`} onChange={(v) => m({ zoom: v })} />
      <Faixa t="Enquadrar ↔" valor={c.focoX} min={0} max={100} sufixo="%" onChange={(v) => m({ focoX: v })} />
      <Faixa t="Enquadrar ↕" valor={c.focoY} min={0} max={100} sufixo="%" onChange={(v) => m({ focoY: v })} />
      <Faixa t="Cantos arredondados" valor={c.raio} min={0} max={Math.round(Math.min(c.w, c.h) / 2)} sufixo="px" onChange={(v) => m({ raio: v })} />
      <button type="button" onClick={() => m({ zoom: 1, focoX: 50, focoY: 50 })} className="h-10 w-full rounded-lg border border-white/10 text-xs hover:bg-white/5">Centralizar a foto</button>
    </div>
  );
}

function PropsSelo({ c, m }: { c: CamadaSelo; m: (p: Partial<CamadaSelo>) => void }) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <Rot t="Formato do balão">
          <select className={campo} value={c.formato ?? 'circulo'} onChange={(e) => m({ formato: e.target.value as CamadaSelo['formato'] })} data-testid="selo-formato">
            <option value="circulo">Redondo</option><option value="oval">Oval</option><option value="placa">Placa</option>
          </select>
        </Rot>
        <Rot t="Moeda"><input className={campo} value={c.moeda ?? ''} maxLength={4} placeholder="R$" onChange={(e) => m({ moeda: e.target.value })} /></Rot>
        <Rot t="Texto de cima"><input className={campo} value={c.topo} maxLength={18} onChange={(e) => m({ topo: e.target.value })} /></Rot>
        <Rot t="Valor"><input className={campo} value={c.valor} maxLength={8} onChange={(e) => m({ valor: e.target.value })} /></Rot>
        <Rot t="Centavos"><input className={campo} value={c.sufixo} maxLength={4} onChange={(e) => m({ sufixo: e.target.value })} /></Rot>
        <Rot t="Texto de baixo"><input className={campo} value={c.base} maxLength={12} onChange={(e) => m({ base: e.target.value })} /></Rot>
      </div>
      <Fonte valor={c.fonte} onChange={(v) => m({ fonte: v })} />
    </div>
  );
}
function CorSelo({ c, m, doc }: { c: CamadaSelo; m: (p: Partial<CamadaSelo>) => void; doc: Documento }) {
  return (
    <div className="space-y-3">
      <Cor t="Cor do balão" valor={c.cor} onChange={(v) => m({ cor: v })} doc={doc} />
      {c.formato && c.formato !== 'circulo' && <Cor t="Cor de baixo do balão" valor={c.corFim ?? c.cor} onChange={(v) => m({ corFim: v })} doc={doc} />}
      <Cor t="Cor do valor" valor={c.corValor ?? c.corTexto} onChange={(v) => m({ corValor: v })} doc={doc} />
      <Cor t="Cor do R$" valor={c.corMoeda ?? c.corValor ?? c.corTexto} onChange={(v) => m({ corMoeda: v })} doc={doc} />
      <Cor t="Cor do texto de cima" valor={c.corTopo ?? c.corTexto} onChange={(v) => m({ corTopo: v })} doc={doc} />
      <Cor t="Cor do texto de baixo" valor={c.corTexto} onChange={(v) => m({ corTexto: v })} doc={doc} />
      <Cor t="Aro" valor={c.borda} onChange={(v) => m({ borda: v })} doc={doc} />
      {/* F-288: borda dos números do preço */}
      <Chave t="Borda nos números" ligado={!!c.contornoValor} onChange={(v) => m({ contornoValor: v ? { cor: '#7a0010', largura: Math.max(3, Math.round(c.h * 0.012)) } : null })} />
      {c.contornoValor && <Cor t="Cor da borda dos números" valor={c.contornoValor.cor} onChange={(v) => m({ contornoValor: { ...c.contornoValor!, cor: v } })} doc={doc} />}
      {c.contornoValor && <Faixa t="Espessura da borda" valor={c.contornoValor.largura} min={1} max={Math.max(12, Math.round(c.h * 0.05))} sufixo="px" onChange={(v) => m({ contornoValor: { ...c.contornoValor!, largura: v } })} />}
    </div>
  );
}

function PropsItens({ c, m }: { c: CamadaItens; m: (p: Partial<CamadaItens>) => void }) {
  return (
    <div className="space-y-3">
      <Rot t="Itens (um por linha)"><textarea value={c.itens.join('\n')} rows={3} onChange={(e) => m({ itens: e.target.value.split('\n').slice(0, 6) })} className={cn(campo, 'resize-y text-base')} /></Rot>
      <Fonte valor={c.fonte} onChange={(v) => m({ fonte: v })} />
      <Tamanho valor={c.tamanho} min={10} max={160} onChange={(v) => m({ tamanho: v })} />
      <Chave t="Um embaixo do outro" ligado={c.vertical} onChange={(v) => m({ vertical: v })} />
    </div>
  );
}
function CorItens({ c, m, doc }: { c: CamadaItens; m: (p: Partial<CamadaItens>) => void; doc: Documento }) {
  return (
    <div className="space-y-3">
      <Cor t="Cor do texto" valor={c.cor} onChange={(v) => m({ cor: v })} doc={doc} />
      <Cor t="Cor do ícone" valor={c.destaque} onChange={(v) => m({ destaque: v })} doc={doc} />
    </div>
  );
}

const ICONE: Record<Camada['tipo'], typeof Type> = { texto: Type, forma: Square, imagem: ImageIcon, selo: Ticket, itens: List, vaga: ImagePlus, redes: Share2, efeito: Flame };

interface CamadasProps {
  doc: Documento; sel: string | null; onSelecionar: (id: string) => void;
  mudar: (id: string, p: Partial<Camada>) => void; mover: (id: string, para: 'cima' | 'baixo' | 'topo' | 'fundo') => void;
  duplicar: (id: string) => void; apagar: (id: string) => void;
}

/** Lista de camadas: a de cima aparece primeiro (como no Photoshop/Canva). */
export function PainelCamadas({ doc, sel, onSelecionar, mudar, mover, duplicar, apagar }: CamadasProps) {
  const lista = [...doc.camadas].reverse();
  const B = 'flex h-8 w-8 shrink-0 items-center justify-center rounded-md hover:bg-white/10';
  return (
    <ul className="max-h-80 space-y-1 overflow-y-auto pr-1" data-testid="studio-camadas">
      {lista.map((c) => {
        const I = ICONE[c.tipo];
        const ativa = c.id === sel;
        return (
          <li key={c.id} className={cn('rounded-lg border px-2 py-1 text-xs', ativa ? 'border-[#22d3ee] bg-[#22d3ee]/10' : 'border-white/5 bg-white/[0.03] hover:bg-white/5')}>
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => onSelecionar(c.id)} className="flex min-h-8 min-w-0 flex-1 items-center gap-1.5 text-left text-slate-100">
                <I className="h-4 w-4 shrink-0 text-[#B04DFF]" /><span className="truncate">{c.tipo === 'texto' ? (c.texto.split('\n')[0] || c.nome) : c.nome}</span>
              </button>
              <button type="button" title={c.visivel ? 'Ocultar' : 'Mostrar'} aria-label={c.visivel ? 'Ocultar' : 'Mostrar'} onClick={() => mudar(c.id, { visivel: !c.visivel })} className={cn(B, 'text-slate-300')}>{c.visivel ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}</button>
              <button type="button" title={c.bloqueada ? 'Destravar' : 'Travar'} aria-label={c.bloqueada ? 'Destravar' : 'Travar'} onClick={() => mudar(c.id, { bloqueada: !c.bloqueada })} className={cn(B, 'text-slate-300')}>{c.bloqueada ? <Lock className="h-4 w-4 text-[#FFD400]" /> : <LockOpen className="h-4 w-4" />}</button>
            </div>
            {ativa && (
              <div className="mt-1 flex justify-end gap-1 border-t border-white/5 pt-1">
                <button type="button" title="Trazer para a frente" aria-label="Trazer para a frente" onClick={() => mover(c.id, 'cima')} className={B}><ArrowUp className="h-4 w-4" /></button>
                <button type="button" title="Mandar para trás" aria-label="Mandar para trás" onClick={() => mover(c.id, 'baixo')} className={B}><ArrowDown className="h-4 w-4" /></button>
                <button type="button" title="Duplicar" aria-label="Duplicar" onClick={() => duplicar(c.id)} className={B}><Copy className="h-4 w-4" /></button>
                <button type="button" title="Excluir" aria-label="Excluir" onClick={() => apagar(c.id)} className={cn(B, 'text-rose-300')}><Trash2 className="h-4 w-4" /></button>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
