// SOBRE MÍDIA — "Trabalhar com IA" (F-223). Agente com modelos GRÁTIS (Groq → Google AI Studio → OpenRouter) que usa
// ferramentas da própria SOBRE MÍDIA. Toda consulta roda com o LOGIN de quem pergunta (as regras de visibilidade do
// banco valem: cada conta vê só o seu). Ações (criar cobrança) ficam PENDENTES até a pessoa clicar em "Confirmar".
//   POST { acao: 'perguntar', pergunta, historico? }  → { resposta, acoes, provedor, ferramentas }
//   POST { acao: 'confirmar' | 'cancelar', id }        → executa ou descarta a ação proposta
import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import {
  PROVEDORES, brl, dataBR, ferramentas, hojeSP, instrucoes, situacaoDaCobranca, situacaoDaTela, tempoDesde, validarCobranca,
} from '../_shared/agente/ferramentas.ts';
// F-266 (MG-AUT-07): Central de Comando → Studio (produção real pela mesma função do banco da tela /studio/agentes)
import { aplicarEstilo, encarteDaConversa, linkArteParaVideo, pedidoDaConversa, situacaoDaProducao, type ArgsCriarProducao, type ArgsEncarte, type EstiloDoCliente } from '../_shared/agente/studio.ts';
import { chaveDoPedido } from '../_shared/studio/contrato.ts';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const json = (status: number, corpo: unknown) => new Response(JSON.stringify(corpo), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const env = (k: string) => Deno.env.get(k) ?? '';

interface Escopo { empresa: string; papel: string; admin: boolean; pode_cobrar: boolean }
type Msg = { role: string; content?: string | null; tool_calls?: Array<{ id: string; function: { name: string; arguments: string } }>; tool_call_id?: string };
// falas = tudo o que a PESSOA escreveu (trava de preço inventado); auth = o login dela (repassado ao orquestrador)
interface Link { rotulo: string; url: string }
interface Ctx { usuario: SupabaseClient; srv: SupabaseClient; uid: string; e: Escopo; hoje: string; acoes: string[]; producoes: string[]; falas: string; auth: string; links: Link[]; criadas: number; cliente: string | null }
// t1 (IA por conta): login de ANUNCIANTE (usuarios.cliente_id preenchido) só usa o Studio e a própria conta.
// A regra do banco deixa o anunciante ver telas/empresas da operadora; por isso a trava fica aqui, além da RLS.
const SO_DO_ANUNCIANTE = new Set(['criar_producao', 'montar_encarte', 'listar_minhas_artes', 'animar_arte', 'listar_producoes', 'situacao_da_producao',
  'estilo_do_cliente', 'guardar_estilo', 'apagar_estilo', 'listar_cobrancas']);
const permitida = (c: Ctx, nome: string) => !c.cliente || SO_DO_ANUNCIANTE.has(nome);
/** Anunciante: o cliente é sempre o da própria conta (ignora o que o modelo mandar). */
const clienteDaConta = (c: Ctx, pedido?: string | null) => c.cliente ?? (pedido && UUID.test(pedido) ? pedido : null);
// MG-AUT-09 (F-269): trava contra laço/abuso — por PERGUNTA no máximo 2 produções e 2 encartes (além das 6 rodadas e 60 perguntas/hora)
const MAX_CRIACOES_POR_PERGUNTA = 2;

// ───────────────────────────────────────────── ferramentas (consultas com o login do usuário)
async function nomesDosClientes(usuario: SupabaseClient, ids: string[]) {
  const unicos = [...new Set(ids.filter(Boolean))];
  if (!unicos.length) return new Map<string, string>();
  const { data } = await usuario.from('empresas').select('cliente_id, nome_fantasia, razao_social').in('cliente_id', unicos).is('deleted_at', null);
  return new Map((data ?? []).map((x) => [x.cliente_id as string, (x.nome_fantasia || x.razao_social) as string]));
}

async function relatorioTelas(c: Ctx, a: { filtro?: string }) {
  const { data, error } = await c.usuario.from('screens')
    .select('name, location, local_instalacao, cidade, last_ping_at, bound_device_id, app_version, is_active, playlist:playlists(name)').order('name').limit(1000);
  if (error) return { erro: error.message };
  const agora = Date.now();
  const telas = (data ?? []).map((t) => {
    const s = situacaoDaTela(t as { last_ping_at: string | null; bound_device_id: string | null }, agora);
    return { nome: t.name, local: t.local_instalacao || t.location || t.cidade || '', situacao: s.situacao, ultimo_sinal: tempoDesde(s.minutos), minutos: s.minutos,
      versao: t.app_version ?? '', playlist: (t.playlist as { name?: string } | null)?.name ?? 'sem playlist' };
  });
  const conta = (s: string) => telas.filter((t) => t.situacao === s).length;
  const filtro = a.filtro === 'no_ar' ? 'no ar' : a.filtro === 'fora_do_ar' ? 'fora do ar' : a.filtro === 'sem_aparelho' ? 'sem aparelho' : null;
  const lista = (filtro ? telas.filter((t) => t.situacao === filtro) : telas).sort((x, y) => (y.minutos ?? 1e9) - (x.minutos ?? 1e9)).slice(0, 150);
  return { total: telas.length, no_ar: conta('no ar'), fora_do_ar: conta('fora do ar'), sem_aparelho: conta('sem aparelho'), telas: lista.map(({ minutos: _m, ...t }) => t) };
}

async function resumoFinanceiro(c: Ctx, a: { mes?: string }) {
  const mes = /^\d{4}-\d{2}$/.test(a.mes ?? '') ? a.mes! : c.hoje.slice(0, 7);
  const [y, m] = mes.split('-').map(Number);
  const fim = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
  const { data, error } = await c.usuario.from('contas_receber').select('valor, valor_pago, status, data_vencimento')
    .gte('data_vencimento', `${mes}-01`).lte('data_vencimento', fim).limit(5000);
  if (error) return { erro: error.message };
  const t = { emitido: 0, recebido: 0, em_aberto: 0, vencido: 0, cancelado: 0, quantidade: 0 };
  for (const r of data ?? []) {
    const v = Number(r.valor) || 0;
    const s = situacaoDaCobranca(r.status as string, r.data_vencimento as string, c.hoje);
    if (s === 'cancelada') { t.cancelado += v; continue; }
    t.emitido += v; t.quantidade++;
    if (s === 'paga') t.recebido += Number(r.valor_pago) || v; else if (s === 'vencida') t.vencido += v; else t.em_aberto += v;
  }
  return { mes, ...Object.fromEntries(Object.entries(t).map(([k, v]) => [k, k === 'quantidade' ? v : brl(v)])) };
}

async function listarCobrancas(c: Ctx, a: { situacao?: string; cliente_id?: string; limite?: number }) {
  let q = c.usuario.from('contas_receber').select('codigo_operacional, valor, data_vencimento, status, cliente_id, notes').order('data_vencimento', { ascending: false }).limit(1000);
  const cli = clienteDaConta(c, a.cliente_id);
  if (cli) q = q.eq('cliente_id', cli);
  const { data, error } = await q;
  if (error) return { erro: error.message };
  const alvo = { abertas: 'aberta', vencidas: 'vencida', pagas: 'paga' }[a.situacao ?? ''] ?? null;
  const linhas = (data ?? []).map((r) => ({ ...r, sit: situacaoDaCobranca(r.status as string, r.data_vencimento as string, c.hoje) }))
    .filter((r) => (alvo ? r.sit === alvo : true)).slice(0, Math.min(Math.max(Number(a.limite) || 30, 1), 100));
  const nomes = await nomesDosClientes(c.usuario, linhas.map((r) => r.cliente_id as string));
  return {
    total: linhas.length,
    soma: brl(linhas.reduce((s, r) => s + (Number(r.valor) || 0), 0)),
    cobrancas: linhas.map((r) => ({ codigo: r.codigo_operacional, cliente: nomes.get(r.cliente_id as string) ?? 'cliente não identificado', valor: brl(Number(r.valor) || 0),
      vencimento: dataBR(r.data_vencimento as string), situacao: r.sit, descricao: String(r.notes ?? '').slice(0, 80) })),
  };
}

async function buscarCliente(c: Ctx, a: { texto?: string }) {
  const t = String(a.texto ?? '').replace(/[%,()]/g, ' ').trim();
  if (t.length < 2) return { erro: 'Informe parte do nome ou o CNPJ.' };
  const digitos = t.replace(/\D/g, '');
  const filtro = [`nome_fantasia.ilike.%${t}%`, `razao_social.ilike.%${t}%`, ...(digitos.length >= 5 ? [`cnpj.ilike.%${digitos}%`] : [])].join(',');
  const { data, error } = await c.usuario.from('empresas').select('cliente_id, nome_fantasia, razao_social, cnpj, cidade, segmento').or(filtro).is('deleted_at', null).limit(10);
  if (error) return { erro: error.message };
  return { encontrados: (data ?? []).filter((x) => x.cliente_id).map((x) => ({ cliente_id: x.cliente_id, nome: x.nome_fantasia || x.razao_social, razao_social: x.razao_social, cnpj: x.cnpj, cidade: x.cidade, segmento: x.segmento })) };
}

async function oportunidades(c: Ctx) {
  const ano = new Date(Date.now() - 365 * 86400_000).toISOString().slice(0, 10);
  const [emp, cli, cob, telas] = await Promise.all([
    c.usuario.from('empresas').select('cliente_id, segmento, cidade').is('deleted_at', null).limit(5000),
    c.usuario.from('clientes').select('id, status').is('deleted_at', null).limit(5000),
    c.usuario.from('contas_receber').select('cliente_id, valor, status, data_vencimento').gte('data_vencimento', ano).limit(10000),
    relatorioTelas(c, {}),
  ]);
  const contar = (xs: string[]) => Object.entries(xs.reduce<Record<string, number>>((m, x) => ((m[x || 'não informado'] = (m[x || 'não informado'] ?? 0) + 1), m), {})).sort((a, b) => b[1] - a[1]).slice(0, 10);
  const porCliente = new Map<string, { pago: number; ultimoPago: string; devendo: number }>();
  for (const r of cob.data ?? []) {
    const k = r.cliente_id as string; if (!k) continue;
    const s = situacaoDaCobranca(r.status as string, r.data_vencimento as string, c.hoje);
    const p = porCliente.get(k) ?? { pago: 0, ultimoPago: '', devendo: 0 };
    if (s === 'paga') { p.pago += Number(r.valor) || 0; if ((r.data_vencimento as string) > p.ultimoPago) p.ultimoPago = r.data_vencimento as string; }
    if (s === 'vencida') p.devendo += Number(r.valor) || 0;
    porCliente.set(k, p);
  }
  const limite60 = new Date(Date.now() - 60 * 86400_000).toISOString().slice(0, 10);
  const pararam = [...porCliente.entries()].filter(([, p]) => p.ultimoPago && p.ultimoPago < limite60).sort((a, b) => b[1].pago - a[1].pago).slice(0, 15);
  const devedores = [...porCliente.entries()].filter(([, p]) => p.devendo > 0).sort((a, b) => b[1].devendo - a[1].devendo).slice(0, 10);
  const nomes = await nomesDosClientes(c.usuario, [...pararam, ...devedores].map(([k]) => k));
  const t = telas as { total?: number; fora_do_ar?: number; sem_aparelho?: number; telas?: Array<{ situacao: string; playlist: string; ultimo_sinal: string; nome: string }> };
  return {
    clientes_por_situacao: contar((cli.data ?? []).map((x) => String(x.status))),
    segmentos_com_mais_clientes: contar((emp.data ?? []).map((x) => String(x.segmento ?? ''))),
    cidades_com_mais_clientes: contar((emp.data ?? []).map((x) => String(x.cidade ?? ''))),
    clientes_que_pararam_de_pagar_ha_60_dias: pararam.map(([k, p]) => ({ cliente: nomes.get(k) ?? k, ja_pagou_no_ano: brl(p.pago), ultimo_pagamento: dataBR(p.ultimoPago) })),
    maiores_devedores: devedores.map(([k, p]) => ({ cliente: nomes.get(k) ?? k, vencido: brl(p.devendo) })),
    telas: { total: t.total, fora_do_ar: t.fora_do_ar, sem_aparelho: t.sem_aparelho, sem_playlist: (t.telas ?? []).filter((x) => x.playlist === 'sem playlist').length },
  };
}

async function proporCobranca(c: Ctx, a: { cliente_id?: string; valor?: number; vencimento?: string; descricao?: string }) {
  if (!c.e.pode_cobrar) return { erro: 'Só owner, ADM e financeiro podem criar cobranças.' };
  const erros = validarCobranca(a, c.hoje);
  if (erros.length) return { erro: erros.join(' ') };
  const { data: cli } = await c.usuario.from('clientes').select('id, empresa_operadora_id').eq('id', String(a.cliente_id ?? '')).maybeSingle();
  if (!cli) return { erro: 'Cliente não encontrado (ou você não tem acesso a ele). Use buscar_cliente.' };
  const nome = (await nomesDosClientes(c.usuario, [cli.id as string])).get(cli.id as string) ?? 'cliente';
  const valor = Math.round(Number(a.valor) * 100) / 100;
  const descricao = String(a.descricao ?? '').trim().slice(0, 300) || 'Cobrança avulsa';
  const resumo = `Cobrança de ${brl(valor)} para ${nome}, vencimento ${dataBR(String(a.vencimento))} (PIX ou boleto) — ${descricao}`;
  const { data, error } = await c.srv.from('agente_ia_acoes').insert({
    empresa_operadora_id: cli.empresa_operadora_id, usuario_id: c.uid, tipo: 'CRIAR_COBRANCA', resumo,
    parametros: { cliente_id: cli.id, cliente_nome: nome, valor, vencimento: a.vencimento, descricao, empresa_operadora_id: cli.empresa_operadora_id },
  }).select('id').single();
  if (error) return { erro: error.message };
  c.acoes.push(data.id as string);
  return { status: 'AGUARDANDO_CONFIRMACAO_DO_USUARIO', resumo };
}

// ───────────────────────────────────────────── Studio (MG-AUT-07): tudo com o LOGIN da pessoa; o banco decide o acesso
const COLUNAS_PRODUCAO = 'id, titulo, estado, erro, tipo, formato, resultado';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Estilo guardado do cliente (lido COM O LOGIN da pessoa: a regra studio_conhecimento_ver decide quem vê). */
async function lerEstilo(c: Ctx, clienteId?: string | null): Promise<{ cliente: string | null; estilo: EstiloDoCliente | null; consentimento?: unknown }> {
  let cliente = clienteDaConta(c, clienteId);
  if (!cliente) { const { data } = await c.usuario.rpc('studio_ai_escopo'); cliente = (data as Array<{ cliente: string | null }> | null)?.[0]?.cliente ?? null; }
  if (!cliente) return { cliente: null, estilo: null };
  const { data } = await c.usuario.from('studio_conhecimento').select('conteudo').eq('escopo', 'cliente').eq('tipo', 'preferencia').eq('chave', 'estilo')
    .eq('cliente_id', cliente).eq('ativo', true).maybeSingle();
  const conteudo = data?.conteudo as { estilo?: EstiloDoCliente; consentimento?: unknown } | undefined;
  return { cliente, estilo: conteudo?.estilo ?? null, consentimento: conteudo?.consentimento };
}

async function criarProducao(c: Ctx, entrada: ArgsCriarProducao & { cliente_id?: string; ignorar_estilo?: boolean }) {
  if (c.criadas >= MAX_CRIACOES_POR_PERGUNTA) return { erro: 'Limite de criações por pedido atingido. Peça a próxima em outra mensagem.', nada_foi_criado: true };
  const doCliente = entrada.ignorar_estilo ? { estilo: null } : await lerEstilo(c, entrada.cliente_id);
  const { args: a, usados } = aplicarEstilo(entrada, doCliente.estilo);
  const r = pedidoDaConversa(a, c.falas);
  if (r.perguntar.length) return { precisa_perguntar: r.perguntar, nada_foi_criado: true };
  if (!r.pedido) return { erro: r.erros.join(' '), nada_foi_criado: true };
  const { data: id, error } = await c.usuario.rpc('studio_criar_producao', { p_pedido: r.pedido, p_chave: await chaveDoPedido(c.uid, r.pedido) });
  if (error || !id) return { erro: `O Studio recusou: ${error?.message ?? 'sem retorno'}`, nada_foi_criado: true };
  c.criadas++;
  c.producoes.push(String(id));
  // avisa o orquestrador agora (com o login da pessoa); se falhar, o cron de 1 minuto pega a produção
  try {
    await fetch(`${env('SUPABASE_URL')}/functions/v1/studio-orquestrador`, { method: 'POST', signal: AbortSignal.timeout(8_000),
      headers: { Authorization: c.auth, apikey: env('SUPABASE_ANON_KEY'), 'Content-Type': 'application/json' }, body: JSON.stringify({ acao: 'cutucar', producao_id: id }) });
  } catch { /* o cron continua */ }
  const { data: p } = await c.usuario.from('studio_producoes').select(COLUNAS_PRODUCAO).eq('id', id).maybeSingle();
  return { criada: true, estilo_guardado_usado: usados.length ? usados : (entrada.ignorar_estilo ? 'ignorado a pedido' : 'nenhum'), ...situacaoDaProducao((p ?? { id: String(id), estado: 'recebido' }) as Parameters<typeof situacaoDaProducao>[0]),
    produtos: r.pedido.produtos.map((x) => ({ nome: x.nome, preco_centavos: x.preco_centavos, preco_promo_centavos: x.preco_promo_centavos })) };
}

async function listarProducoes(c: Ctx, a: { limite?: number }) {
  let q = c.usuario.from('studio_producoes').select(COLUNAS_PRODUCAO).order('criado_em', { ascending: false })
    .limit(Math.min(20, Math.max(1, Number(a.limite) || 10)));
  if (c.cliente) q = q.or(`user_id.eq.${c.uid},cliente_id.eq.${c.cliente}`);
  const { data, error } = await q;
  if (error) return { erro: error.message };
  for (const p of data ?? []) if (!c.producoes.includes(p.id as string)) c.producoes.push(p.id as string);
  return { producoes: (data ?? []).map((p) => situacaoDaProducao(p as Parameters<typeof situacaoDaProducao>[0])) };
}

async function situacaoDeUma(c: Ctx, a: { id?: string }) {
  if (!UUID.test(String(a.id ?? ''))) return { erro: 'Informe o id da produção (use listar_producoes).' };
  let q = c.usuario.from('studio_producoes').select(COLUNAS_PRODUCAO).eq('id', String(a.id));
  if (c.cliente) q = q.or(`user_id.eq.${c.uid},cliente_id.eq.${c.cliente}`);
  const { data: p } = await q.maybeSingle();
  if (!p) return { erro: 'Produção não encontrada (ou você não tem acesso a ela).' };
  if (!c.producoes.includes(p.id as string)) c.producoes.push(p.id as string);
  return situacaoDaProducao(p as Parameters<typeof situacaoDaProducao>[0]);
}

// F-267 (MG-AUT-08): encarte/palco oficial e arte → vídeo (links para as telas do Studio; preço só o escrito pela pessoa)
async function montarEncarte(c: Ctx, a: ArgsEncarte) {
  if (c.links.length >= MAX_CRIACOES_POR_PERGUNTA) return { erro: 'Limite de encartes por pedido atingido.', nada_foi_criado: true };
  const r = encarteDaConversa(a, c.falas);
  if (r.perguntar.length) return { precisa_perguntar: r.perguntar, nada_foi_criado: true };
  if (!r.link) return { erro: r.erros.join(' '), nada_foi_criado: true };
  const tipo = a.tipo === 'palco' ? 'Palco de ofertas (vídeo carrossel)' : 'Encarte oficial';
  c.links.push({ rotulo: `Abrir ${tipo.toLowerCase()}`, url: r.link });
  return { pronto_para_conferir: true, tipo, produtos: r.linhas, link: r.link,
    o_que_fazer: 'abrir o link, conferir fotos e preços, ajustar se quiser e salvar/exportar (a arte só existe depois disso)' };
}

async function listarMinhasArtes(c: Ctx, a: { limite?: number }) {
  let q = c.usuario.from('media').select('id, name, file_type, mime_type, created_at')
    .or('file_type.ilike.image%,mime_type.ilike.image%').order('created_at', { ascending: false }).limit(Math.min(20, Math.max(1, Number(a.limite) || 10)));
  if (c.cliente) q = q.eq('user_id', c.uid);
  const { data, error } = await q;
  if (error) return { erro: error.message };
  return { artes: (data ?? []).map((m) => ({ id: m.id, nome: m.name, criada_em: dataBR(String(m.created_at).slice(0, 10)) })) };
}

async function animarArte(c: Ctx, a: { midia_id?: string; duracao_s?: number }) {
  const r = linkArteParaVideo(String(a.midia_id ?? ''), a.duracao_s);
  if (!r.link) return { erro: r.erro };
  let qm = c.usuario.from('media').select('id, name, file_type, mime_type').eq('id', String(a.midia_id));
  if (c.cliente) qm = qm.eq('user_id', c.uid);
  const { data: m } = await qm.maybeSingle();
  if (!m) return { erro: 'Arte não encontrada (ou você não tem acesso a ela).' };
  if (!/^image/i.test(String(m.mime_type ?? m.file_type ?? ''))) return { erro: 'Essa mídia não é uma imagem.' };
  c.links.push({ rotulo: `Abrir "${m.name}" no editor de vídeo`, url: r.link });
  return { pronto_para_conferir: true, arte: m.name, duracao_s: r.duracao_s, link: r.link,
    o_que_fazer: 'abrir o link, conferir o movimento e clicar em Exportar vídeo (MP4); ao salvar, o sistema converte para o padrão do Player' };
}

async function estiloDoCliente(c: Ctx, a: { cliente_id?: string }) {
  const r = await lerEstilo(c, a.cliente_id);
  if (!r.cliente) return { erro: 'Informe o cliente (use buscar_cliente).' };
  return r.estilo ? { estilo: r.estilo, consentimento: r.consentimento } : { estilo: null, aviso: 'Nenhum estilo guardado para este cliente (ou você não tem acesso).' };
}
async function guardarEstilo(c: Ctx, a: EstiloDoCliente & { cliente_id?: string; consentimento_explicito?: boolean }) {
  if (a.consentimento_explicito !== true) return { erro: 'Preciso que a pessoa autorize guardar o estilo. Pergunte antes.', nada_foi_guardado: true };
  const { cliente_id, consentimento_explicito, ...estilo } = a;
  const { data, error } = await c.usuario.rpc('studio_preferencia_salvar', { p_estilo: estilo, p_consentimento: consentimento_explicito, p_cliente: clienteDaConta(c, cliente_id) });
  if (error) return { erro: error.message, nada_foi_guardado: true };
  return { guardado: true, versao_id: data, aviso: 'Guardado com o seu consentimento. Pode apagar quando quiser.' };
}
async function apagarEstilo(c: Ctx, a: { cliente_id?: string; apagar_de_vez?: boolean }) {
  const { data, error } = await c.usuario.rpc('studio_preferencia_revogar', { p_cliente: clienteDaConta(c, a.cliente_id), p_apagar: a.apagar_de_vez === true });
  if (error) return { erro: error.message };
  return { ok: true, versoes: data, efeito: a.apagar_de_vez ? 'apagado de vez' : 'revogado (não será mais usado)' };
}

const EXECUTAR: Record<string, (c: Ctx, a: Record<string, unknown>) => Promise<unknown>> = {
  relatorio_telas: relatorioTelas, resumo_financeiro: resumoFinanceiro, listar_cobrancas: listarCobrancas,
  buscar_cliente: buscarCliente, oportunidades: (c) => oportunidades(c), propor_cobranca: proporCobranca,
  criar_producao: (c, a) => criarProducao(c, a as ArgsCriarProducao & { cliente_id?: string; ignorar_estilo?: boolean }),
  estilo_do_cliente: estiloDoCliente, guardar_estilo: (c, a) => guardarEstilo(c, a as EstiloDoCliente & { cliente_id?: string; consentimento_explicito?: boolean }), apagar_estilo: apagarEstilo, listar_producoes: listarProducoes, situacao_da_producao: situacaoDeUma,
  montar_encarte: (c, a) => montarEncarte(c, a as ArgsEncarte), listar_minhas_artes: listarMinhasArtes, animar_arte: animarArte,
};

// ───────────────────────────────────────────── modelo (com reservas)
async function chamarModelo(mensagens: Msg[], tools: unknown[], inicio: number): Promise<{ msg: Msg; provedor: string; modelo: string; indice: number }> {
  const falhas: string[] = [];
  for (let i = inicio; i < PROVEDORES.length; i++) {
    const p = PROVEDORES[i];
    const chave = env(p.chave);
    if (!chave) continue;
    const modelo = env(p.modeloEnv) || p.modelo;
    try {
      const r = await fetch(p.url, {
        method: 'POST', headers: { Authorization: 'Bearer ' + chave, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: modelo, messages: mensagens, tools, tool_choice: 'auto', temperature: 0.2, max_tokens: 2000 }),
        signal: AbortSignal.timeout(60_000),
      });
      const j = await r.json().catch(() => ({})) as { choices?: Array<{ message: Msg }>; error?: { message?: string } };
      if (r.ok && j.choices?.[0]?.message) return { msg: j.choices[0].message, provedor: p.nome, modelo, indice: i };
      falhas.push(`${p.nome} ${r.status} ${String(j.error?.message ?? '').slice(0, 80)}`);
    } catch (e) { falhas.push(`${p.nome} ${String((e as Error)?.message ?? e).slice(0, 80)}`); }
  }
  throw new Error(falhas.length ? `Os serviços de IA grátis não responderam agora (${falhas.join('; ')}). Tente de novo em alguns minutos.` : 'Nenhuma chave de IA configurada para o agente.');
}

