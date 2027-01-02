// F-496/F-501/F-502 (pedidos do dono): a prévia toca AO VIVO no motor do vídeo final. Trocar algo muda na hora, nada é gerado aqui
// (o arquivo só nasce em "Criar meu vídeo"). Embaixo, a linha do tempo; na tela, cada elemento pode ser arrastado, produto por produto.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Pause, Play, RotateCcw } from 'lucide-react';
import { TAMANHO_DOC } from '@/lib/studio/documento';
import type { ProjetoDeVideo } from '@/lib/studio/video/linha';
import {
  caixaDoGrupo, cenaDoVideo, dentroDaTela, deslocarGrupo, grupoNoPonto, lugarDoGrupo, nomeDoGrupo, soToque, type Ponto, type PosicoesDoVideo,
} from '@/lib/studio/video/posicoesPorProduto';
import { chaveDaPrevia } from '@/lib/studio/video/previaEmHd';
import { acordarAoVivo, desenharAoVivo, descansarAoVivo, intervaloDoDesenho, previaAoVivo, trocarAoVivo } from '@/lib/studio/video/previaNaHora';

const ESPERA_MS = 80; // junta as teclas digitadas depressa numa troca só
const COMECO_DO_ARRASTE = 6; // px na tela: menos que isso é um toque
const relogio = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

type Toque = (ev: React.MouseEvent<HTMLElement>, segundo: number) => void;
interface Pega { id: number; grupo: string; indice: number; cena: string; tempo: number; tela: Ponto; doc: Ponto; lugar: Ponto; p: Ponto; andou: boolean; escolhido: boolean; sob: string }

