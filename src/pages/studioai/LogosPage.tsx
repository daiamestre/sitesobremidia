/**
 * F-440 — TEXTO 3D do SOBRE MÍDIA Studio (/studio/logos).
 * Só os dois modelos aprovados pelo dono (ouro vermelho e prata): a pessoa escreve o texto, muda cor, borda, fonte,
 * tamanho e lado; baixa o PNG transparente ou SALVA na galeria — passa a valer nos encartes e no Palco de Ofertas.
 */
import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, Loader2, Plus, Save, Sparkles, Trash2, Type } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { meuSaldo } from '@/lib/studioai/api';
import { ehCentral, enviarParaBiblioteca } from '@/lib/tabloide/selos';
import { ESTILOS_DE_LOGO, clonarConfig, desenharLogo3D, logoParaPng, type ConfigLogo3D } from '@/lib/studio/logo3d';
import { CORES_DO_MODELO, FONTES_ARREDONDADAS, type OpcoesDeLetras } from '@/lib/studio/letrasDeImagem';
import { cn } from '@/lib/utils';

/** a logo salva vai direto para os encartes e para o Palco (mesma aba do navegador) */
export { CHAVE_LOGO_DO_ENCARTE } from '@/lib/studio/logoDoStudio';
import { CHAVE_LOGO_DO_ENCARTE } from '@/lib/studio/logoDoStudio';

function Previa({ cfg, largura, altura, className }: { cfg: ConfigLogo3D; largura: number; altura: number; className?: string }) {
  const tela = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const c = tela.current?.getContext('2d'); if (c) desenharLogo3D(c, largura, altura, cfg); }, [cfg, largura, altura]);
  return <canvas ref={tela} width={largura} height={altura} className={cn('block h-auto w-full', className)} />;
}

const XADREZ = { backgroundImage: 'linear-gradient(45deg,#2a2a35 25%,transparent 25%),linear-gradient(-45deg,#2a2a35 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#2a2a35 75%),linear-gradient(-45deg,transparent 75%,#2a2a35 75%)', backgroundSize: '24px 24px', backgroundPosition: '0 0,0 12px,12px -12px,-12px 0', backgroundColor: '#1c1c24' };