async function perguntar(c: Ctx, pergunta: string, historico: Array<{ role: string; content: string }>, nome: string) {
  const mensagens: Msg[] = [
    { role: 'system', content: instrucoes({ hoje: c.hoje, papel: c.e.papel, podeCobrar: c.e.pode_cobrar && !c.cliente, nome, anunciante: !!c.cliente }) },
    ...historico.filter((m) => (m.role === 'user' || m.role === 'assistant') && m.content).slice(-10).map((m) => ({ role: m.role, content: String(m.content).slice(0, 4000) })),
    { role: 'user', content: pergunta },
  ];
  const tools = (ferramentas(c.e.pode_cobrar && !c.cliente) as Array<{ function: { name: string } }>).filter((t) => permitida(c, t.function.name));
  const usadas: string[] = [];
  let indice = 0, provedor = '', modelo = '';
  for (let passo = 0; passo < 6; passo++) {
    const r = await chamarModelo(mensagens, tools, indice);
    indice = r.indice; provedor = r.provedor; modelo = r.modelo;
    const chamadas = r.msg.tool_calls ?? [];
    if (!chamadas.length) return { resposta: String(r.msg.content ?? '').trim(), provedor, modelo, usadas };
    mensagens.push({ role: 'assistant', content: r.msg.content ?? '', tool_calls: chamadas });
    for (const ch of chamadas) {
      const fn = permitida(c, ch.function.name) ? EXECUTAR[ch.function.name] : undefined;
      let args: Record<string, unknown> = {};
      try { args = JSON.parse(ch.function.arguments || '{}'); } catch { /* argumentos inválidos: a ferramenta responde o erro */ }
      const saida = fn ? await fn(c, args).catch((e) => ({ erro: String((e as Error)?.message ?? e) })) : { erro: 'ferramenta desconhecida' };
      usadas.push(ch.function.name);
      mensagens.push({ role: 'tool', tool_call_id: ch.id, content: JSON.stringify(saida).slice(0, 14000) });
    }
  }
  return { resposta: 'Não consegui concluir com poucas etapas. Tente perguntar de forma mais direta.', provedor, modelo, usadas };
}

