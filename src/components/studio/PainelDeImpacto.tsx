/**
 * P-34 (pedido do dono, 16/11/2026): o PAINEL DE IMPACTO do vídeo de ofertas — trilha sonora, efeitos sonoros (sirene,
 * whoosh, impacto), efeitos visuais (chamas, estrelas, câmera na mão, explosão no preço) e a abertura/fechamento com a logo.
 * Tudo já vem LIGADO (o vídeo sai pronto, como no concorrente que gera vídeos com IA); o cliente só desliga ou troca.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Flame, Music2, Pause, Play, Sparkles, Volume2, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';
import { CampoDaFrase, type QualFrase } from './AjusteDasFrases';
import { CORES_DO_MODELO, FONTES_ARREDONDADAS, temCorPropria } from '@/lib/studio/letrasDeImagem';
import { MODELOS_DE_TEXTO, SONS, TRILHAS, impactoResolvido, type ImpactoDoPalco, type SomDeImpacto } from '@/lib/studio/impacto';
import { ehTextoAprovado } from '@/lib/studio/textosAprovados';
import { CAMPANHAS_DE_IMPACTO, mesAtual } from '@/lib/studio/logo3d';
import type { SegmentoDoStudio } from '@/lib/studio/palco';

const VISUAIS: Array<{ k: 'chamas' | 'estrelas' | 'camera' | 'explosao'; nome: string }> = [
  // F-353: sem fogo no fundo e no preço (ordem do dono)
  { k: 'estrelas', nome: 'Estrelas' }, { k: 'camera', nome: 'Câmera na mão' },
];

function Chave({ ligado, aoMudar, rotulo, testid }: { ligado: boolean; aoMudar: (v: boolean) => void; rotulo: string; testid: string }) {
  return (
    <button type="button" role="switch" aria-checked={ligado} aria-label={rotulo} onClick={() => aoMudar(!ligado)} data-testid={testid}
      className={cn('relative h-6 w-11 shrink-0 rounded-full transition-colors', ligado ? 'bg-[#25D366]' : 'bg-white/20')}>
      <span className={cn('absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all', ligado ? 'left-[22px]' : 'left-0.5')} />
    </button>
  );
}

export function PainelDeImpacto({ impacto, segmento, loja, aoMudar, compacto = false, semCampanha = false, previaDaFrase, aoEditarFrase }: { previaDaFrase?: ReactNode; aoEditarFrase?: (q: QualFrase) => void; impacto: ImpactoDoPalco | undefined; segmento: SegmentoDoStudio; loja: string; /** recebe só o que mudou (a tela soma ao que já está guardado: toques seguidos não se perdem) */ aoMudar: (mudou: Partial<ImpactoDoPalco>) => void; compacto?: boolean; /** F-349: a logo da campanha já foi escolhida na 1ª etapa do passo a passo */ semCampanha?: boolean }) {
  const i = impactoResolvido(impacto, segmento, loja);
  const mudar = (p: Partial<ImpactoDoPalco>) => aoMudar(p);
  // ouvir uma trilha ou um efeito antes de escolher (um de cada vez)
  const tocador = useRef<HTMLAudioElement | null>(null);
  const [ouvindo, setOuvindo] = useState<string | null>(null);
  useEffect(() => () => { tocador.current?.pause(); }, []);
  const ouvir = (id: string, src: string) => {
    tocador.current?.pause();
    if (ouvindo === id) { setOuvindo(null); return; }
    const a = new Audio(src);
    a.volume = 0.8;
    a.onended = () => setOuvindo(null);
    tocador.current = a;
    void a.play().then(() => setOuvindo(id)).catch(() => setOuvindo(null));
  };

  return (
    <div className="space-y-3" data-testid="painel-impacto">
      <div className="flex items-center gap-3 rounded-xl border border-[#FFD400]/40 bg-[#FFD400]/10 p-2.5">
        <Zap className="h-5 w-5 shrink-0 text-[#FFD400]" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-white">Vídeo com impacto</p>
          <p className="text-[11px] leading-snug text-slate-300">Trilha, sirene, efeitos de fogo e estrelas, preço que estoura, abertura e fechamento com a sua logo.</p>
        </div>
        <Chave ligado={i.ligado} aoMudar={(v) => mudar({ desligado: !v })} rotulo="Vídeo com impacto" testid="impacto-ligado" />
      </div>

      {i.ligado && (
        <>
          {/* TRILHA SONORA */}
          <section className="space-y-2" aria-label="Trilha sonora">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#B04DFF]"><Music2 className="h-3.5 w-3.5" />Trilha sonora</p>
            <div className={cn('grid gap-1.5', compacto ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2')} role="radiogroup" aria-label="Escolha a trilha">
              {TRILHAS.map((t) => {
                const sel = i.trilha?.id === t.id;
                return (
                  <div key={t.id} className={cn('flex items-center gap-2 rounded-lg border p-1.5', sel ? 'border-[#25D366] bg-[#25D366]/10' : 'border-white/10')}>
                    <button type="button" onClick={() => ouvir(t.id, t.src)} aria-label={ouvindo === t.id ? `Parar ${t.nome}` : `Ouvir ${t.nome}`} data-testid={`impacto-ouvir-${t.id}`}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20">
                      {ouvindo === t.id ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
                    </button>
                    <button type="button" role="radio" aria-checked={sel} onClick={() => mudar({ trilha: t.id })} className="min-w-0 flex-1 text-left" data-testid={`impacto-trilha-${t.id}`}>
                      <span className="block truncate text-xs font-bold text-white">{t.nome}</span>
                      <span className="block truncate text-[10px] text-slate-400">{t.estilo}</span>
                    </button>
                  </div>
                );
              })}
              <button type="button" role="radio" aria-checked={!i.trilha} onClick={() => mudar({ trilha: null })} data-testid="impacto-sem-trilha"
                className={cn('h-10 rounded-lg border px-2 text-xs font-semibold', !i.trilha ? 'border-[#25D366] bg-[#25D366]/10 text-[#7dffb0]' : 'border-white/10 text-slate-300')}>Sem trilha</button>
            </div>
            {i.trilha && (
              <label className="flex items-center gap-2 text-[11px] text-slate-300">
                <Volume2 className="h-4 w-4 shrink-0" />Volume
                <input type="range" min={0} max={100} value={Math.round(i.volumeTrilha * 100)} onChange={(e) => mudar({ volumeTrilha: Number(e.target.value) / 100 })} className="min-w-0 flex-1 accent-[#25D366]" data-testid="impacto-volume" />
                <span className="w-9 text-right">{Math.round(i.volumeTrilha * 100)}%</span>
              </label>
            )}
            <p className="text-[10px] text-slate-500">Com locução, a trilha abaixa sozinha enquanto o locutor fala.</p>
          </section>

          {/* EFEITOS SONOROS */}
          <section className="space-y-2" aria-label="Efeitos sonoros">
            <div className="flex items-center gap-2">
              <p className="flex flex-1 items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#B04DFF]"><Volume2 className="h-3.5 w-3.5" />Efeitos sonoros</p>
              <Chave ligado={i.sons} aoMudar={(v) => mudar({ sons: v })} rotulo="Efeitos sonoros" testid="impacto-sons" />
            </div>
            {i.sons && (
              <div className="flex flex-wrap gap-1.5">
                {(['sirene', 'subida', 'impacto', 'concreto', 'whoosh', 'brilho', 'caixa'] as SomDeImpacto[]).map((k) => (
                  <button key={k} type="button" onClick={() => ouvir(k, SONS[k].src)} data-testid={`impacto-ouvir-som-${k}`}
                    className="flex h-8 items-center gap-1 rounded-lg border border-white/10 px-2 text-[11px] text-slate-200 hover:bg-white/5">
                    {ouvindo === k ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}{SONS[k].nome}
                  </button>
                ))}
                <label className="flex h-8 items-center gap-1.5 rounded-lg border border-white/10 px-2 text-[11px] text-slate-200">
                  <input type="checkbox" checked={i.sirene} onChange={(e) => mudar({ sirene: e.target.checked })} className="accent-[#25D366]" data-testid="impacto-sirene" />Sirene na abertura
                </label>
                {/* F-353: o som de dinheiro a cada produto (opcional) */}
                <label className="flex h-8 items-center gap-1.5 rounded-lg border border-white/10 px-2 text-[11px] text-slate-200">
                  <input type="checkbox" checked={i.dinheiro} onChange={(e) => mudar({ dinheiro: e.target.checked })} className="accent-[#25D366]" data-testid="impacto-dinheiro" />Dinheiro a cada produto
                </label>
              </div>
            )}
          </section>

          {/* EFEITOS VISUAIS */}
          <section className="space-y-2" aria-label="Efeitos visuais">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#B04DFF]"><Flame className="h-3.5 w-3.5" />Efeitos visuais</p>
            <div className="flex flex-wrap gap-1.5">
              {VISUAIS.map((v) => (
                <button key={v.k} type="button" aria-pressed={i[v.k]} onClick={() => mudar({ [v.k]: !i[v.k] })} data-testid={`impacto-visual-${v.k}`}
                  className={cn('min-h-8 rounded-lg border px-2.5 py-1 text-xs font-semibold', i[v.k] ? 'border-[#FFD400] bg-[#FFD400]/15 text-[#FFD400]' : 'border-white/10 text-slate-300')}>{v.nome}</button>
              ))}
            </div>
            {/* F-319: filmagens reais de fogo, explosão, fumaça e brasas (iguais às do concorrente) no lugar dos desenhados */}
            <button type="button" aria-pressed={i.reais} onClick={() => mudar({ reais: !i.reais })} data-testid="impacto-reais"
              className={cn('flex min-h-10 w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs font-semibold', i.reais ? 'border-[#FFD400] bg-[#FFD400]/10 text-[#FFD400]' : 'border-white/10 text-slate-300')}>
              <span>Efeitos reais (fogo, explosão e fumaça filmados)<span className="block text-[10px] font-normal text-slate-400">Cada efeito vira um elemento: toque nele na arte para mover, trocar ou mudar a hora.</span></span>
              <span>{i.reais ? 'Ligado' : 'Desligado'}</span>
            </button>
          </section>

          {/* ABERTURA E FECHAMENTO */}
          <section className="space-y-2" aria-label="Abertura e fechamento">
            <div className="flex items-center gap-2">
              <p className="flex flex-1 items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#B04DFF]"><Sparkles className="h-3.5 w-3.5" />Abertura e fechamento</p>
              <Chave ligado={i.vinhetas} aoMudar={(v) => mudar({ vinhetas: v })} rotulo="Abertura e fechamento" testid="impacto-vinhetas" />
            </div>
            {i.vinhetas && !semCampanha && <ComecoDoVideo impacto={impacto} segmento={segmento} loja={loja} aoMudar={aoMudar} />}
            {i.vinhetas && <FrasesDoVideo impacto={impacto} segmento={segmento} loja={loja} aoMudar={aoMudar} previa={previaDaFrase} aoEditar={aoEditarFrase} />}
          </section>
        </>
      )}
    </div>
  );
}

/** F-317/F-349: a LOGO 3D DA CAMPANHA (a logo da promoção que abre o vídeo): cai do céu, bate no centro e pega fogo */
export function EscolhaDaCampanha({ impacto, segmento, loja, aoMudar }: { impacto: ImpactoDoPalco | undefined; segmento: SegmentoDoStudio; loja: string; aoMudar: (mudou: Partial<ImpactoDoPalco>) => void }) {
  const i = impactoResolvido(impacto, segmento, loja);
  const mudar = (p: Partial<ImpactoDoPalco>) => aoMudar(p);
  return (
    <div className="space-y-2 rounded-lg border border-[#FFD400]/30 bg-[#FFD400]/5 p-2" data-testid="impacto-campanha">
      <label className="block text-[11px] text-slate-300">Logo 3D da campanha
        <select value={impacto?.campanha ?? ''} onChange={(e) => mudar({ campanha: e.target.value || null })} data-testid="impacto-campanha-escolha"
          className="mt-1 h-10 w-full rounded-lg border border-white/10 bg-[#0f0428] px-2 text-sm font-semibold text-white focus:border-[#B04DFF] focus:outline-none">
          {CAMPANHAS_DE_IMPACTO.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          <option value="">Sem logo de campanha</option>
        </select>
      </label>
      {i.campanha && (
        <>
          <label className="block text-[11px] text-slate-300">{i.campanha.id === 'fecha-mes' ? 'Mês (vazio = o mês de agora)' : 'Complemento (opcional: data, "SÓ SÁBADO", "DIA 31")'}
            <input value={impacto?.complemento ?? ''} maxLength={22} placeholder={i.campanha.id === 'fecha-mes' ? mesAtual() : 'SÓ NESTE SÁBADO'} onChange={(e) => mudar({ complemento: e.target.value })} data-testid="impacto-complemento"
              className="mt-1 h-10 w-full rounded-lg border border-white/10 bg-black/30 px-2 text-sm font-bold uppercase text-white placeholder:text-slate-500 focus:border-[#B04DFF] focus:outline-none" />
          </label>
        </>
      )}
    </div>
  );
}

/**
 * F-353 (padrão do dono): COMO O VÍDEO COMEÇA — a logo da promoção (padrão), a logo da loja do cliente ou a logo 3D da
 * campanha. Qualquer uma cai e bate no fundo com a mesma batida e o mesmo som de impacto.
 */
export function ComecoDoVideo({ impacto, segmento, loja, aoMudar }: { impacto: ImpactoDoPalco | undefined; segmento: SegmentoDoStudio; loja: string; aoMudar: (mudou: Partial<ImpactoDoPalco>) => void }) {
  const i = impactoResolvido(impacto, segmento, loja);
  // F-382 (dono): só a logo da promoção ou a minha logo; os efeitos da batida valem para as duas
  const opcoes = [['promocao', 'Logo da promoção'], ['loja', 'Minha logo']] as const;
  return (
    <div className="space-y-1.5" data-testid="impacto-comeco">
      <p className="text-[11px] text-slate-300">O vídeo começa com</p>
      <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="O vídeo começa com">
        {opcoes.map(([k, nome]) => (
          <button key={k} type="button" role="radio" aria-checked={i.inicio === k} onClick={() => aoMudar({ inicio: k })} data-testid={`impacto-comeco-${k}`}
            className={cn('min-h-10 rounded-lg border px-1.5 py-1 text-[11px] font-semibold leading-tight', i.inicio === k ? 'border-[#FFD400] bg-[#FFD400]/15 text-[#FFD400]' : 'border-white/10 text-slate-300')}>{nome}</button>
        ))}
      </div>
    </div>
  );
}

/** F-368 (pedido do dono): no FIM o vídeo fecha com a logo de OFERTAS (padrão) ou com a MINHA logo (loja); a outra fica no canto */
export function FimDoVideo({ impacto, segmento, loja, aoMudar }: { impacto: ImpactoDoPalco | undefined; segmento: SegmentoDoStudio; loja: string; aoMudar: (mudou: Partial<ImpactoDoPalco>) => void }) {
  const i = impactoResolvido(impacto, segmento, loja);
  const opcoes = [['ofertas', 'Logo de ofertas'], ['loja', 'Minha logo']] as const;
  return (
    <div className="space-y-1.5" data-testid="impacto-fim">
      <p className="text-[11px] text-slate-300">O vídeo termina com (grande no centro) — a outra logo fica no canto</p>
      <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="O vídeo termina com">
        {opcoes.map(([k, nome]) => (
          <button key={k} type="button" role="radio" aria-checked={i.fim === k} onClick={() => aoMudar({ fim: k })} data-testid={`impacto-fim-${k}`}
            className={cn('min-h-10 rounded-lg border px-1.5 py-1 text-[11px] font-semibold leading-tight', i.fim === k ? 'border-[#FFD400] bg-[#FFD400]/15 text-[#FFD400]' : 'border-white/10 text-slate-300')}>{nome}</button>
        ))}
      </div>
    </div>
  );
}

/** F-353: as FRASES do início e do fim (letra 3D profissional por padrão) — no 1º passo do passo a passo */
const VISUAL_DO_MODELO: Record<string, string> = {
  'letras-arredondadas': 'text-white [text-shadow:2px_2px_0_#8a8a94]',
  'prata-3d': 'text-[#f3f4f6] [text-shadow:2px_2px_0_#5b616b]',
  // F-477/F-478: os textos aprovados pelo dono
  'bold-3d': 'text-[#e6e9ed] [text-shadow:2px_2px_0_#f9a512]',
  'charlie': 'text-[#e63322] [text-shadow:2px_2px_0_#ffffff]',
  'cinema-3d': 'text-[#49c7e6] [text-shadow:2px_2px_0_#16262e]',
  'luz-3d': 'text-[#ffffff] [text-shadow:2px_2px_0_#39c4e8]',
  'pipoca': 'text-[#ea2a35] [text-shadow:2px_2px_0_#ffffff]',
  'cursiva': 'text-[#f1ead8] [text-shadow:2px_2px_0_#7a1a2c]',
  'fofinho': 'text-[#fff48a] [text-shadow:2px_2px_0_#a85550]',
  'super-ouro': 'text-[#ffd24a] [text-shadow:2px_2px_0_#8f150b]',
  'bombom': 'text-[#ffe100] [text-shadow:2px_2px_0_#8a0f9c]',
  'ouro-real': 'text-[#f3cf74] [text-shadow:2px_2px_0_#4a2a06]',
  'quadrinhos': 'text-[#ffffff] [text-shadow:2px_2px_0_#00e676]',
  'aco-polido': 'text-[#dfe2e7] [text-shadow:2px_2px_0_#2c2f35]',
  'papel-3d': 'text-[#d8dadd] [text-shadow:2px_2px_0_#101114]',
  'neon': 'text-[#ffe2b8] [text-shadow:2px_2px_0_#ff2a10]',
  'brasa': 'text-[#ff9a1a] [text-shadow:2px_2px_0_#ffd400]',
  'leite': 'text-[#efedff] [text-shadow:2px_2px_0_#8f88d0]',
  'italico-limpo': 'text-[#ffffff] [text-shadow:2px_2px_0_#000000]',
};

/** F-487 (pedido do dono): os textos ficam recolhidos atrás de dois botões; abre um, ajusta, recolhe */
function Recolhivel({ titulo, dica, idTeste, children }: { titulo: string; dica: string; idTeste: string; children: ReactNode }) {
  const [aberto, setAberto] = useState(false);
  return (
    <section className="rounded-xl border border-white/10 bg-black/20" data-testid={idTeste}>
      <button type="button" aria-expanded={aberto} onClick={() => setAberto(!aberto)} data-testid={`${idTeste}-abrir`} className="flex min-h-12 w-full items-center gap-2 px-3 py-2 text-left">
        <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-white">{titulo}</span><span className="block truncate text-[11px] text-slate-400">{dica}</span></span>
        <span className="shrink-0 text-xs font-bold text-[#FFD400]">{aberto ? 'Recolher' : 'Editar'}</span>
      </button>
      {aberto && <div className="space-y-2 border-t border-white/10 p-2.5">{children}
        <button type="button" onClick={() => setAberto(false)} className="h-10 w-full rounded-xl bg-white/10 text-sm font-semibold text-white">Recolher</button></div>}
    </section>
  );
}

export function FrasesDoVideo({ impacto, segmento, loja, aoMudar, previa, aoEditar, noInicio, noFim, soDoModelo = false }: { /** F-489: o modelo tem os textos dele (Oferta Relâmpago) e não usa a letra 3D: só aparece o que muda o vídeo */ soDoModelo?: boolean; noInicio?: ReactNode; noFim?: ReactNode; impacto: ImpactoDoPalco | undefined; segmento: SegmentoDoStudio; loja: string; aoMudar: (mudou: Partial<ImpactoDoPalco>) => void; previa?: ReactNode; aoEditar?: (q: QualFrase) => void }) {
  const i = impactoResolvido(impacto, segmento, loja);
  const campo = 'mt-1 w-full resize-none rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-base font-bold uppercase text-white placeholder:text-slate-500 focus:border-[#B04DFF] focus:outline-none';
  const sel = i.modeloDeTexto;
  const metal = temCorPropria(sel), escolheFonte = (metal && !ehTextoAprovado(sel ?? '')) || sel === 'letras-arredondadas';
  const padrao = CORES_DO_MODELO[sel ?? ''] ?? CORES_DO_MODELO['oferta-amarela'];
  if (soDoModelo) return (
    <div className="space-y-2" data-testid="impacto-frases">
      <Recolhivel titulo="Textos do vídeo" dica="As frases que aparecem durante o vídeo" idTeste="textos-de-inicio">{noInicio}</Recolhivel>
      <Recolhivel titulo="Texto de finalização" dica="As frases do fim" idTeste="textos-de-fim">{noFim}</Recolhivel>
    </div>
  );
  return (
    <div className="space-y-2" data-testid="impacto-frases">
      <Recolhivel titulo="Texto de início" dica="Frase, modelo da letra, tamanho, cores e posição" idTeste="textos-de-inicio">
      {noInicio}
      {/* F-380 (pedido do dono): a LISTA DE MODELOS DE TEXTO. Tocar seleciona; tocar de novo tira. Sem modelo = sem frase. */}
      <div className="space-y-1.5" data-testid="modelos-de-texto">
        <p className="text-sm font-semibold text-white">Texto do vídeo: escreva o que quiser e escolha o modelo</p>
        <p className="text-[11px] text-slate-400">Toque num modelo de letra. Tocar de novo tira o texto do vídeo.</p>
        <div className="grid grid-cols-2 gap-1.5">
          {MODELOS_DE_TEXTO.map((m) => (
            <button key={m.id} type="button" aria-pressed={sel === m.id} onClick={() => aoMudar({ modeloDeTexto: sel === m.id ? null : m.id })} data-testid={`modelo-de-texto-${m.id}`}
              className={cn('flex min-h-12 items-center gap-2 rounded-xl border px-3 py-2 text-left', sel === m.id ? 'border-[#FFD400] bg-[#FFD400]/15' : 'border-white/10 bg-black/20')}>
              <span className={cn('flex h-5 w-5 shrink-0 items-center justify-center rounded border text-[11px] font-black', sel === m.id ? 'border-[#FFD400] bg-[#FFD400] text-black' : 'border-white/30')}>{sel === m.id ? '✓' : ''}</span>
              <span className="min-w-0"><span className={cn('block text-sm font-black', VISUAL_DO_MODELO[m.id] ?? 'italic text-[#FFD400] [text-shadow:2px_2px_0_#c80000]')}>{m.nome}</span><span className="block text-[11px] text-slate-400">{m.desc}</span></span>
            </button>
          ))}
        </div>
        {/* F-477: crédito pedido pela licença gratuita de 7 estilos (Gold, Comic, Rusteel, Bender, Neon, Sparky Fire e Milk) */}
        <p className="text-[10px] text-slate-500">Alguns estilos de letra inspirados em <a href="https://www.graphicsfuel.com/" target="_blank" rel="noopener noreferrer" className="underline" data-testid="credito-dos-estilos">GraphicsFuel</a>.</p>
      </div>
      {sel && (<>
        <CampoDaFrase titulo="Texto do início" valor={impacto?.textoAbertura ?? ''} sugestao={i.textoAbertura} ajuste={i.ajusteAbertura} idTeste="assistente-frase-inicio"
          aoTexto={(v) => aoMudar({ textoAbertura: v })} aoAjuste={(a) => aoMudar({ ajusteAbertura: a })} aoTocar={() => aoEditar?.('abertura')} />
      </>)}
      {/* F-382 (pedido do dono): CÁPSULA "OFERTAS" — liga/desliga e texto próprio (a cápsula alarga sozinha) */}
      <div className="space-y-1.5 rounded-xl border border-white/10 bg-black/20 p-3" data-testid="cartao-capsula">
        <label className="flex min-h-11 items-center gap-2 text-sm font-semibold text-white">
          <input type="checkbox" checked={i.capsula} onChange={(e) => aoMudar({ capsula: e.target.checked })} className="h-4 w-4 accent-[#FFD400]" data-testid="impacto-capsula" />
          Mostrar a cápsula de ofertas
        </label>
        {i.capsula && (
          <label className="block text-xs text-slate-300">Texto da cápsula
            <input type="text" maxLength={24} value={impacto?.textoCapsula ?? ''} placeholder="OFERTAS" onChange={(e) => aoMudar({ textoCapsula: e.target.value })} data-testid="impacto-texto-capsula" className={cn(campo, 'h-11')} />
          </label>
        )}
      </div>
      {sel && (<>
        {/* F-382: cores do texto 1 (nome da loja) e do texto 2 — vêm na cor padrão do segmento */}
        <div className="space-y-1.5 rounded-xl border border-white/10 bg-black/20 p-3" data-testid="cartao-cores-do-texto">
          <p className="text-sm font-semibold text-white">Cores do texto</p>
          {([['Texto 1', 'corTexto1', 'bordaTexto1', padrao.cor, padrao.borda], ['Texto 2', 'corTexto2', 'bordaTexto2', padrao.cor2, padrao.borda2]] as const).map(([nome, kc, kb, corPadrao, bordaPadrao]) => (
            <div key={kc} className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
              <span className="w-14 font-bold text-white">{nome}</span>
              <label className="flex items-center gap-1">Cor<input type="color" value={i[kc] ?? corPadrao} onChange={(e) => aoMudar({ [kc]: e.target.value })} data-testid={`impacto-${kc}`} className="h-9 w-11 cursor-pointer rounded border border-white/20 bg-transparent" /></label>
              <label className="flex items-center gap-1">Borda<input type="color" value={i[kb] ?? bordaPadrao ?? '#000000'} onChange={(e) => aoMudar({ [kb]: e.target.value })} data-testid={`impacto-${kb}`} className="h-9 w-11 cursor-pointer rounded border border-white/20 bg-transparent" /></label>
              {(i[kc] || i[kb]) ? <button type="button" onClick={() => aoMudar({ [kc]: undefined, [kb]: undefined })} className="h-9 rounded-md bg-white/10 px-2 text-[11px]">{metal ? 'Padrão do modelo' : 'Padrão do segmento'}</button> : <span className="text-[11px] text-slate-500">{metal ? 'cor do modelo, sem borda' : 'cor do segmento'}</span>}
            </div>
          ))}
        </div>
        {/* F-436: fonte do 2º modelo e os ajustes de cada frase */}
        {escolheFonte && (
          <label className="block text-sm text-slate-200">Fonte
            <select value={i.fonteDoTexto ?? (metal ? '' : 'letras-arredondadas')} onChange={(e) => aoMudar({ fonteDoTexto: e.target.value || undefined })} data-testid="impacto-fonte" className={cn(campo, 'h-11 normal-case')}>
              {metal && <option value="" className="bg-[#140632]">Letra do modelo</option>}
              {FONTES_ARREDONDADAS.map((f) => <option key={f.id} value={f.id} className="bg-[#140632]">{f.nome}</option>)}
            </select>
          </label>
        )}
      </>)}
      </Recolhivel>
      <Recolhivel titulo="Texto de finalização" dica="Frase final, logo que encerra, tamanho e posição" idTeste="textos-de-fim">
      {noFim}
      {sel ? (<>
        <CampoDaFrase titulo="Texto do fim" valor={impacto?.textoFechamento ?? ''} sugestao={i.textoFechamento} ajuste={i.ajusteFechamento} idTeste="assistente-frase-fim"
          aoTexto={(v) => aoMudar({ textoFechamento: v })} aoAjuste={(a) => aoMudar({ ajusteFechamento: a })} aoTocar={() => aoEditar?.('fechamento')} />
        <p className="text-[11px] text-slate-400">O modelo da letra e as cores são os mesmos do texto de início.</p>
      </>) : <p className="text-[11px] text-slate-400">Para usar uma frase, escolha antes o modelo da letra em “Texto de início”.</p>}
      </Recolhivel>
      {sel && (<>
        {/* a prévia acompanha as réguas no celular */}
        {previa && <div className="sticky top-2 z-10 mx-auto w-full max-w-[200px] rounded-xl bg-[#140632] p-2 sm:max-w-[260px]">{previa}</div>}
      </>)}
    </div>
  );
}

/** F-353 (padrão do dono): a MÚSICA de fundo e o som de dinheiro — na mesma etapa do locutor */
export function MusicaDoVideo({ impacto, segmento, loja, aoMudar, semDinheiro = false }: { semDinheiro?: boolean; impacto: ImpactoDoPalco | undefined; segmento: SegmentoDoStudio; loja: string; aoMudar: (mudou: Partial<ImpactoDoPalco>) => void }) {
  const i = impactoResolvido(impacto, segmento, loja);
  const tocador = useRef<HTMLAudioElement | null>(null);
  const [ouvindo, setOuvindo] = useState<string | null>(null);
  useEffect(() => () => { tocador.current?.pause(); }, []);
  const ouvir = (id: string, src: string) => {
    tocador.current?.pause();
    if (ouvindo === id) { setOuvindo(null); return; }
    const a = new Audio(src); a.volume = 0.8; a.onended = () => setOuvindo(null); tocador.current = a;
    void a.play().then(() => setOuvindo(id)).catch(() => setOuvindo(null));
  };
  return (
    <section className="space-y-2" aria-label="Música de fundo" data-testid="assistente-musica">
      <p className="flex items-center gap-1.5 text-sm font-semibold text-white"><Music2 className="h-4 w-4 text-[#B04DFF]" />Música de fundo</p>
      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2" role="radiogroup" aria-label="Escolha a música">
        {TRILHAS.map((t) => {
          const sel = i.trilha?.id === t.id;
          return (
            <div key={t.id} className={cn('flex items-center gap-2 rounded-lg border p-1.5', sel ? 'border-[#25D366] bg-[#25D366]/10' : 'border-white/10')}>
              <button type="button" onClick={() => ouvir(t.id, t.src)} aria-label={ouvindo === t.id ? `Parar ${t.nome}` : `Ouvir ${t.nome}`} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20">
                {ouvindo === t.id ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
              </button>
              <button type="button" role="radio" aria-checked={sel} onClick={() => aoMudar({ trilha: t.id })} className="min-w-0 flex-1 text-left" data-testid={`assistente-musica-${t.id}`}>
                <span className="block truncate text-xs font-bold text-white">{t.nome}</span>
                <span className="block truncate text-[10px] text-slate-400">{t.estilo}</span>
              </button>
            </div>
          );
        })}
        <button type="button" role="radio" aria-checked={!i.trilha} onClick={() => aoMudar({ trilha: null })} className={cn('h-11 rounded-lg border px-2 text-xs font-semibold', !i.trilha ? 'border-[#25D366] bg-[#25D366]/10 text-[#7dffb0]' : 'border-white/10 text-slate-300')}>Sem música</button>
      </div>
      {!semDinheiro && <label className="flex min-h-11 items-center gap-2 rounded-lg border border-white/10 px-3 text-sm text-slate-200">
        <input type="checkbox" checked={i.dinheiro} onChange={(e) => aoMudar({ dinheiro: e.target.checked })} className="h-4 w-4 accent-[#25D366]" data-testid="assistente-dinheiro" />
        Som de dinheiro a cada produto
        <button type="button" onClick={(ev) => { ev.preventDefault(); ouvir('caixa', SONS.caixa.src); }} className="ml-auto flex h-8 items-center gap-1 rounded-md bg-white/10 px-2 text-[11px]">{ouvindo === 'caixa' ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}Ouvir</button>
      </label>}
    </section>
  );
}
