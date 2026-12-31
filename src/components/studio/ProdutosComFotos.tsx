/**
 * F-233/F-234 — "SEUS PRODUTOS": o painel de produtos usado na pasta de Encartes e no Palco de Ofertas.
 * Digitar produto e preço (um por linha), bipar o código de barras (pistola ou câmera), editar nome, "de" e "por" —
 * as FOTOS REAIS chegam sozinhas (catálogo da empresa → código de barras → bases abertas, com marca e medida certas).
 * A lista fica guardada na aba do navegador e vale para os encartes, o palco e o editor do encarte.
 * F-242: o painel começa FECHADO (só o cartão com as fotos); NOME + MARCA + MEDIDA + PREÇO são obrigatórios, com
 * exemplos; cada produto pergunta "é promoção?" (abre o "de"); "Trocar foto" grava a escolha no catálogo — da próxima
 * vez que o produto entrar, a mesma foto volta sozinha.
 * F-244: o cliente escolhe quantos produtos mostrar (padrão 16, até 20), sempre à vista, mesmo com a lista fechada.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, ChevronDown, ImagePlus, Loader2, ShoppingBasket, Trash2, Wand2 } from 'lucide-react';
import { toast } from 'sonner';
import { LeitorDeCodigo } from '@/components/tabloide/LeitorDeCodigo';
import { TrocarFoto } from '@/components/tabloide/TrocarFoto';
import { AvisoDeProdutos } from '@/components/tabloide/AvisoDeProdutos';
import { NovoProduto } from '@/components/tabloide/NovoProduto';
import { GaleriaDeProdutos } from './GaleriaDeProdutos';
import { faltasDoProduto, revisarProdutos } from '@/lib/tabloide/produtoCompleto';
import { completarImagens, guardarFotoDoProduto, prepararFotoDoProduto, pedirFotos } from '@/lib/tabloide/imagens';
import { chaveDoProduto, lerLinha, lerLista, lerValor, mesclarListas, paraLinha, precoParaTexto, type ImagemProduto, type ProdutoTabloide } from '@/lib/tabloide/parseProdutos';
import { CampoDePreco } from '@/components/studio/CampoDePreco';
import { CESTA_PADRAO } from '@/lib/tabloide/encartes';
import { QUANTIDADES, gravarQuantidade, lerQuantidade, quantidadeCompleta } from '@/lib/studio/gradeInteligente';
import { cn } from '@/lib/utils';
import { FotoDoProduto } from '@/components/studio/FotoDoProduto';

/** os produtos colocados na pasta seguem para o editor do encarte e para o palco (mesma aba do navegador) */
export const CHAVE_PRODUTOS_DO_ENCARTE = 'studio-encarte-produtos';

export { faltasDoProduto };

export interface ProdutosComFotos {
  texto: string; setTexto: (t: string) => void;
  produtos: ProdutoTabloide[];
  buscando: string[];
  /** F-242: linhas digitadas que ainda não podem entrar (o que falta em cada uma) */
  erros: Array<{ linha: string; faltas: string[] }>;
  duvidas: Record<string, number>;
  aplicar: () => void;
  mudar: (id: string, x: Partial<ProdutoTabloide>) => void;
  remover: (id: string) => void;
  porCodigo: (codigo: string) => boolean;
  gravar: (lista: ProdutoTabloide[]) => void;
  /** F-242: troca a foto e grava no catálogo (volta sozinha da próxima vez) */
  trocarFoto: (p: ProdutoTabloide, imagem: ImagemProduto) => Promise<void>;
  /** F-354: mais uma foto do produto (verso ou variação), sem fundo; e tirar uma delas */
  porFotoExtra: (p: ProdutoTabloide, imagem: ImagemProduto) => Promise<void>;
  tirarFotoExtra: (p: ProdutoTabloide, i: number) => void;
  /** F-244: quantos produtos mostrar nos encartes e no palco */
  quantos: number; escolherQuantos: (n: number) => void;
  /** F-292: produto escolhido na galeria por segmento: entra na hora, com a foto certa (e quantos aumenta para ele aparecer) */
  adicionarPronto: (p: { nome: string; preco: number; precoDe: number | null; imagem: ImagemProduto }) => void;
  /** F-530: o formulário: no vídeo o produto entra na hora; nos encartes a linha vai para a caixa */
  adicionarLinha: (linha: string) => void;
  /** F-530: limite de produtos (só no vídeo) */
  maximo?: number;
  /** F-530: a lista ainda é a de exemplo (o usuário não colocou nada) */
  amostra: boolean;
  /** F-530: o produto que acabou de entrar (a prévia vai até ele) */
  entrou: { id: string | null; vez: number };
}