// ───────────────────────────────────────────── ação confirmada: cria a cobrança pelo mesmo caminho do painel
async function executarAcao(c: Ctx, id: string) {
  const { data: a } = await c.srv.from('agente_ia_acoes').select('*').eq('id', id).eq('usuario_id', c.uid).maybeSingle();
  if (!a) return json(404, { error: 'Ação não encontrada.' });
  if (a.status !== 'PENDENTE') return json(409, { error: 'Esta ação já foi decidida.' });
  if (Date.now() - new Date(a.criado_em as string).getTime() > 30 * 60_000) {
    await c.srv.from('agente_ia_acoes').update({ status: 'EXPIRADA', decidido_em: new Date().toISOString() }).eq('id', id);
    return json(410, { error: 'A proposta expirou (30 minutos). Peça de novo ao agente.' });
  }
  if (!c.e.pode_cobrar || c.cliente) return json(403, { error: 'Só owner, ADM e financeiro podem criar cobranças.' });
  const p = a.parametros as { cliente_id: string; valor: number; vencimento: string; descricao: string; empresa_operadora_id: string };
  const erros = validarCobranca(p, c.hoje);
  if (erros.length) return json(400, { error: erros.join(' ') });
  // insere COM O LOGIN da pessoa: as regras do banco decidem se ela pode criar cobrança para esse cliente
  const { data: conta, error } = await c.usuario.from('contas_receber').insert({
    empresa_operadora_id: p.empresa_operadora_id, cliente_id: p.cliente_id, competencia_date: `${p.vencimento.slice(0, 7)}-01`, data_vencimento: p.vencimento,
    valor: p.valor, status: 'PENDENTE', notes: p.descricao, metodo_cobranca: 'PIX', metodos_gateway: ['PIX', 'BOLETO'], recorrencia: 'AVULSA',
  }).select('id, codigo_operacional').single();
  if (error || !conta) {
    await c.srv.from('agente_ia_acoes').update({ status: 'FALHA', resultado: { erro: error?.message }, decidido_em: new Date().toISOString() }).eq('id', id);
    return json(400, { error: 'O sistema recusou a cobrança: ' + (error?.message ?? 'sem retorno') });
  }
  await c.usuario.from('financeiro_auditoria').insert({ empresa_operadora_id: p.empresa_operadora_id, evento: 'CONTA_CRIADA', usuario_id: c.uid, detalhes: { origem: 'agente-ia', acao_id: id, conta_id: conta.id } });
  await c.srv.from('agente_ia_acoes').update({ status: 'EXECUTADA', resultado: { conta_id: conta.id, codigo: conta.codigo_operacional }, decidido_em: new Date().toISOString() }).eq('id', id);
  return json(200, { ok: true, codigo: conta.codigo_operacional, conta_id: conta.id });
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json(405, { error: 'método não permitido' });
  const usuario = createClient(env('SUPABASE_URL'), env('SUPABASE_ANON_KEY'), { global: { headers: { Authorization: req.headers.get('authorization') ?? '' } } });
  const { data: u } = await usuario.auth.getUser();
  if (!u?.user) return json(401, { error: 'Entre na sua conta.' });
  const { data: esc } = await usuario.rpc('agente_ia_escopo');
  const e = (esc as Escopo[] | null)?.[0];
  if (!e?.empresa) return json(403, { error: 'Sua conta ainda não está ligada a uma empresa.' });
  const srv = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'));
  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch { /* vazio */ }
  const historicoBruto = Array.isArray(body.historico) ? body.historico as Array<{ role: string; content: string }> : [];
  const falas = [...historicoBruto.filter((m) => m?.role === 'user').map((m) => String(m.content ?? '')), String(body.pergunta ?? '')].join('\n').slice(-12000);
  // t1: lido pelo servidor (não pela regra do banco) para a pessoa não conseguir "se tirar" do modo anunciante
  const { data: conta } = await srv.from('usuarios').select('cliente_id').eq('id', u.user.id).is('deleted_at', null).maybeSingle();
  const c: Ctx = { usuario, srv, uid: u.user.id, e, hoje: hojeSP(), acoes: [], producoes: [], falas, auth: req.headers.get('authorization') ?? '', links: [], criadas: 0,
    cliente: (conta?.cliente_id as string | null) ?? null };
  const acao = String(body.acao ?? '');

  if (acao === 'confirmar') return executarAcao(c, String(body.id ?? ''));
  if (acao === 'cancelar') {
    const { data } = await srv.from('agente_ia_acoes').update({ status: 'CANCELADA', decidido_em: new Date().toISOString() }).eq('id', String(body.id ?? '')).eq('usuario_id', c.uid).eq('status', 'PENDENTE').select('id');
    return json(data?.length ? 200 : 409, data?.length ? { ok: true } : { error: 'Esta ação já foi decidida.' });
  }
  if (acao !== 'perguntar') return json(400, { error: 'ação desconhecida' });

  const pergunta = String(body.pergunta ?? '').trim().slice(0, 2000);
  if (pergunta.length < 2) return json(400, { error: 'Escreva o que você precisa.' });
  // limite simples por pessoa para não esgotar a cota grátis de todos
  const desde = new Date(Date.now() - 3600_000).toISOString();
  const { count } = await srv.from('agente_ia_registros').select('id', { count: 'exact', head: true }).eq('usuario_id', c.uid).gte('criado_em', desde);
  if ((count ?? 0) >= 60) return json(429, { error: 'Muitas perguntas na última hora. Aguarde alguns minutos.' });

  const inicio = Date.now();
  const { data: perfil } = await usuario.from('usuarios').select('nome').eq('id', c.uid).maybeSingle();
  try {
    const r = await perguntar(c, pergunta, historicoBruto, String(perfil?.nome ?? ''));
    await srv.from('agente_ia_registros').insert({ empresa_operadora_id: e.empresa, usuario_id: c.uid, pergunta, provedor: r.provedor, modelo: r.modelo, ferramentas: r.usadas, ms: Date.now() - inicio });
    const { data: acoes } = c.acoes.length ? await srv.from('agente_ia_acoes').select('id, tipo, resumo, status, criado_em').in('id', c.acoes) : { data: [] };
    // produções citadas na resposta: lidas de novo COM O LOGIN da pessoa (cartões de acompanhamento na Central)
    const { data: prods } = c.producoes.length ? await usuario.from('studio_producoes').select(COLUNAS_PRODUCAO).in('id', c.producoes.slice(0, 10)) : { data: [] };
    return json(200, { resposta: r.resposta, provedor: r.provedor, ferramentas: r.usadas, acoes: acoes ?? [],
      producoes: (prods ?? []).map((p) => situacaoDaProducao(p as Parameters<typeof situacaoDaProducao>[0])), links: c.links });
  } catch (err) {
    const msg = String((err as Error)?.message ?? err).slice(0, 400);
    await srv.from('agente_ia_registros').insert({ empresa_operadora_id: e.empresa, usuario_id: c.uid, pergunta, erro: msg, ms: Date.now() - inicio });
    return json(503, { error: msg });
  }
});
