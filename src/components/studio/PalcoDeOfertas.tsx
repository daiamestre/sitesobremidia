/**
 * F-234 — PALCO DE OFERTAS (mercado), no estilo do palco da Black Friday: o vídeo passa UM produto de cada vez no
 * pedestal, com o nome e o preço. "Criar vídeo do carrossel" abre o editor de vídeo com um clipe por produto (dá para pôr
 * música, mudar o tempo e exportar MP4 para as telas).
 * F-242: tela de edição COMPACTA e responsiva (PC, tablet, celular):
 *  - a tela no meio e, embaixo, a fila de produtos. F-249: tocar em QUALQUER elemento da tela (produto, nome, balão, botão, logo,
 *    faixas), mesmo com ela se mexendo, abre as ferramentas completas do editor do Studio: arrastar, aumentar, girar, trocar,
 *    texto, fonte, cor e movimento. O que se edita vale para todos os produtos do palco (só nome, preço e foto são de cada um);
 *  - "Seus produtos" fica fechado num cartão (abre a lista ao tocar);
 *  - F-244: o cliente escolhe quantos produtos passam no palco (padrão 16, até 20);
 *  - fundo e botão OFERTAS/ALERTAS; MOVIMENTO: de que lado entram o produto, o nome e o balão, e para que lado o
 *    carrossel passa de um produto ao outro (vale na tela e no vídeo); cada produto fica 8 s.
 */
import CoresDaRelampago from './CoresDaRelampago';
import TextosDoVideo from './TextosDoVideo';
import { ID_OFERTA_RELAMPAGO, coresDoSegmento, type CoresDoFundo } from '@/lib/studio/video/ofertaRelampago';
import { useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, Clapperboard, Zap, FolderOpen, ImagePlus, Loader2, Monitor, Move, MousePointerClick, Palette, Pause, PenLine, Play, Plus, RotateCcw, Smartphone } from 'lucide-react';
import { GaleriaDeProdutos } from './GaleriaDeProdutos';
import { EditorDeVideo } from '@/pages/studioai/VideoEditorPage';
import { toast } from 'sonner';
import { PreviaDocumento } from '@/components/studio/PreviaDocumento';
import { Palco as PalcoDoEditor } from '@/components/studio/editor/Palco';
import { CartaoDaAba, abasDe, type Aba } from '@/components/studio/editor/Paineis';
import { TrocarFoto } from '@/components/tabloide/TrocarFoto';
import { chaveCanonica } from '@/lib/tabloide/chave';
import { lerLista, lerValor, precoParaTexto, type ProdutoTabloide } from '@/lib/tabloide/parseProdutos';
import { infoDaPasta, pastaDeOfertasDe } from '@/lib/studio/pastasDoSegmento';
import { useAuth } from '@/contexts/AuthContext';
import { uploadToR2 } from '@/lib/r2Upload';
import { guardarNoAcervo } from '@/lib/studio/acervo';
import { TAMANHO_DOC, camadaNoPonto, imagem, type Camada, type CamadaTexto, type Documento, type FormatoDoc } from '@/lib/studio/documento';
import { GALERIA_DE_FUNDOS, PainelDoFundo } from './editor/PainelDoFundo';
import { movimentoDoFundo } from '@/lib/studio/animacao';
import { FUNDOS_DO_PALCO, SEGUNDOS_POR_PRODUTO, chaveDaCena, impactoDoPalco, vinhetaDoPalco, chaveDoProdutoNoPalco, transicaoDoProduto, fundosDoSegmento, fundoServeNoFormato, type SegmentoDoStudio, TRANSICOES_DO_CARROSSEL, palcoDoProduto, srcDoFundo, srcSemLogo, type AjustesDoPalco, type FundoDoPalco, type LocucaoDoVideo, type MovimentoDoPalco } from '@/lib/studio/palco';
import { comAlfa, corDoDocumento, coresDosEfeitos } from '@/lib/studio/corDaArte';
import { EscolhaDeModelo } from './GaleriaDeModelos';
import { PainelDeLocucao } from './PainelDeLocucao';
import { PreviaDaFrase, type QualFrase } from './AjusteDasFrases';
import { useIsMobile } from '@/hooks/use-mobile';
import { ComecoDoVideo, FimDoVideo, FrasesDoVideo, MusicaDoVideo, PainelDeImpacto } from './PainelDeImpacto';
import { EscolhaDoBalao } from './EscolhaDoBalao';
import type { ImpactoDoPalco } from '@/lib/studio/impacto';
import { AssistenteDeCriacao, type EtapaDoAssistente } from './AssistenteDeCriacao';
import type { TipoDeTransicao } from '@/lib/studio/video/linha';
import { CHAVE_PROJETO_DO_CORE } from '@/lib/studio/video/doCore';
import { textosDoModelo, amostraDoModelo, estiloDoModelo, movimentoDoModelo, projetoNoModelo } from '@/lib/studio/video/modelosDeVideo';
import { EscolhaDoTamanho } from '@/components/studio/EscolhaDoTamanho';
import { estiloDaReceita, logoDaReceita, type ReceitaDeVideo } from '@/lib/studio/video/criacao';
import { ListaDeEstilos } from '@/components/studio/ListaDeEstilos';
import { PreviaDoMotor } from '@/components/studio/PreviaDoMotor';
import { cn } from '@/lib/utils';
import { useFotosDosEncartes, fotoDoExemplo, noCentro } from './EncartesDoStudio';
import { CapaQueGira, type Slide } from '@/components/media/CapaQueGira';
import { capaDoPalco, capasDosModelos } from '@/lib/studio/capasEmVideo';
import { VideoDaCapa } from './VideoDaCapa';
import { logoSalvaDoStudio } from '@/lib/studio/logoDoStudio';
import { PainelDeProdutos, faltasDoProduto, useProdutosComFotos } from './ProdutosComFotos';
import { gravarLogoDoEncarte, lerLogoDoEncarte, type LogoDaPasta } from '@/lib/studio/logos';
import { EscolherLogo } from './PastaDeLogos';
import { PainelDaLogo } from '@/components/studio/editor/PainelDaLogo';
import { Cor, Faixa, MovimentoDoElemento } from '@/components/studio/editor/Paineis';
import { ehCamadaDaLogo } from '@/lib/studio/logoEditavel';
import { FotoDoProduto } from '@/components/studio/FotoDoProduto';

type ProdutoDoPalco = Parameters<typeof palcoDoProduto>[0];
const CHAVE_OPCOES = 'studio-palco-opcoes';

// a troca de um produto para o outro na tela, igual à transição do vídeo. F-290: efeitos de troca de cena (flash, luz, brilho,
// girar a cena, desfocar…) — só transform, opacity e filter, que o navegador anima liso, sem pular quadro
const TROCA: Record<string, { entra: [string, string]; sai: [string, string]; luz?: string }> = {
  'deslizar-esquerda': { entra: ['transform:translateX(100%)', 'transform:none'], sai: ['transform:none', 'transform:translateX(-100%)'] },
  'deslizar-direita': { entra: ['transform:translateX(-100%)', 'transform:none'], sai: ['transform:none', 'transform:translateX(100%)'] },
  'deslizar-cima': { entra: ['transform:translateY(100%)', 'transform:none'], sai: ['transform:none', 'transform:translateY(-100%)'] },
  zoom: { entra: ['transform:scale(.6);opacity:0', 'transform:none;opacity:1'], sai: ['transform:none;opacity:1', 'transform:scale(1.4);opacity:0'] },
  dissolver: { entra: ['opacity:0', 'opacity:1'], sai: ['opacity:1', 'opacity:0'] },
  // F-296: o flash, a luz e o brilho saem na COR DA ARTE (`luzDaTroca`), nunca branco fixo
  preto: { entra: ['opacity:0', 'opacity:1'], sai: ['opacity:1', 'opacity:0'], luz: '#000' },
  flash: { entra: ['opacity:0', 'opacity:1'], sai: ['opacity:1', 'opacity:0'], luz: 'cor' },
  luz: { entra: ['opacity:0', 'opacity:1'], sai: ['opacity:1', 'opacity:0'], luz: 'faixa' },
  brilho: { entra: ['opacity:0;filter:brightness(3)', 'opacity:1;filter:brightness(1)'], sai: ['opacity:1;filter:brightness(1)', 'opacity:0;filter:brightness(3)'], luz: 'brilho' },
  'girar-tudo': { entra: ['transform:rotate(-180deg) scale(.4);opacity:0', 'transform:none;opacity:1'], sai: ['transform:none;opacity:1', 'transform:rotate(180deg) scale(.4);opacity:0'] },
  desfocar: { entra: ['opacity:0;filter:blur(18px)', 'opacity:1;filter:blur(0)'], sai: ['opacity:1;filter:blur(0)', 'opacity:0;filter:blur(18px)'] },
  circulo: { entra: ['clip-path:circle(0% at 50% 50%)', 'clip-path:circle(75% at 50% 50%)'], sai: ['opacity:1', 'opacity:1'] },
  cortina: { entra: ['clip-path:inset(0 100% 0 0)', 'clip-path:inset(0 0 0 0)'], sai: ['opacity:1', 'opacity:1'] },
  // P-34: a FAIXA DIAGONAL de impacto passa por cima e a cena troca escondida atrás dela
  faixa: { entra: ['opacity:0', 'opacity:1'], sai: ['opacity:1', 'opacity:0'], luz: 'diagonal' },
};
const nomeDaTroca = (t: string) => t.replace(/[^a-z]/g, '');
/** F-296: a luz da troca na cor da arte (clarão tingido, faixa de luz e brilho colorido) */
function luzDaTroca(tipo: string, cor: string): string {
  const fx = coresDosEfeitos(cor);
  if (tipo === 'cor') return fx.clarao;
  if (tipo === 'faixa') return `linear-gradient(115deg,${comAlfa(fx.luz, 0)} 20%,${comAlfa(fx.luz, 0.95)} 50%,${comAlfa(fx.luz, 0)} 80%)`;
  if (tipo === 'brilho') return comAlfa(fx.forte, 0.55);
  if (tipo === 'diagonal') return `linear-gradient(104deg,transparent 31%,#ffd400 31%,#ffd400 33.5%,${cor} 33.5%,${cor} 66.5%,#ffd400 66.5%,#ffd400 69%,transparent 69%)`;
  return tipo;
}
function estiloDaTroca(t: TipoDeTransicao | undefined, lado: 'entra' | 'sai'): React.CSSProperties {
  const tipo = TROCA[t ?? ''] ? t! : 'deslizar-esquerda';
  return { animation: `palco-${lado}-${nomeDaTroca(tipo)} .35s cubic-bezier(.25,.8,.25,1) both`, willChange: 'transform, opacity, filter' };
}
const ESTILO_DAS_TROCAS = Object.keys(TROCA).map((t) => {
  const n = nomeDaTroca(t);
  return `@keyframes palco-entra-${n}{from{${TROCA[t].entra[0]}}to{${TROCA[t].entra[1]}}}@keyframes palco-sai-${n}{from{${TROCA[t].sai[0]}}to{${TROCA[t].sai[1]}}}`;
}).join('') + '@keyframes palco-faixa{0%{transform:translateX(-62%)}100%{transform:translateX(62%)}}@keyframes palco-luz{0%{opacity:0}45%{opacity:1}100%{opacity:0}}@keyframes palco-luz-passa{0%{opacity:0;transform:translateX(-60%)}50%{opacity:1}100%{opacity:0;transform:translateX(60%)}}';

/** F-249: qual elemento está no ponto tocado da tela. */
function elementoTocado(ev: MouseEvent<HTMLElement>, d: Documento): string | null {
  const r = ev.currentTarget.getBoundingClientRect();
  const { w, h } = TAMANHO_DOC[d.formato];
  return camadaNoPonto(d, ((ev.clientX - r.left) / r.width) * w, ((ev.clientY - r.top) / r.height) * h)?.nome ?? null;
}

/** A tela tocando o carrossel: um produto por vez (8 s), cada um com a sua animação, trocando para o lado escolhido. */
export function CarrosselNoPalco({ produtos, formato, titulo, className, fundo = FUNDOS_DO_PALCO[0], textoBotao, movimento, logoDoPalco, ajustes, logoUrl = null, aoTocar }: { produtos: ProdutoDoPalco[]; formato: FormatoDoc; titulo?: string; className?: string; fundo?: FundoDoPalco | null; textoBotao?: string; movimento?: MovimentoDoPalco; logoDoPalco?: LogoDaPasta | null; ajustes?: AjustesDoPalco; /** F-352: a logo da empresa escolhida no passo 2 */ logoUrl?: string | null; /** F-249: tocou num elemento da tela */ aoTocar?: (produto: number, elemento: string | null) => void }) {
  const docs = useMemo(() => produtos.map((p) => palcoDoProduto(p, formato, { titulo, logoTitulo: logoSalvaDoStudio(), fundo, textoBotao, movimento, logoDoPalco, ajustes, logoUrl })), [produtos, formato, titulo, fundo, textoBotao, movimento, logoDoPalco, ajustes, logoUrl]);
  const [vez, setVez] = useState({ i: 0, anterior: null as number | null, n: 0 });
  useEffect(() => {
    if (docs.length < 2) return;
    const t = setTimeout(() => setVez((v) => ({ i: (v.i + 1) % docs.length, anterior: v.i, n: v.n + 1 })), SEGUNDOS_POR_PRODUTO * 1000);
    return () => clearTimeout(t);
  }, [vez, docs.length]);
  useEffect(() => { if (vez.anterior == null) return; const t = setTimeout(() => setVez((v) => ({ ...v, anterior: null })), 350); return () => clearTimeout(t); }, [vez.anterior]);
  const i = docs.length ? vez.i % docs.length : 0;
  // F-290: a troca é a do produto que SAI (cada produto pode ter a sua; sem ela, a padrão do palco)
  const troca = transicaoDoProduto(movimento, produtos[vez.anterior ?? i]?.nome ?? '');
  return (
    <div className={cn('relative overflow-hidden rounded-xl bg-black', aoTocar && 'cursor-pointer', className)} style={{ aspectRatio: formato === '9:16' ? '9 / 16' : '16 / 9' }} data-testid="palco-carrossel"
      onClick={aoTocar && docs[i] ? (ev) => aoTocar(i, elementoTocado(ev, docs[i])) : undefined}>
      <style>{ESTILO_DAS_TROCAS}</style>
      {vez.anterior != null && docs[vez.anterior] && (
        <div key={`sai-${vez.n}`} className="absolute inset-0" style={estiloDaTroca(troca, 'sai')}><PreviaDocumento doc={docs[vez.anterior]} sempre className="h-full w-full" /></div>
      )}
      {docs[i] && <div key={`entra-${vez.n}`} className="absolute inset-0" style={vez.n ? estiloDaTroca(troca, 'entra') : undefined}><PreviaDocumento doc={docs[i]} animar sempre className="h-full w-full" /></div>}
      {/* F-290: flash, luz e escurecer passam por cima da troca */}
      {vez.anterior != null && TROCA[troca]?.luz && <div key={`luz-${vez.n}`} className="pointer-events-none absolute inset-0" style={{ background: luzDaTroca(TROCA[troca].luz!, corDoDocumento(docs[vez.anterior] ?? docs[i])), mixBlendMode: troca === 'brilho' ? 'screen' : undefined, ...(troca === 'faixa' ? { left: '-100%', right: '-100%', animation: 'palco-faixa .35s cubic-bezier(.45,0,.55,1) both' } : { animation: `${troca === 'luz' ? 'palco-luz-passa' : 'palco-luz'} .35s ease-out both` }) }} />}
    </div>
  );
}

