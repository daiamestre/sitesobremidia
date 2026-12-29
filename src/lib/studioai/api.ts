// SOBRE MÍDIA STUDIO AI — acesso do navegador: lê as tabelas (RLS) e muda tudo por funções do banco ou pela Edge Function
// studio-ai (a chave da OpenAI nunca passa por aqui). Salvar e publicar reaproveitam os caminhos oficiais:
// cliente_assets + análise de conteúdo + playlists do portal (anunciante) e media + playlist_items (equipe).
import SparkMD5 from 'spark-md5';
import { supabase } from '@/integrations/supabase/client';
import { lerErroDaFuncao } from '@/lib/erroDaFuncao';
import { uploadToR2 } from '@/lib/r2Upload';
import { playlistClienteService } from '@/modules/crm/services/playlistCliente.service';
import { studioPlano } from '@/services/studioPlano.service';
import type { ModeloDeArte } from '@/lib/studio/modelos';
import type { VideoGravado } from '@/lib/studio/video';
import { guardarNaPasta, type PastaDaGaleria } from '@/lib/galeria';

type Resposta<T> = Promise<{ data: T | null; error: { message: string } | null }>;
interface Consulta<T> extends PromiseLike<{ data: T[] | null; error: { message: string } | null }> {
  eq(c: string, v: unknown): Consulta<T>; in(c: string, v: unknown[]): Consulta<T>; order(c: string, o: { ascending: boolean }): Consulta<T>;
  limit(n: number): Consulta<T>; maybeSingle(): Resposta<T>;
}
// o cliente gerado (types.ts) ainda não conhece as tabelas novas: o acesso fica tipado aqui
const db = supabase as unknown as {
  from<T>(t: string): { select(c: string): Consulta<T>; insert(v: unknown): { select(c: string): { single(): Resposta<T> } } };
  rpc<T>(f: string, args?: Record<string, unknown>): Resposta<T>;
};
async function rpc<T>(f: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await db.rpc<T>(f, args);
  if (error) throw new Error(error.message);
  return data as T;
}

/** paga = todos menos owner/ADM (F-219): 1 crédito (R$ 4,99) por criação com IA. */
export interface MeuSaldo { cliente: string | null; admin: boolean; pode: boolean; paga: boolean; saldo: number; reservado: number; preco_centavos: number; habilitado: boolean }
export interface Projeto { id: string; modelo_id: string; nome: string; formato: '16:9' | '9:16'; dados: Partial<ModeloDeArte> & Record<string, unknown>; miniatura_url: string | null; atualizado_em: string }
export interface Conversa { id: string; titulo: string; cliente_id: string | null; atualizado_em: string }
export type StatusJob = 'AGUARDANDO' | 'RESERVANDO' | 'PROCESSANDO' | 'CONCLUIDO' | 'FALHA' | 'CANCELADO' | 'ESTORNO_PENDENTE' | 'ESTORNADO';
export interface Job { id: string; conversa_id: string; tipo: 'gerar' | 'editar'; status: StatusJob; prompt_original: string; prompt_enviado: string; parametros: { proporcao: string; qualidade: string; transparente: boolean }; modelo: string; referencias: string[]; origem_imagem_id: string | null; cobrar: boolean; creditos: number; erro: string | null; criado_em: string; concluido_em: string | null }
export interface ImagemIA { id: string; job_id: string; conversa_id: string; versao_de: string | null; url: string; largura: number; altura: number; bytes: number; alfa: 'verificado' | 'ausente' | 'nao_verificado'; modelo: string; criado_em: string }
export interface Movimento { id: string; tipo: string; quantidade: number; saldo_apos: number; reservado_apos: number; motivo: string | null; job_id: string | null; criado_em: string }