export function PreviaDoMotor({ projeto, amostra, base = '', className, quadro, aoTocar, modelo, posicoes, aoMover, aoTocarElemento, aoSoltarElemento, editando, irAo, descansar = false }: {
  projeto: ProjetoDeVideo; amostra?: { poster: string }; base?: string; className?: string; quadro?: string; aoTocar?: Toque;
  /** F-530: leva a prévia a este instante quando `vez` muda (produto que acabou de entrar) */
  irAo?: { segundo: number; vez: number };
  /** a pessoa tocou fora do elemento escolhido */
  aoSoltarElemento?: () => void;
  /** F-535: fica parada no quadro (o vídeo final está sendo criado e precisa do aparelho) */
  descansar?: boolean;
  /** com o quadro de edição aberto, o "Retornar ao lugar" já está nele */
  editando?: boolean;
  modelo: string; posicoes?: PosicoesDoVideo; aoMover?: (cena: string, grupo: string | null, p?: Ponto) => void; aoTocarElemento?: (grupo: string, cena: string) => void;
}) {
  const deitado = projeto.formato === '16:9';
  const tamanho = TAMANHO_DOC[projeto.formato];
  const chave = useMemo(() => chaveDaPrevia(projeto), [projeto]);
  const atual = useRef(projeto); atual.current = projeto;
  const tela = useRef<HTMLCanvasElement>(null), barra = useRef<HTMLInputElement>(null), marcador = useRef<HTMLSpanElement>(null);
  const redesenhar = useRef(false), pega = useRef<Pega | null>(null), arrastou = useRef(false);
  // F-521: só o elemento ESCOLHIDO (1 toque) pode ser arrastado; os outros deixam a página rolar
  const marcado = useRef<{ indice: number; grupo: string; cena: string } | null>(null), denovo = useRef(false);
  const [escolhido, setEscolhido] = useState<{ indice: number; grupo: string; cena: string } | null>(null);
  const avisar = useRef(aoSoltarElemento); avisar.current = aoSoltarElemento;
  const escolher = useCallback((e: { indice: number; grupo: string; cena: string } | null) => {
    const havia = !!marcado.current;
    marcado.current = e; redesenhar.current = true; setEscolhido(e);
    if (!e && havia) avisar.current?.();
  }, []);
  const [temQuadro, setTemQuadro] = useState(false);
  const [trocando, setTrocando] = useState(false);
  const [parado, setParado] = useState(descansar);
  useEffect(() => setParado(descansar), [descansar]);
  const andar = !parado;

  // F-530: se o vídeo vai trocar, o salto espera o novo ficar pronto
  const salto = useRef<number | null>(null);
  const chaveNoAr = useRef<string | null>(null);
  const saltar = () => {
    const v = previaAoVivo();
    if (salto.current == null || !v) return;
    v.tempo = Math.max(0, Math.min(salto.current, v.motor.total - 0.05));
    salto.current = null; redesenhar.current = true;
  };
  useEffect(() => {
    if (!irAo?.vez) return;
    salto.current = irAo.segundo;
    if (chaveNoAr.current === chave) saltar();
  }, [irAo?.vez]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    chaveNoAr.current = chave;
    const c = new AbortController();
    const t = setTimeout(() => {
      setTrocando(true);
      void trocarAoVivo(atual.current, chave, base, c.signal).then(() => { if (!c.signal.aborted) { setTrocando(false); saltar(); } });
    }, previaAoVivo() ? ESPERA_MS : 0);
    return () => { clearTimeout(t); c.abort(); };
  }, [chave, base]);

  useEffect(() => {
    acordarAoVivo();
    let raf = 0, antes = performance.now(), ultimo = 0, visto: ReturnType<typeof previaAoVivo> = null;
    const passo = (agora: number) => {
      raf = requestAnimationFrame(passo);
      const v = previaAoVivo(), c = tela.current;
      if (!v || !c) { antes = agora; return; }
      const novo = v !== visto || redesenhar.current;
      if (!novo && (!andar || agora - ultimo < intervaloDoDesenho(v.ms) - 2)) { if (!andar) antes = agora; return; }
      const total = v.motor.total;
      if (andar && total > 0) v.tempo = (v.tempo + Math.min(0.12, (agora - antes) / 1000)) % total;
      antes = agora; ultimo = agora - ((agora - ultimo) % intervaloDoDesenho(v.ms) || 0) * (agora - ultimo < 200 ? 1 : 0);
      desenharAoVivo(v);
      if (c.width !== v.tela.width || c.height !== v.tela.height) { c.width = v.tela.width; c.height = v.tela.height; }
      const ctx = c.getContext('2d');
      ctx?.drawImage(v.tela, 0, 0);
      const naTela = v.motor.cenaEm(v.tempo);
      if (ctx && !andar && marcado.current && naTela?.indice === marcado.current.indice) moldura(ctx, c.width / tamanho.w, naTela.doc, marcado.current.grupo);
      if (barra.current) { barra.current.max = String(total); barra.current.value = String(v.tempo); }
      if (marcador.current) marcador.current.textContent = `${relogio(v.tempo)} / ${relogio(total)}`;
      if (novo) { visto = v; redesenhar.current = false; setTemQuadro(true); }
    };
    raf = requestAnimationFrame(passo);
    return () => { cancelAnimationFrame(raf); descansarAoVivo(); };
  }, [andar, tamanho.w]);

  // iPhone: a página só deixa de rolar quando o dedo está no elemento escolhido
  useEffect(() => {
    const c = tela.current;
    if (!c) return;
    const segurar = (ev: TouchEvent) => { if (pega.current?.escolhido && ev.cancelable) ev.preventDefault(); };
    c.addEventListener('touchmove', segurar, { passive: false });
    return () => c.removeEventListener('touchmove', segurar);
  }, []);

  // tocar em qualquer outro canto da tela solta o elemento; rolar a página não solta
  useEffect(() => {
    if (!escolhido) return;
    let inicio: Ponto | null = null, espera = 0;
    const desceu = (ev: PointerEvent) => {
      const alvo = ev.target instanceof Element ? ev.target : null;
      inicio = !alvo || alvo === tela.current || alvo.closest('[data-testid="edicao-do-elemento"],[data-mantem-escolhido],[role="dialog"]') ? null : { x: ev.clientX, y: ev.clientY };
    };
    const subiu = (ev: PointerEvent) => {
      if (!inicio || Math.hypot(ev.clientX - inicio.x, ev.clientY - inicio.y) > COMECO_DO_ARRASTE * 2) return;
      espera = window.setTimeout(() => escolher(null), 120); // depois do clique, para o botão tocado não sair do lugar
    };
    document.addEventListener('pointerdown', desceu, true);
    document.addEventListener('pointerup', subiu, true);
    return () => { clearTimeout(espera); document.removeEventListener('pointerdown', desceu, true); document.removeEventListener('pointerup', subiu, true); };
  }, [escolhido, escolher]);

  // o quadro de edição foi fechado no "x": a moldura sai junto
  const editava = useRef(false);
  useEffect(() => { if (editava.current && !editando) escolher(null); editava.current = !!editando; }, [editando, escolher]);

  const noDocumento = useCallback((ev: { clientX: number; clientY: number }): Ponto & { escala: number } => {
    const r = tela.current!.getBoundingClientRect(), escala = Math.min(r.width / tamanho.w, r.height / tamanho.h) || 1;
    return { x: (ev.clientX - r.left - (r.width - tamanho.w * escala) / 2) / escala, y: (ev.clientY - r.top - (r.height - tamanho.h * escala) / 2) / escala, escala };
  }, [tamanho]);

  const pegar = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    arrastou.current = false; denovo.current = false;
    const v = previaAoVivo();
    if (!aoMover || !v || !ev.isPrimary || ev.button !== 0) return;
    const q = v.motor.cenaEm(v.tempo), d = noDocumento(ev);
    if (!q) return;
    const m = marcado.current, folga = 8 / d.escala, sob = grupoNoPonto(q.doc, d.x, d.y, folga, q.local);
    const b = parado && m && m.indice === q.indice ? caixaDoGrupo(q.doc, m.grupo) : null;
    // dentro da moldura, quem anda é o escolhido, mesmo com outro elemento por cima
    const meu = !!b && d.x >= b.x - folga && d.x <= b.x + b.w + folga && d.y >= b.y - folga && d.y <= b.y + b.h + folga;
    const grupo = meu ? m!.grupo : sob;
    if (!grupo) return;
    const lugar = lugarDoGrupo(q.doc, grupo);
    pega.current = { id: ev.pointerId, grupo, indice: q.indice, cena: cenaDoVideo(modelo, projeto.formato, q.nomes, q.indice), tempo: v.tempo, tela: { x: ev.clientX, y: ev.clientY }, doc: d, lugar, p: lugar, andou: false, escolhido: meu && !soToque(grupo), sob: sob ?? grupo };
    if (pega.current.escolhido) ev.currentTarget.setPointerCapture?.(ev.pointerId);
  };
  const mover = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    const g = pega.current, v = previaAoVivo();
    if (!g || !v || g.id !== ev.pointerId) return;
    if (!g.andou) {
      if (Math.hypot(ev.clientX - g.tela.x, ev.clientY - g.tela.y) < COMECO_DO_ARRASTE) return;
      arrastou.current = true;
      if (!g.escolhido) { pega.current = null; return; } // não foi escolhido: é só rolagem
      g.andou = true;
      v.tempo = g.tempo;
    }
    const d = noDocumento(ev), doc = v.motor.cenaEm(g.tempo)?.doc;
    if (!doc) return;
    g.p = dentroDaTela(doc, g.grupo, { x: g.lugar.x + d.x - g.doc.x, y: g.lugar.y + d.y - g.doc.y });
    v.motor.mudarCena(g.indice, (antes) => deslocarGrupo(antes, g.grupo, g.p));
    redesenhar.current = true;
  };
  const soltar = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    const g = pega.current;
    if (!g || g.id !== ev.pointerId) return;
    pega.current = null;
    if (g.andou) { aoMover?.(g.cena, g.grupo, g.p); return; }
    if (ev.type === 'pointercancel') return;
    // na tela do palco, o segundo toque no mesmo elemento abre a edição dele
    if (!aoTocarElemento && marcado.current?.indice === g.indice && marcado.current.grupo === g.sob) { denovo.current = true; return; }
    const v = previaAoVivo();
    if (v) v.tempo = g.tempo;
    arrastou.current = true;
    escolher({ indice: g.indice, grupo: g.sob, cena: g.cena });
    setParado(true);
    aoTocarElemento?.(g.sob, g.cena);
  };
  const alternar = () => { escolher(null); setParado((x) => !x); };
  const clicar = (ev: React.MouseEvent<HTMLElement>) => {
    if (arrastou.current) { arrastou.current = false; return; }
    if (marcado.current) { escolher(null); if (!denovo.current) return; }
    if (aoTocar) aoTocar(ev, previaAoVivo()?.tempo ?? 0); else alternar();
  };
  const irPara = (s: number) => {
    const v = previaAoVivo();
    if (!v) return;
    escolher(null);
    v.tempo = Math.max(0, Math.min(s, v.motor.total - 0.05));
    redesenhar.current = true;
    setParado(true);
  };
  const mexido = !!escolhido && !!posicoes?.[escolhido.cena]?.[escolhido.grupo];

  return (
    <div className={`relative mx-auto w-full ${deitado ? 'max-w-[640px]' : 'max-w-[300px]'} ${className ?? ''}`} data-testid="previa-do-motor"
      data-estado={trocando ? 'trocando' : temQuadro ? 'ao-vivo' : 'preparando'}>
      <div className={`relative mx-auto max-h-[70vh] w-full overflow-hidden rounded-xl bg-[#1d0b45] ${quadro ?? ''}`} style={{ aspectRatio: deitado ? '16 / 9' : '9 / 16' }}>
        {!temQuadro && amostra && <img src={amostra.poster} alt="" className="absolute inset-0 h-full w-full object-contain" />}
        <canvas ref={tela} onPointerDown={pegar} onPointerMove={mover} onPointerUp={soltar} onPointerCancel={soltar} onClick={clicar}
          className="absolute inset-0 h-full w-full select-none object-contain [-webkit-touch-callout:none]" data-testid="previa-ao-vivo" />
        {(trocando || !temQuadro) && (
          <span role="status" className="pointer-events-none absolute left-2 top-2 flex items-center gap-1.5 rounded-full bg-black/70 px-2 py-1 text-xs font-semibold text-white">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />{temQuadro ? 'Trocando' : 'Abrindo'}
          </span>
        )}
      </div>
      <div className="mt-1 flex items-center gap-2" data-testid="linha-do-tempo">
        <button type="button" onClick={alternar} aria-label={parado ? 'Tocar' : 'Pausar'} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#5D1BFF] text-white">
          {parado ? <Play className="ml-0.5 h-5 w-5" /> : <Pause className="h-5 w-5" />}
        </button>
        <input ref={barra} type="range" min={0} max={1} step={0.01} defaultValue={0} aria-label="Momento do vídeo" onInput={(e) => irPara(Number(e.currentTarget.value))}
          className="h-11 min-w-0 flex-1 cursor-pointer accent-[#FFD400]" />
        <span ref={marcador} className="shrink-0 text-xs tabular-nums text-slate-300">0:00 / 0:00</span>
      </div>
      {/* F-522: cada elemento retorna sozinho; os outros ficam onde estão */}
      {aoMover && !editando && mexido && (
        <button type="button" data-mantem-escolhido onClick={() => aoMover(escolhido.cena, escolhido.grupo)} data-testid="retornar-elemento" className="flex h-9 w-full items-center justify-center gap-1.5 text-xs font-semibold text-[#FFD400]">
          <RotateCcw className="h-3.5 w-3.5 shrink-0" /><span className="truncate">Retornar {nomeDoGrupo(escolhido.grupo)} ao lugar</span></button>
      )}
    </div>
  );
}

function moldura(ctx: CanvasRenderingContext2D, k: number, doc: Parameters<typeof caixaDoGrupo>[0], grupo: string) {
  const b = caixaDoGrupo(doc, grupo);
  if (!b) return;
  ctx.save();
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.strokeStyle = '#FFD400'; ctx.lineWidth = 6; ctx.setLineDash([22, 14]);
  ctx.strokeRect(b.x, b.y, b.w, b.h);
  ctx.font = '700 34px sans-serif';
  const nome = nomeDoGrupo(grupo), w = ctx.measureText(nome).width + 28, y = b.y > 52 ? b.y - 50 : b.y;
  ctx.fillStyle = '#FFD400'; ctx.fillRect(b.x, y, w, 46);
  ctx.fillStyle = '#000'; ctx.textBaseline = 'middle'; ctx.fillText(nome, b.x + 14, y + 25);
  ctx.restore();
}