/** F-259: a lista da farmácia fica guardada à parte (não mistura com a do mercado) */
export const CHAVE_PRODUTOS_DA_FARMACIA = 'studio-encarte-produtos-farmacia';

/** F-530: a lista do VÍDEO tem limite próprio e fica guardada à parte da dos encartes */
export const MAXIMO_NO_VIDEO = 10;
export const chaveDoVideo = (chave: string) => `${chave}-video`;
export interface ListaDoVideo { maximo: number; /** lista dos encartes, usada se ainda não há a do vídeo */ reserva: string; /** passo a passo: a cesta de exemplo não entra na lista */ semAmostra: boolean }

const linhasDe = (t: string) => t.split('\n').map((l) => l.trim()).filter(Boolean);

/** a lista guardada ainda é a cesta de exemplo? (a correção automática pode ter mudado alguns nomes) */
export function ehAmostra(texto: string, inicial: string): boolean {
  if (!texto.trim()) return true;
  const a = lerLista(texto), b = lerLista(inicial);
  if (a.length !== b.length || a.some((p, i) => p.preco !== b[i].preco || p.precoDe !== b[i].precoDe)) return false;
  return a.filter((p, i) => chaveDoProduto(p.nome) === chaveDoProduto(b[i].nome)).length * 2 >= a.length;
}

/** o texto da lista sem perder as linhas digitadas que ainda não entraram */
export function textoComPendentes(texto: string, gravado: string, lista: ProdutoTabloide[]): string {
  const velhas = new Set(linhasDe(gravado));
  const linhas = lista.map((p) => ({ chave: chaveDoProduto(p.nome), linha: paraLinha(p) }));
  for (const linha of linhasDe(texto).filter((l) => !velhas.has(l))) {
    const lido = lerLinha(linha);
    const chave = lido ? chaveDoProduto(lido.nome) : '';
    const i = chave ? linhas.findIndex((x) => x.chave === chave) : -1;
    if (i >= 0) linhas[i] = { chave, linha }; else linhas.push({ chave, linha });
  }
  return linhas.map((x) => x.linha).join('\n');
}