export const brl = (centavos: number) => (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const EM_ANDAMENTO: StatusJob[] = ['AGUARDANDO', 'RESERVANDO', 'PROCESSANDO', 'ESTORNO_PENDENTE'];

export const meuSaldo = () => rpc<MeuSaldo>('studio_ai_meu_saldo');

// ---------------------------------------------------------------- modelos novos do catálogo (owner/ADM criam; todos usam)
export async function modelosDaEmpresa(): Promise<Array<ModeloDeArte & { daEmpresa: true; ativo: boolean }>> {
  const { data } = await db.from<{ id: string; dados: ModeloDeArte; ativo: boolean }>('studio_modelos').select('id, dados, ativo').order('atualizado_em', { ascending: false }).limit(500);
  return (data ?? []).map((m) => ({ ...m.dados, id: m.id, daEmpresa: true as const, ativo: m.ativo }));
}
export const salvarModelo = (id: string, dados: ModeloDeArte) => rpc<string>('studio_modelo_salvar', { p_id: id, p_dados: dados });
export const arquivarModelo = (id: string) => rpc('studio_modelo_arquivar', { p_id: id });

// ---------------------------------------------------------------- projetos do editor
export async function listarProjetos(): Promise<Projeto[]> {
  const { data, error } = await db.from<Projeto>('studio_projetos').select('*').order('atualizado_em', { ascending: false }).limit(100);
  if (error) throw new Error(error.message);
  return data ?? [];
}
export async function obterProjeto(id: string): Promise<Projeto | null> {
  const { data } = await db.from<Projeto>('studio_projetos').select('*').eq('id', id).maybeSingle();
  return data;
}
export const salvarProjeto = (p: { id: string | null; modeloId: string; nome: string; formato: string; dados: Partial<ModeloDeArte> | Record<string, unknown>; miniatura: string | null }) =>
  rpc<string>('studio_projeto_salvar', { p_id: p.id, p_modelo: p.modeloId, p_nome: p.nome, p_formato: p.formato, p_dados: p.dados, p_miniatura: p.miniatura });
export const apagarProjeto = (id: string) => rpc('studio_projeto_apagar', { p_id: id });

// ---------------------------------------------------------------- criação com IA
export async function listarConversas(): Promise<Conversa[]> {
  const { data, error } = await db.from<Conversa>('studio_ai_conversas').select('id, titulo, cliente_id, atualizado_em').order('atualizado_em', { ascending: false }).limit(60);
  if (error) throw new Error(error.message);
  return data ?? [];
}
export async function obterConversa(id: string): Promise<{ jobs: Job[]; imagens: ImagemIA[] }> {
  const [j, i] = await Promise.all([
    db.from<Job>('studio_ai_jobs').select('*').eq('conversa_id', id).order('criado_em', { ascending: true }),
    db.from<ImagemIA>('studio_ai_imagens').select('*').eq('conversa_id', id).order('criado_em', { ascending: true }),
  ]);
  if (j.error) throw new Error(j.error.message);
  return { jobs: j.data ?? [], imagens: i.data ?? [] };
}
export async function ultimasImagens(): Promise<ImagemIA[]> {
  const { data } = await db.from<ImagemIA>('studio_ai_imagens').select('*').order('criado_em', { ascending: false }).limit(60);
  return data ?? [];
}

async function chamarFuncao<T>(corpo: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke('studio-ai', { body: corpo });
  if (error) {
    // a função devolve { error } com status 4xx: o texto vem no corpo da resposta (sem internet/5xx viram frase clara)
    const e = await lerErroDaFuncao(error, data, 'Não foi possível falar com a IA agora. Tente de novo.');
    if (e.corpo?.sem_creditos) throw new SemCreditos(e.mensagem);
    throw new Error(e.mensagem);
  }
  return data as T;
}
export class SemCreditos extends Error {}

export interface PedidoIA { motor?: 'openai' | 'cloudflare'; largura?: number; altura?: number; agenteVersao?: number | null; conversaId: string | null; prompt: string; promptOriginal: string; proporcao: 'quadrado' | 'horizontal' | 'vertical'; qualidade: 'low' | 'medium' | 'high'; transparente: boolean; referencias: string[]; origemImagemId: string | null }
export const gerarImagem = (p: PedidoIA) => chamarFuncao<{ job_id: string; conversa_id: string }>({
  acao: 'gerar', conversa_id: p.conversaId, prompt: p.prompt, prompt_original: p.promptOriginal, proporcao: p.proporcao, qualidade: p.qualidade,
  transparente: p.transparente, referencias: p.referencias, origem_imagem_id: p.origemImagemId, chave: crypto.randomUUID(),
  motor: p.motor ?? 'cloudflare', largura: p.largura, altura: p.altura, agente_versao: p.agenteVersao ?? null,
});
/** F-220: o Agente Analista de Referências (no banco da SOBRE MÍDIA, roda na Cloudflare) lê a imagem e escreve o prompt. */
export interface AnaliseDoAgente { prompt: string; textos: string[]; observacoes: string; avisos: string[]; agente_versao: number; width: number; height: number; provedor?: string }
export const analisarReferencia = (referenciaUrl: string, largura: number, altura: number, pedido: string | null) =>
  chamarFuncao<AnaliseDoAgente>({ acao: 'analisar_referencia', referencia_url: referenciaUrl, largura, altura, pedido });
export interface AgenteDoStudio { slug: string; versao: number; nome: string; modelo: string; instrucoes: string; criado_em: string }
export async function agenteAtivo(slug = 'analista-referencias'): Promise<AgenteDoStudio | null> {
  const { data } = await db.from<AgenteDoStudio>('studio_agentes').select('slug, versao, nome, modelo, instrucoes, criado_em').eq('slug', slug).eq('ativo', true).maybeSingle();
  return data;
}
export const salvarAgente = (slug: string, instrucoes: string) => rpc<number>('studio_agente_salvar', { p_slug: slug, p_instrucoes: instrucoes });
export const sugerirPrompt = (texto: string) => chamarFuncao<{ prompt: string | null; dicas: string[]; aviso: string | null }>({ acao: 'melhorar_prompt', texto });

// ---------------------------------------------------------------- créditos (PIX pelo mesmo caminho das playlists)
export const comprarCreditos = (quantidade: number) => rpc<{ compra_id: string; cobranca_id: string; codigo: string; valor_centavos: number }>('studio_ai_comprar_creditos', { p_quantidade: quantidade });
export const confirmarCompra = (compraId: string) => rpc<{ creditado: boolean; quantidade?: number; status?: string }>('studio_ai_confirmar_compra', { p_compra: compraId });
export const creditarManual = (clienteId: string, quantidade: number, motivo: string) => rpc('studio_ai_creditar_manual', { p_cliente: clienteId, p_quantidade: quantidade, p_motivo: motivo });
export const salvarConfig = (cfg: Record<string, unknown>) => rpc('studio_ai_salvar_config', { p_cfg: cfg });
export async function extrato(): Promise<Movimento[]> {
  const { data } = await db.from<Movimento>('studio_ai_movimentos').select('*').order('criado_em', { ascending: false }).limit(200);
  return data ?? [];
}
export async function comprasPendentes(): Promise<Array<{ id: string; quantidade: number; valor_centavos: number; conta_receber_id: string; status: string; criado_em: string }>> {
  const { data } = await db.from<{ id: string; quantidade: number; valor_centavos: number; conta_receber_id: string; status: string; criado_em: string }>('studio_ai_compras')
    .select('*').eq('status', 'PENDENTE').order('criado_em', { ascending: false }).limit(10);
  return data ?? [];
}
export async function carteirasDaEmpresa(): Promise<Array<{ id: string; cliente_id: string; saldo: number; reservado: number; nome: string }>> {
  const { data } = await db.from<{ id: string; cliente_id: string; saldo: number; reservado: number }>('studio_ai_carteiras').select('id, cliente_id, saldo, reservado').order('saldo', { ascending: false }).limit(300);
  const ids = (data ?? []).map((c) => c.cliente_id);
  // o nome do anunciante fica em empresas (cliente_id → nome fantasia / razão social)
  const { data: nomes } = ids.length ? await supabase.from('empresas').select('cliente_id, razao_social, nome_fantasia').in('cliente_id', ids) : { data: [] };
  const mapa = new Map((nomes ?? []).map((n: { cliente_id: string; razao_social?: string | null; nome_fantasia?: string | null }) => [n.cliente_id, n.nome_fantasia || n.razao_social || n.cliente_id]));
  return (data ?? []).map((c) => ({ ...c, nome: String(mapa.get(c.cliente_id) ?? c.cliente_id) }));
}

/** Anunciantes da empresa (nome em empresas), para o dono/ADM escolher a quem dar cortesia. */
export async function clientesDaEmpresa(): Promise<Array<{ id: string; nome: string }>> {
  const { data } = await supabase.from('empresas').select('cliente_id, nome_fantasia, razao_social').not('cliente_id', 'is', null).is('deleted_at', null).limit(1000);
  return ((data ?? []) as Array<{ cliente_id: string; nome_fantasia: string | null; razao_social: string | null }>)
    .map((e) => ({ id: e.cliente_id, nome: e.nome_fantasia || e.razao_social || e.cliente_id }))
    .sort((x, y) => x.nome.localeCompare(y.nome, 'pt-BR'));
}

// ---------------------------------------------------------------- salvar nas mídias e publicar (caminhos oficiais)
export interface Salvo { tipo: 'cliente_assets' | 'media'; id: string; url: string; /** segundos na playlist (vídeo: a duração dele) */ duracao: number; video?: boolean; formato?: string; /** a mesma arte já estava salva: não criou cópia */ repetido?: boolean }

/** MD5 do arquivo (o mesmo `file_hash` que o envio de mídias do site grava; o Player confere o arquivo baixado por ele). */
export async function md5DoArquivo(b: Blob): Promise<string> {
  const s = new SparkMD5.ArrayBuffer();
  const passo = 4 * 1024 * 1024;
  for (let i = 0; i < b.size; i += passo) s.append(await b.slice(i, i + passo).arrayBuffer());
  return s.end();
}

// a mesma arte salva de novo (Salvar, Publicar, outra tela) reaproveita a mídia: nada de cópias soltas na galeria
const jaSalvos = new Map<string, Salvo>();

/**
 * Envia a arte (PNG) ou o VÍDEO animado (F-225) ao R2 (pasta do usuário) e registra como mídia: anunciante → Minhas
 * Mídias (com análise; vídeo leva 3 quadros para o robô); equipe → Mídias (vídeo passa pela compressão do site).
 * Com `pasta`, a mídia entra na galeria da pessoa, na mesma pasta do modelo do Studio.
 * F-229: a arte igual (mesmo MD5) já salva devolve a mesma mídia, sem criar cópia.
 */
export async function salvarNasMidias(o: { userId: string; clienteId: string | null; png?: Blob; video?: VideoGravado; nome: string; largura: number; altura: number; formato: string; pasta?: PastaDaGaleria | null }): Promise<Salvo> {
  const arquivo = o.video?.video ?? o.png;
  if (!arquivo) throw new Error('Nada para salvar.');
  const mime = o.video?.mime ?? 'image/png';
  const duracao = o.video ? Math.max(1, Math.ceil(o.video.duracaoMs / 1000)) : 10;
  const hash = await md5DoArquivo(arquivo);
  const chave = `${o.userId}:${o.clienteId ?? '-'}:${hash}`;
  const antes = jaSalvos.get(chave);
  if (antes) return { ...antes, repetido: true };
  if (!o.clienteId) {
    const { data: igual } = await supabase.from('media').select('id, file_url').eq('user_id', o.userId).eq('file_hash', hash).limit(1).maybeSingle();
    if (igual) {
      const m = igual as { id: string; file_url: string };
      const s: Salvo = { tipo: 'media', id: m.id, url: m.file_url, duracao, video: !!o.video, formato: o.formato };
      jaSalvos.set(chave, s);
      if (o.pasta) { try { await guardarNaPasta(o.userId, 'media', s.id, o.pasta); } catch { /* a pasta é só organização */ } }
      return { ...s, repetido: true };
    }
  }
  const base = `${o.userId}/studio/${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const { publicUrl, filePath } = await uploadToR2(arquivo, `${base}.${o.video?.ext ?? 'png'}`, mime, o.userId, { preventOverwrite: true });
  const quadros: string[] = [];
  for (const [i, q] of (o.video?.quadros ?? []).entries()) quadros.push((await uploadToR2(q, `${base}-quadro${i + 1}.jpg`, 'image/jpeg', o.userId, { preventOverwrite: true })).publicUrl);
  const capa = quadros[quadros.length - 1] ?? publicUrl;
  let salvo: Salvo;
  if (o.clienteId) {
    const tenant = (await supabase.rpc('get_user_tenant_id')).data as string;
    const { data, error } = await supabase.from('cliente_assets').insert({
      cliente_id: o.clienteId, empresa_operadora_id: tenant, nome: o.nome.slice(0, 120), tipo: o.video ? 'video' : 'imagem', mime_type: mime, object_url: publicUrl,
      tamanho: arquivo.size, largura: o.largura, altura: o.altura, tags: ['studio-ai'], usuario_id: o.userId,
      ...(o.video ? { duracao, quadros } : {}),
    } as never).select('id').single();
    if (error || !data) throw new Error(error?.message || 'Não foi possível salvar em Minhas Mídias.');
    const id = (data as { id: string }).id;
    void supabase.functions.invoke('analisar-midia', { body: { asset_id: id } });
    salvo = { tipo: 'cliente_assets', id, url: publicUrl, duracao, video: !!o.video, formato: o.formato };
  } else {
    const { data, error } = await supabase.from('media').insert({
      user_id: o.userId, name: o.nome.slice(0, 120), file_path: filePath, file_url: publicUrl, file_type: o.video ? 'video' : 'image', file_size: arquivo.size,
      mime_type: mime, aspect_ratio: o.formato, thumbnail_url: capa, file_hash: hash, ...(o.video ? { duration_ms: o.video.duracaoMs } : {}),
    } as never).select('id').single();
    if (error || !data) throw new Error(error?.message || 'Não foi possível salvar nas mídias.');
    const id = (data as { id: string }).id;
    // vídeo: mesma compressão dos vídeos enviados pelo site (deixa leve para as telas)
    if (o.video) void supabase.functions.invoke('process-media', { body: { media_id: id, file_url: publicUrl, file_path: filePath, file_type: mime, file_size: arquivo.size, user_id: o.userId } });
    salvo = { tipo: 'media', id, url: publicUrl, duracao, video: !!o.video, formato: o.formato };
  }
  jaSalvos.set(chave, salvo);
  if (o.pasta) {
    try { await guardarNaPasta(o.userId, salvo.tipo, salvo.id, o.pasta); } catch (e) { console.warn('[galeria] não foi possível pôr na pasta:', e); }
  }
  return salvo;
}

export interface Destino { id: string; nome: string; detalhe?: string; /** telas: em pé (portrait) ou deitada */ orientacao?: 'portrait' | 'landscape'; online?: boolean; playlist?: string | null; playlistId?: string | null; /** tela do próprio assinante do Studio (F-492) */ propria?: boolean }

/** Formato da arte que a tela mostra inteira: tela em pé → 9:16; deitada → 16:9. */
export const formatoDaTela = (orientacao?: string | null) => (orientacao === 'portrait' ? '9:16' : '16:9');
const ONLINE_MS = 5 * 60_000;

/** Playlists e telas em que o usuário pode publicar (equipe: TODAS as telas, inclusive as que ainda não têm playlist). */
export async function destinos(clienteId: string | null): Promise<{ playlists: Destino[]; telas: Destino[] }> {
  if (clienteId) {
    const [pls, pontos, proprias] = await Promise.all([
      playlistClienteService.listarPlaylists(), playlistClienteService.listarPontosContratados(), studioPlano.minhasTelas().catch(() => []),
    ]);
    return {
      playlists: pls.map((p) => ({ id: p.id, nome: p.nome, detalhe: `${p.itens?.length ?? 0} mídia(s)` })),
      telas: [
        ...proprias.map((t): Destino => ({ id: t.id, nome: t.nome, detalhe: t.local || 'Sua tela', orientacao: t.em_pe ? 'portrait' : 'landscape', online: t.ligada, propria: true })),
        ...pontos.map((t): Destino => ({ id: t.ponto_id, nome: t.nome, detalhe: [t.cidade, t.estado].filter(Boolean).join(' / ') || `${t.quantidade_telas} tela(s)` })),
      ],
    };
  }
  const [{ data: pls }, { data: telas }] = await Promise.all([
    supabase.from('playlists').select('id, name').order('name').limit(300),
    supabase.from('screens').select('id, name, playlist_id, orientation, last_ping_at').order('name').limit(300),
  ]);
  const nomes = new Map((pls ?? []).map((p: { id: string; name: string }) => [p.id, p.name]));
  const agora = Date.now();
  type Tela = { id: string; name: string; playlist_id: string | null; orientation: string | null; last_ping_at: string | null };
  return {
    playlists: (pls ?? []).map((p: { id: string; name: string }) => ({ id: p.id, nome: p.name })),
    telas: ((telas ?? []) as Tela[]).map((t): Destino => ({
      id: t.id, nome: t.name, orientacao: t.orientation === 'portrait' ? 'portrait' : 'landscape',
      online: !!t.last_ping_at && agora - new Date(t.last_ping_at).getTime() < ONLINE_MS,
      playlist: t.playlist_id ? nomes.get(t.playlist_id) ?? 'Playlist da tela' : null, playlistId: t.playlist_id,
      detalhe: t.playlist_id ? `Entra na playlist que já passa: ${nomes.get(t.playlist_id) ?? 'da tela'}` : 'Sem playlist: o Studio cria uma para ela',
    })),
  };
}

export interface ResultadoPublicacao { ok: boolean; mensagem: string; cobrancaId?: string; valor?: number; playlistId?: string; telaId?: string; /** mídia que a tela vai registrar na exibição */ midiaId?: string }

/**
 * Anunciante: regra oficial de mídias da playlist (grátis/cortesia/paga por PIX). Equipe: item no fim da playlist da tela
 * (F-229: tela sem playlist ganha uma, na orientação dela; a mesma mídia não entra duas vezes) e o aviso ao Player é o
 * mesmo do "Salvar" das Playlists (playlists.updated_at); o Player também lê playlist_items em tempo real e a cada 60 s.
 */
export async function publicar(salvo: Salvo, destino: { tipo: 'playlist' | 'tela'; id: string; nome: string; propria?: boolean }): Promise<ResultadoPublicacao> {
  if (salvo.tipo === 'cliente_assets') {
    if (destino.propria) {
      const { data, error } = await (supabase as unknown as { rpc(f: string, a: unknown): Resposta<{ ja_estava: boolean; media_id: string }> })
        .rpc('studio_publicar_na_minha_tela', { p_asset_id: salvo.id, p_screen_id: destino.id });
      if (error || !data) throw new Error(error?.message || 'Não foi possível enviar para a sua tela.');
      return { ok: true, mensagem: data.ja_estava ? 'Esta mídia já estava na sua tela.' : 'Mídia enviada para a sua tela.', telaId: destino.id, midiaId: data.media_id };
    }
    let playlistId = destino.id;
    if (destino.tipo === 'tela') {
      const pls = await playlistClienteService.listarPlaylists();
      const ligada = pls.find((p) => (p.pontos ?? []).some((pt) => pt.ponto_id === destino.id));
      if (ligada) playlistId = ligada.id;
      else {
        playlistId = await playlistClienteService.criarPlaylist(`Studio – ${destino.nome}`.slice(0, 60), 'Criada pelo Studio AI');
        await playlistClienteService.vincularPontos(playlistId, [destino.id]);
      }
    }
    const r = await playlistClienteService.adicionarMidia(playlistId, salvo.id, salvo.duracao);
    return r.cobrado
      ? { ok: false, mensagem: r.mensagem ?? 'Esta mídia tem custo na playlist.', cobrancaId: r.cobrancaId, valor: r.valor, playlistId }
      : { ok: true, mensagem: r.mensagem ?? 'Mídia adicionada à playlist.', playlistId };
  }
  let playlistId = destino.id;
  if (destino.tipo === 'tela') {
    const { data: tela } = await supabase.from('screens').select('playlist_id, orientation').eq('id', destino.id).maybeSingle();
    const t = tela as { playlist_id?: string | null; orientation?: string | null } | null;
    if (!t) throw new Error('Tela não encontrada.');
    if (t.playlist_id) playlistId = t.playlist_id;
    else {
      const { data: { user } } = await supabase.auth.getUser();
      const { data: nova, error: e1 } = await supabase.from('playlists').insert({
        user_id: user?.id, name: `Studio – ${destino.nome}`.slice(0, 80), description: 'Criada pelo SOBRE MÍDIA Studio',
        resolution: t.orientation === 'portrait' ? '9x16' : '16x9',
      } as never).select('id').single();
      if (e1 || !nova) throw new Error(e1?.message || 'Não foi possível criar a playlist da tela.');
      playlistId = (nova as { id: string }).id;
      const { error: e2 } = await supabase.from('screens').update({ playlist_id: playlistId } as never).eq('id', destino.id);
      if (e2) throw new Error(`Não foi possível ligar a playlist à tela: ${e2.message}`);
    }
  }
  const { data: ja } = await supabase.from('playlist_items').select('id').eq('playlist_id', playlistId).eq('media_id', salvo.id).limit(1).maybeSingle();
  if (!ja) {
    const { data: ultimo } = await supabase.from('playlist_items').select('position').eq('playlist_id', playlistId).order('position', { ascending: false }).limit(1).maybeSingle();
    const { error } = await supabase.from('playlist_items').insert({ playlist_id: playlistId, media_id: salvo.id, position: ((ultimo as { position?: number } | null)?.position ?? -1) + 1, duration: salvo.duracao } as never);
    if (error) throw new Error(error.message);
  }
  // mesmo aviso do fn_save_playlist_items: o Player recarrega na hora
  const agora = new Date().toISOString();
  await supabase.from('playlists').update({ updated_at: agora, last_modified: agora } as never).eq('id', playlistId);
  const oQue = salvo.video ? 'Vídeo' : 'Imagem';
  return { ok: true, mensagem: ja ? `${oQue} já estava na playlist.` : `${oQue} adicionado(a) à playlist.`, playlistId, telaId: destino.tipo === 'tela' ? destino.id : undefined };
}

/** F-229: prova real de que a tela EXIBIU a mídia (registro de exibição que o próprio Player envia), desde `desde`. */
export async function exibidaNaTela(mediaId: string, telaId: string, desde: string): Promise<string | null> {
  const { data } = await supabase.from('playback_logs').select('started_at').eq('screen_id', telaId).eq('media_id', mediaId)
    .gte('started_at', desde).order('started_at', { ascending: false }).limit(1).maybeSingle();
  return (data as { started_at?: string } | null)?.started_at ?? null;
}
