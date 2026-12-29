import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, MapPin, Minus, MonitorPlay, Plus, Smartphone, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { TvAnimada } from '@/components/studioai/CardsUpgrade';
import { PagamentoMensalidade } from '@/components/studioai/PagamentoMensalidade';
import { CHAVE_ACESSO, useAcessoStudio } from '@/hooks/useAcessoStudio';
import { reais, studioPlano, type AcessoStudio, type MinhaTela } from '@/services/studioPlano.service';

const TELAS = 'studio-minhas-telas';
const amarelo = 'inline-flex items-center justify-center gap-2 rounded-xl bg-[#FFD400] px-5 py-3 font-extrabold text-[#22004A] transition hover:brightness-105 disabled:opacity-60';
const campo = 'h-11 w-full rounded-lg border border-white/20 bg-[#0b0320] px-3 text-white placeholder:text-slate-400 focus:border-[#FFD400] focus:outline-none';

/** Quantas telas contratar: mostra o valor antes e gera o PIX. */
function Contratar({ acesso }: { acesso: AcessoStudio }) {
  const cache = useQueryClient();
  const [qtd, setQtd] = useState(1);
  const [ocupado, setOcupado] = useState(false);
  const aberta = acesso.faturas?.find((f) => f.tipo === 'TELAS');
  const unidade = acesso.valor_tela ?? 0;
  const contratar = async () => {
    setOcupado(true);
    try {
      if (!acesso.painel_telas) await studioPlano.ativarPainelTelas();
      await studioPlano.contratarTelas(qtd);
      await cache.invalidateQueries({ queryKey: [CHAVE_ACESSO] });
    } catch (e) { toast.error((e as Error).message); } finally { setOcupado(false); }
  };
  if (aberta) return (
    <div className="rounded-2xl border border-[#FFD400]/40 bg-[#FFD400]/5 p-5">
      <PagamentoMensalidade key={aberta.conta_id} contaId={aberta.conta_id} valor={aberta.valor} titulo={aberta.telas === 1 ? '1 tela' : `${aberta.telas} telas`} />
    </div>
  );
  return (
    <div className="rounded-2xl bg-[#3a0f8f] p-5 text-white" data-testid="contratar-telas">
      <p className="text-lg font-extrabold">Quantas telas você quer?</p>
      <div className="mt-3 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-3 rounded-xl bg-[#22004A] p-1.5">
          <button type="button" aria-label="Menos uma tela" disabled={qtd <= 1} onClick={() => setQtd(qtd - 1)} className="rounded-lg p-2 hover:bg-white/10 disabled:opacity-40"><Minus className="h-5 w-5" /></button>
          <span className="w-8 text-center text-xl font-extrabold tabular-nums">{qtd}</span>
          <button type="button" aria-label="Mais uma tela" disabled={qtd >= 50} onClick={() => setQtd(qtd + 1)} className="rounded-lg p-2 hover:bg-white/10"><Plus className="h-5 w-5" /></button>
        </div>
        <p className="text-sm text-[#e3d4ff]">Agora: <b className="text-white">{reais(qtd * unidade)}</b><br />Sua mensalidade passa a ser <b className="text-white">{reais((acesso.valor_mensal ?? 0) + qtd * unidade)}</b></p>
        <button type="button" disabled={ocupado} onClick={() => void contratar()} className={amarelo}>{ocupado && <Loader2 className="h-4 w-4 animate-spin" />}Gerar o PIX</button>
      </div>
    </div>
  );
}