/**
 * F-299 (pedido do dono): os MODELOS DE PALCO do segmento, um por slide, cada um tocando o carrossel com os produtos de
 * exemplo e com o que já foi editado nele (botão, movimento, ajustes) — capas que passam em loop.
 */
export function useSlidesDosPalcos(segmento: SegmentoDoStudio): Slide[] {
  const fotos = useFotosDosEncartes();
  const cesta = infoDaPasta(segmento).cestaDaCapa;
  return useMemo(() => {
    const produtos = lerLista(cesta).slice(0, 6).map((p) => ({ ...p, imagem: fotoDoExemplo(fotos.data, p.nome) }));
    const salvas = lerOpcoes(segmento === 'mercado' ? CHAVE_OPCOES : `${CHAVE_OPCOES}-${segmento}`).porFundo ?? {};
    // F-303 (pedido do dono): capa = o VÍDEO gravado do modelo (leve); sem vídeo, o carrossel desenhado ao vivo
    if (fundosDoSegmento(segmento).some((f) => capaDoPalco(f, segmento))) {
      const palcos = fundosDoSegmento(segmento).flatMap((f) => { const v = capaDoPalco(f, segmento); return v ? [{ chave: `v-${f.id}`, video: v.video, imagem: v.poster }] : []; });
      // F-472: os modelos de vídeo gravados passam primeiro, alternados com os palcos
      const modelos = capasDosModelos('9:16', segmento).map((c) => ({ chave: c.id, video: c.video, imagem: c.poster }));
      return [...palcos.flatMap((p, n) => (modelos[n] ? [modelos[n], p] : [p])), ...modelos.slice(palcos.length)];
    }
    return fundosDoSegmento(segmento).map((f) => {
      const o = salvas[f.id] ?? {};
      return { chave: `palco-${f.id}`, animada: () => noCentro('9 / 16', <CarrosselNoPalco produtos={produtos} formato="9:16" className="h-full w-full rounded-none" fundo={f} textoBotao={o.textoBotao ?? f.botoes[0]} movimento={o.movimento} ajustes={o.ajustes} logoDoPalco={lerLogoDoEncarte(`palco-${f.id}`)} />) };
    });
  }, [fotos.data, cesta, segmento]);
}
/** Capa da pasta Palco de Ofertas: os modelos de palco do segmento passando em loop (cada um em movimento). */
export function CapaDaPastaPalco({ segmento = 'mercado', atraso = 0 }: { segmento?: SegmentoDoStudio; atraso?: number }) {
  return <CapaQueGira slides={useSlidesDosPalcos(segmento)} atraso={atraso} ajuste="contain" className="h-full w-full" />;
}

const ROTULOS: Record<string, string> = { Produto: 'Foto do produto', 'Nome do produto': 'Nome do produto', 'Preço': 'Balão de preço', 'Botão': 'Botão', 'Logo do palco': 'Logo', 'Logo – OFERTAS': 'Logo · texto grande', 'Logo – faixa': 'Logo · texto da fita', 'Logo – frase': 'Logo · frase', 'Logo – base': 'Logo', 'Logo no círculo': 'Logo · círculo', 'Logo – ícone esquerdo': 'Logo · ícone da esquerda', 'Logo – ícone direito': 'Logo · ícone da direita' };
const rotulo = (nome: string) => ROTULOS[nome] ?? nome;

function Cartao({ titulo, icone: Icone, children, acao }: { titulo: string; icone: typeof Move; children: ReactNode; acao?: ReactNode }) {
  return (
    <section className="min-w-0 space-y-2.5 rounded-xl border border-white/10 bg-[#1a0838] p-2.5 sm:p-3">
      <h2 className="flex min-w-0 items-center gap-1.5 text-[13px] font-bold leading-tight text-white sm:text-sm"><Icone className="h-4 w-4 shrink-0 text-[#B04DFF]" /><span className="min-w-0 flex-1 break-words">{titulo}</span>{acao && <span className="shrink-0">{acao}</span>}</h2>
      {children}
    </section>
  );
}
const campoCss = 'h-10 w-full rounded-lg border border-white/10 bg-black/30 px-2 text-sm text-white focus:border-[#B04DFF] focus:outline-none';

/** F-296: o que o cliente editou em UM palco (botão, movimento, elementos): fica só nele */
interface OpcoesDoFundo { textoBotao?: string; movimento?: MovimentoDoPalco; ajustes?: AjustesDoPalco }
function lerOpcoes(chave: string): { fundoId?: string; formato?: FormatoDoc; porFundo?: Record<string, OpcoesDoFundo> } & OpcoesDoFundo {
  try { return JSON.parse(localStorage.getItem(chave) ?? '{}'); } catch { return {}; }
}

/**
 * F-288 — EDITAR O BOTÃO de baixo (FARMÁCIA, OFERTAS…): texto livre, textos prontos, cor do botão, da borda e das letras.
 * Ao tocar no botão na tela, isto abre na lateral na hora.
 */
function EditarBotao({ c, botoes, mudar, doc }: { c: CamadaTexto; botoes: string[]; mudar: (p: Partial<Camada>) => void; doc: Documento }) {
  const fundoDoBotao = c.fundo ?? { cor: '#c40f24', raio: 20, margem: 10, cheio: true, borda: null };
  return (
    <div className="space-y-2" data-testid="palco-editar-botao">
      <label className="block text-xs text-slate-300">Texto do botão
        <input value={c.texto} onChange={(e) => mudar({ texto: e.target.value.toUpperCase().slice(0, 24) } as Partial<Camada>)} className={cn(campoCss, 'font-black uppercase')} data-testid="palco-botao-texto" />
      </label>
      {botoes.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {botoes.map((b) => <button key={b} type="button" onClick={() => mudar({ texto: b } as Partial<Camada>)} className={cn('h-8 rounded-full border px-3 text-xs font-bold', c.texto === b ? 'border-[#FFD400] text-[#FFD400]' : 'border-white/10 text-slate-300')} data-testid="palco-botao">{b}</button>)}
        </div>
      )}
      {/* F-298: as cores lado a lado só quando cabem (na lateral estreita, uma embaixo da outra) */}
      <div className="grid gap-2 [grid-template-columns:repeat(auto-fit,minmax(165px,1fr))]">
        <Cor t="Cor do botão" valor={fundoDoBotao.cor} onChange={(v) => mudar({ fundo: { ...fundoDoBotao, cor: v } } as Partial<Camada>)} doc={doc} />
        <Cor t="Cor das letras" valor={c.cor} onChange={(v) => mudar({ cor: v, degrade: null } as Partial<Camada>)} doc={doc} />
        <Cor t="Cor da borda" valor={fundoDoBotao.borda?.cor ?? '#ffd21f'} onChange={(v) => mudar({ fundo: { ...fundoDoBotao, borda: { cor: v, largura: fundoDoBotao.borda?.largura ?? 8 } } } as Partial<Camada>)} doc={doc} />
        <Cor t="Borda das letras" valor={c.contorno?.cor ?? '#000000'} onChange={(v) => mudar({ contorno: { cor: v, largura: c.contorno?.largura || Math.max(2, Math.round(c.tamanho * 0.05)) } } as Partial<Camada>)} doc={doc} />
      </div>
    </div>
  );
}

/** F-370 (pedido do dono): os EFEITOS de abertura da logo. Hoje só o "martelo" (a logo surge gigante e QUEBRA o vidro
 * batendo no fundo); fica pronto para outros efeitos depois. O martelo já é o que o motor usa (animacao.tipo === 'martelo'). */
const EFEITOS_DE_ABERTURA = [
  { id: 'martelo', nome: 'Quebrando o vidro', desc: 'A logo surge gigante e bate no fundo', pronto: true },
] as const;

/** F-370 (pedido do dono): a PRÉVIA no passo a passo é o VÍDEO de verdade — abertura → produtos → fechamento — nítida e em
 * LOOP, e vai crescendo passo a passo (cada etapa mostra do começo até onde a pessoa está). Toca UMA cena de cada vez
 * (cada PreviaDocumento anima um documento inteiro) e avança no tempo real daquela cena, voltando ao começo no fim. */
function PreviaDoVideo({ cenas, className }: { cenas: { doc: Documento; dur: number }[]; className?: string }) {
  const [i, setI] = useState(0);
  const [faixa, setFaixa] = useState(0);
  const n = cenas.length;
  const atual = n ? i % n : 0;
  useEffect(() => {
    if (n < 2) { if (i !== 0) setI(0); return; }
    const dur = Math.max(0.6, cenas[atual].dur);
    // F-379 (pedido do dono): a LISTRA da troca passa rápido por cima, cobrindo o instante em que a cena troca (igual ao vídeo)
    const f = setTimeout(() => setFaixa((v) => v + 1), (dur - 0.175) * 1000);
    const t = setTimeout(() => setI((v) => (v + 1) % n), dur * 1000);
    return () => { clearTimeout(f); clearTimeout(t); };
  }, [i, n, cenas, atual]);
  const cena = cenas[atual] ?? cenas[0];
  if (!cena) return null;
  return (
    <div className="relative overflow-hidden" data-testid="previa-do-video">
      <style>{ESTILO_DAS_TROCAS}</style>
      <PreviaDocumento doc={cena.doc} animar sempre ciclo={cena.dur} className={className} />
      {faixa > 0 && <div key={faixa} className="pointer-events-none absolute inset-y-0" data-testid="listra-da-troca" style={{ background: luzDaTroca('diagonal', corDoDocumento(cena.doc)), left: '-100%', right: '-100%', animation: 'palco-faixa .35s cubic-bezier(.45,0,.55,1) both' }} />}
    </div>
  );
}