export function useProdutosComFotos(inicial = CESTA_PADRAO, chave = CHAVE_PRODUTOS_DO_ENCARTE, video?: ListaDoVideo): ProdutosComFotos {
  const maximo = video?.maximo;
  const semAmostra = !!video?.semAmostra;
  const [comeco] = useState(() => {
    let guardado = '';
    try { guardado = sessionStorage.getItem(chave) || (video && sessionStorage.getItem(video.reserva)) || ''; } catch { /* sem armazenamento */ }
    if (!video) { const t = guardado || inicial; return { amostra: false, texto: t, produtos: lerLista(t) }; }
    const amostra = ehAmostra(guardado, inicial);
    const produtos = lerLista(amostra ? (semAmostra ? '' : inicial) : guardado).slice(0, video.maximo);
    return { amostra, texto: produtos.map(paraLinha).join('\n'), produtos };
  });
  const [texto, setTextoNaTela] = useState(comeco.texto);
  const textoRef = useRef(comeco.texto);
  const ultimoGravado = useRef(comeco.texto);
  const setTexto = useCallback((t: string) => { textoRef.current = t; setTextoNaTela(t); }, []);
  const [produtos, setProdutos] = useState<ProdutoTabloide[]>(comeco.produtos);
  const [amostra, setAmostra] = useState(comeco.amostra);
  const amostraRef = useRef(comeco.amostra);
  const agoraEDoCliente = () => { amostraRef.current = false; setAmostra(false); };
  const [entrou, setEntrou] = useState<ProdutosComFotos['entrou']>({ id: null, vez: 0 });
  const mostrar = (id: string | null) => setEntrou((e) => ({ id, vez: e.vez + 1 }));
  const [buscando, setBuscando] = useState<string[]>([]);
  const [erros, setErros] = useState<ProdutosComFotos['erros']>([]);
  const [duvidas, setDuvidas] = useState<Record<string, number>>({});
  const [quantos, setQuantos] = useState(lerQuantidade);
  const escolherQuantos = useCallback((n: number) => { setQuantos(n); gravarQuantidade(n); }, []);
  const tentados = useRef(new Set<string>());

  // a lista vira o texto (e o texto fica guardado para o editor do encarte e para o palco); F-530: o que foi digitado e
  // ainda não entrou continua na caixa
  const gravar = useCallback((lista: ProdutoTabloide[]) => {
    const t = lista.map(paraLinha).join('\n');
    const naCaixa = textoComPendentes(textoRef.current, ultimoGravado.current, lista);
    ultimoGravado.current = t;
    setTexto(naCaixa);
    if (amostraRef.current) return;
    try { sessionStorage.setItem(chave, t); } catch { /* sem armazenamento: segue sem lembrar */ }
  }, [chave, setTexto]);

  /** fotos reais para quem ainda não tem (uma vez por produto) */
  const procurarFotos = useCallback(async (lista: ProdutoTabloide[]) => {
    const novos = lista.filter((p) => !p.imagem && !tentados.current.has(p.id));
    if (!novos.length) return;
    novos.forEach((p) => tentados.current.add(p.id));
    try {
      // F-284: o que ficou sem foto vira pedido para os agentes procurarem na hora

      void pedirFotos(await completarImagens(
        novos,
        (id, imagem) => { if (imagem) setProdutos((a) => a.map((p) => (p.id === id ? { ...p, imagem } : p))); },
        setBuscando,
        (id, nomeCerto) => setProdutos((a) => { const n = a.map((p) => (p.id === id ? { ...p, nome: nomeCerto } : p)); gravar(n); return n; }),
        (nome, parecidos) => setDuvidas((d) => ({ ...d, [nome]: parecidos })),
      ));
    } finally { setBuscando([]); }
  }, [gravar]);
  useEffect(() => { void procurarFotos(produtos); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // F-530: a cesta de exemplo só aparece fora do passo a passo, e só enquanto o cliente não colocou nada
  const antesSemAmostra = useRef(semAmostra);
  useEffect(() => {
    if (!video || antesSemAmostra.current === semAmostra) return;
    antesSemAmostra.current = semAmostra;
    if (!amostraRef.current) return;
    const l = semAmostra ? [] : lerLista(inicial).slice(0, video.maximo);
    setProdutos(l); gravar(l);
    void procurarFotos(l);
  }, [semAmostra]); // eslint-disable-line react-hooks/exhaustive-deps

  const aplicarTexto = (todo: string) => {
    let t = todo;
    if (video && amostraRef.current) {
      const daAmostra = new Set(linhasDe(ultimoGravado.current));
      const doCliente = linhasDe(todo).filter((l) => !daAmostra.has(l));
      if (doCliente.length) t = doCliente.join('\n');
    }
    const linhas = linhasDe(t);
    const lidos = lerLista(t);
    if (!lidos.length) { toast.error('Digite pelo menos um produto, um por linha. Exemplo: Arroz Camil 5kg 24,90'); return; }
    // F-279 (regra do dono): a lista SEMPRE entra no encarte, sem bloqueio; o que faltar aparece depois no aviso vermelho
    const ruins = linhas.map((linha) => { const p = lerLinha(linha); return { linha, faltas: p ? faltasDoProduto(p) : ['nome e preço'] }; }).filter((e) => e.faltas.length);
    setErros(ruins);
    const base = amostraRef.current ? [] : produtos;
    const todos = mesclarListas(base, lidos);
    const n = maximo ? todos.slice(0, maximo) : todos;
    const fora = todos.slice(n.length);
    agoraEDoCliente();
    const limpo = n.map(paraLinha).join('\n');
    ultimoGravado.current = limpo;
    textoRef.current = [limpo, ...fora.map(paraLinha)].join('\n');
    setProdutos(n); gravar(n);
    void procurarFotos(n);
    if (video) {
      const semPreco = n.filter((p) => p.preco == null);
      if (fora.length) toast.error(`O vídeo leva até ${maximo} produtos. Ficou de fora: ${fora.map((p) => p.nome).join(', ')}`);
      if (semPreco.length) toast.error(`Falta o preço de ${semPreco.map((p) => p.nome).join(', ')}`);
      const noVideo = n.length - semPreco.length;
      if (noVideo) toast.success(`${noVideo} produto${noVideo > 1 ? 's' : ''} no vídeo`);
      const antigos = new Set(base.map((p) => p.id));
      const comPreco = n.filter((p) => p.preco != null);
      mostrar((comPreco.find((p) => !antigos.has(p.id)) ?? comPreco[0])?.id ?? null);
    }
    // F-309 (pedido do dono): lista com produtos em promoção ("de … por …") e produtos com preço normal é CERTA e entra como
    // está — sem aviso pedindo para marcar promoção (ele aparecia sempre que havia um produto sem preço DE e cobria o Avançar)
  };
  const aplicar = () => aplicarTexto(textoRef.current);
  const adicionarLinha = (linha: string) => {
    const t = textoRef.current.trim() ? `${textoRef.current.trim()}\n${linha}` : linha;
    if (video) aplicarTexto(t); else setTexto(t);
  };
  const cheio = () => {
    if (!maximo || amostraRef.current || produtos.length < maximo) return false;
    toast.error(`O vídeo leva até ${maximo} produtos. Tire um para colocar outro.`);
    return true;
  };
  const mudar = (id: string, x: Partial<ProdutoTabloide>) => { agoraEDoCliente(); setProdutos((a) => { const n = a.map((p) => (p.id === id ? { ...p, ...x } : p)); gravar(n); return n; }); };
  const remover = (id: string) => { agoraEDoCliente(); setProdutos((a) => { const n = a.filter((p) => p.id !== id); gravar(n); return n; }); };
  const porCodigo = (codigo: string) => {
    if (!amostraRef.current && produtos.some((p) => p.codigo === codigo)) { toast.info('Este produto já está na lista.'); return false; }
    if (cheio()) return false;
    const p = lerLinha(codigo);
    if (!p) return false;
    const daAmostra = amostraRef.current;
    agoraEDoCliente();
    setProdutos((a) => { const n = [...(daAmostra ? [] : a), p]; gravar(n); return n; });
    void procurarFotos([p]);
    if (video) toast.success('Produto na lista. Coloque o preço.');
    return true; // F-311: entrou → bipe de leitura certa
  };
  const trocarFoto = async (produto: ProdutoTabloide, imagem: ImagemProduto) => {
    // F-280: o cliente escolheu a foto: o produto sai do aviso "confira a foto"
    setDuvidas((d) => { const { [produto.nome]: _, ...resto } = d; return resto; });
    setProdutos((a) => a.map((p) => (p.id === produto.id ? { ...p, imagem } : p)));
    try {
      // F-252: identifica se tem fundo e tira; grava no catálogo pelo nome (e pelo código de barras): vira a foto do produto
      const aviso = toast.loading('Tirando o fundo do produto…');
      const pronta = await prepararFotoDoProduto(imagem, produto.nome);
      toast.dismiss(aviso);
      if (pronta !== imagem) setProdutos((a) => a.map((p) => (p.id === produto.id ? { ...p, imagem: pronta } : p)));
      if (await guardarFotoDoProduto(produto.nome, pronta, produto.codigo)) toast.success(`Foto guardada como a foto de "${produto.nome}".`);
      else toast.error(`Foto não aprovada${pronta.recusa ? `: ${pronta.recusa}` : ''}. Ela ficou só nesta arte; envie uma foto do produto inteiro.`);
    } catch { toast.error('A foto entrou, mas não foi possível guardá-la para a próxima vez.'); }
  };
  // F-354: as fotos a mais do produto (verso/variações), também sem fundo; no máximo 2 (o vídeo mostra até 3 lado a lado)
  const porFotoExtra = async (produto: ProdutoTabloide, imagem: ImagemProduto) => {
    const aviso = toast.loading('Tirando o fundo da foto…');
    let pronta = imagem;
    try { pronta = await prepararFotoDoProduto(imagem, produto.nome); } catch { /* entra como veio */ } finally { toast.dismiss(aviso); }
    setProdutos((a) => { const n = a.map((p) => (p.id === produto.id ? { ...p, imagensExtras: [...(p.imagensExtras ?? []), pronta].slice(-2) } : p)); gravar(n); return n; });
  };
  const tirarFotoExtra = (produto: ProdutoTabloide, i: number) => setProdutos((a) => { const n = a.map((p) => (p.id === produto.id ? { ...p, imagensExtras: (p.imagensExtras ?? []).filter((_, k) => k !== i) } : p)); gravar(n); return n; });
  const adicionarPronto: ProdutosComFotos['adicionarPronto'] = (x) => {
    const linha = `${x.nome} ${x.precoDe != null ? `de ${precoParaTexto(x.precoDe)} por ` : ''}${precoParaTexto(x.preco)}`;
    const lido = lerLinha(linha);
    if (!lido || cheio()) return;
    const daAmostra = amostraRef.current;
    agoraEDoCliente();
    const novo: ProdutoTabloide = { ...lido, nome: x.nome, preco: x.preco, precoDe: x.precoDe, imagem: x.imagem };
    setProdutos((a) => {
      const n = [...(daAmostra ? [] : a), novo];
      gravar(n);
      if (!video && n.length > quantos) escolherQuantos(QUANTIDADES.find((q) => q >= n.length) ?? QUANTIDADES[QUANTIDADES.length - 1]);
      return n;
    });
    if (video) mostrar(novo.id);
    // foto que pede "sem fundo" e chegou com fundo: o navegador recorta (F-289)
    void prepararFotoDoProduto(x.imagem, x.nome).then((pr) => { if (pr.url !== x.imagem.url) setProdutos((a) => a.map((q) => (q.id === novo.id ? { ...q, imagem: pr } : q))); }).catch(() => undefined);
  };
  return { texto, setTexto, produtos, buscando, erros, duvidas, aplicar, mudar, remover, porCodigo, gravar, trocarFoto, porFotoExtra, tirarFotoExtra, quantos, escolherQuantos, adicionarPronto, adicionarLinha, maximo, amostra, entrou };
}

const EXEMPLOS = ['Arroz Camil Tipo 1 5kg 24,90', 'Feijão Carioca Kicaldo 1kg de 8,99 por 6,49', 'Coca-Cola Original 2L 9,99', 'Picanha kg de 89,90 por 69,90'];

/** Um produto da lista: foto (toque para trocar), nome, "é promoção?" (abre o "de") e o preço. */
function LinhaDoProduto({ p, s, destaque, aoTrocarFoto, aoMaisFoto, atencao, aoTocar }: { p: ProdutoTabloide; s: ProdutosComFotos; destaque: boolean; aoTrocarFoto: () => void; /** F-354: pôr mais uma foto (verso ou variação) */ aoMaisFoto?: () => void; /** F-280: precisa de atenção (falta informação ou não achamos a foto) */ atencao?: string | null; /** F-285: o cliente tocou no produto para corrigir */ aoTocar?: () => void }) {
  const [promo, setPromo] = useState(p.precoDe != null);
  const faltas = faltasDoProduto(p);
  return (
    <li className={cn('flex items-center gap-2 rounded-lg border bg-black/20 p-1.5', atencao ? 'border-2 border-red-500 shadow-[0_0_14px_rgba(239,68,68,.9)] motion-safe:animate-pulse' : 'border-white/10')} data-testid="produto-linha" data-atencao={atencao ? 'sim' : undefined} onPointerDown={atencao ? aoTocar : undefined} onFocusCapture={atencao ? aoTocar : undefined}>
      <button type="button" onClick={aoTrocarFoto} title="Trocar a foto" aria-label={`Trocar a foto de ${p.nome}`} className="group relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md bg-white/5">
        {p.imagem ? <FotoDoProduto src={p.imagem.url} />
          : <span className="px-0.5 text-center text-[8px] font-bold leading-tight text-slate-500">{s.buscando.includes(p.nome) ? 'buscando…' : 'pôr foto'}</span>}
        <span className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100"><ImagePlus className="h-4 w-4 text-white" /></span>
      </button>
      {/* F-354: as fotos a mais (verso/variações): aparecem juntas no vídeo; tocar tira */}
      {(p.imagensExtras ?? []).map((im, i) => (
        <button key={i} type="button" onClick={() => s.tirarFotoExtra(p, i)} title="Tirar esta foto" aria-label={`Tirar a foto ${i + 2} de ${p.nome}`} className="relative h-12 w-9 shrink-0 overflow-hidden rounded-md bg-white/5" data-testid="produto-foto-extra">
          <FotoDoProduto src={im.url} />
          <span className="absolute right-0 top-0 rounded-bl bg-black/70 px-0.5 text-[9px] font-bold leading-none text-white">×</span>
        </button>
      ))}
      {aoMaisFoto && p.imagem && (p.imagensExtras?.length ?? 0) < 2 && (
        <button type="button" onClick={aoMaisFoto} title="Mais uma foto do produto (verso ou variação)" aria-label={`Pôr mais uma foto de ${p.nome} (verso ou variação)`} className="flex h-12 w-9 shrink-0 flex-col items-center justify-center rounded-md border border-dashed border-white/25 text-[8px] font-bold leading-tight text-slate-300 hover:bg-white/5" data-testid="produto-mais-foto">
          <ImagePlus className="h-3.5 w-3.5" />+foto
        </button>
      )}
      <div className="min-w-0 flex-1 space-y-1">
        <input aria-label="Nome do produto" value={p.nome} onChange={(e) => s.mudar(p.id, { nome: e.target.value })}
          className="h-8 w-full rounded border border-white/10 bg-black/30 px-1.5 text-xs text-white focus:border-[#B04DFF] focus:outline-none" />
        <div className="flex flex-wrap items-center gap-1 text-[10px] text-slate-400">
          {destaque && <span className="rounded bg-[#FFD400] px-1 font-bold text-[#22004A]">destaque</span>}
          <label className={cn('flex h-6 cursor-pointer items-center gap-1 rounded-full border px-1.5 font-semibold', promo ? 'border-[#ff4d5e] bg-[#ff4d5e]/15 text-[#ff8a96]' : 'border-white/15 text-slate-300')} title="É promoção? (de … por …)">
            <input type="checkbox" className="h-3 w-3 accent-[#ff4d5e]" checked={promo} onChange={(e) => { setPromo(e.target.checked); if (!e.target.checked) s.mudar(p.id, { precoDe: null }); }} data-testid="produto-promocao" />Promoção
          </label>
          {promo && <>de<CampoDePreco aria-label="Preço antigo (de)" valor={p.precoDe} aoMudar={(v) => s.mudar(p.id, { precoDe: v })} placeholder="49,90" autoFocus={p.precoDe == null}
            className="h-6 w-14 rounded border border-white/10 bg-black/30 px-1 text-right text-xs text-white" /></>}
          {promo ? 'por' : 'preço'}<CampoDePreco aria-label="Preço (por)" valor={p.preco} aoMudar={(v) => s.mudar(p.id, { preco: v })} placeholder="0,00"
            className={cn('h-6 w-16 rounded border bg-black/30 px-1 text-right text-xs font-bold text-white', s.maximo && p.preco == null ? 'border-2 border-red-500' : 'border-white/10')} />
          {s.maximo && p.preco == null && <span className="font-bold text-red-400" data-testid="produto-sem-preco">Falta o preço</span>}
        </div>
        {atencao && <p className="flex items-center gap-1 text-[10px] font-semibold text-red-500"><AlertTriangle className="h-3 w-3 shrink-0" />{faltas.length ? `Falta: ${faltas.join(', ')}` : atencao}</p>}
      </div>
      <button type="button" onClick={() => s.remover(p.id)} aria-label={`Tirar ${p.nome}`} className="rounded p-1.5 text-rose-300 hover:bg-rose-500/15"><Trash2 className="h-4 w-4" /></button>
    </li>
  );
}

export function PainelDeProdutos({ s, destaques = 3, botao = 'Colocar nos encartes', aberto: abertoInicial = false, emGrade = true, fixar = true }: { s: ProdutosComFotos; /** F-290: dentro de uma lateral que já rola sozinha (palco), não se prende: senão a rolagem trava nele */ fixar?: boolean; destaques?: number; botao?: string; /** F-242: começa fechado (só o cartão) */ aberto?: boolean; /** F-244: encarte = grade completa; palco = um produto por vez */ emGrade?: boolean }) {
  const [aberto, setAberto] = useState(abertoInicial);
  const [galeria, setGaleria] = useState(false);
  const [trocando, setTrocando] = useState<ProdutoTabloide | null>(null);
  // F-354: o produto que vai ganhar mais uma foto (verso ou variação)
  const [maisFotoDe, setMaisFotoDe] = useState<ProdutoTabloide | null>(null);
  const lista = useRef<HTMLUListElement>(null);
  // F-285: produtos que o cliente já tocou para corrigir: param de piscar e saem do aviso
  const [vistos, setVistos] = useState<Set<string>>(() => new Set());
  const marcarVisto = (p: ProdutoTabloide) => setVistos((v) => (v.has(p.nome.trim()) ? v : new Set(v).add(p.nome.trim())));
  const comFoto = s.produtos.filter((p) => p.imagem).length;
  const incompletos = s.produtos.filter((p) => faltasDoProduto(p).length).length;
  // F-256: confere enquanto o cliente digita, com a lista aberta ou fechada
  const revisao = revisarProdutos(s.texto, s.produtos, s.produtos.filter((p) => !p.imagem && !s.buscando.includes(p.nome)).map((p) => p.nome), s.duvidas);
  // F-280: o motivo de cada produto que precisa de atenção (o mesmo do aviso vermelho)
  const avisos = revisao.itens.filter((i) => !vistos.has(i.nome));
  const motivoDe = (p: ProdutoTabloide) => (vistos.has(p.nome.trim()) ? null : revisao.itens.find((i) => i.nome === p.nome.trim())?.motivo ?? null);
  const irParaCorrigir = () => { setAberto(true); setTimeout(() => (lista.current?.querySelector('[data-atencao="sim"]') ?? lista.current)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80); };
  const naGrade = quantidadeCompleta(s.quantos, s.produtos.length);
  const faltam = s.quantos - s.produtos.length;
  return (
    <section className={cn('rounded-2xl border border-[#8A2EFF]/40 bg-[#14062f] p-3', aberto && 'space-y-3', aberto && fixar && 'lg:sticky lg:top-[84px] lg:max-h-[calc(100dvh-100px)] lg:overflow-y-auto')} data-testid="encartes-produtos">
      {/* o CARTÃO: contagem e as fotos; tocar abre a lista */}
      <button type="button" onClick={() => setAberto((a) => !a)} aria-expanded={aberto} className="flex w-full items-center gap-2 text-left" data-testid="produtos-cartao">
        <ShoppingBasket className="h-5 w-5 shrink-0 text-[#FFD400]" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-bold text-white">Seus produtos</span>
          <span className="block truncate text-[11px] text-slate-400">{s.maximo ? `${s.produtos.length} de ${s.maximo}` : s.produtos.length} produtos · {comFoto} com foto{incompletos ? ` · ${incompletos} incompleto${incompletos > 1 ? 's' : ''}` : ''}</span>
        </span>
        <span className="hidden shrink-0 -space-x-2 sm:flex" aria-hidden>
          {s.produtos.filter((p) => p.imagem).slice(0, 3).map((p) => <span key={p.id} className="h-8 w-8 overflow-hidden rounded-full border-2 border-[#14062f] bg-[#14062f]"><FotoDoProduto src={p.imagem!.url} /></span>)}
        </span>
        <span className="flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1 text-xs font-semibold text-white">{aberto ? 'Fechar' : 'Editar'}<ChevronDown className={cn('h-4 w-4 transition', aberto && 'rotate-180')} /></span>
      </button>

      <AvisoDeProdutos itens={avisos} total={revisao.total} className="mt-2" aoTocar={irParaCorrigir} />

      {/* F-244: sempre à vista, mesmo com a lista fechada */}
      {!s.maximo && (<div className="mt-2 flex flex-wrap items-center gap-1" role="radiogroup" aria-label="Quantos produtos mostrar" data-testid="produtos-quantidade">
        <span className="mr-1 text-xs font-semibold text-slate-300">Mostrar</span>
        {QUANTIDADES.map((q) => (
          <button key={q} type="button" role="radio" aria-checked={s.quantos === q} onClick={() => s.escolherQuantos(q)} title={q === 16 ? 'Padrão: 16 produtos' : `${q} produtos`}
            className={cn('h-8 min-w-8 rounded-lg px-1.5 text-xs font-bold', s.quantos === q ? 'bg-[#FFD400] text-[#22004A]' : 'bg-white/10 text-white hover:bg-white/20')}>{q}</button>
        ))}
      </div>)}
      {!s.maximo && faltam > 0 && (
        <p className="mt-1.5 text-[11px] font-semibold text-amber-300" data-testid="produtos-aviso-quantidade">
          {emGrade ? `A lista tem ${s.produtos.length} produtos: a grade mostra ${naGrade} para ficar completa. Coloque mais ${faltam} para chegar a ${s.quantos}.` : `A lista tem ${s.produtos.length} produtos. Coloque mais ${faltam} para chegar a ${s.quantos}.`}
        </p>
      )}

      {aberto && (
        <>
          {/* F-292: a galeria de produtos por segmento também no cartão de adicionar */}
          <button type="button" onClick={() => setGaleria(true)} className="flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-[#FFD400]/50 bg-[#FFD400]/10 text-xs font-bold text-[#FFD400] hover:bg-[#FFD400]/20" data-testid="produtos-abrir-galeria"><ImagePlus className="h-4 w-4" />Escolher na galeria de produtos (por segmento)</button>
          <NovoProduto escuro aoAdicionar={s.adicionarLinha} />
          <div>
            <label htmlFor="encartes-texto" className="text-xs font-semibold text-white">Produtos adicionados</label>
            <p className="text-[11px] leading-snug text-slate-400">Pode editar aqui o sabor, o peso ou o preço. Um produto por linha.{destaques ? ` Os ${destaques} primeiros vão em destaque.` : ''}</p>
          </div>
          <textarea id="encartes-texto" aria-label="Produtos, um por linha" value={s.texto} onChange={(e) => s.setTexto(e.target.value)} rows={6} data-testid="encartes-texto"
            className="w-full rounded-lg border border-white/10 bg-black/30 p-2 font-mono text-xs text-white placeholder:text-slate-500 focus:border-[#B04DFF] focus:outline-none"
            placeholder={EXEMPLOS.join('\n')} />
          <button type="button" onClick={s.aplicar} className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#25D366] py-2 text-sm font-bold text-[#0b2a17] hover:brightness-105" data-testid="encartes-aplicar">
            <Wand2 className="h-4 w-4" />{botao}
          </button>
          <div className="rounded-lg bg-white text-slate-900"><LeitorDeCodigo aoLer={s.porCodigo} /></div>
          {s.buscando.length > 0 && <p className="flex items-center gap-2 text-xs text-[#FFD400]"><Loader2 className="h-3.5 w-3.5 animate-spin" />Buscando a foto real de {s.buscando.length === 1 ? s.buscando[0] : `${s.buscando.length} produtos`}…</p>}
          <ul ref={lista} className="space-y-1.5" data-testid="encartes-lista">
            {s.produtos.map((p, i) => <LinhaDoProduto key={p.id} p={p} s={s} destaque={i < destaques} aoTrocarFoto={() => { marcarVisto(p); setTrocando(p); }} aoMaisFoto={() => setMaisFotoDe(p)} atencao={motivoDe(p)} aoTocar={() => marcarVisto(p)} />)}
          </ul>
        </>
      )}
      {trocando && <TrocarFoto produto={trocando} aoFechar={() => setTrocando(null)} aoEscolher={(img) => { const p = trocando; setTrocando(null); void s.trocarFoto(p, img); }} />}
      {maisFotoDe && <TrocarFoto produto={maisFotoDe} aoFechar={() => setMaisFotoDe(null)} aoEscolher={(img) => { const p = maisFotoDe; setMaisFotoDe(null); void s.porFotoExtra(p, img); }} />}
      <GaleriaDeProdutos aberto={galeria} aoFechar={() => setGaleria(false)} aoAdicionar={s.adicionarPronto} />
    </section>
  );
}