function NovaTela({ livres }: { livres: number }) {
  const cache = useQueryClient();
  const [nome, setNome] = useState('');
  const [local, setLocal] = useState('');
  const [emPe, setEmPe] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const criar = async (e: FormEvent) => {
    e.preventDefault();
    setOcupado(true);
    try {
      await studioPlano.criarTela(nome.trim(), local.trim(), emPe);
      toast.success('Tela criada. Agora conecte a TV.');
      setNome(''); setLocal('');
      await Promise.all([cache.invalidateQueries({ queryKey: [CHAVE_ACESSO] }), cache.invalidateQueries({ queryKey: [TELAS] })]);
    } catch (er) { toast.error((er as Error).message); } finally { setOcupado(false); }
  };
  return (
    <form onSubmit={criar} className="space-y-3 rounded-2xl border border-[#25D366]/40 bg-[#25D366]/10 p-5" data-testid="nova-tela">
      <p className="text-lg font-extrabold text-white">Crie a sua tela <span className="text-sm font-semibold text-[#7dffb0]">({livres} {livres === 1 ? 'disponível' : 'disponíveis'})</span></p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-semibold text-slate-200">Nome da tela<input required minLength={2} value={nome} onChange={(e) => setNome(e.target.value)} placeholder="TV do balcão" className={`${campo} mt-1`} /></label>
        <label className="text-sm font-semibold text-slate-200">Onde ela fica<input value={local} onChange={(e) => setLocal(e.target.value)} placeholder="Loja do centro" className={`${campo} mt-1`} /></label>
      </div>
      <div className="flex flex-wrap gap-2">
        {[{ v: false, t: 'TV deitada', i: MonitorPlay }, { v: true, t: 'TV em pé', i: Smartphone }].map(({ v, t, i: I }) => (
          <button key={t} type="button" aria-pressed={emPe === v} onClick={() => setEmPe(v)} className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold ${emPe === v ? 'border-[#FFD400] bg-[#FFD400]/15 text-white' : 'border-white/20 text-slate-300'}`}><I className="h-4 w-4" />{t}</button>
        ))}
        <button type="submit" disabled={ocupado} className={`${amarelo} ml-auto py-2`}>{ocupado && <Loader2 className="h-4 w-4 animate-spin" />}Criar tela</button>
      </div>
    </form>
  );
}

function CartaoDaTela({ tela }: { tela: MinhaTela }) {
  const cache = useQueryClient();
  const [codigo, setCodigo] = useState('');
  const [excluir, setExcluir] = useState(false);
  const [conectar, setConectar] = useState(!tela.ja_conectou);
  const fazer = async (f: () => Promise<unknown>, ok: string) => {
    try { await f(); toast.success(ok); await Promise.all([cache.invalidateQueries({ queryKey: [TELAS] }), cache.invalidateQueries({ queryKey: [CHAVE_ACESSO] })]); }
    catch (e) { toast.error((e as Error).message); }
  };
  return (
    <article className="space-y-4 rounded-2xl border border-white/10 bg-white/5 p-5" data-testid="minha-tela">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-lg font-extrabold text-white">{tela.nome}</h3>
          <p className="text-sm text-slate-300">{tela.local ? `${tela.local} · ` : ''}{tela.em_pe ? 'em pé' : 'deitada'} · <span className={tela.ligada ? 'text-[#7dffb0]' : 'text-slate-400'}>{tela.bloqueada ? 'pausada por falta de pagamento' : tela.ligada ? 'ligada' : tela.ja_conectou ? 'desligada' : 'falta conectar a TV'}</span></p>
        </div>
        {excluir ? (
          <span className="flex shrink-0 gap-2 text-sm"><button type="button" onClick={() => void fazer(() => studioPlano.excluirTela(tela.id), 'Tela excluída.')} className="rounded-lg bg-rose-600 px-3 py-1.5 font-bold text-white">Excluir</button><button type="button" onClick={() => setExcluir(false)} className="rounded-lg border border-white/20 px-3 py-1.5 text-slate-200">Manter</button></span>
        ) : <button type="button" aria-label={`Excluir ${tela.nome}`} onClick={() => setExcluir(true)} className="shrink-0 rounded-lg p-2 text-slate-300 hover:bg-white/10"><Trash2 className="h-4 w-4" /></button>}
      </div>

      {tela.midias.length ? (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {tela.midias.map((m) => (
            <li key={m.id} className="group relative overflow-hidden rounded-lg bg-black">
              {/video/i.test(m.tipo) ? <video src={m.url} muted playsInline preload="metadata" className="aspect-square w-full object-contain" /> : <img src={m.url} alt={m.nome} loading="lazy" className="aspect-square w-full object-contain" />}
              <button type="button" aria-label={`Tirar ${m.nome} da tela`} onClick={() => void fazer(() => studioPlano.tirarDaTela(tela.id, m.id), 'Saiu da tela.')} className="absolute right-1 top-1 rounded-md bg-black/80 p-1.5 text-white hover:bg-rose-600"><Trash2 className="h-3.5 w-3.5" /></button>
            </li>
          ))}
        </ul>
      ) : <p className="text-sm text-slate-300">Nada passando ainda. Crie um vídeo e, ao salvar, escolha esta tela.</p>}

      <div className="flex flex-wrap gap-3 text-sm">
        <Link to="/studio/video" className="rounded-lg bg-[#5D1BFF] px-3 py-2 font-bold text-white">Criar vídeo</Link>
        <button type="button" onClick={() => setConectar(!conectar)} aria-expanded={conectar} className="rounded-lg border border-white/20 px-3 py-2 font-semibold text-slate-200">Conectar a TV</button>
      </div>
      {conectar && (
        <div className="space-y-3 rounded-xl bg-[#0b0320] p-4 text-sm text-slate-200">
          <p>Instale o aplicativo Sobre Mídia Player na TV ou no aparelho Android, entre com o mesmo e-mail e senha daqui e escolha <b>{tela.nome}</b>.</p>
          <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); void fazer(() => studioPlano.parearTela(codigo.trim().toUpperCase(), tela.id), 'TV conectada.').then(() => setCodigo('')); }}>
            <label className="min-w-40 flex-1 font-semibold">A TV mostrou um código? Digite aqui<input required value={codigo} onChange={(e) => setCodigo(e.target.value)} className={`${campo} mt-1 uppercase`} /></label>
            <button type="submit" className="h-11 rounded-lg bg-[#FFD400] px-4 font-bold text-[#22004A]">Conectar</button>
          </form>
        </div>
      )}
    </article>
  );
}

/** F-492: tela exclusiva do upgrade (explica e vende) e, depois da contratação, o painel das telas do assinante. */
export default function TelasPage() {
  const { data: a, isLoading } = useAcessoStudio();
  const cache = useQueryClient();
  const ir = useNavigate();
  const [abrindo, setAbrindo] = useState(false);
  const telas = useQuery({ queryKey: [TELAS], queryFn: studioPlano.minhasTelas, enabled: !!a?.assinante && !!a.painel_telas, refetchInterval: 30_000 });
  if (isLoading) return <Loader2 className="m-10 h-6 w-6 animate-spin text-[#B04DFF]" />;
  if (!a?.assinante) return <Navigate to="/studio" replace />;

  const verParceiros = async () => {
    setAbrindo(true);
    try {
      if (!a.painel_telas) { await studioPlano.ativarPainelTelas(); await cache.invalidateQueries({ queryKey: [CHAVE_ACESSO] }); }
      ir('/portal/pontos-parceiros');
    } catch (e) { toast.error((e as Error).message); setAbrindo(false); }
  };
  const temTelas = !!a.telas_contratadas || !!telas.data?.length;

  return (
    <div className="mx-auto max-w-5xl space-y-8" data-testid="studio-telas">
      {temTelas ? (
        <>
          <h1 className="text-2xl font-extrabold text-white">Minhas telas</h1>
          {(a.telas_livres ?? 0) > 0 && <NovaTela livres={a.telas_livres!} />}
          {telas.isLoading ? <Loader2 className="h-6 w-6 animate-spin text-[#B04DFF]" /> : <div className="grid gap-4 lg:grid-cols-2">{telas.data?.map((t) => <CartaoDaTela key={t.id} tela={t} />)}</div>}
          <Contratar acesso={a} />
        </>
      ) : (
        <>
          <section className="grid gap-8 rounded-3xl bg-[#3a0f8f] p-6 md:grid-cols-[1fr_auto] md:items-center md:p-10">
            <div>
              <h1 className="max-w-[18ch] text-balance text-3xl font-extrabold leading-tight text-white md:text-5xl">O vídeo que você cria aqui passa na TV da sua loja</h1>
              <p className="mt-4 max-w-[56ch] text-lg text-[#e3d4ff]">Mudou o preço? Troque no Studio e a TV atualiza sozinha. Cada tela custa {reais(a.valor_tela)} por mês, somados à sua mensalidade.</p>
            </div>
            <TvAnimada className="mx-auto w-36 md:w-44" />
          </section>
          <section>
            <h2 className="text-xl font-extrabold text-white">Como funciona</h2>
            <ol className="mt-4 divide-y divide-white/10 text-slate-200">
              {[['Contrate a tela', 'Pague o PIX e ela é liberada na hora.'], ['Conecte a TV', 'Instale o Sobre Mídia Player na TV ou em um aparelho Android e entre com este mesmo login.'], ['Envie do Studio', 'Ao salvar o vídeo, escolha em qual tela ele passa.'], ['Troque quando quiser', 'Tire, inclua e atualize pelo celular ou pelo computador.']].map(([t, d], i) => (
                <li key={t} className="flex gap-4 py-4"><span className="w-8 shrink-0 text-2xl font-extrabold text-[#FFD400]">{i + 1}</span><span><b className="text-white">{t}</b><br />{d}</span></li>
              ))}
            </ol>
          </section>
          <Contratar acesso={a} />
        </>
      )}

      <section id="parceiros" className="flex scroll-mt-24 flex-col gap-5 rounded-3xl border border-[#FFD400]/40 bg-[#22004A] p-6 md:flex-row md:items-center md:p-8">
        <MapPin className="h-12 w-12 shrink-0 fill-[#FFD400] text-[#22004A]" />
        <div className="flex-1">
          <h2 className="text-2xl font-extrabold text-white">Anuncie nas telas da Sobre Mídia na sua região</h2>
          <p className="mt-2 max-w-[60ch] text-slate-200">Seu vídeo passa em telas que já estão funcionando em outros comércios. Cada ponto parceiro tem o seu próprio valor, e você só paga os que escolher.</p>
        </div>
        <button type="button" disabled={abrindo} onClick={() => void verParceiros()} className={amarelo}>{abrindo && <Loader2 className="h-4 w-4 animate-spin" />}Ver pontos parceiros</button>
      </section>
    </div>
  );
}