/** F-259: o mesmo palco para mercado e farmácia: cada pasta com os seus fundos, produtos e opções guardadas */
export function PalcoDeOfertas({ segmento = 'mercado' }: { segmento?: SegmentoDoStudio }) {
  const navegar = useNavigate();
  // F-277: cada segmento com a sua lista de produtos, cesta de exemplo e opções guardadas
  const info = infoDaPasta(segmento);
  const fundos = fundosDoSegmento(segmento);
  const chaveOpcoes = segmento === 'mercado' ? CHAVE_OPCOES : `${CHAVE_OPCOES}-${segmento}`;
  const s = useProdutosComFotos(info.cesta, info.chave);
  const salvas = useMemo(() => lerOpcoes(chaveOpcoes), [chaveOpcoes]);
  // F-298 (pedido do dono): o MODELO se escolhe antes da edição. O escolhido vai no endereço (?modelo=), então o "voltar"
  // do aparelho e o recarregar da página respeitam a escolha; sem ele, a pasta abre na escolha de modelo
  const [params, setParams] = useSearchParams();
  const local = useLocation();
  const idsDosModelos = useMemo(() => fundos.map((f) => f.id), [fundos]);
  const brutoDoLink = params.get('modelo');
  const modeloDoLink = brutoDoLink == null ? null : brutoDoLink === 'desenhado' ? '' : brutoDoLink;
  // F-467: o tamanho é a primeira tela; dali em diante tudo é montado nele
  const escolhendoTamanho = modeloDoLink == null && !params.get('tamanho');
  const escolhendoModelo = idsDosModelos.length > 1 && (modeloDoLink == null || !idsDosModelos.includes(modeloDoLink));
  // F-306 (pedido do dono): escolher o modelo abre o ASSISTENTE passo a passo; no fim, a tela de edição de sempre
  const escolherModelo = (id: string) => setParams((p) => { p.set('modelo', id || 'desenhado'); p.set('assistente', '1'); p.set('passo', '1'); return p; });
  const editarDireto = (id: string) => setParams((p) => { p.set('modelo', id || 'desenhado'); p.delete('assistente'); p.delete('passo'); return p; });
  const noAssistente = params.get('assistente') === '1';
  const passoDoAssistente = Number(params.get('passo')) || 1;
  const irParaPasso = (n: number) => { setParams((p) => { p.set('passo', String(n)); return p; }); window.scrollTo?.({ top: 0 }); };
  const sairDoAssistente = () => setParams((p) => { p.delete('assistente'); p.delete('passo'); return p; });
  const [formato, setFormato] = useState<FormatoDoc>(salvas.formato ?? '9:16');
  const [titulo, setTitulo] = useState('SUPER OFERTAS');
  // F-237: fundo OFICIAL do dono (o padrão) e o texto do botão no lugar do "YOUR LOGO"
  const [fundoId, setFundoId] = useState<string>(() => modeloDoLink != null && idsDosModelos.includes(modeloDoLink) ? modeloDoLink : (salvas.fundoId != null && fundos.some((f) => f.id === salvas.fundoId) ? salvas.fundoId : fundos[0].id));
  const fundo = fundos.find((f) => f.id === fundoId) ?? fundos[0];
  // F-296 (pedido do dono): cada palco é ÚNICO — o botão, os movimentos e os ajustes ficam guardados POR FUNDO; trocar de
  // fundo nunca leva junto o que foi feito em outro (os salvos antigos, de um fundo só, continuam valendo para aquele fundo)
  const porFundo = useRef<Record<string, OpcoesDoFundo>>(salvas.porFundo ?? (salvas.fundoId != null ? { [salvas.fundoId]: { textoBotao: salvas.textoBotao, movimento: salvas.movimento, ajustes: salvas.ajustes } } : {}));
  const doFundo = (id: string): OpcoesDoFundo => porFundo.current[id] ?? {};
  const botaoPadrao = (id: string) => fundos.find((f) => f.id === id)?.botoes[0] ?? fundos[0].botoes[0];
  const [textoBotao, setTextoBotao] = useState(() => doFundo(fundoId).textoBotao ?? botaoPadrao(fundoId));
  const [movimento, setMovimento] = useState<MovimentoDoPalco>(() => doFundo(fundoId).movimento ?? {});
  // F-249: o que o cliente editou nos elementos fica guardado e vale para todos os produtos (deste palco)
  const [ajustes, setAjustes] = useState<AjustesDoPalco>(() => doFundo(fundoId).ajustes ?? {});
  const trocarFundo = (id: string) => {
    porFundo.current[fundoId] = { textoBotao, movimento, ajustes };
    const o = doFundo(id);
    setFundoId(id); setTextoBotao(o.textoBotao ?? botaoPadrao(id)); setMovimento(o.movimento ?? {}); setAjustes(o.ajustes ?? {});
  };
  useEffect(() => { if (modeloDoLink != null && idsDosModelos.includes(modeloDoLink) && modeloDoLink !== fundoId) trocarFundo(modeloDoLink); }, [modeloDoLink]); // eslint-disable-line react-hooks/exhaustive-deps
  // F-286: a logo do cliente no círculo da logo 3D do segmento (vale em pé e deitado)
  const [trocandoCirculo, setTrocandoCirculo] = useState(false);
  const [galeriaAberta, setGaleriaAberta] = useState(false);
  const porLogoNoCirculo = (url: string | null) => {
    setAjustes((a) => {
      const novo = { ...a };
      for (const f of ['9:16', '16:9'] as FormatoDoc[]) {
        const atual = { ...(a[f]?.['Logo no círculo'] ?? {}) } as Record<string, unknown>;
        if (url) atual.src = url; else delete atual.src;
        novo[f] = { ...a[f], 'Logo no círculo': atual as never };
      }
      return novo;
    });
    setTrocandoCirculo(false);
  };
  useEffect(() => {
    porFundo.current[fundoId] = { textoBotao, movimento, ajustes };
    try { localStorage.setItem(chaveOpcoes, JSON.stringify({ fundoId, formato, porFundo: porFundo.current })); } catch { /* sem armazenamento */ }
  }, [chaveOpcoes, fundoId, textoBotao, movimento, formato, ajustes]);

  // F-445: passam todos os produtos da lista que têm preço
  const comPreco = useMemo(() => s.produtos.filter((p) => p.preco != null), [s.produtos]);
  // F-300: a LOCUÇÃO (opcional): o agente locutor fala a loja, os produtos e os preços; as falas entram no vídeo
  const [locucao, setLocucao] = useState<LocucaoDoVideo | null>(null);
  const [nomeDaLoja, setNomeDaLoja] = useState(() => { try { return localStorage.getItem('studio-locucao-loja') ?? ''; } catch { return ''; } });
  const mudarNomeDaLoja = (v: string) => { setNomeDaLoja(v); try { localStorage.setItem('studio-locucao-loja', v); } catch { /* sem armazenamento */ } };
  // F-349 (pedido do dono): a logo da EMPRESA do cliente (a dele, não a da promoção): fecha o vídeo
  const [logoDaLoja, setLogoDaLoja] = useState<LogoDaPasta | null>(() => { try { const l = JSON.parse(localStorage.getItem('studio-logo-da-loja') ?? 'null'); return l?.url ? l : null; } catch { return null; } });
  // F-483 (pedido do dono): no modelo Oferta Relâmpago o cliente escolhe as 2 cores do fundo (null = as cores do segmento) e o local da loja
  const [cores, setCores] = useState<CoresDoFundo | null>(null);
  const [localDaLoja, setLocalDaLoja] = useState(() => { try { return localStorage.getItem('studio-local-da-loja') ?? ''; } catch { return ''; } });
  const mudarLocal = (v: string) => { setLocalDaLoja(v); try { localStorage.setItem('studio-local-da-loja', v); } catch { /* sem armazenamento */ } };
  // F-483 (pedido do dono): os textos do vídeo que a pessoa trocou (por campo) e "só a logo" no lugar de logo e nome
  const [textos, setTextos] = useState<Record<string, string>>(() => { try { const t = JSON.parse(localStorage.getItem('studio-textos-do-video') ?? '{}'); return t && typeof t === 'object' ? t : {}; } catch { return {}; } });
  const mudarTexto = (chave: string, v: string) => setTextos((t) => { const novo = { ...t, [chave]: v }; if (!v) delete novo[chave]; try { localStorage.setItem('studio-textos-do-video', JSON.stringify(novo)); } catch { /* sem armazenamento */ } return novo; });
  const [soLogo, setSoLogo] = useState(() => { try { return localStorage.getItem('studio-so-a-logo') === '1'; } catch { return false; } });
  const mudarSoLogo = (v: boolean) => { setSoLogo(v); try { localStorage.setItem('studio-so-a-logo', v ? '1' : '0'); } catch { /* sem armazenamento */ } };
  const [trocandoLogoDaLoja, setTrocandoLogoDaLoja] = useState(false);
  const escolherLogoDaLoja = (l: LogoDaPasta | null) => { setLogoDaLoja(l); setTrocandoLogoDaLoja(false); try { localStorage.setItem('studio-logo-da-loja', JSON.stringify(l)); } catch { /* sem armazenamento */ } };
  // F-306: "Visualizar vídeo e salvar" (pede ao editor de vídeo para montar o MP4 e mostrar com Salvar/Publicar/Baixar)
  const [pedidoDeVideo, setPedidoDeVideo] = useState(0);
  // F-312: ao criar pelo passo a passo, a prévia grande começa a tocar sozinha
  const [pedidoDeTocar, setPedidoDeTocar] = useState(0);
  const produtosDaLocucao = useMemo(() => comPreco.map((p) => ({ nome: p.nome, preco: p.preco, precoDe: p.precoDe, unidade: p.unidade })), [comPreco]);
  // F-248: a logo do palco vem da pasta Logos
  const chaveLogo = `palco-${fundoId}`;
  const [logoDoPalco, setLogoDoPalco] = useState<LogoDaPasta | null>(() => lerLogoDoEncarte(chaveLogo));
  useEffect(() => { setLogoDoPalco(lerLogoDoEncarte(chaveLogo)); }, [chaveLogo]);
  const [trocandoLogo, setTrocandoLogo] = useState(false);
  const escolherLogo = (l: LogoDaPasta | null) => { gravarLogoDoEncarte(chaveLogo, l); setLogoDoPalco(l); setTrocandoLogo(false); };
  // produto escolhido para editar (null = a tela toca o carrossel)
  const [selId, setSelId] = useState<string | null>(null);
  // P-34: a ABERTURA ou o FECHAMENTO escolhido para editar (cada elemento deles se edita só naquela cena)
  const [cena, setCena] = useState<'abertura' | 'fechamento' | null>(null);
  const nomeDaCena = cena === 'abertura' ? 'Abertura' : cena === 'fechamento' ? 'Fechamento' : null;
  const sel = comPreco.find((p) => p.id === selId) ?? null;
  const [trocando, setTrocando] = useState<ProdutoTabloide | null>(null);
  const [promo, setPromo] = useState(false);
  useEffect(() => { setPromo(sel?.precoDe != null); }, [selId]); // eslint-disable-line react-hooks/exhaustive-deps
  // F-249: o elemento escolhido na tela (a identidade é o nome dele), a tela tocando e o "ver o movimento" de um elemento
  const [nomeSel, setNomeSel] = useState<string | null>(null);
  const [aba, setAba] = useState<Aba>('texto');
  const [tocando, setTocando] = useState(true);
  const [demo, setDemo] = useState<{ nome: string; ciclo: number } | null>(null);
  // F-370: "Pré-visualizar modelo de edição" — abre o vídeo inteiro do modelo (Impacto Animado) maior
  const [verModelo, setVerModelo] = useState(false);
  // F-444 (pedido do dono): o MODELO de vídeo escolhido (null = Impacto Animado). `antesDoModelo` = o movimento do Impacto Animado
  const [modeloDeVideo, setModeloDeVideo] = useState<string | null>(null);
  const antesDoModelo = useRef<MovimentoDoPalco | null>(null);
  // F-467: balão e estilo de texto escolhidos pela pessoa nunca são trocados por um modelo
  const balaoEscolhido = useRef(false);
  const textoEscolhido = useRef(false);
  const escolherBalao = (b: MovimentoDoPalco['balao'] | null) => {
    balaoEscolhido.current = !!b;
    setMovimento((m) => ({ ...m, balao: b ?? undefined }));
  };
  const escolherModeloDeVideo = (id: string | null) => {
    if (!antesDoModelo.current) antesDoModelo.current = movimento;
    const anterior = modeloDeVideo;
    const daPessoa = { anterior, balao: balaoEscolhido.current, texto: textoEscolhido.current };
    setMovimento((m) => movimentoDoModelo(id, m, antesDoModelo.current ?? m, daPessoa));
    setModeloDeVideo(id);
    // F-465: a frase que veio de um vídeo criado sai junto com ele; a que a pessoa escreveu fica
    const daCriacao = fraseCriada.current;
    if (daCriacao && !id?.startsWith('video-criado')) {
      setMovimento((m) => (m.impacto?.textoAbertura === daCriacao ? { ...m, impacto: { ...m.impacto, textoAbertura: '' } } : m));
      fraseCriada.current = '';
    }
  };
  // F-472: o card de um modelo de vídeo no Studio abre o passo a passo já com o modelo escolhido (?video=<id>)
  const videoDoLink = params.get('video');
  const videoDoLinkAplicado = useRef(false);
  useEffect(() => {
    if (videoDoLinkAplicado.current || modeloDoLink == null || !videoDoLink || !estiloDoModelo(videoDoLink)) return;
    videoDoLinkAplicado.current = true;
    escolherModeloDeVideo(videoDoLink);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modeloDoLink, videoDoLink]);
  // F-465: vídeo criado pelo motor — cenário, logo, modelo e frase da receita entram; tudo continua editável
  const fraseCriada = useRef('');
  const [receitaAtual, setReceitaAtual] = useState<ReceitaDeVideo | null>(null);
  const logoDoMotor = useRef<string | null>(null);
  const usarReceita = (receita: ReceitaDeVideo) => {
    estiloDaReceita(receita);
    setReceitaAtual(receita);
    // F-467: fundo e logo da pessoa ficam; sem logo escolhida, entra a do estilo (e só ela é trocada depois)
    const logo = logoDaReceita(receita);
    if (logo && (!logoDoPalco || logoDoPalco.id === logoDoMotor.current)) { escolherLogo(logo); logoDoMotor.current = logo.id; }
    escolherModeloDeVideo(receita.id);
    const anterior = fraseCriada.current;
    setMovimento((m) => (!m.impacto?.textoAbertura || m.impacto.textoAbertura === anterior ? { ...m, impacto: { ...m.impacto, textoAbertura: receita.frase } } : m));
    fraseCriada.current = receita.frase;
  };
  const receitaNaTela = receitaAtual && receitaAtual.id === modeloDeVideo ? receitaAtual : null;
  const fundoSugerido = receitaNaTela && receitaNaTela.palco !== fundoId ? fundos.find((f) => f.id === receitaNaTela.palco && fundoServeNoFormato(f.id, formato)) ?? null : null;
  const logoDoEstilo = receitaNaTela ? logoDaReceita(receitaNaTela) : null;
  const logoSugerida = logoDoEstilo && logoDoEstilo.id !== logoDoPalco?.id ? logoDoEstilo : null;
  const usarFundoSugerido = (id: string) => {
    const feito = movimento;
    trocarFundo(id);
    setMovimento(feito); // o que já foi escolhido no passo a passo continua
  };
  const fimDoDemo = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(fimDoDemo.current), []);
  const edicao = useRef<HTMLDivElement>(null);
  const lateral = useRef<HTMLElement>(null);
  // F-288: fundo, logo e botão se editam mesmo com o carrossel tocando (vale para todos os produtos): usa o 1º produto como base
  const alvo = sel ?? comPreco[0] ?? null;
  const opcoesDoDoc = { titulo, logoTitulo: logoSalvaDoStudio(), fundo, textoBotao, movimento, logoDoPalco, ajustes, cores, textos, soLogo, local: localDaLoja, logoUrl: logoDaLoja?.url ?? null };
  const docEd = useMemo(() => (alvo ? (cena ? vinhetaDoPalco(cena, alvo, formato, { ...opcoesDoDoc, loja: nomeDaLoja, logoDaLoja }, cena === 'abertura' ? 2.8 : 3.4) : palcoDoProduto(alvo, formato, opcoesDoDoc)) : null), [alvo, formato, titulo, fundo, textoBotao, movimento, logoDoPalco, ajustes, cena, nomeDaLoja, logoDaLoja, textos, soLogo]); // eslint-disable-line react-hooks/exhaustive-deps
  const docSel = sel || cena ? docEd : null;
  const camadaSel = docEd?.camadas.find((c) => c.id === nomeSel) ?? null;
  const ehDaLogo = ehCamadaDaLogo(camadaSel?.nome);
  const ehDoProduto = !!camadaSel && ['Produto', 'Nome do produto', 'Preço'].includes(camadaSel.nome);
  const abas = abasDe(camadaSel).filter((a) => a.id !== 'camadas' && a.id !== 'video' && a.id !== 'fundo');
  const andar = (d: number) => { if (!comPreco.length) return; const i = Math.max(0, comPreco.findIndex((p) => p.id === selId)); setSelId(comPreco[(i + d + comPreco.length) % comPreco.length].id); };
  const escolherElemento = (nome: string | null) => {
    clearTimeout(fimDoDemo.current); setDemo(null); setNomeSel(nome);
    if (!nome) return;
    setTocando(false);
    // F-286 (pedido do dono): NÃO rola a tela — a pessoa continua vendo o produto para mover e girar; os botões ficam ao lado
    // F-288: só a LATERAL volta ao topo, onde abre a edição do elemento tocado (a tela da arte não se mexe)
    lateral.current?.scrollTo?.({ top: 0, behavior: "smooth" });
  };
  useEffect(() => { if (camadaSel) setAba(abasDe(camadaSel)[0].id); }, [nomeSel]); // eslint-disable-line react-hooks/exhaustive-deps
  /** o nome e o preço são de cada produto; todo o resto vale para todos */
  const mudarElemento = (nome: string, patch: Partial<Camada>) => {
    if (!alvo || !docEd) return;
    const c = docEd.camadas.find((x) => x.id === nome);
    if (!c) return;
    const resto = { ...patch } as Partial<Camada> & Record<string, unknown>;
    // P-34: na ABERTURA/FECHAMENTO, tudo o que mudou vale só naquela cena (tamanho da logo, frase, movimentos, entrada e saída)
    if (cena) {
      const k = chaveDaCena(nome, cena);
      const outro: FormatoDoc = formato === '9:16' ? '16:9' : '9:16';
      const estilo = Object.fromEntries(Object.entries(resto).filter(([x]) => !['x', 'y', 'w', 'h', 'rot', 'tamanho'].includes(x)));
      setAjustes((a) => ({ ...a, [formato]: { ...a[formato], [k]: { ...a[formato]?.[k], ...resto } }, ...(Object.keys(estilo).length ? { [outro]: { ...a[outro], [k]: { ...a[outro]?.[k], ...estilo } } } : {}) }));
      if (patch.animacao) { const ciclo = Math.max(1.4, 0.2 + patch.animacao.duracao + 0.5); setDemo({ nome, ciclo }); setTocando(false); clearTimeout(fimDoDemo.current); fimDoDemo.current = setTimeout(() => { setDemo(null); setTocando(true); }, 2 * (ciclo + 0.35) * 1000); }
      return;
    }
    if (nome === 'Nome do produto' && typeof resto.texto === 'string') { s.mudar(alvo.id, { nome: resto.texto }); delete resto.texto; }
    if (c.tipo === 'selo' && nome === 'Preço' && ('valor' in resto || 'sufixo' in resto)) {
      const inteiro = String(resto.valor ?? c.valor), cent = String(resto.sufixo ?? c.sufixo).replace(/\D/g, '');
      s.mudar(alvo.id, { preco: lerValor(`${inteiro},${cent || '00'}`) });
      delete resto.valor; delete resto.sufixo;
    }
    if (/^Produto( [23])?$/.test(nome)) delete resto.src;
    // F-290 (pedido do dono): aumentar/diminuir/mover/girar o PRODUTO vale só para ESTE produto (cada um no seu tamanho)
    if (nome === 'Produto') {
      const geo = Object.fromEntries(Object.entries(resto).filter(([k]) => ['x', 'y', 'w', 'h', 'rot'].includes(k)));
      if (Object.keys(geo).length) {
        const k = chaveDoProdutoNoPalco(alvo.nome);
        setAjustes((a) => ({ ...a, [formato]: { ...a[formato], [k]: { ...a[formato]?.[k], ...geo } } }));
        for (const g of Object.keys(geo)) delete resto[g];
      }
    }
    // F-288: texto, cor, fonte, ícone e movimento valem nos dois formatos; posição e tamanho são de cada um
    if (Object.keys(resto).length) {
      const outro: FormatoDoc = formato === '9:16' ? '16:9' : '9:16';
      const estilo = Object.fromEntries(Object.entries(resto).filter(([k]) => !['x', 'y', 'w', 'h', 'rot', 'tamanho'].includes(k)));
      setAjustes((a) => {
        const novo = { ...a, [formato]: { ...a[formato], [nome]: { ...a[formato]?.[nome], ...resto } } };
        const existeNoOutro = !nome.startsWith('Logo – texto ') || !!a[outro]?.[nome];
        if (Object.keys(estilo).length && existeNoOutro) novo[outro] = { ...a[outro], [nome]: { ...a[outro]?.[nome], ...estilo } };
        return novo;
      });
    }
    // escolheu um movimento: o elemento repete 2 vezes e depois a arte inteira toca
    if (patch.animacao) {
      const ciclo = Math.max(1.4, 0.2 + patch.animacao.duracao + 0.5);
      setDemo({ nome, ciclo }); setTocando(false);
      clearTimeout(fimDoDemo.current);
      fimDoDemo.current = setTimeout(() => { setDemo(null); setTocando(true); }, 2 * (ciclo + 0.35) * 1000);
    }
  };
  // F-308 (pedido do dono): o FUNDO da arte se troca (outro fundo, imagem da pessoa, só cor) e se mexe — nos dois formatos
  const camadaDoFundo = docEd?.camadas.find((c) => c.nome === 'Fundo oficial') as (Camada & { src?: string }) | undefined;
  const mudarFundoDaArte = (porFormato: (f: FormatoDoc) => Partial<Camada> | null) => setAjustes((a) => {
    const novo = { ...a };
    for (const f of ['9:16', '16:9'] as const) {
      const p = porFormato(f);
      const atual = { ...(a[f]?.['Fundo oficial'] ?? {}) } as Record<string, unknown>;
      if (p === null) { delete atual.src; delete atual.visivel; } else Object.assign(atual, p);
      novo[f] = { ...a[f], 'Fundo oficial': atual as Partial<Camada> };
    }
    return novo;
  });
  // F-378 (dono): à vista só os fundos DESTE segmento e os que servem a todos; os dos outros segmentos ficam no botão "Galeria de Fundos"
  const opcoesDeFundo = useMemo(() => { const doSeg = (f: (typeof FUNDOS_DO_PALCO)[number]) => !!f.todosSegmentos || (f.segmento ?? 'mercado') === segmento;
    return FUNDOS_DO_PALCO.filter((f) => fundoServeNoFormato(f.id, formato)).sort((x, y) => Number(doSeg(y)) - Number(doSeg(x)))
      .map((f) => ({ id: f.id, nome: f.nome, src: srcSemLogo(f, formato), grupo: doSeg(f) ? f.estilo ?? 'Fundos deste segmento' : GALERIA_DE_FUNDOS })); }, [formato, segmento]);
  const painelDoFundo = fundo && camadaDoFundo ? (
    <PainelDoFundo segmento={segmento} atual={camadaDoFundo.src ?? null} semImagem={camadaDoFundo.visivel === false} animacao={camadaDoFundo.animacao} opcoes={opcoesDeFundo} deitado={formato === '16:9'}
      aoTrocar={({ id, src }) => { const f = FUNDOS_DO_PALCO.find((x) => x.id === id); mudarFundoDaArte((fo) => ({ src: f ? srcSemLogo(f, fo) : src, visivel: true } as Partial<Camada>)); }}
      aoSoCor={() => mudarFundoDaArte(() => ({ visivel: false }))}
      aoMover={(id) => { if (alvo) mudarElemento('Fundo oficial', { animacao: movimentoDoFundo(id) } as Partial<Camada>); else mudarFundoDaArte(() => ({ animacao: movimentoDoFundo(id) } as Partial<Camada>)); }}
      aoRestaurar={() => mudarFundoDaArte(() => null)} />
  ) : null;
  // F-310 (pedido do dono): QUALQUER imagem do aparelho entra no palco como elemento (mover, girar, animar, apagar) e vai
  // para o acervo do SOBRE MÍDIA no segmento
  const { user } = useAuth();
  const arquivoDeImagem = useRef<HTMLInputElement>(null);
  const [enviandoImagem, setEnviandoImagem] = useState(false);
  const adicionarImagem = async (f: File | undefined) => {
    if (!f || !docEd) return;
    if (!user) { toast.error('Entre na sua conta para enviar imagens.'); return; }
    if (!/^image\/(jpeg|png|webp|gif)$/.test(f.type) || f.size > 12 * 1024 * 1024) { toast.error('Envie uma imagem JPG, PNG ou WebP de até 12 MB.'); return; }
    setEnviandoImagem(true);
    try {
      const { publicUrl } = await uploadToR2(f, `${user.id}/studio/imagens/${Date.now()}.${f.type.split('/')[1]}`, f.type, user.id, { preventOverwrite: true });
      const { w: W, h: H } = TAMANHO_DOC[formato];
      const lado = Math.round(Math.min(W, H) * 0.4);
      const nomeDaImagem = `Imagem ${Date.now().toString(36).slice(-4)}`;
      adicionarCamada({ ...imagem(nomeDaImagem, publicUrl, Math.round((W - lado) / 2), Math.round((H - lado) / 2), lado, lado, { ajuste: 'conter' }), id: nomeDaImagem } as Camada);
      setTimeout(() => escolherElemento(nomeDaImagem), 50);
      guardarNoAcervo({ tipo: 'imagem', segmento, nome: f.name.replace(/\.[^.]+$/, ''), url: publicUrl });
      toast.success('Imagem colocada. Toque nela para mover, aumentar, girar ou animar.');
    } catch { toast.error('Não foi possível enviar a imagem. Tente de novo.'); }
    finally { setEnviandoImagem(false); }
  };
  const modeloDoVideo = useMemo(() => ({
    tipo: 'palco' as const, segmento, nome: `${info.tituloPalco} – ${fundo.nome.replace(/^Ofertas – /, '')}`,
    dados: { fundoId, formato, titulo, textoBotao, movimento, ajustes, cores, textos, soLogo, local: localDaLoja, logoDoPalco: logoDoPalco ? { nome: logoDoPalco.nome, url: logoDoPalco.url } : null, logoDaLoja: logoDaLoja ? { nome: logoDaLoja.nome, url: logoDaLoja.url } : null },
  }), [segmento, info.tituloPalco, fundo, fundoId, formato, titulo, textoBotao, movimento, ajustes, cores, textos, soLogo, localDaLoja, logoDoPalco, logoDaLoja]);
  const voltarAoPadrao = (nome: string) => setAjustes((a) => { const f = { ...a[formato] }; if (cena) { delete f[chaveDaCena(nome, cena)]; return { ...a, [formato]: f }; } delete f[nome]; if (nome === 'Produto' && alvo) delete f[chaveDoProdutoNoPalco(alvo.nome)]; return { ...a, [formato]: f }; });
  /** F-290: "Movimento padrão": o elemento volta ao movimento com que a arte nasceu (nos dois formatos) */
  const movimentoPadrao = (nome: string | null) => {
    setAjustes((a) => {
      const n = { ...a };
      for (const f of ['9:16', '16:9'] as FormatoDoc[]) {
        const x = { ...n[f] };
        for (const k of Object.keys(x)) if ((nome == null || k === nome) && x[k] && 'animacao' in (x[k] as object)) { const { animacao: _a, ...r } = x[k] as Partial<Camada>; x[k] = r; }
        n[f] = x;
      }
      return n;
    });
    if (nome == null) setMovimento((m) => ({ ...m, transicoes: {} }));
    setDemo(null); setTocando(true);
  };
  /** F-290: a troca de cena DESTE produto para o próximo (null = a padrão) */
  const trocaDoProduto = (tipo: TipoDeTransicao | null, todos = false) => setMovimento((m) => {
    if (todos) return { ...m, transicao: tipo ?? undefined, transicoes: {} };
    if (!alvo) return m;
    const t = { ...(m.transicoes ?? {}) };
    if (tipo) t[chaveCanonica(alvo.nome)] = tipo; else delete t[chaveCanonica(alvo.nome)];
    return { ...m, transicoes: t };
  });
  /** F-288: texto novo na logo: entra nos dois formatos, no mesmo lugar em relação à logo */
  const adicionarCamada = (c: Camada) => {
    if (!alvo || !docEd) return;
    const outro: FormatoDoc = formato === '9:16' ? '16:9' : '9:16';
    const docOutro = palcoDoProduto(alvo, outro, opcoesDoDoc);
    const b1 = docEd.camadas.find((x) => x.nome === 'Logo – base'), b2 = docOutro.camadas.find((x) => x.nome === 'Logo – base');
    const k = b1 && b2 ? b2.w / b1.w : 1;
    const noOutro = b1 && b2 ? { ...c, x: b2.x + (c.x - b1.x) * k, y: b2.y + (c.y - b1.y) * k, w: c.w * k, h: c.h * k, ...(c.tipo === 'texto' ? { tamanho: Math.round(c.tamanho * k) } : {}) } : c;
    setAjustes((a) => ({ ...a, [formato]: { ...a[formato], [c.nome]: c }, [outro]: { ...a[outro], [c.nome]: noOutro } }));
  };
  const tirarCamada = (nome: string) => { setAjustes((a) => { const n = { ...a }; for (const f of ['9:16', '16:9'] as FormatoDoc[]) { const x = { ...n[f] }; delete x[nome]; n[f] = x; } return n; }); if (nomeSel === nome) setNomeSel(null); };
  /** tocar num texto da lista da logo seleciona ele na tela (para mover e girar) */
  const selecionarNaTela = (nome: string) => { if (!sel && alvo) setSelId(alvo.id); escolherElemento(nome); };
  const botaoCamada = docEd?.camadas.find((c) => c.nome === 'Botão');
  const docNaTela = useMemo(() => {
    if (!docSel || !demo) return docSel;
    return { ...docSel, camadas: docSel.camadas.map((c) => (c.id === demo.nome ? { ...c, animacao: c.animacao ? { ...c.animacao, atraso: 0.2 } : null } : { ...c, animacao: null })) };
  }, [docSel, demo]);

  const criarVideo = () => {
    if (!comPreco.length) { toast.error('Coloque pelo menos um produto com preço.'); return; }
    const incompletos = comPreco.filter((p) => faltasDoProduto(p).length);
    if (incompletos.length) { toast.error(`Complete antes: falta ${faltasDoProduto(incompletos[0]).join(', ')} em “${incompletos[0].nome}”.`); setSelId(incompletos[0].id); return; }
    const projeto = projetoNoModelo(modeloDeVideo, comPreco, formato, { titulo, logoTitulo: logoSalvaDoStudio(), fundo, textoBotao, movimento, logoDoPalco, ajustes, locucao, cores, textos, soLogo, local: localDaLoja, loja: nomeDaLoja, logoDaLoja, logoUrl: logoDaLoja?.url ?? null }, segmento);
    try { sessionStorage.setItem(CHAVE_PROJETO_DO_CORE, JSON.stringify({ projeto, nome: `${info.tituloPalco} – ${fundo ? textoBotao : titulo}` })); } catch { toast.error('Não foi possível abrir o editor de vídeo.'); return; }
    navegar('/studio/video');
  };
  const [fraseEmEdicao, setFraseEmEdicao] = useState<QualFrase>('abertura');
  const [ajustandoFrase, setAjustandoFrase] = useState(true);
  const noCelular = useIsMobile();
  const mover = (k: keyof MovimentoDoPalco, v: string) => setMovimento((m) => ({ ...m, [k]: v }));
  // P-34: o pacote de impacto (trilha, sons, efeitos, abertura e fechamento) fica guardado junto do movimento, por modelo
  const mudarImpacto = (mudou: Partial<ImpactoDoPalco>) => {
    if ('modeloDeTexto' in mudou || 'fonteDoTexto' in mudou) textoEscolhido.current = true;
    setMovimento((m) => ({ ...m, impacto: { ...(m.impacto ?? {}), ...mudou } }));
  };
  // F-436 (pedido do dono): a frase fica parada na prévia para ser arrastada; "Ver o vídeo" volta a tocar
  const previaDaFrase = (produto: Parameters<typeof vinhetaDoPalco>[1] | undefined, aoVerVideo?: () => void) => produto && (
    <PreviaDaFrase qual={fraseEmEdicao} aoQual={setFraseEmEdicao} aoVerVideo={aoVerVideo}
      doc={vinhetaDoPalco(fraseEmEdicao, produto, formato, { titulo, logoTitulo: logoSalvaDoStudio(), fundo, textoBotao, movimento, logoDoPalco, ajustes, cores, textos, soLogo, local: localDaLoja, loja: nomeDaLoja, logoDaLoja, logoUrl: logoDaLoja?.url ?? null }, fraseEmEdicao === 'abertura' ? 2.8 : 3.4)}
      aoMover={(x, y) => mudarImpacto(fraseEmEdicao === 'abertura' ? { ajusteAbertura: { ...movimento.impacto?.ajusteAbertura, x, y } } : { ajusteFechamento: { ...movimento.impacto?.ajusteFechamento, x, y } })} />
  );
  const editarFrase = (q: QualFrase) => { setFraseEmEdicao(q); setAjustandoFrase(true); };
  const painelDeImpacto = <PainelDeImpacto impacto={movimento.impacto} segmento={segmento} loja={nomeDaLoja} aoMudar={mudarImpacto} previaDaFrase={previaDaFrase(comPreco[0])} aoEditarFrase={editarFrase} />;
  // F-292: o EDITOR DE VÍDEO fica embaixo da arte, já com um clipe por produto, acompanhando o palco (meio segundo depois de cada mudança)
  const projetoDoPalco = useMemo(() => (comPreco.length ? projetoNoModelo(modeloDeVideo, comPreco, formato, { titulo, logoTitulo: logoSalvaDoStudio(), fundo, textoBotao, movimento, logoDoPalco, ajustes, locucao, cores, textos, soLogo, local: localDaLoja, loja: nomeDaLoja, logoDaLoja, logoUrl: logoDaLoja?.url ?? null }, segmento) : null), [modeloDeVideo, comPreco, formato, titulo, fundo, textoBotao, movimento, logoDoPalco, ajustes, locucao, nomeDaLoja, logoDaLoja, cores, localDaLoja, segmento, textos, soLogo]);
  const [projetoNoEditor, setProjetoNoEditor] = useState(projetoDoPalco);
  useEffect(() => { const t = setTimeout(() => setProjetoNoEditor(projetoDoPalco), 500); return () => clearTimeout(t); }, [projetoDoPalco]);
  // F-449: com um modelo de vídeo escolhido, as trocas de cena são as do modelo (não mudam pela linha do tempo)
  const estiloEscolhido = modeloDeVideo ? estiloDoModelo(modeloDeVideo) : undefined;
  const transicaoPeloEditor = (nome: string, tipo: TipoDeTransicao) => estiloEscolhido ? undefined : setMovimento((m) => ({ ...m, transicoes: { ...(m.transicoes ?? {}), [chaveCanonica(nome)]: tipo } }));
  // F-297: UMA visualização só — a arte animada ('palco') ou, ao mexer na linha do tempo, o vídeo naquele instante ('video')
  const [vista, setVista] = useState<'palco' | 'video'>('palco');
  const [slotPrevia, setSlotPrevia] = useState<HTMLDivElement | null>(null);
  const [slotFerramentas, setSlotFerramentas] = useState<HTMLDivElement | null>(null);
  /** tocou no vídeo parado: abre a edição daquele produto e do elemento tocado, na arte */
  const tocouNoVideo = (nome: string, ev: MouseEvent<HTMLElement>, doc: Documento) => {
    if (nome === 'Abertura' || nome === 'Fechamento') {
      const n0 = elementoTocado(ev, doc);
      setVista('palco'); setSelId(null); setCena(nome === 'Abertura' ? 'abertura' : 'fechamento'); setTocando(true);
      if (n0) escolherElemento(n0);
      return;
    }
    const p = comPreco.find((x) => x.nome === nome);
    if (!p) return;
    const n = elementoTocado(ev, doc);
    setVista('palco'); setSelId(p.id); setCena(null); setTocando(true);
    if (n) escolherElemento(n);
  };

  const fotosDeExemplo = useFotosDosEncartes();
  const exemplos = useMemo(() => lerLista(info.cestaDaCapa).slice(0, 3).map((p) => ({ ...p, imagem: fotoDoExemplo(fotosDeExemplo.data, p.nome) })), [fotosDeExemplo.data, info.cestaDaCapa]);
  const camposDosTextos = useMemo(() => textosDoModelo(modeloDeVideo, comPreco.length ? comPreco : exemplos, formato, { titulo, logoTitulo: logoSalvaDoStudio(), fundo, textoBotao, movimento, logoDoPalco, loja: nomeDaLoja, logoDaLoja }, segmento),
    [modeloDeVideo, comPreco, exemplos, formato, titulo, fundo, textoBotao, movimento, logoDoPalco, nomeDaLoja, logoDaLoja, segmento]);
  // F-465: o vídeo criado toca na prévia com os produtos da pessoa (ou os de exemplo, antes de ela colocar os dela)
  const projetoDaPrevia = useMemo(() => {
    const itens = comPreco.length ? comPreco.slice(0, 6) : exemplos;
    if (!modeloDeVideo?.startsWith('video-criado') || !itens.length) return null;
    return projetoNoModelo(modeloDeVideo, itens, formato, { titulo, logoTitulo: logoSalvaDoStudio(), fundo, textoBotao, movimento, logoDoPalco, ajustes, cores, textos, soLogo, local: localDaLoja, loja: nomeDaLoja, logoDaLoja, logoUrl: logoDaLoja?.url ?? null }, segmento);
  }, [modeloDeVideo, comPreco, exemplos, formato, titulo, fundo, textoBotao, movimento, logoDoPalco, ajustes, nomeDaLoja, logoDaLoja, cores, localDaLoja, segmento, textos, soLogo]);
  const seletorDeFormato = (
    <div className="grid grid-cols-2 gap-1 rounded-xl bg-black/30 p-1" role="radiogroup" aria-label="Formato">
      {(['9:16', '16:9'] as const).map((f) => (
        <button key={f} type="button" role="radio" aria-checked={formato === f} onClick={() => setFormato(f)}
          className={cn('flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-bold', formato === f ? 'bg-[#5D1BFF] text-white' : 'text-slate-300 hover:bg-white/5')}>
          {f === '16:9' ? <Monitor className="h-4 w-4" /> : <Smartphone className="h-4 w-4" />}<span className="whitespace-nowrap">{f === '16:9' ? 'TV deitada 16x9' : 'Em pé 9x16'}</span>
        </button>
      ))}
    </div>
  );

  // F-298 (pedido do dono): ao abrir a pasta, primeiro os MODELOS (cada um com a amostra ao vivo, já com o que foi editado
  // nele); tocou num, abre a edição — que não mostra mais a galeria
  if (escolhendoTamanho) {
    return (
      <EscolhaDoTamanho titulo={info.tituloPalco} voltar={`/studio/pasta/${pastaDeOfertasDe(segmento)}`} atual={formato}
        aoEscolher={(f) => { setFormato(f); setParams((p) => { p.set('tamanho', f === '16:9' ? 'deitado' : 'em-pe'); return p; }); }} />
    );
  }
  if (escolhendoModelo) {
    // F-299: os modelos ficam EM MOVIMENTO; sem produtos com preço, passam os de exemplo do segmento
    const amostra = comPreco.length ? comPreco.slice(0, 3) : exemplos;
    return (
      <EscolhaDeModelo titulo={info.tituloPalco} voltar={`/studio/pasta/${pastaDeOfertasDe(segmento)}`} descricao="Escolha o modelo de palco para editar · cada modelo guarda o que foi feito nele" deitado={formato === '16:9'} topo={seletorDeFormato}
        ultimo={salvas.fundoId != null ? fundoId : undefined} aoEscolher={escolherModelo} aoEditarDireto={editarDireto}
        itens={idsDosModelos.map((id) => {
          const f = fundos.find((x) => x.id === id) ?? fundos[0];
          const o = id === fundoId ? { textoBotao, movimento, ajustes } : doFundo(id);
          return {
            id, nome: f.nome.replace(/^Ofertas – /, ''),
            capa: srcDoFundo(f, formato),
            previa: capaDoPalco(f, segmento) ? <VideoDaCapa capa={capaDoPalco(f, segmento)!} /> : amostra.length ? <CarrosselNoPalco produtos={amostra} formato={formato} titulo={titulo} fundo={f} textoBotao={o.textoBotao ?? (f ? botaoPadrao(id) : undefined)} movimento={o.movimento} logoDoPalco={lerLogoDoEncarte(`palco-${id}`)} ajustes={o.ajustes} className="h-full w-full rounded-none" /> : undefined,
          };
        })} />
    );
  }

  if (noAssistente) {
    const incompletos = comPreco.filter((p) => faltasDoProduto(p).length).length;
    const logoAtual = fundo ? (logoDoPalco ?? fundo.logoPadrao) : null;
    // F-349 (pedido do dono): 1) a LOGO DA PROMOÇÃO e o FUNDO · 2) a empresa (nome e a logo DELA) · 3) os produtos ·
    // 4) a edição do vídeo (só música, frases da abertura e do fechamento e efeitos) · 5) a locução. No fim o vídeo sai
    // pronto, no padrão de impacto do concorrente, e na tela de edição dá para mudar qualquer coisa.
    // A prévia NÃO pode ser filha direta da grade: a regra geral do celular (.grid > * { max-width: 100% }) anulava o tamanho
    // dela e a arte ocupava a tela inteira (F-349)
    // F-352 (pedido do dono): no passo 1 o celular mostra PRIMEIRO as escolhas (logo e fundos) e a prévia embaixo
    // F-370 (pedido do dono): a prévia é o VÍDEO DE VERDADE (abertura → produtos → fechamento), nítido e em LOOP, mostrando
    // exatamente o que foi escolhido/editado; e CRESCE a cada passo (mostra do começo até onde a pessoa está). Sem produtos
    // ainda, usa os de exemplo do segmento, para o passo 1 já ter a abertura tocando.
    const amostraDoVideo = comPreco.length ? comPreco.slice(0, 6) : exemplos;
    const oVideo = { titulo, logoTitulo: logoSalvaDoStudio(), fundo, textoBotao, movimento, logoDoPalco, ajustes, cores, textos, soLogo, local: localDaLoja, loja: nomeDaLoja, logoDaLoja, logoUrl: logoDaLoja?.url ?? null };
    const cenasAte = (passo: string): { doc: Documento; dur: number }[] => {
      if (!amostraDoVideo.length) return [];
      const cenas: { doc: Documento; dur: number }[] = [
        { doc: vinhetaDoPalco('abertura', amostraDoVideo[0], formato, oVideo, 2.8), dur: 2.8 },
      ];
      if (passo === 'produtos' || passo === 'locucao' || passo === 'modelo') {
        for (const p of amostraDoVideo) cenas.push({ doc: palcoDoProduto(p, formato, oVideo), dur: SEGUNDOS_POR_PRODUTO });
      }
      if (passo !== 'visual' || movimento.impacto?.modeloDeTexto) cenas.push({ doc: vinhetaDoPalco('fechamento', amostraDoVideo[0], formato, oVideo, 3.4), dur: 3.4 });
      return cenas;
    };
    const comFrase = !!movimento.impacto?.modeloDeTexto;
    const caixaDaPrevia = (passo: string, primeiro: boolean) => {
      const ajustar = passo === 'visual' && comFrase;
      if (ajustar && ajustandoFrase) return !noCelular && (
        <div className="mx-auto w-full max-w-[300px]" data-testid="assistente-previa">{previaDaFrase(amostraDoVideo[0], () => setAjustandoFrase(false))}</div>
      );
      const cenas = cenasAte(passo);
      return cenas.length > 0 && (
        <div className={primeiro ? 'order-first sm:order-none' : undefined}>
          <div className="mx-auto w-full max-w-[260px] sm:max-w-[300px]" data-testid="assistente-previa">
            <PreviaDoVideo cenas={cenas} />
            {ajustar && <button type="button" onClick={() => setAjustandoFrase(true)} data-testid="ajustar-a-frase" className="mt-1.5 h-11 w-full rounded-xl bg-[#FFD400] text-sm font-bold text-black">Ajustar a frase</button>}
          </div>
        </div>
      );
    };
    const cartaoDaLogo = (rotulo: string, l: { url: string; nome: string } | null, vazio: string, aoTrocar: () => void, testid: string, aoTirar?: () => void) => (
      <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/20 p-2.5">
        {l ? <img src={l.url} alt="" crossOrigin="anonymous" className="h-14 w-20 shrink-0 rounded-lg bg-black/30 object-contain" /> : <span className="grid h-14 w-20 shrink-0 place-items-center rounded-lg border border-dashed border-white/20 text-[10px] text-slate-500">sem logo</span>}
        <div className="min-w-0 flex-1"><p className="text-xs text-slate-400">{rotulo}</p><p className="truncate text-sm font-semibold text-white">{l?.nome ?? vazio}</p></div>
        <div className="flex shrink-0 flex-col gap-1">
          <button type="button" onClick={aoTrocar} className="h-10 rounded-xl bg-[#5D1BFF] px-3 text-sm font-semibold text-white" data-testid={testid}>{l ? 'Trocar' : 'Escolher'}</button>
          {l && aoTirar && <button type="button" onClick={aoTirar} className="h-8 rounded-lg px-2 text-xs text-slate-400 underline-offset-2 hover:underline">Tirar</button>}
        </div>
      </div>
    );
    const etapas: EtapaDoAssistente[] = [
      {
        id: 'visual', titulo: 'Logo e fundo', pronta: true,
        instrucao: 'Escolha a logo da promoção, o fundo e o balão de preço. O vídeo começa com a logo da promoção caindo e batendo no fundo (ou com a sua logo, se preferir) e você pode pôr uma frase no início e no fim.',
        conteudo: (
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_240px]" data-testid="assistente-visual">
            <div className="min-w-0 space-y-3">
              <div className="space-y-1"><p className="text-sm text-slate-200">Formato da tela</p>{seletorDeFormato}</div>
              {logoAtual && cartaoDaLogo('Logo da promoção', logoAtual, '', () => setTrocandoLogo(true), 'assistente-logo')}
              {painelDoFundo && (
                <div className="rounded-xl border border-white/10 bg-black/20 p-2.5" data-testid="assistente-fundo">
                  <p className="pb-2 text-sm font-semibold text-white">Fundo do vídeo</p>
                  {painelDoFundo}
                </div>
              )}
              {/* F-353: o balão de preço (estilos da referência do dono) */}
              <div className="rounded-xl border border-white/10 bg-black/20 p-2.5" data-testid="assistente-balao">
                <p className="pb-2 text-sm font-semibold text-white">Balão de preço</p>
                <EscolhaDoBalao atual={movimento.balao ?? null} aoEscolher={escolherBalao} />
              </div>
              {/* F-467 (pedido do dono): "Modelos de vídeos" é a LISTA de estilos; ao tocar num nome, os modelos dele aparecem aqui mesmo */}
              <div className="space-y-2 rounded-xl border border-white/10 bg-black/20 p-2.5" data-testid="assistente-modelos">
                <p className="text-sm font-semibold text-white">Modelos de vídeos</p>
                <p className="text-xs text-white/60">Abra a lista, toque no estilo e escolha um dos modelos. O vídeo é montado com o que você colocar no passo a passo.</p>
                <ListaDeEstilos segmento={segmento} formato={formato} ativo={modeloDeVideo} aoEscolher={usarReceita} aoEscolherModelo={escolherModeloDeVideo} />
                {(fundoSugerido || logoSugerida) && (
                  <div className="space-y-1.5 rounded-lg border border-[#5D1BFF]/50 bg-[#5D1BFF]/10 p-2" data-testid="sugestao-do-estilo">
                    <p className="text-xs font-semibold text-white">Sugestão para este estilo (só troca se você tocar)</p>
                    {fundoSugerido && <button type="button" onClick={() => usarFundoSugerido(fundoSugerido.id)} className="min-h-11 w-full rounded-lg bg-white/10 px-3 text-left text-sm font-semibold text-white hover:bg-white/20">Usar o fundo: {fundoSugerido.nome.replace(/^Ofertas – /, '')}</button>}
                    {logoSugerida && <button type="button" onClick={() => escolherLogo(logoSugerida)} className="min-h-11 w-full rounded-lg bg-white/10 px-3 text-left text-sm font-semibold text-white hover:bg-white/20">Usar a logo: {logoSugerida.nome}</button>}
                  </div>
                )}
                <button type="button" onClick={() => setVerModelo(true)} data-testid="previsualizar-modelo"
                  className="h-10 w-full rounded-xl bg-white/10 px-3 text-sm font-semibold text-white hover:bg-white/20">Pré-visualizar modelo de edição</button>
              </div>
              {/* F-370: o EFEITO de início da logo (hoje só "Quebrando o vidro"; pronto para mais depois) */}
              <div className="space-y-2 rounded-xl border border-white/10 bg-black/20 p-2.5" data-testid="assistente-efeito">
                <p className="text-sm font-semibold text-white">Efeito de início da logo</p>
                <div className="grid grid-cols-1 gap-1.5">
                  {EFEITOS_DE_ABERTURA.map((ef) => (
                    <button key={ef.id} type="button" disabled={!ef.pronto} aria-pressed={ef.id === 'martelo'} title={ef.desc} data-testid="efeito-opcao"
                      className={cn('rounded-lg border-2 px-2 py-2 text-left', ef.id === 'martelo' ? 'border-[#8A2EFF] bg-[#8A2EFF]/10' : 'border-white/10 opacity-50')}>
                      <span className="block text-sm font-semibold text-white">{ef.nome}</span>
                      <span className="block text-[11px] text-slate-400">{ef.desc}</span>
                    </button>
                  ))}
                </div>
              </div>
              {/* F-353: as frases do início e do fim (letra 3D) */}
              <div className="space-y-3 rounded-xl border border-white/10 bg-black/20 p-2.5" data-testid="assistente-campanha">
                <TextosDoVideo campos={camposDosTextos} textos={textos} aoMudar={mudarTexto} />
                <FimDoVideo impacto={movimento.impacto} segmento={segmento} loja={nomeDaLoja} aoMudar={mudarImpacto} />
                <FrasesDoVideo impacto={movimento.impacto} segmento={segmento} loja={nomeDaLoja} aoMudar={mudarImpacto} aoEditar={editarFrase}
                  previa={noCelular && ajustandoFrase ? previaDaFrase(amostraDoVideo[0], () => setAjustandoFrase(false)) : undefined} />
              </div>
            </div>
            {caixaDaPrevia('visual', false)}
          </div>
        ),
      },
      {
        id: 'loja', titulo: 'Sua empresa', pronta: true,
        instrucao: 'Escreva o nome da sua empresa e escolha a logo DA SUA EMPRESA (a sua marca, não a da promoção). Escolha também com qual logo o vídeo começa. O vídeo termina com a sua logo e o locutor fala o nome da empresa.',
        conteudo: (
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_240px]" data-testid="assistente-loja-grade">
            <div className="min-w-0 space-y-3">
              <label className="block text-sm text-slate-200">Nome da empresa
                <input value={nomeDaLoja} onChange={(e) => mudarNomeDaLoja(e.target.value.slice(0, 60))} placeholder="Ex.: Mercadinho Economia" data-testid="assistente-loja"
                  className="mt-1 h-12 w-full rounded-xl border border-white/10 bg-black/30 px-3 text-base text-white focus:border-[#B04DFF] focus:outline-none" />
              </label>
              {cartaoDaLogo('A logo da sua empresa (fecha o vídeo)', logoDaLoja, 'Toque em Escolher para pôr a sua', () => setTrocandoLogoDaLoja(true), 'assistente-logo-da-loja', () => escolherLogoDaLoja(null))}
              {/* F-483 (pedido do dono): só a logo do estabelecimento (maior, no alto à esquerda) ou o nome junto */}
              {modeloDeVideo === ID_OFERTA_RELAMPAGO && (
                <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Como a sua empresa aparece" data-testid="logo-ou-nome">
                  {([[false, 'Usar o nome', 'Logo pequena com o nome do lado'], [true, 'Só a logo', 'Logo maior, sem o nome']] as const).map(([v, t, d]) => (
                    <button key={t} type="button" role="radio" aria-checked={soLogo === v} disabled={v && !logoDaLoja} onClick={() => mudarSoLogo(v)} data-testid={v ? 'so-a-logo' : 'usar-o-nome'}
                      className={cn('min-h-12 rounded-xl border px-3 py-2 text-left text-sm font-semibold text-white disabled:opacity-50', soLogo === v ? 'border-[#FFD400] bg-[#FFD400]/15' : 'border-white/10 bg-black/20')}>
                      {t}<span className="block text-[11px] font-normal text-slate-400">{v && !logoDaLoja ? 'Escolha a sua logo primeiro' : d}</span>
                    </button>
                  ))}
                </div>
              )}
              {modeloDeVideo === ID_OFERTA_RELAMPAGO && (
                <CoresDaRelampago cores={cores} padrao={coresDoSegmento(segmento)} aoMudar={setCores} local={localDaLoja} aoMudarLocal={mudarLocal} />
              )}
              {/* F-370 (pedido do dono): a escolha de com qual logo o vídeo COMEÇA mudou da etapa "Logo e fundo" para cá */}
              <div className="space-y-3 rounded-xl border border-white/10 bg-black/20 p-2.5" data-testid="assistente-comeco">
                <ComecoDoVideo impacto={movimento.impacto} segmento={segmento} loja={nomeDaLoja} aoMudar={mudarImpacto} />
              </div>
            </div>
            {caixaDaPrevia('loja', false)}
          </div>
        ),
      },
      {
        id: 'produtos', titulo: 'Produtos', pronta: comPreco.length > 0, falta: 'Coloque pelo menos 1 produto com preço',
        instrucao: 'Coloque os produtos e os preços que vão aparecer no vídeo. Pode colar a lista inteira (um produto por linha), digitar um por um, bipar o código de barras ou pegar da galeria — a foto entra sozinha.',
        aviso: incompletos ? `${incompletos} produto(s) sem foto ou com algum dado faltando. Dá para completar agora ou depois, na edição.` : null,
        conteudo: (
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_240px]" data-testid="assistente-produtos-grade">
            <div className="min-w-0 space-y-2">
              <PainelDeProdutos s={s} destaques={0} botao="Colocar no vídeo" emGrade={false} fixar={false} aberto />
              <p className="text-xs text-slate-400">{comPreco.length} produto(s) com preço vão passar no vídeo, um de cada vez.</p>
            </div>
            {caixaDaPrevia('produtos', false)}
          </div>
        ),
      },
      {
        id: 'locucao', titulo: 'Locutor e música', pronta: comPreco.length > 0, falta: 'Faltam produtos',
        instrucao: 'Escolha o locutor e a música de fundo. O locutor lê a empresa, os produtos e os preços, cada produto no tempo dele. Depois é só tocar em "Criar meu vídeo": ele sai pronto no padrão, e na edição você muda o que quiser.',
        conteudo: (
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_200px]" data-testid="assistente-locutor-e-musica">
            <div className="min-w-0 space-y-3">
            <PainelDeLocucao segmento={segmento} produtos={produtosDaLocucao} aoMudar={setLocucao} automatica />
            <div className="rounded-xl border border-white/10 bg-black/20 p-2.5"><MusicaDoVideo impacto={movimento.impacto} segmento={segmento} loja={nomeDaLoja} aoMudar={mudarImpacto} /></div>
            <ul className="space-y-1.5 text-sm" data-testid="assistente-resumo">
              {[
                ['Modelo', fundo.nome.replace(/^Ofertas – /, '')],
                ['Tela', formato === '9:16' ? 'Em pé (9:16)' : 'Deitada (16:9)'],
                ['Produtos', `${comPreco.length} produto(s)`],
                ['Loja', nomeDaLoja.trim() || '— (sem nome)'],
                ['Logo da promoção', logoAtual?.nome ?? '—'],
                ['Logo da empresa', logoDaLoja?.nome ?? '— (sem logo)'],
                ['Locução', locucao ? `Sim · ${Object.keys(locucao.ofertas).length + (locucao.abertura ? 1 : 0) + (locucao.fechamento ? 1 : 0)} fala(s) gravada(s)` : 'Sem locução'],
              ].map(([k, v]) => (
                <li key={k} className="flex items-center justify-between gap-3 rounded-lg bg-black/20 px-3 py-2"><span className="text-slate-400">{k}</span><span className="min-w-0 truncate text-right font-semibold text-white">{v}</span></li>
              ))}
            </ul>
            </div>
            {caixaDaPrevia('locucao', true)}
          </div>
        ),
      },
    ];
    return (
      <>
        <AssistenteDeCriacao titulo={`${info.tituloPalco}${fundo ? ` · ${fundo.nome.replace(/^Ofertas – /, '')}` : ''}`} etapas={etapas} passo={passoDoAssistente} irPara={irParaPasso}
          textoConcluir="Criar meu vídeo" aoSair={sairDoAssistente}
          // F-312: no fim, a tela de edição com a PRÉVIA do vídeo (com a locução) já tocando embaixo da linha do tempo
          aoConcluir={() => {
            sairDoAssistente(); setVista('video');
            // P-34 (pedido do dono): o vídeo é ENTREGUE pronto — o MP4 é montado sozinho (depois que o editor recebe a última versão)
            window.setTimeout(() => { setPedidoDeVideo((n) => n + 1); lateral.current?.scrollTo?.({ top: 0, behavior: 'smooth' }); }, 1200);
            toast.success('Criando o seu vídeo com trilha e efeitos… Em instantes ele fica pronto para baixar, salvar e publicar.');
          }} />
        <GaleriaDeProdutos aberto={galeriaAberta} aoFechar={() => setGaleriaAberta(false)} aoAdicionar={s.adicionarPronto} segmentoInicial={segmento === 'mercado' ? 'mercearia' : segmento} />
        {trocandoLogo && <EscolherLogo titulo="Logo da promoção" aoEscolher={escolherLogo} aoRestaurar={() => escolherLogo(null)} aoFechar={() => setTrocandoLogo(false)} />}
        {trocandoLogoDaLoja && <EscolherLogo titulo="A logo da sua empresa" aoEscolher={escolherLogoDaLoja} aoFechar={() => setTrocandoLogoDaLoja(false)} />}
        {/* F-370 (pedido do dono): "Pré-visualizar modelo de edição" — o vídeo inteiro do modelo Impacto Animado, maior e em loop */}
        {verModelo && (
          <div className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-4" data-testid="modelo-previa" onClick={() => setVerModelo(false)}>
            <div className="w-full max-w-[360px]" onClick={(e) => e.stopPropagation()}>
              <p className="flex items-center justify-center gap-1.5 pb-2 text-center text-base font-bold text-white"><Clapperboard className="h-5 w-5 text-[#B04DFF]" />{estiloDoModelo(modeloDeVideo)?.nome ?? 'Impacto Animado'}</p>
              {modeloDeVideo?.startsWith('video-criado') && projetoDaPrevia ? (
                <>
                  <PreviaDoMotor projeto={projetoDaPrevia} />
                  <p className="pt-2 text-center text-xs text-slate-300">{estiloDoModelo(modeloDeVideo)?.descricao}</p>
                </>
              ) : modeloDeVideo ? (
                <>
                  <video src={amostraDoModelo(modeloDeVideo, formato).video} poster={amostraDoModelo(modeloDeVideo, formato).poster} controls autoPlay loop playsInline data-testid="amostra-do-modelo" className={`mx-auto w-full rounded-xl bg-black ${formato === '16:9' ? 'aspect-[16/9] max-w-[640px]' : 'aspect-[9/16] max-w-[300px]'}`} />
                  <p className="pt-2 text-center text-xs text-slate-300">{estiloDoModelo(modeloDeVideo)?.descricao}</p>
                </>
              ) : (caixaDaPrevia('modelo', false) || <p className="text-center text-sm text-slate-400">Escolha um fundo para ver o modelo.</p>)}
              <button type="button" onClick={() => setVerModelo(false)} className="mx-auto mt-3 block h-10 rounded-xl bg-[#5D1BFF] px-5 text-sm font-semibold text-white">Fechar</button>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="space-y-3" data-testid="studio-palco">
      <div className="flex flex-wrap items-center gap-2">
        {/* F-298: "Modelos" volta para a escolha do modelo (a edição não mostra a galeria) */}
        <Link to={idsDosModelos.length > 1 ? local.pathname : `/studio/pasta/${pastaDeOfertasDe(segmento)}`} className="flex h-10 items-center gap-1 rounded-lg px-2 text-sm text-slate-300 hover:bg-white/5" data-testid="palco-voltar-aos-modelos"><ArrowLeft className="h-4 w-4" /><span className="hidden sm:inline">Modelos</span></Link>
        <div className="mr-auto min-w-0">
          <h1 className="flex items-center gap-2 truncate text-lg font-black text-white sm:text-xl"><FolderOpen className="h-5 w-5 shrink-0 text-[#FFD400]" />{info.tituloPalco}{fundo && <span className="hidden truncate text-sm font-semibold text-slate-400 md:inline">· {fundo.nome.replace(/^Ofertas – /, '')}</span>}</h1>
          <p className="hidden text-xs text-slate-400 sm:block">Um produto de cada vez no palco, com nome e preço ({SEGUNDOS_POR_PRODUTO} s cada) · toque em qualquer elemento da tela para editar</p>
        </div>
        {seletorDeFormato}
        {comPreco.length > 0 && (
          <button type="button" onClick={() => { setVista('video'); setPedidoDeVideo((n) => n + 1); lateral.current?.scrollTo?.({ top: 0, behavior: 'smooth' }); }}
            className="flex h-10 items-center gap-1.5 rounded-xl bg-[#FFD400] px-3 text-sm font-black text-[#22004A] hover:brightness-105" data-testid="palco-visualizar-salvar">
            <Play className="h-4 w-4" />Visualizar vídeo e salvar
          </button>
        )}
        <button type="button" onClick={() => setParams((p) => { p.set('assistente', '1'); p.set('passo', '1'); return p; })} className="h-10 rounded-xl border border-white/15 px-3 text-xs font-semibold text-slate-200 hover:bg-white/5" data-testid="palco-abrir-assistente">Passo a passo</button>
      </div>

      {/* F-297 (pedido do dono): MESA DE EDIÇÃO como nos aplicativos de vídeo — UMA visualização só (a arte animada; ao mexer na
          linha do tempo ela mostra o vídeo naquele instante), a LATERAL DIREITA rolando só na altura da arte e a LINHA DO TEMPO
          embaixo, de largura inteira (também por baixo da lateral). Tudo cabe na tela: a arte diminui para a linha do tempo
          ficar à vista enquanto se edita. */}
      <div className={cn('flex flex-col gap-2', comPreco.length > 0 && 'h-[calc(100dvh-96px)] min-h-[560px]')} data-testid="palco-mesa">
      <div className={cn('grid min-h-0 flex-1 gap-2 sm:gap-3', formato === '9:16'
        ? 'grid-cols-[minmax(0,9fr)_minmax(0,11fr)] grid-rows-[minmax(0,1fr)] min-[540px]:grid-cols-[minmax(0,1fr)_minmax(270px,340px)] lg:grid-cols-[minmax(0,1fr)_390px]'
        : 'grid-rows-[auto_minmax(0,1fr)] md:grid-cols-[minmax(0,1fr)_minmax(280px,350px)] md:grid-rows-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_390px]')} data-testid="palco-layout">
        {/* A TELA (uma só) + a fila de produtos */}
        <section className={cn('flex min-h-0 min-w-0 flex-col gap-1.5', formato === '9:16' && comPreco.length > 0 && 'lg:flex-row-reverse')}>
          {!comPreco.length && <p className="rounded-xl border border-dashed border-white/15 p-10 text-center text-sm text-slate-400">Coloque produtos com preço em “Seus produtos”.</p>}
          {comPreco.length > 0 && <div className={cn('relative min-h-0', formato === '9:16' ? 'flex-1' : 'h-[52vw] shrink-0 md:h-auto md:flex-1')} style={{ containerType: 'size' }}>
            <div className="relative mx-auto" style={{ width: formato === '9:16' ? 'min(100cqw, calc(100cqh * 0.5625))' : 'min(100cqw, calc(100cqh * 1.7778))' }} data-testid="palco-tela">
              {(docNaTela && docSel ? (
                  <div className="relative" data-testid="palco-editavel">
                    <PalcoDoEditor doc={docNaTela} animar={tocando || !!demo} ciclo={demo?.ciclo} sel={tocando || demo ? null : nomeSel} onSelecionar={escolherElemento} onInicio={() => undefined} onMudar={mudarElemento} />
                    {tocando && <button type="button" aria-label="Tocar num elemento para editar" className="absolute inset-0 cursor-pointer" onClick={(ev) => { const n = elementoTocado(ev, docSel); if (n) escolherElemento(n); }} data-testid="palco-toque" />}
                  </div>
                ) : <CarrosselNoPalco produtos={comPreco} formato={formato} titulo={titulo} fundo={fundo} textoBotao={textoBotao} movimento={movimento} logoDoPalco={logoDoPalco} ajustes={ajustes} logoUrl={logoDaLoja?.url ?? null} aoTocar={(i, nome) => { setSelId(comPreco[i]?.id ?? null); setTocando(true); if (nome) escolherElemento(nome); }} />)}
            </div>
          </div>}
          {comPreco.length > 0 && (
            <div className={cn('flex shrink-0 gap-1.5 overflow-x-auto pb-1', formato === '9:16' && 'lg:min-h-0 lg:flex-col lg:overflow-y-auto lg:overflow-x-hidden lg:pb-0 lg:pr-1')} role="listbox" aria-label="Produtos do palco" data-testid="palco-fila">
              <button type="button" onClick={() => { setVista('palco'); setSelId(null); setCena(null); escolherElemento(null); setTocando(true); }} aria-selected={vista === 'palco' && !sel && !cena} role="option"
                className={cn('flex h-14 w-14 shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl border text-[10px] font-bold', vista === 'palco' && !sel ? 'border-[#FFD400] bg-[#FFD400]/10 text-[#FFD400]' : 'border-white/10 text-slate-300')}>
                <Play className="h-5 w-5" />Tocar
              </button>
              {/* F-292: ao lado do Tocar, a galeria de produtos por segmento */}
              <button type="button" onClick={() => setGaleriaAberta(true)} title="Adicionar produtos da galeria" aria-label="Adicionar produtos da galeria por segmento"
                className="flex h-14 w-14 shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl border border-[#25D366]/60 bg-[#25D366]/10 text-[10px] font-bold text-[#7dffb0] hover:bg-[#25D366]/20" data-testid="palco-abrir-galeria">
                <Plus className="h-5 w-5" />Produtos
              </button>
              {/* P-34: a ABERTURA e o FECHAMENTO do vídeo com impacto também se editam (logo, frase, textos, movimentos) */}
              {impactoDoPalco({ movimento, fundo }).vinhetas && (['abertura', 'fechamento'] as const).map((k) => (
                <button key={k} type="button" role="option" aria-selected={cena === k} onClick={() => { setVista('palco'); setSelId(null); setCena(k); escolherElemento(null); setTocando(true); }}
                  className={cn('flex h-14 w-14 shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl border text-[9px] font-bold leading-tight', cena === k ? 'border-[3px] border-[#FFD400] bg-[#FFD400]/10 text-[#FFD400]' : 'border-[#FFD400]/40 text-[#FFD400]/80')} data-testid={`palco-cena-${k}`}>
                  <Zap className="h-4 w-4" />{k === 'abertura' ? 'Abertura' : 'Fecha-mento'}
                </button>
              ))}
              {sel && vista === 'palco' && (
                <button type="button" onClick={() => { setDemo(null); clearTimeout(fimDoDemo.current); setTocando((t) => !t); }} title={tocando ? 'Parar para editar' : 'Ver todo o movimento'} aria-label={tocando ? 'Parar para editar' : 'Ver todo o movimento'}
                  className="flex h-14 w-14 shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl border border-white/15 text-[10px] font-bold leading-tight text-white hover:bg-white/5" data-testid="palco-ver-movimento">
                  {tocando ? <><Pause className="h-5 w-5" />Parar</> : <><Play className="h-5 w-5" />Mover</>}
                </button>
              )}
              {comPreco.map((p) => (
                <button key={p.id} type="button" role="option" aria-selected={sel?.id === p.id} onClick={() => { setVista('palco'); setSelId(p.id); setCena(null); escolherElemento(null); setTocando(true); }} title={p.nome}
                  className={cn('relative flex h-14 w-14 shrink-0 flex-col items-center overflow-hidden rounded-xl border bg-[#1a0b3d]', sel?.id === p.id ? 'border-[3px] border-[#FFD400]' : 'border-white/10', faltasDoProduto(p).length && 'ring-2 ring-amber-400')} data-testid="palco-fila-produto">
                  {p.imagem ? <FotoDoProduto src={p.imagem.url} className="h-9 w-full object-contain" /> : <span className="flex h-9 items-center px-1 text-center text-[8px] font-bold text-slate-500">sem foto</span>}
                  <span className="w-full truncate bg-[#c40f24] px-0.5 text-center text-[10px] font-black text-white">{precoParaTexto(p.preco)}</span>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* EDIÇÃO compacta */}
        {/* F-288/F-297: a LATERAL DIREITA rola sozinha, só na altura da arte; o elemento tocado (ou o clipe da linha do tempo) abre em cima */}
        <aside ref={lateral} className="min-h-0 min-w-0 space-y-2 overflow-y-auto overscroll-contain rounded-2xl border border-[#8A2EFF]/35 bg-[#0d0322]/80 p-1.5 [scrollbar-width:thin] sm:space-y-2.5 sm:p-2" data-testid="palco-lateral">
          {/* F-297: o clipe, texto ou música escolhido na linha do tempo abre as ferramentas dele aqui */}
          <div ref={setSlotFerramentas} className="empty:hidden" data-testid="palco-ferramentas-do-video" />

          {/* F-298 (pedido do dono): sem o cartão informativo "Editar elemento" — a edição do elemento só aparece quando ele é tocado */}
          {camadaSel && <div ref={edicao}>
            <Cartao titulo={rotulo(camadaSel.nome)} icone={MousePointerClick}
              acao={camadaSel && <button type="button" onClick={() => voltarAoPadrao(camadaSel.nome)} title="Voltar este elemento ao padrão" aria-label="Voltar este elemento ao padrão" className="rounded-lg p-1.5 text-white hover:bg-white/10" data-testid="palco-elemento-padrao"><RotateCcw className="h-4 w-4" /></button>}>
              {(
                <div className="space-y-2" data-testid="palco-elemento">
                  <div className="flex flex-wrap gap-1" role="tablist" aria-label="Ferramentas do elemento">
                    {abas.map((a) => <button key={a.id} type="button" role="tab" aria-selected={aba === a.id} onClick={() => setAba(a.id)} className={cn('flex h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold', aba === a.id ? 'bg-[#5D1BFF] text-white' : 'bg-white/5 text-slate-200 hover:bg-white/10')} data-testid={`palco-aba-${a.id}`}><a.I className="h-3.5 w-3.5" />{a.nome}</button>)}
                  </div>
                  {/* F-288: tocou na logo: textos, cores, ícone do círculo e textos novos, tudo aqui */}
                  {ehDaLogo && docEd && <PainelDaLogo doc={docEd} mudar={mudarElemento} adicionar={adicionarCamada} tirar={tirarCamada} porLogoNoCirculo={() => setTrocandoCirculo(true)} selecionar={selecionarNaTela} />}
                  {camadaSel.nome === 'Botão' && camadaSel.tipo === 'texto' && docEd && <EditarBotao c={camadaSel} botoes={fundo?.botoes ?? []} mudar={(p) => mudarElemento('Botão', p)} doc={docEd} />}
                  {camadaSel.nome === 'Logo do palco' && <button type="button" onClick={() => setTrocandoLogo(true)} className="flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-[#5D1BFF] text-xs font-semibold text-white hover:bg-[#8A2EFF]"><ImagePlus className="h-4 w-4" />Trocar logo</button>}
                  {camadaSel.nome === 'Produto' && sel && <button type="button" onClick={() => setTrocando(sel)} className="flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-[#5D1BFF] text-xs font-semibold text-white hover:bg-[#8A2EFF]"><ImagePlus className="h-4 w-4" />Trocar produto, foto ou criar com IA</button>}
                  {(ehDaLogo || camadaSel.nome === 'Botão') && <p className="pt-1 text-[11px] font-bold uppercase tracking-wider text-[#B04DFF]">Mais ferramentas deste elemento</p>}
                  <CartaoDaAba aba={abas.some((a) => a.id === aba) ? aba : abas[0].id} c={camadaSel} doc={docEd!} mudar={(p) => mudarElemento(camadaSel.nome, p)} mudarFundo={() => undefined} mover={() => undefined} camadas={null} />
                </div>
              )}
            </Cartao>
          </div>}

          {/* F-290/F-297: MOVIMENTO (agora na lateral, logo abaixo do elemento tocado): do elemento tocado (entrada, 2 movimentos, saída, padrão) e a troca de cena deste produto */}
          {comPreco.length > 0 && docEd && (
            <div className="min-w-0 space-y-2 rounded-xl border border-white/10 bg-[#1a0838] p-2.5 sm:p-3" data-testid="palco-barra-movimento">
              {camadaSel ? (
                <>
                  <p className="flex min-w-0 items-center gap-1.5 text-[13px] font-bold leading-tight text-white"><Move className="h-4 w-4 shrink-0 text-[#B04DFF]" /><span className="min-w-0 break-words">Movimento: {rotulo(camadaSel.nome)}</span></p>
                  <MovimentoDoElemento c={camadaSel} doc={docEd} mudar={(p) => mudarElemento(camadaSel.nome, p)} aoPadrao={() => movimentoPadrao(camadaSel.nome)} />
                </>
              ) : null}
              <div className={cn('space-y-1.5', camadaSel && 'border-t border-white/10 pt-2')}>
                <p className="flex items-center gap-1.5 text-[13px] font-bold leading-tight text-white" title={alvo ? `Troca de cena de ${alvo.nome} para o próximo` : undefined}><Clapperboard className="h-4 w-4 shrink-0 text-[#B04DFF]" />Troca de cena</p>
                <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Troca de cena deste produto" data-testid="palco-troca-produto">
                  <button type="button" role="radio" aria-checked={!movimento.transicoes?.[chaveCanonica(alvo?.nome ?? '')]} onClick={() => trocaDoProduto(null)} className={cn('min-h-8 max-w-full rounded-lg border px-2.5 py-1 text-xs font-semibold leading-tight', !movimento.transicoes?.[chaveCanonica(alvo?.nome ?? '')] ? 'border-[#25D366] bg-[#25D366]/15 text-[#7dffb0]' : 'border-white/10 text-slate-200')}>Padrão</button>
                  {TRANSICOES_DO_CARROSSEL.map((o) => {
                    const ativo = movimento.transicoes?.[chaveCanonica(alvo?.nome ?? '')] === o.id;
                    return <button key={o.id} type="button" role="radio" aria-checked={ativo} onClick={() => trocaDoProduto(o.id)} className={cn('min-h-8 max-w-full rounded-lg border px-2.5 py-1 text-xs font-semibold leading-tight', ativo ? 'border-[#FFD400] bg-[#FFD400]/15 text-[#FFD400]' : 'border-white/10 text-slate-200 hover:bg-white/5')} data-testid={`palco-troca-${o.id}`}>{o.nome}</button>;
                  })}
                </div>
                <button type="button" onClick={() => movimentoPadrao(null)} title="Voltar todos os elementos e trocas ao movimento padrão" className="flex min-h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-white/10 px-2 py-1 text-xs font-semibold leading-tight text-slate-200 hover:bg-white/5" data-testid="palco-movimento-padrao-todos"><RotateCcw className="h-3.5 w-3.5 shrink-0" />Tudo ao padrão</button>
              </div>
            </div>
          )}

          {/* F-298: sem cartão de dica — "Editar produto" abre quando um produto da fila é tocado */}
          {sel && <div>
            <Cartao titulo="Editar produto" icone={PenLine}
              acao={sel && <span className="flex gap-1"><button type="button" onClick={() => andar(-1)} aria-label="Produto anterior" className="rounded-lg p-1.5 text-white hover:bg-white/10"><ChevronLeft className="h-4 w-4" /></button><button type="button" onClick={() => andar(1)} aria-label="Próximo produto" className="rounded-lg p-1.5 text-white hover:bg-white/10"><ChevronRight className="h-4 w-4" /></button></span>}>
              {(
                <div className="space-y-2" data-testid="palco-edicao">
                  <label className="block text-xs text-slate-300">Nome do produto (com marca e medida)
                    <input value={sel.nome} onChange={(e) => s.mudar(sel.id, { nome: e.target.value })} className={campoCss} data-testid="palco-nome" />
                  </label>
                  <div className="flex flex-wrap items-end gap-2">
                    <label className={cn('flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border px-2 text-xs font-semibold', promo ? 'border-[#ff4d5e] bg-[#ff4d5e]/15 text-[#ff8a96]' : 'border-white/15 text-slate-300')}>
                      <input type="checkbox" className="h-4 w-4 accent-[#ff4d5e]" checked={promo} onChange={(e) => { setPromo(e.target.checked); if (!e.target.checked) s.mudar(sel.id, { precoDe: null }); }} data-testid="palco-promocao" />É promoção?
                    </label>
                    {promo && <label className="w-24 text-xs text-slate-300">De<input inputMode="decimal" value={precoParaTexto(sel.precoDe)} onChange={(e) => s.mudar(sel.id, { precoDe: lerValor(e.target.value) })} placeholder="49,90" className={campoCss} data-testid="palco-de" /></label>}
                    <label className="w-28 text-xs text-slate-300">{promo ? 'Por' : 'Preço'}<input inputMode="decimal" value={precoParaTexto(sel.preco)} onChange={(e) => s.mudar(sel.id, { preco: lerValor(e.target.value) })} placeholder="39,90" className={cn(campoCss, 'font-bold')} data-testid="palco-preco" /></label>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md bg-white/5">{sel.imagem ? <FotoDoProduto src={sel.imagem.url} /> : <span className="text-[8px] font-bold text-slate-500">sem foto</span>}</span>
                    <button type="button" onClick={() => setTrocando(sel)} className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/15 text-xs font-semibold text-white hover:bg-white/5" data-testid="palco-trocar-foto"><ImagePlus className="h-4 w-4" />Trocar ou enviar a foto</button>
                  </div>
                  {faltasDoProduto(sel).length > 0 && <p className="text-[11px] font-semibold text-red-500 motion-safe:animate-pulse">Falta: {faltasDoProduto(sel).join(', ')}</p>}
                  <p className="text-[10px] text-slate-500">A foto escolhida fica guardada: quando este produto entrar de novo, ela volta sozinha.</p>
                </div>
              )}
            </Cartao>
          </div>}

          {/* F-300: LOCUÇÃO — nome da loja, 5 vozes e o agente locutor (opcional) */}
          {comPreco.length > 0 && <PainelDeLocucao segmento={segmento} produtos={produtosDaLocucao} aoMudar={setLocucao} />}
          {/* P-34: trilha, efeitos sonoros e visuais, abertura e fechamento */}
          {comPreco.length > 0 && <Cartao titulo="Impacto: trilha e efeitos" icone={Zap}><div data-testid="palco-impacto">{painelDeImpacto}</div></Cartao>}

          <Cartao titulo={fundo ? 'Fundo, logo e botão' : 'Título do palco'} icone={Palette}>
            {/* F-308: trocar o FUNDO da arte (galeria, imagem própria, só cor) e o movimento dele */}
            {painelDoFundo && (
              <details className="rounded-xl border border-white/10 bg-black/20 p-2" open={!camadaSel} data-testid="palco-secao-fundo">
                <summary className="cursor-pointer text-xs font-bold text-white">Trocar o fundo e o movimento dele</summary>
                <div className="pt-2">{painelDoFundo}</div>
              </details>
            )}
            {/* F-288: cor do fundo do palco (gira o tom da arte) */}
            {fundo && docEd?.camadas.some((c) => c.nome === 'Fundo oficial') && (
              <Faixa t="Cor do fundo (tom)" valor={(docEd.camadas.find((c) => c.nome === 'Fundo oficial') as { matiz?: number }).matiz ?? 0} min={-180} max={180} sufixo="°" onChange={(v) => mudarElemento('Fundo oficial', { matiz: v } as Partial<Camada>)} />
            )}
            {fundo && (
              <div className="flex items-center gap-2">
                <img src={(logoDoPalco ?? fundo.logoPadrao).url} alt="" crossOrigin="anonymous" className="h-10 w-14 rounded-md bg-black/30 object-contain" />
                <span className="min-w-0 flex-1 truncate text-xs text-slate-300">Logo: {(logoDoPalco ?? fundo.logoPadrao).nome}</span>
                <button type="button" onClick={() => setTrocandoLogo(true)} className="h-9 shrink-0 rounded-lg border border-white/15 px-3 text-xs font-semibold text-white hover:bg-white/5" data-testid="palco-trocar-logo">Trocar logo</button>
              </div>
            )}
            {/* F-349: a logo da EMPRESA do cliente (fecha o vídeo) */}
            <div className="flex items-center gap-2">
              {logoDaLoja ? <img src={logoDaLoja.url} alt="" crossOrigin="anonymous" className="h-10 w-14 rounded-md bg-black/30 object-contain" /> : <span className="grid h-10 w-14 place-items-center rounded-md border border-dashed border-white/20 text-[9px] text-slate-500">sem logo</span>}
              <span className="min-w-0 flex-1 truncate text-xs text-slate-300">Sua empresa: {logoDaLoja?.nome ?? 'sem logo'}</span>
              <button type="button" onClick={() => setTrocandoLogoDaLoja(true)} className="h-9 shrink-0 rounded-lg border border-white/15 px-3 text-xs font-semibold text-white hover:bg-white/5" data-testid="palco-logo-da-loja">{logoDaLoja ? 'Trocar' : 'Escolher'}</button>
            </div>
            {/* F-353: o balão de preço se troca também depois de criado (estilos da referência do dono) */}
            <details className="rounded-xl border border-white/10 bg-black/20 p-2" data-testid="palco-secao-balao">
              <summary className="cursor-pointer text-xs font-bold text-white">Trocar o balão de preço</summary>
              <div className="pt-2"><EscolhaDoBalao atual={movimento.balao ?? null} aoEscolher={escolherBalao} /></div>
            </details>
            {/* F-310: qualquer imagem do aparelho vira um elemento do palco */}
            {docEd && (
              <>
                <button type="button" onClick={() => arquivoDeImagem.current?.click()} disabled={enviandoImagem} className="flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-white/15 text-xs font-semibold text-white hover:bg-white/5 disabled:opacity-60" data-testid="palco-adicionar-imagem">
                  {enviandoImagem ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}Adicionar imagem (logo, selo, foto…)
                </button>
                <input ref={arquivoDeImagem} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; void adicionarImagem(f); }} data-testid="palco-arquivo-imagem" />
              </>
            )}
            {/* F-288: a seção COMPLETA da logo criada por nós (textos, ícones, círculo, cores) */}
            {fundo && docEd && docEd.camadas.some((c) => c.nome === 'Logo – base') && (
              <details className="rounded-xl border border-white/10 bg-black/20 p-2" open={!ehDaLogo} data-testid="palco-secao-logo">
                <summary className="cursor-pointer text-xs font-bold text-white">Editar a logo (textos, ícones e cores)</summary>
                <div className="pt-2"><PainelDaLogo doc={docEd} mudar={mudarElemento} adicionar={adicionarCamada} tirar={tirarCamada} porLogoNoCirculo={() => setTrocandoCirculo(true)} selecionar={selecionarNaTela} /></div>
              </details>
            )}
            {fundo ? (
              botaoCamada && botaoCamada.tipo === 'texto' && docEd ? (
                <details className="rounded-xl border border-white/10 bg-black/20 p-2" open={camadaSel?.nome !== 'Botão'} data-testid="palco-secao-botao">
                  <summary className="cursor-pointer text-xs font-bold text-white">Editar o botão de baixo</summary>
                  <div className="pt-2"><EditarBotao c={botaoCamada} botoes={fundo.botoes} mudar={(p) => mudarElemento('Botão', p)} doc={docEd} /></div>
                </details>
              ) : null
            ) : (
              <label className="flex flex-col gap-1 text-xs text-slate-300">Título do palco
                <input value={titulo} onChange={(e) => setTitulo(e.target.value.slice(0, 28))} className={cn(campoCss, 'font-bold')} data-testid="palco-titulo" />
              </label>
            )}
          </Cartao>

          <PainelDeProdutos s={s} destaques={0} botao="Colocar no palco" emGrade={false} fixar={false} />

          <Cartao titulo="Movimento" icone={Move}>
            {estiloEscolhido ? (
              <p className="text-xs text-slate-300" data-testid="palco-mov-travado">No modelo {estiloEscolhido.nome} as trocas de cena são fixas: troque fundo, logos, produtos, balões e textos à vontade.</p>
            ) : (
            <label className="block text-xs text-slate-300">Troca de um produto para o outro
              <select value={movimento.transicao ?? transicaoDoProduto(movimento, '')} onChange={(e) => mover('transicao', e.target.value)} className={campoCss} data-testid="palco-mov-transicao">
                {TRANSICOES_DO_CARROSSEL.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
              </select>
            </label>
            )}
            <p className="text-[10px] text-slate-500">O movimento de cada elemento fica em Animar: toque no elemento na tela.</p>
            <p className="text-[10px] text-slate-500">Vale na tela e no vídeo. Cada produto fica {SEGUNDOS_POR_PRODUTO} s.</p>
          </Cartao>
        </aside>
      </div>
      {/* F-292/F-297: a LINHA DO TEMPO de edição de vídeo, de largura inteira embaixo da arte e da lateral: um clipe por produto,
          "+" em cada troca, música, textos, filtros, cortes e exportar MP4 — sem rolar a tela, vendo a arte em cima */}
      {projetoNoEditor && (
        <section className="shrink-0 rounded-2xl border border-[#25D366]/30 bg-[#0b1f14]/30 p-1.5" data-testid="palco-editor-video" aria-label={`Vídeo do palco (${comPreco.length} produtos · ${comPreco.length * SEGUNDOS_POR_PRODUTO} s)`}>
          <EditorDeVideo embutido projetoInicial={projetoNoEditor} nomeInicial={`${info.tituloPalco} – ${fundo ? textoBotao : titulo}`} aoTransicao={transicaoPeloEditor}
            mesa={{ previa: slotPrevia, ferramentas: slotFerramentas, visivel: true, aoUsar: () => setVista('video'), aoTocarNaTela: tocouNoVideo, clipeEmFoco: sel?.nome ?? nomeDaCena, exportarAgora: pedidoDeVideo, tocarAgora: pedidoDeTocar, modeloDoVideo }} />
        </section>
      )}
      </div>
      {/* F-312 (pedido do dono): a PRÉ-VISUALIZAÇÃO do vídeo em tamanho real, embaixo da linha do tempo, com o botão de
          tocar/pausar no meio. Mostra na hora tudo o que foi editado em cima (arte, fundo, produtos, textos, música e
          locução), mesmo antes de salvar — para decidir se salva assim. */}
      {projetoNoEditor && (
        <section className="space-y-2 rounded-2xl border border-white/10 bg-black/30 p-2 sm:p-3" data-testid="palco-previa-grande" aria-label="Pré-visualização do vídeo">
          <div className="flex flex-wrap items-center gap-2">
            <Clapperboard className="h-4 w-4 text-[#7dffb0]" />
            <h2 className="text-sm font-bold text-white">Pré-visualização do vídeo</h2>
            <p className="min-w-0 flex-1 text-[11px] text-slate-400">Mostra as edições na hora, mesmo antes de salvar.</p>
          </div>
          <div className="mx-auto" style={{ width: formato === '9:16' ? 'min(100%, calc(88dvh * 0.5625))' : 'min(100%, calc(88dvh * 1.7778))' }}>
            <div ref={setSlotPrevia} className="relative" data-testid="palco-previa-video" />
          </div>
        </section>
      )}
      <GaleriaDeProdutos aberto={galeriaAberta} aoFechar={() => setGaleriaAberta(false)} aoAdicionar={s.adicionarPronto} segmentoInicial={segmento === 'mercado' ? 'mercearia' : segmento} />
      {trocandoCirculo && <EscolherLogo titulo="Sua logo no círculo" aoEscolher={(l) => porLogoNoCirculo(l.url)} aoRestaurar={() => porLogoNoCirculo(null)} aoFechar={() => setTrocandoCirculo(false)} />}
      {trocandoLogo && <EscolherLogo titulo="Logo da promoção" aoEscolher={escolherLogo} aoRestaurar={() => escolherLogo(null)} aoFechar={() => setTrocandoLogo(false)} />}
      {trocandoLogoDaLoja && <EscolherLogo titulo="A logo da sua empresa" aoEscolher={escolherLogoDaLoja} aoFechar={() => setTrocandoLogoDaLoja(false)} />}
      {trocando && <TrocarFoto produto={trocando} aoFechar={() => setTrocando(null)} aoEscolher={(img, termo) => { const nome = termo.trim() || trocando.nome; const p = { ...trocando, nome }; setTrocando(null); if (nome !== trocando.nome) s.mudar(p.id, { nome }); void s.trocarFoto(p, img); }} />}
    </div>
  );
}