export default function LogosPage() {
  const { user } = useAuth();
  const saldo = useQuery({ queryKey: ['studio-ai-saldo'], queryFn: meuSaldo, staleTime: 30_000 });
  const central = useQuery({ queryKey: ['tabloide-central'], queryFn: ehCentral, staleTime: 60_000 });
  const [cfg, setCfg] = useState<ConfigLogo3D>(() => clonarConfig(ESTILOS_DE_LOGO[0].config));
  const [fundoPrevia, setFundoPrevia] = useState<'xadrez' | 'vermelho' | 'amarelo' | 'azul' | 'verde'>('vermelho');
  const [paraTodos, setParaTodos] = useState(false);
  const [ocupado, setOcupado] = useState<null | 'baixar' | 'salvar'>(null);
  const op = cfg.op ?? {};
  const cores = CORES_DO_MODELO[cfg.estilo];
  const mudar = (x: Partial<OpcoesDeLetras>) => setCfg((c) => ({ ...c, op: { ...c.op, ...x } }));
  const mudarLinha = (i: number, texto: string) => setCfg((c) => ({ ...c, linhas: c.linhas.map((l, k) => (k === i ? { texto } : l)) }));
  // trocar o modelo mantém o texto; as cores voltam para as do modelo escolhido
  const escolherEstilo = (id: string) => setCfg((c) => ({ estilo: id, linhas: c.linhas, op: { fonte: c.op?.fonte, menor: c.op?.menor, destaque: c.op?.destaque, alinhamento: c.op?.alinhamento } }));
  const nomeDoArquivo = cfg.linhas.map((l) => l.texto).join(' ').replace(/\s+/g, ' ').trim();

  const baixar = async () => {
    setOcupado('baixar');
    try {
      const png = await logoParaPng(cfg);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(png); a.download = `logo-3d-${nomeDoArquivo.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    } catch (e) { toast.error((e as Error).message); } finally { setOcupado(null); }
  };
  const salvar = async () => {
    if (!user) return;
    setOcupado('salvar');
    try {
      const png = await logoParaPng(cfg);
      const selo = await enviarParaBiblioteca({ arquivo: png, nome: nomeDoArquivo.slice(0, 60) || 'Logo 3D', tipo: 'LOGO_CABECALHO', categoria: 'Criadas no Studio', usuarioId: user.id, clienteId: saldo.data?.cliente ?? null, daEmpresa: paraTodos && !!central.data });
      try { sessionStorage.setItem(CHAVE_LOGO_DO_ENCARTE, JSON.stringify({ id: selo.id, url: selo.imagem_url, largura: selo.largura, altura: selo.altura })); } catch { /* sem armazenamento */ }
      toast.success('Logo salva! Ela já aparece nos encartes, no Cartaz Digital (Temas → logos 3D) e no Palco de Ofertas.');
    } catch (e) { toast.error((e as Error).message || 'Não foi possível salvar a logo.'); } finally { setOcupado(null); }
  };

  const fundoCss = fundoPrevia === 'xadrez' ? XADREZ : { background: { vermelho: 'radial-gradient(circle at 50% 40%,#ef1f35,#5a0610)', amarelo: 'radial-gradient(circle at 50% 40%,#ffe066,#f2a900)', azul: 'radial-gradient(circle at 50% 40%,#2f6bff,#0b1f6b)', verde: 'radial-gradient(circle at 50% 40%,#46c03a,#14532d)' }[fundoPrevia] };

  return (
    <div className="space-y-4" data-testid="studio-logos">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-black text-white"><Sparkles className="h-5 w-5 text-[#FFD400]" />Texto 3D</h1>
        <p className="text-xs text-slate-400">Escolha o modelo, escreva o seu texto e ajuste cor, borda, fonte e tamanho. Salve: o texto vai para os encartes, o Cartaz Digital e o Palco de Ofertas.</p>
      </div>

      {/* estilos */}
      <div className="grid max-w-2xl grid-cols-2 gap-2" role="radiogroup" aria-label="Modelos de texto 3D">
        {ESTILOS_DE_LOGO.map((e) => (
          <button key={e.id} type="button" role="radio" aria-checked={cfg.estilo === e.id} onClick={() => escolherEstilo(e.id)} data-testid="estilo-logo"
            className={cn('overflow-hidden rounded-xl border p-1.5 text-left transition', cfg.estilo === e.id ? 'border-[#FFD400] shadow-[0_0_18px_rgba(255,212,0,.35)]' : 'border-white/10 hover:border-[#8A2EFF]/60')}>
            <div className="rounded-lg" style={{ background: 'radial-gradient(circle at 50% 40%,#3a1a6b,#14062f)' }}><Previa cfg={e.config} largura={360} altura={200} /></div>
            <p className="mt-1 truncate px-0.5 text-[11px] font-semibold text-slate-200">{e.nome}</p>
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
        {/* prévia grande */}
        <section className="space-y-2">
          <div className="overflow-hidden rounded-2xl border border-white/10" style={fundoCss} data-testid="logo-previa"><Previa cfg={cfg} largura={1600} altura={900} /></div>
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-300">
            Fundo da prévia:
            {(['vermelho', 'amarelo', 'azul', 'verde', 'xadrez'] as const).map((f) => (
              <button key={f} type="button" onClick={() => setFundoPrevia(f)} className={cn('rounded-full border px-2.5 py-1 capitalize', fundoPrevia === f ? 'border-[#FFD400] text-[#FFD400]' : 'border-white/10')}>{f === 'xadrez' ? 'transparente' : f}</button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => void salvar()} disabled={!!ocupado} className="flex h-11 items-center gap-2 rounded-xl bg-[#25D366] px-5 text-sm font-bold text-[#0b2a17] hover:brightness-105 disabled:opacity-60" data-testid="logo-salvar">
              {ocupado === 'salvar' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}Salvar e usar nos encartes
            </button>
            <button type="button" onClick={() => void baixar()} disabled={!!ocupado} className="flex h-11 items-center gap-2 rounded-xl border border-white/15 px-4 text-sm font-semibold text-white hover:bg-white/5" data-testid="logo-baixar">
              {ocupado === 'baixar' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}Baixar PNG transparente
            </button>
            {central.data && (
              <label className="flex items-center gap-2 text-xs text-slate-300"><input type="checkbox" checked={paraTodos} onChange={(e) => setParaTodos(e.target.checked)} className="h-4 w-4 accent-[#8A2EFF]" />Vale para todos os usuários da empresa</label>
            )}
          </div>
        </section>

        {/* controles */}
        <section className="space-y-3 rounded-2xl border border-[#8A2EFF]/40 bg-[#14062f] p-3 text-sm text-slate-200">
          <h2 className="flex items-center gap-2 font-bold text-white"><Type className="h-4 w-4 text-[#FFD400]" />Texto</h2>
          {cfg.linhas.map((l, i) => (
            <div key={i} className="flex gap-1.5">
              <input value={l.texto} onChange={(e) => mudarLinha(i, e.target.value.slice(0, 24))} aria-label={`Linha ${i + 1}`} data-testid={`logo-linha-${i}`}
                className="h-10 min-w-0 flex-1 rounded-md border border-white/10 bg-black/30 px-2 font-bold uppercase text-white" />
              {cfg.linhas.length > 1 && <button type="button" onClick={() => setCfg((c) => ({ ...c, linhas: c.linhas.filter((_, k) => k !== i) }))} aria-label="Tirar a linha" className="rounded-md p-2 text-rose-300 hover:bg-rose-500/15"><Trash2 className="h-4 w-4" /></button>}
            </div>
          ))}
          {cfg.linhas.length < 4 && <button type="button" onClick={() => setCfg((c) => ({ ...c, linhas: [...c.linhas, { texto: 'NOVA LINHA' }] }))} className="flex items-center gap-1 text-xs font-semibold text-[#FFD400]"><Plus className="h-3.5 w-3.5" />Linha</button>}

          {([['Frase maior', 'cor', 'contorno', cores?.cor, 'principal'], ['Frases menores', 'cor2', 'contorno2', cores?.cor2, 'menor']] as const).map(([nome, cor, borda, padrao, id]) => (
            <div key={cor} className="flex flex-wrap items-center gap-2 text-xs" data-testid={`logo-cores-${id}`}>
              <span className="w-24">{nome}</span>
              <label className="flex items-center gap-1">Cor<input type="color" value={op[cor] ?? padrao ?? '#ffffff'} onChange={(e) => mudar({ [cor]: e.target.value })} data-testid={`logo-${cor}`} className="h-8 w-9 rounded" /></label>
              <label className="flex items-center gap-1"><input type="checkbox" checked={!!op[borda]} onChange={(e) => mudar({ [borda]: e.target.checked ? '#ffffff' : null })} data-testid={`logo-${borda}-ligar`} className="h-4 w-4 accent-[#8A2EFF]" />Borda</label>
              {op[borda] && <input type="color" value={op[borda] ?? '#ffffff'} onChange={(e) => mudar({ [borda]: e.target.value })} aria-label={`Cor da borda: ${nome}`} data-testid={`logo-${borda}`} className="h-8 w-9 rounded" />}
            </div>
          ))}
          <button type="button" onClick={() => mudar({ cor: null, contorno: null, cor2: null, contorno2: null })} className="text-xs font-semibold text-[#FFD400]">Voltar às cores do modelo</button>

          <label className="flex flex-col gap-1 text-xs">Fonte
            <select value={op.fonte ?? ''} onChange={(e) => mudar({ fonte: e.target.value || null })} data-testid="logo-fonte" className="h-10 rounded-md border border-white/10 bg-black/30 px-2 text-white">
              <option value="" className="bg-[#14062f]">Letra do modelo</option>
              {FONTES_ARREDONDADAS.map((f) => <option key={f.id} value={f.id} className="bg-[#14062f]">{f.nome}</option>)}
            </select>
          </label>
          {cfg.linhas.length > 1 && (
            <>
              <label className="flex flex-col gap-1 text-xs">Frase maior
                <select value={String(op.destaque ?? 'auto')} onChange={(e) => mudar({ destaque: e.target.value === 'auto' || e.target.value === 'igual' ? e.target.value : Number(e.target.value) })} data-testid="logo-destaque" className="h-10 rounded-md border border-white/10 bg-black/30 px-2 text-white">
                  <option value="auto" className="bg-[#14062f]">Automática</option>
                  <option value="igual" className="bg-[#14062f]">Todas do mesmo tamanho</option>
                  {cfg.linhas.map((l, i) => <option key={i} value={i} className="bg-[#14062f]">{l.texto || `Linha ${i + 1}`}</option>)}
                </select>
              </label>
              <label className="flex items-center justify-between gap-2 text-xs">Tamanho das menores
                <input type="range" min={0.3} max={1} step={0.05} value={op.menor ?? 0.68} onChange={(e) => mudar({ menor: Number(e.target.value) })} data-testid="logo-menor" className="w-40 accent-[#8A2EFF]" />
              </label>
              <div className="flex gap-1 text-xs" role="group" aria-label="Lado do texto">
                {([['left', 'Esquerda'], ['center', 'Centro'], ['right', 'Direita']] as const).map(([id, n]) => (
                  <button key={id} type="button" aria-pressed={(op.alinhamento ?? 'center') === id} onClick={() => mudar({ alinhamento: id })} className={cn('rounded-full border px-3 py-1.5', (op.alinhamento ?? 'center') === id ? 'border-[#FFD400] text-[#FFD400]' : 'border-white/10')}>{n}</button>
                ))}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
