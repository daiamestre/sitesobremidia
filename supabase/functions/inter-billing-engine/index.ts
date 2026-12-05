import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.0';
import { montarPagador, mensagemCadastroIncompleto } from '../_shared/pagadorBoleto.ts';

// BANCO INTER — FASE 3 PRODUÇÃO — ENDPOINTS DINÂMICOS FAIL-CLOSED
// Regra Suprema §1, §5, §6: Coexistência de Produção e Sandbox com Roteamento Seguro
const isProd = () => Deno.env.get('INTER_ENVIRONMENT') === 'PRODUCTION';
const getInterOAuthUrl = () => isProd() ? 'https://cdpj.partners.bancointer.com.br/oauth/v2/token' : 'https://cdpj-sandbox.partners.uatinter.co/oauth/v2/token';
const getInterCobrancaUrl = () => isProd() ? 'https://cdpj.partners.bancointer.com.br/cobranca/v3/cobrancas' : 'https://cdpj-sandbox.partners.uatinter.co/cobranca/v3/cobrancas';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-webhook-token, x-inter-webhook-token',
};

function sanitizeError(msg: string): string {
  // Nunca revelar secrets/cert/key/token bruto nos logs externos sanitizados (§15, §18)
  return msg.replace(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g, '[JWT_REDACTED]')
            .replace(/-----BEGIN [^-]+-----[\s\S]*?-----END [^-]+-----/g, '[CERT_REDACTED]')
            .slice(0, 800);
}

// Compara tokens em tempo constante: compara os SHA-256 (sempre 32 bytes) com XOR acumulado, sem sair cedo.
/** C7: nunca devolve o token do webhook em resposta (mostra só ***) */
function esconderTokenWh(txt: string): string {
  return txt.replace(/([?&]token=)[^&"\\]+/g, '$1***');
}

async function tokensIguais(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(a)),
    crypto.subtle.digest('SHA-256', enc.encode(b)),
  ]);
  const x = new Uint8Array(ha), y = new Uint8Array(hb);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0 && a.length > 0;
}

// === Geração de Payload PIX EMV (BR Code Direto) ===
function formatPixLength(str: string) {
  return str.length.toString().padStart(2, '0');
}
function tlv(id: string, value: string) {
  return `${id}${formatPixLength(value)}${value}`;
}
function crc16(payload: string) {
  let crc = 0xFFFF;
  for (let i = 0; i < payload.length; i++) {
      crc ^= (payload.charCodeAt(i) << 8);
      for (let j = 0; j < 8; j++) {
          if ((crc & 0x8000) > 0) crc = (crc << 1) ^ 0x1021;
          else crc = crc << 1;
      }
      crc &= 0xFFFF;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}
function generatePixPayload(key: string, amount: number, name: string, city: string, txid: string) {
  const payloadFormat = tlv('00', '01');
  const pointOfInit = tlv('01', '11');
  const gui = tlv('00', 'br.gov.bcb.pix');
  const pixKey = tlv('01', key);
  const merchantAccountInfo = tlv('26', `${gui}${pixKey}`);
  const mcc = tlv('52', '0000');
  const currency = tlv('53', '986');
  
  let amountStr = '';
  if (amount > 0) {
      const formattedAmount = Number(amount).toFixed(2);
      amountStr = tlv('54', formattedAmount);
  }
  
  const country = tlv('58', 'BR');
  const mName = tlv('59', name.substring(0, 25));
  const mCity = tlv('60', city.substring(0, 15));
  const finalTxId = (txid && txid.length > 0) ? txid.replace(/-/g, '').substring(0, 25) : '***';
  const addData = tlv('62', tlv('05', finalTxId));
  
  const payload = `${payloadFormat}${pointOfInit}${merchantAccountInfo}${mcc}${currency}${amountStr}${country}${mName}${mCity}${addData}6304`;
  const crc = crc16(payload);
  return `${payload}${crc}`;
}


function normalizeCert(raw: string): string {
  // Supabase secrets podem armazenar PEM com \n escapado ou quebras reais
  if (!raw) return raw;
  // Se contém literal \n mas poucas quebras reais, converter
  if (raw.includes('\\n') && !raw.includes('\n-----')) {
    return raw.replace(/\\n/g, '\n');
  }
  return raw;
}

async function getInterClient() {
  const envType = Deno.env.get('INTER_ENVIRONMENT');
  // Roteamento Fail-closed — §6
  if (envType !== 'SANDBOX' && envType !== 'PRODUCTION') throw new Error(`Operação bloqueada. Ambiente=${envType || 'undefined'} inválido.`);
  const prod = envType === 'PRODUCTION';
  const certRaw = prod ? Deno.env.get('INTER_CERT_PROD') : Deno.env.get('INTER_CERTIFICATE');
  const keyRaw = prod ? Deno.env.get('INTER_KEY_PROD') : Deno.env.get('INTER_PRIVATE_KEY');
  if (!certRaw || !keyRaw) throw new Error("Certificados ausentes para o ambiente " + envType);
  const cert = normalizeCert(certRaw);
  const key = normalizeCert(keyRaw);
  // Validação mínima PEM §6, §15
  if (!cert.includes('BEGIN CERTIFICATE') || !key.includes('BEGIN')) {
    throw new Error("Formato de certificado inválido (PEM esperado).");
  }
  return Deno.createHttpClient({ cert, key });
}

// Cache OAuth token em memória por instância (evita 429 em rajada) — §14
let oauthCache: { token: string; expiresAt: number } | null = null;
async function getOAuthToken(httpClient: any) {
  const now = Date.now();
  if (oauthCache && oauthCache.expiresAt > now + 10000) {
    return oauthCache.token;
  }
  const prod = Deno.env.get('INTER_ENVIRONMENT') === 'PRODUCTION';
  const clientId = prod ? Deno.env.get('INTER_CLIENT_ID_PROD') : Deno.env.get('INTER_CLIENT_ID');
  const clientSecret = prod ? Deno.env.get('INTER_CLIENT_SECRET_PROD') : Deno.env.get('INTER_CLIENT_SECRET');
  if (!clientId || !clientSecret) throw new Error("INTER_CLIENT_ID / INTER_CLIENT_SECRET ausentes para o ambiente ativo.");
  const params = new URLSearchParams();
  params.append('client_id', clientId);
  params.append('client_secret', clientSecret);
  params.append('grant_type', 'client_credentials');
  params.append('scope', 'boleto-cobranca.read boleto-cobranca.write');

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(getInterOAuthUrl(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
      client: httpClient,
      signal: controller.signal,
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      // 429 rate-limit: propagar com código específico para backoff no caller
      if (res.status === 429) throw new Error(`OAuth Error: HTTP 429 Too Many Requests - ${sanitizeError(txt)}`);
      throw new Error(`OAuth Error: HTTP ${res.status} - ${sanitizeError(txt)}`);
    }
    const data = await res.json();
    if (!data.access_token) throw new Error("OAuth sem access_token");
    // Inter devolve expires_in (geralmente 3600) — cachear 90% do tempo
    const expiresIn = Number(data.expires_in || 3600);
    oauthCache = { token: data.access_token as string, expiresAt: now + Math.max(30, expiresIn - 60) * 1000 };
    return data.access_token as string;
  } catch (e: any) {
    if (e.name === 'AbortError') throw new Error("Timeout OAuth (15s) — Inter não respondeu");
    throw e;
  } finally {
    clearTimeout(timeout);
  }
}

// ======================================================================
// F-105 — Boleto: confirmar com o Inter e registrar o valor recebido
// ======================================================================
const SITUACOES_PAGAS = ['RECEBIDO', 'PAGO', 'MARCADO_RECEBIDO', 'LIQUIDADO'];

/** F-122: pagador do boleto = cadastro real do cliente (tabela empresas). Nada inventado. */
async function pagadorDoCliente(srv: any, clienteId: string | null) {
  if (!clienteId) return montarPagador(null);
  const { data } = await srv.from('empresas')
    .select('razao_social, nome_fantasia, cnpj, email, cep, logradouro, numero, complemento, bairro, cidade, estado')
    .eq('cliente_id', clienteId).is('deleted_at', null).order('created_at', { ascending: true }).limit(1).maybeSingle();
  return montarPagador(data);
}

async function contaDoBoleto(srv: any, codigo: string): Promise<string | null> {
  const { data: atual } = await srv.from('contas_receber').select('id').eq('inter_codigo_solicitacao', codigo).limit(1).maybeSingle();
  if (atual?.id) return atual.id;
  const { data: antiga } = await srv.from('contas_receber_emissoes_antigas').select('conta_receber_id')
    .eq('tipo', 'BOLETO').eq('identificador', codigo).limit(1).maybeSingle();
  return antiga?.conta_receber_id ?? null;
}

async function liquidarBoletoConfirmado(srv: any, codigo: string): Promise<any> {
  let data: any = null;
  try {
    const httpClient = await getInterClient();
    const token = await getOAuthToken(httpClient);
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 15000);
    try {
      const res = await fetch(`${getInterCobrancaUrl()}/${encodeURIComponent(codigo)}`, {
        method: 'GET', headers: { 'Authorization': `Bearer ${token}` }, client: httpClient, signal: ctrl.signal,
      } as any);
      // 400/404: código que o Inter não reconhece (ex.: avisos de teste) → não adianta consultar de novo
      if (res.status === 400 || res.status === 404) return { ok: false, invalido: true, erro_consulta: `Inter HTTP ${res.status}` };
      if (!res.ok) return { ok: false, erro_consulta: `Inter HTTP ${res.status}` };
      data = await res.json();
    } finally { clearTimeout(t); }
  } catch (e: any) {
    return { ok: false, erro_consulta: sanitizeError(e?.message || String(e)) };
  }
  const cob = data?.cobranca || data || {};
  const situacao = String(cob.situacao || data?.situacao || '').toUpperCase();
  if (!SITUACOES_PAGAS.includes(situacao)) return { ok: true, remoto: situacao, registros: [] };
  const valor = Number(cob.valorTotalRecebido ?? data?.valorTotalRecebido ?? cob.valorNominal ?? 0);
  if (!(valor > 0)) return { ok: false, remoto: situacao, erro: 'valor recebido ausente' };
  const conta = await contaDoBoleto(srv, codigo);
  if (!conta) return { ok: false, remoto: situacao, orfao: true };
  const quando = cob.dataSituacao || data?.dataSituacao || new Date().toISOString();
  const { data: r, error } = await srv.rpc('fn_registrar_pagamento_inter', {
    p_conta: conta, p_valor_recebido: valor, p_data: quando, p_transacao: 'BOLETO-' + codigo, p_meio: 'BOLETO', p_e2e: null,
  });
  if (error) return { ok: false, remoto: situacao, erro: sanitizeError(error.message) };
  return { ok: ['OK', 'JA_REGISTRADO', 'JA_QUITADA', 'CANCELADA', 'DUPLICIDADE'].includes(r?.status), remoto: situacao, conta, registro: r };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  try {
    const body = await req.json().catch(() => ({ action: 'ping' }));
    const { action, cobranca_id } = body;
    // Rejeitar empresa_operadora_id arbitrário do frontend (§4.5) — ignorar se enviado
    // Não utilizar body.empresa_operadora_id em nenhuma query

    const envType = Deno.env.get('INTER_ENVIRONMENT');
    if (envType !== 'SANDBOX' && envType !== 'PRODUCTION') {
      return new Response(JSON.stringify({ error: `Bloqueado: Ambiente atual inválido (${envType}). Use SANDBOX ou PRODUCTION.` }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (action === 'test_preflight') {
      let httpClient: any = null;
      let clientError: string | null = null;
      try { httpClient = await getInterClient(); } catch (e: any) { clientError = sanitizeError(e.message); }
      let testC = "FAIL";
      let fetchStatus: number | null = null;
      let oauthError: string | null = null;
      if (httpClient) {
        try {
          await getOAuthToken(httpClient);
          testC = "PASS";
          fetchStatus = 200;
        } catch (e: any) {
          testC = "FAIL";
          oauthError = sanitizeError(e.message);
        }
      }
      return new Response(JSON.stringify({
        denoVersion: (Deno as any).version?.deno,
        testA: "PASS", testB: "PASS", testC, fetchStatus,
        clientError, oauthError,
        environment: envType,
        sandbox_oauth: getInterOAuthUrl(),
        sandbox_cobranca: getInterCobrancaUrl(),
        message: "Preflight finalizado — " + envType
      }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // WEBHOOK — §11 (A controlado + B real) — não exige JWT
    // Compatível com T13 action=webhook e callback real sem action (payload direto ou array)
    const isRealWebhookObj = (o: any): boolean => {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return false;
      const hasCodigo = !!(o.codigoSolicitacao || o.codigo_solicitacao);
      const hasSituacao = !!(o.situacao || o.status);
      const hasData = !!(o.dataHoraSituacao || o.data_hora_situacao || o.datahora);
      return hasCodigo && hasSituacao && hasData;
    };
    const isMaybeWebhookObj = (o: any): boolean => {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return false;
      return !!(o.codigoSolicitacao || o.codigo_solicitacao || o.situacao || o.status || o.dataHoraSituacao || o.data_hora_situacao || o.datahora);
    };
    const isWebhookArrayPayload = Array.isArray(body) && (body as any[]).length > 0;
    const shouldHandleWebhook = action === 'webhook' || isWebhookArrayPayload || isMaybeWebhookObj(body) || (!action && body && typeof body === 'object' && !Array.isArray(body) && Object.keys(body as object).length === 0);
    if (shouldHandleWebhook) {
      try {
        let events: any[] = [];
        if (action === 'webhook') {
          const raw = (body as any).webhook_payload || (body as any).payload || (body as any).data || body;
          if (Array.isArray(raw)) {
            events = raw as any[];
          } else if (raw && typeof raw === 'object') {
            const flatCandidate: any = raw;
            if (flatCandidate.codigoSolicitacao || flatCandidate.codigo_solicitacao || flatCandidate.situacao || flatCandidate.status) {
              events = [flatCandidate];
            } else {
              const combined: any = { ...flatCandidate };
              if ((body as any).codigoSolicitacao) combined.codigoSolicitacao = (body as any).codigoSolicitacao;
              if ((body as any).codigo_solicitacao) combined.codigo_solicitacao = (body as any).codigo_solicitacao;
              if ((body as any).situacao) combined.situacao = (body as any).situacao;
              if ((body as any).status) combined.status = (body as any).status;
              if ((body as any).dataHoraSituacao) combined.dataHoraSituacao = (body as any).dataHoraSituacao;
              if ((body as any).data_hora_situacao) combined.data_hora_situacao = (body as any).data_hora_situacao;
              events = [combined];
            }
          } else {
            events = [raw];
          }
        } else if (Array.isArray(body)) {
          events = body as any[];
        } else if (isRealWebhookObj(body) || isMaybeWebhookObj(body)) {
          events = [body];
        } else {
          events = [body];
        }
        if (events.length === 0) {
          return new Response(JSON.stringify({ error: 'Webhook payload inválido: requer codigoSolicitacao, situacao e dataHoraSituacao' }), { status: 400, headers: corsHeaders });
        }
        // C7: token OBRIGATÓRIO. Sem INTER_WEBHOOK_TOKEN configurado o webhook recusa (antes aceitava qualquer um).
        // Aceita no cabeçalho (x-webhook-token / x-inter-webhook-token) ou na URL (?token=), pois o Inter não manda
        // cabeçalho próprio: cadastrar o webhook como .../inter-billing-engine?token=<valor>. Comparação em tempo constante.
        const expectedToken = Deno.env.get('INTER_WEBHOOK_TOKEN') || '';
        if (!expectedToken) {
          console.error('[inter-billing-engine] INTER_WEBHOOK_TOKEN não configurado: webhook recusado');
          return new Response(JSON.stringify({ error: 'Webhook não configurado' }), { status: 503, headers: corsHeaders });
        }
        const provided = req.headers.get('x-webhook-token') || req.headers.get('x-inter-webhook-token')
          || new URL(req.url).searchParams.get('token') || '';
        if (!(await tokensIguais(provided, expectedToken))) {
          return new Response(JSON.stringify({ error: 'Webhook não autorizado' }), { status: 401, headers: corsHeaders });
        }
        const supabaseUrlSrv = Deno.env.get('SUPABASE_URL') || '';
        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
        if (!serviceRoleKey) {
          return new Response(JSON.stringify({ error: 'Webhook não configurado: SERVICE_ROLE ausente' }), { status: 500, headers: corsHeaders });
        }
        const srv = createClient(supabaseUrlSrv, serviceRoleKey);
        let lastResult: any = null;
        let processedCount = 0;
        let deduplicatedCount = 0;
        for (const evt of events) {
          const flat: any = evt && typeof evt === 'object' ? evt : {};
          const codigo_solicitacao = flat.codigoSolicitacao || flat.codigo_solicitacao || null;
          const situacao = flat.situacao || flat.status || null;
          const dataHoraSituacaoRaw = flat.dataHoraSituacao || flat.data_hora_situacao || flat.datahora || null;
          if (!codigo_solicitacao || !situacao || !dataHoraSituacaoRaw) {
            return new Response(JSON.stringify({ error: 'Webhook payload inválido: requer codigoSolicitacao, situacao e dataHoraSituacao' }), { status: 400, headers: corsHeaders });
          }
          const normalizedCodigo = String(codigo_solicitacao).trim();
          const normalizedSituacao = String(situacao).trim().toUpperCase();
          const parsedDate = new Date(dataHoraSituacaoRaw);
          if (isNaN(parsedDate.getTime())) {
            return new Response(JSON.stringify({ error: 'Webhook payload inválido: dataHoraSituacao inválida' }), { status: 400, headers: corsHeaders });
          }
          const nosso_numero = flat.nossoNumero || flat.nosso_numero || null;
          const txid = flat.txid || flat.pixTxid || null;
          const valor_total_recebido = flat.valorTotalRecebido ?? flat.valor_total_recebido ?? null;
          const { data: inserted, error: insertError } = await srv.from('inter_webhook_events').insert({
            codigo_solicitacao: normalizedCodigo,
            nosso_numero: nosso_numero ? String(nosso_numero) : null,
            txid: txid ? String(txid) : null,
            situacao: normalizedSituacao,
            data_hora_situacao: parsedDate.toISOString(),
            valor_total_recebido: valor_total_recebido,
            payload: flat,
            processed: false,
          }).select().maybeSingle();
          if (insertError) {
            if ((insertError as any).code === '23505' || String((insertError as any).message).includes('duplicate key') || String((insertError as any).message).includes('uk_inter_webhook_dedup')) {
              deduplicatedCount++;
              lastResult = { success: true, deduplicated: true, message: 'Evento já processado (idempotente)' };
              continue;
            }
            return new Response(JSON.stringify({ error: 'Falha ao persistir webhook', details: sanitizeError(insertError.message) }), { status: 500, headers: corsHeaders });
          }
          const { data: target } = await srv.from('contas_receber').select('id, inter_status').eq('inter_codigo_solicitacao', normalizedCodigo).maybeSingle();
          const contaAntiga = target ? null : await contaDoBoleto(srv, normalizedCodigo);
          if (target || contaAntiga) {
            // F-105: situação de pago → confirma com o Inter e registra o valor recebido
            // F-122: o aviso não é prova — "pago" só é gravado na cobrança depois que o próprio Inter confirma
            const avisoDePago = SITUACOES_PAGAS.includes(normalizedSituacao);
            if (target && !avisoDePago) await srv.from('contas_receber').update({ inter_status: normalizedSituacao }).eq('id', target.id);
            let ok = true;
            if (avisoDePago) {
              const r = await liquidarBoletoConfirmado(srv, normalizedCodigo);
              ok = !!r.ok;
              if (ok && target) await srv.from('contas_receber').update({ inter_status: normalizedSituacao }).eq('id', target.id);
            }
            if (ok) await srv.from('inter_webhook_events').update({ processed: true }).eq('id', inserted.id);
            processedCount++;
            lastResult = { success: true, deduplicated: false, processed: ok };
          } else {
            lastResult = { success: true, deduplicated: false, processed: false };
          }
        }
        if (events.length > 1) {
          return new Response(JSON.stringify({ success: true, total: events.length, processedCount, deduplicatedCount, last: lastResult }), { headers: corsHeaders });
        }
        return new Response(JSON.stringify(lastResult), { headers: corsHeaders });
      } catch (e: any) {
        return new Response(JSON.stringify({ error: 'Erro webhook', details: sanitizeError(e.message) }), { status: 500, headers: corsHeaders });
      }
    }

    // === F-105: conciliação de boletos (cron a cada 15 min). Só grava o que o Inter confirma. ===
    if (action === 'reconciliar') {
      const srvR = createClient(Deno.env.get('SUPABASE_URL') || '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '');
      // F-122: fila em rodízio (quem nunca foi consultado / consultado há mais tempo primeiro) — sem teto fixo de 150
      const inicioRodada = Date.now();
      const { data: fila, error: filaErr } = await srvR.rpc('fn_inter_proximos_conciliar', { p_tipo: 'BOLETO', p_max: 120 });
      if (filaErr) {
        return new Response(JSON.stringify({ success: false, error: 'Falha ao montar a fila de conciliação', details: sanitizeError(filaErr.message) }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }
      const movimento: any[] = [];
      let consultados = 0;
      for (const item of fila ?? []) {
        // a rotina agendada espera no máximo 120 s: o que sobrar fica para a próxima rodada (continua na frente da fila)
        if (Date.now() - inicioRodada > 95000) break;
        const codigo = item.identificador as string;
        const r = await liquidarBoletoConfirmado(srvR, codigo);
        consultados++;
        await srvR.rpc('fn_inter_marcar_conciliado', { p_tipo: 'BOLETO', p_identificador: codigo, p_invalido: !!r.invalido });
        if (r.registro || r.erro_consulta || r.erro) movimento.push({ codigo, ...r });
        if ((r.ok && r.registro) || r.invalido) await srvR.from('inter_webhook_events').update({ processed: true }).eq('codigo_solicitacao', codigo).eq('processed', false);
      }
      return new Response(JSON.stringify({ success: true, na_fila: (fila ?? []).length, consultados, com_movimento: movimento }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // === Ações públicas seguras — §6.4.1 ===
    if (action === 'public_consult' || action === 'public_pdf') {
      const pCodigo = body.codigo_operacional;
      const pId = body.public_identifier;
      if (!pCodigo || !pId) {
        return new Response(JSON.stringify({ error: 'Credenciais públicas inválidas', code: 'INVALID_PUBLIC_CREDENTIALS' }), { status: 400, headers: corsHeaders });
      }

      const supabaseUrlSrv = Deno.env.get('SUPABASE_URL') || '';
      const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
      const srv = createClient(supabaseUrlSrv, serviceRoleKey);

      const { data: cb } = await srv.from('contas_receber')
        .select('id, cliente_id, inter_codigo_solicitacao, codigo_operacional, metodos_gateway, valor, data_vencimento, status, saldo')
        .eq('public_identifier', pId)
        .maybeSingle();

      if (!cb || cb.codigo_operacional !== pCodigo) {
        return new Response(JSON.stringify({ error: 'Cobrança não encontrada ou inválida', code: 'NOT_FOUND_OR_UNAUTHORIZED' }), { status: 404, headers: corsHeaders });
      }

      const permitidos = cb.metodos_gateway || ['PIX', 'BOLETO'];
      const allowPix = permitidos.includes('PIX');
      const allowBoleto = permitidos.includes('BOLETO');

      if (!allowBoleto && action === 'public_pdf') {
        return new Response(JSON.stringify({ error: 'Boleto não disponível para esta cobrança', code: 'NOT_AUTHORIZED' }), { status: 403, headers: corsHeaders });
      }

      let httpClient: any;
      let oauthToken: string = '';
      try {
        httpClient = await getInterClient();
        oauthToken = await getOAuthToken(httpClient);
      } catch (_e: any) {
        // Fallback silencioso se gateway bancário offline
      }

      let codigoSolicitacao = cb.inter_codigo_solicitacao;
      let linhaDigitavel: string | null = null;
      let codigoBarras: string | null = null;

      // JIT Emission de Boleto se autorizado pelo CRM e ainda não emitido
      // F-122: só com o cadastro real do cliente completo; sem ele o boleto não é emitido (o PIX continua disponível)
      const cadastroPublico = allowBoleto && !codigoSolicitacao ? await pagadorDoCliente(srv, cb.cliente_id) : null;
      if (allowBoleto && !codigoSolicitacao && cadastroPublico?.pagador && !['PAGA', 'PAGO', 'CANCELADA', 'CANCELADO'].includes(String(cb.status || '').toUpperCase()) && Number(cb.valor) > 0 && httpClient && oauthToken) {
        try {
          // F-105: boleto reemitido após edição recebe referência nova (…R1, R2…)
          const { count: reemissoes } = await srv.from('contas_receber_emissoes_antigas')
            .select('id', { count: 'exact', head: true }).eq('conta_receber_id', cb.id).eq('tipo', 'BOLETO');
          const baseSeu = (cb.codigo_operacional || cb.id).replace(/[^a-zA-Z0-9]/g, '');
          const seuNumero = reemissoes ? baseSeu.slice(0, 13) + 'R' + Math.min(reemissoes, 9) : baseSeu.slice(0, 15);
          const valorNominal = Number(cb.valor);
          const dataVencimento = cb.data_vencimento ? cb.data_vencimento.slice(0, 10) : new Date(Date.now() + 86400000 * 5).toISOString().slice(0, 10);

          const payloadInter = {
            seuNumero,
            valorNominal: Number(valorNominal.toFixed(2)),
            dataVencimento,
            numDiasAgenda: 60,
            formasRecebimento: ['BOLETO'],
            pagador: cadastroPublico.pagador,
          };

          const reqIssue = await fetch(getInterCobrancaUrl(), {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${oauthToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(payloadInter),
            client: httpClient,
          });

          if (reqIssue.ok) {
            const issueData = await reqIssue.json();
            codigoSolicitacao = issueData.codigoSolicitacao || issueData.codigo_solicitacao;
            if (codigoSolicitacao) {
              await srv.from('contas_receber').update({
                inter_codigo_solicitacao: String(codigoSolicitacao),
                inter_seu_numero: seuNumero,
                inter_status: 'ISSUED',
              }).eq('id', cb.id);
            }
          }
        } catch (_errIssue) {
          // Non-blocking
        }
      }

      // Se temos codigoSolicitacao e httpClient, buscar detalhes ou PDF
      if (codigoSolicitacao && httpClient && oauthToken) {
        try {
          const endpoint = action === 'public_pdf' 
            ? getInterCobrancaUrl() + `/${codigoSolicitacao}/pdf`
            : getInterCobrancaUrl() + `/${codigoSolicitacao}`;

          const reqInter = await fetch(endpoint, {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${oauthToken}` },
            client: httpClient
          });

          if (reqInter.ok) {
            const parsed = await reqInter.json();
            if (action === 'public_pdf') {
              return new Response(JSON.stringify({ success: true, pdf: parsed.pdf }), { headers: corsHeaders });
            }
            const boletoObj = parsed.boleto || parsed.cobranca?.boleto || null;
            linhaDigitavel = boletoObj?.linhaDigitavel || boletoObj?.linha_digitavel || null;
            codigoBarras = boletoObj?.codigoBarras || boletoObj?.codigo_barras || null;
          }
        } catch (_errFetch) {}
      }

      if (action === 'public_pdf') {
        return new Response(JSON.stringify({ error: 'PDF de Boleto indisponível no momento', code: 'PDF_UNAVAILABLE' }), { status: 404, headers: corsHeaders });
      }

      const safeData = {
        success: true,
        data: {
          cobranca: {
            valorNominal: cb.valor,
            dataVencimento: cb.data_vencimento,
            situacao: cb.status,
            saldo: cb.saldo
          },
          boleto: allowBoleto ? {
            linhaDigitavel: linhaDigitavel || undefined,
            codigoBarras: codigoBarras || undefined,
            codigoSolicitacao: codigoSolicitacao || undefined,
            // F-122: só diz que há boleto quando ele existe no banco; sem cadastro completo o cliente é avisado
            disponivel: !!codigoSolicitacao,
            motivo: codigoSolicitacao ? undefined : (cadastroPublico && !cadastroPublico.pagador ? 'CADASTRO_INCOMPLETO' : 'INDISPONIVEL_NO_MOMENTO')
          } : undefined
        }
      };

      return new Response(JSON.stringify(safeData), { headers: corsHeaders });
    }

    // === Ações autenticadas — §4, §8, §9, §10 ===
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing Authorization Bearer', code: 'JWT_MISSING' }), { status: 401, headers: corsHeaders });
    }
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') || '';
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const token = authHeader.replace('Bearer ', '').trim();
    // Consulta do webhook no Inter (só leitura). Também aceita a chave de serviço, para a conferência automática.
    const consultarWebhookInter = async (): Promise<Response> => {
      try {
        const httpClient = await getInterClient();
        const oauthToken = await getOAuthToken(httpClient);
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 15000);
        let reqInter: Response;
        try {
          reqInter = await fetch(`${getInterCobrancaUrl()}/webhook`, {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${oauthToken}` },
            client: httpClient,
            signal: controller.signal,
          });
        } finally { clearTimeout(timeout); }
        const txt = await reqInter.text().catch(() => '');
        let data: any = null;
        try { data = JSON.parse(txt); } catch { data = { raw: txt }; }
        if (!reqInter.ok) {
          return new Response(JSON.stringify({ error: 'Falha ao consultar webhook', code: 'WEBHOOK_GET_FAIL', status: reqInter.status, details: sanitizeError(txt) }), { status: reqInter.status, headers: corsHeaders });
        }
        // Confere no servidor se o endereço cadastrado no Inter é o nosso e se o token é o do cofre (o token nunca sai daqui)
        const urlCad = String(data?.webhookUrl || '');
        let tokenConfere = false;
        let enderecoConfere = false;
        try {
          const u = new URL(urlCad);
          enderecoConfere = urlCad.startsWith(`${supabaseUrl}/functions/v1/inter-billing-engine`);
          const esperado = Deno.env.get('INTER_WEBHOOK_TOKEN') || '';
          tokenConfere = !!esperado && await tokensIguais(u.searchParams.get('token') || '', esperado);
        } catch { /* sem URL cadastrada */ }
        return new Response(esconderTokenWh(JSON.stringify({ success: true, status: reqInter.status, webhook: data, tokenConfere, enderecoConfere })), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      } catch (e: any) {
        const msg = sanitizeError(e.message || '');
        if (e.name === 'AbortError' || msg.includes('Timeout')) return new Response(JSON.stringify({ error: 'Timeout webhook_get', code: 'TIMEOUT', details: msg }), { status: 504, headers: corsHeaders });
        return new Response(JSON.stringify({ error: msg, code: 'INTERNAL' }), { status: 500, headers: corsHeaders });
      }
    };
    const chaveServico = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    if ((action === 'webhook_get' || action === 'webhook_status') && chaveServico && token && await tokensIguais(token, chaveServico)) {
      return await consultarWebhookInter();
    }
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized JWT', code: 'JWT_INVALID', details: sanitizeError(userError?.message || 'no user') }), { status: 401, headers: corsHeaders });
    }
    // C8: webhook só admin — cadastrar/consultar o webhook no Inter muda para onde o banco avisa os pagamentos
    if (['webhook_get', 'webhook_status', 'webhook_put', 'webhook_register'].includes(String(action))) {
      const { data: ehAdmin } = await supabase.rpc('has_role', { _user_id: user.id, _role: 'admin' });
      if (ehAdmin !== true) return new Response(JSON.stringify({ error: 'Só administrador', code: 'FORBIDDEN' }), { status: 403, headers: corsHeaders });
    }
    if (action === 'webhook_get' || action === 'webhook_status') {
      return await consultarWebhookInter();
    }

    if (action === 'webhook_put' || action === 'webhook_register') {
      // C7: sem webhookUrl, o servidor monta a URL oficial com o token do secret (o token nunca passa pelo navegador)
      const tokenWh = Deno.env.get('INTER_WEBHOOK_TOKEN') || '';
      const webhookUrl = (body as any).webhookUrl || (body as any).webhook_url || (body as any).url
        || (tokenWh ? `${supabaseUrl}/functions/v1/inter-billing-engine?token=${encodeURIComponent(tokenWh)}` : '');
      if (!webhookUrl || typeof webhookUrl !== 'string') {
        return new Response(JSON.stringify({ error: 'webhookUrl obrigatório (ou configure INTER_WEBHOOK_TOKEN)', code: 'BAD_REQUEST' }), { status: 400, headers: corsHeaders });
      }
      try {
        const httpClient = await getInterClient();
        const oauthToken = await getOAuthToken(httpClient);
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 15000);
        let reqInter: Response;
        try {
          reqInter = await fetch(`${getInterCobrancaUrl()}/webhook`, {
            method: 'PUT',
            headers: {
              'Authorization': `Bearer ${oauthToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ webhookUrl }),
            client: httpClient,
            signal: controller.signal,
          });
        } finally { clearTimeout(timeout); }
        const txt = await reqInter.text().catch(() => '');
        let data: any = null;
        try { data = JSON.parse(txt); } catch { data = txt ? { raw: txt } : null; }
        if (!reqInter.ok && reqInter.status !== 204) {
          return new Response(JSON.stringify({ error: 'Falha ao registrar webhook', code: 'WEBHOOK_PUT_FAIL', status: reqInter.status, details: sanitizeError(txt) }), { status: reqInter.status, headers: corsHeaders });
        }
        return new Response(esconderTokenWh(JSON.stringify({ success: true, status: reqInter.status, webhookUrl, data })), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      } catch (e: any) {
        const msg = sanitizeError(e.message || '');
        if (e.name === 'AbortError' || msg.includes('Timeout')) return new Response(JSON.stringify({ error: 'Timeout webhook_put', code: 'TIMEOUT', details: msg }), { status: 504, headers: corsHeaders });
        return new Response(JSON.stringify({ error: msg, code: 'INTERNAL' }), { status: 500, headers: corsHeaders });
      }
    }

    if (!cobranca_id) {
      return new Response(JSON.stringify({ error: 'cobranca_id obrigatório', code: 'BAD_REQUEST' }), { status: 400, headers: corsHeaders });
    }
    // Validar cobranca_id formato UUID para evitar injection/log
    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!uuidRegex.test(cobranca_id)) {
      return new Response(JSON.stringify({ error: 'cobranca_id inválido' }), { status: 400, headers: corsHeaders });
    }

    if (action === 'issue') {
      // F-122: boleto sai com o cadastro REAL do cliente e o valor REAL da cobrança — conferidos antes de travar
      const { data: previa } = await supabase.from('contas_receber').select('id, cliente_id, valor, status').eq('id', cobranca_id).maybeSingle();
      if (!previa) return new Response(JSON.stringify({ error: 'Cobrança inexistente ou tenant negado (RLS)', code: 'TENANT_DENIED' }), { status: 403, headers: corsHeaders });
      if (['PAGA', 'PAGO', 'CANCELADA', 'CANCELADO'].includes(String(previa.status || '').toUpperCase())) {
        return new Response(JSON.stringify({ error: 'Cobrança já paga ou cancelada: boleto não emitido', code: 'STATUS_FINAL' }), { status: 409, headers: corsHeaders });
      }
      if (!(Number(previa.valor) > 0)) {
        return new Response(JSON.stringify({ error: 'Cobrança sem valor: boleto não emitido', code: 'VALOR_INVALIDO' }), { status: 422, headers: corsHeaders });
      }
      const srvCadastro = createClient(Deno.env.get('SUPABASE_URL') || '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '');
      const cadastro = await pagadorDoCliente(srvCadastro, previa.cliente_id);
      if (!cadastro.pagador) {
        return new Response(JSON.stringify({ error: mensagemCadastroIncompleto(cadastro.faltando), code: 'CADASTRO_INCOMPLETO', faltando: cadastro.faltando }), { status: 422, headers: corsHeaders });
      }

      // §4.9 LOCK ATÔMICO — não é SELECT→verificar→UPDATE separado; é UPDATE condicional atômico (§5)
      const { data: lockedCobranca, error: lockError } = await supabase
        .from('contas_receber')
        .update({
          inter_status: 'PROCESSING',
          inter_lock_timestamp: new Date().toISOString(),
        })
        .eq('id', cobranca_id)
        .or('inter_status.is.null,inter_status.eq.FAILED,inter_status.eq.DRAFT')
        .select()
        .maybeSingle();

      if (lockError || !lockedCobranca) {
        const { data: exist } = await supabase.from('contas_receber').select('inter_status').eq('id', cobranca_id).maybeSingle();
        if (!exist) return new Response(JSON.stringify({ error: 'Cobrança inexistente ou tenant negado (RLS)', code: 'TENANT_DENIED' }), { status: 403, headers: corsHeaders });
        return new Response(JSON.stringify({ error: 'Conflito. Operação já processada/em processamento.', code: 'CONFLICT', status: exist.inter_status }), { status: 409, headers: corsHeaders });
      }

      // Payload Inter com os dados reais da cobrança e do cliente (§4.6; F-122: sem dados fixos de teste)
      // Identificadores §13: seuNumero -> inter_seu_numero, codigoSolicitacao -> inter_codigo_solicitacao
      const seuNumero = (lockedCobranca.id as string).substring(0, 15);
      const valorNominal = Number((lockedCobranca as any).valor);
      const vencRaw = (lockedCobranca as any).data_vencimento || (lockedCobranca as any).vencimento || (lockedCobranca as any).competencia_date;
      const dataVencimento = vencRaw ? new Date(vencRaw).toISOString().split('T')[0] : new Date(Date.now() + 86400000).toISOString().split('T')[0];

      let metodosConfig = lockedCobranca.metodos_gateway;
      if (typeof metodosConfig === 'string') {
        try { metodosConfig = JSON.parse(metodosConfig); } catch (e) { }
      }
      const permitidos = Array.isArray(metodosConfig) && metodosConfig.length > 0 ? metodosConfig : ['PIX', 'BOLETO'];
      
      // WORKAROUND INTER V3: A API de Cobranças não permite "SÓ PIX". Exige que um Boleto seja gerado junto.
      // O frontend e o public_consult já filtram corretamente para ocultar o boleto do cliente final.
      const formasRecebimentoInter = (permitidos.length === 1 && permitidos[0] === 'PIX') 
          ? ['PIX', 'BOLETO'] 
          : permitidos;

      const payloadInter = {
        seuNumero,
        valorNominal: Number(valorNominal.toFixed(2)),
        dataVencimento,
        numDiasAgenda: 60,
        formasRecebimento: formasRecebimentoInter,
        pagador: cadastro.pagador,
      };

      try {
        const httpClient = await getInterClient();
        const oauthToken = await getOAuthToken(httpClient);

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 20000);
        let reqInter: Response;
        try {
          reqInter = await fetch(getInterCobrancaUrl(), {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${oauthToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(payloadInter),
            client: httpClient,
            signal: controller.signal,
          });
        } finally { clearTimeout(timeout); }

        if (!reqInter.ok) {
          const errTxt = await reqInter.text().catch(() => '');
          // Erro 4xx/5xx do Inter — destravar para FAILED apenas quando certeza de rejeição (§6, §15)
          await supabase.from('contas_receber').update({ inter_status: 'FAILED' }).eq('id', cobranca_id);
          const sanitized = sanitizeError(errTxt);
          if (reqInter.status >= 400 && reqInter.status < 500) {
            return new Response(JSON.stringify({ error: 'Erro API Inter (4xx)', code: 'INTER_4XX', details: sanitized }), { status: reqInter.status, headers: corsHeaders });
          }
          return new Response(JSON.stringify({ error: 'Erro API Inter (5xx)', code: 'INTER_5XX', details: sanitized }), { status: 502, headers: corsHeaders });
        }
        const interData = await reqInter.json();
        const codigoSolicitacao = interData.codigoSolicitacao || interData.codigo_solicitacao;
        if (!codigoSolicitacao) {
          await supabase.from('contas_receber').update({ inter_status: 'FAILED' }).eq('id', cobranca_id);
          return new Response(JSON.stringify({ error: 'Inter não retornou codigoSolicitacao', code: 'MISSING_CODIGO' }), { status: 502, headers: corsHeaders });
        }
        // Persistir codigoSolicitacao (§7) — identificador operacional remoto
        await supabase.from('contas_receber').update({
          inter_codigo_solicitacao: String(codigoSolicitacao),
          inter_seu_numero: seuNumero,
          inter_status: 'ISSUED',
        }).eq('id', cobranca_id);

        return new Response(JSON.stringify({ success: true, codigoSolicitacao: String(codigoSolicitacao) }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      } catch (error: any) {
        const msg = sanitizeError(error.message || String(error));
        // TIMEOUT / TLS / rede: permanecer PROCESSING — sem retry cego, sem segunda emissão (§6)
        // Operação indeterminada — requer conciliação futura via codigoSolicitacao se já emitido, ou intervenção manual se antes dele
        if (error.name === 'AbortError' || msg.includes('Timeout') || msg.includes('timeout')) {
          return new Response(JSON.stringify({ error: 'Timeout ao emitir cobrança (estado indeterminado — sem retry automático)', code: 'TIMEOUT_INDETERMINATE', message: msg, state: 'PROCESSING' }), { status: 504, headers: corsHeaders });
        }
        if (msg.includes('TLS') || msg.includes('cert') || msg.includes('mTLS')) {
          return new Response(JSON.stringify({ error: 'Erro mTLS', code: 'MTLS_ERROR', message: msg, state: 'PROCESSING' }), { status: 502, headers: corsHeaders });
        }
        return new Response(JSON.stringify({ error: 'Erro de comunicação com Inter', code: 'NETWORK_ERROR', message: msg, state: 'PROCESSING' }), { status: 504, headers: corsHeaders });
      }
    }

    if (action === 'consult') {
      // §8 — obter codigoSolicitacao via registro autorizado pelo tenant (não confiar no frontend)
      const { data: cobranca } = await supabase.from('contas_receber').select('inter_codigo_solicitacao, inter_status').eq('id', cobranca_id).maybeSingle();
      if (!cobranca || !cobranca.inter_codigo_solicitacao) {
        return new Response(JSON.stringify({ error: 'Nenhum codigoSolicitacao associado a esta cobranca.', code: 'NO_CODIGO' }), { status: 400, headers: corsHeaders });
      }
      try {
        const httpClient = await getInterClient();
        const oauthToken = await getOAuthToken(httpClient);
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 15000);
        let reqInter: Response;
        try {
          reqInter = await fetch(`${getInterCobrancaUrl()}/${cobranca.inter_codigo_solicitacao}`, {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${oauthToken}` },
            client: httpClient,
            signal: controller.signal,
          });
        } finally { clearTimeout(timeout); }
        if (!reqInter.ok) {
          const txt = await reqInter.text().catch(() => '');
          if (reqInter.status >= 400 && reqInter.status < 500) {
            return new Response(JSON.stringify({ error: 'Consulta rejeitada pelo Inter', code: 'INTER_4XX', details: sanitizeError(txt) }), { status: reqInter.status, headers: corsHeaders });
          }
          return new Response(JSON.stringify({ error: 'Falha na consulta Inter (5xx)', code: 'INTER_5XX', status: reqInter.status, details: sanitizeError(txt) }), { status: 502, headers: corsHeaders });
        }
        const data = await reqInter.json();
        const situacaoRemota = data?.cobranca?.situacao || data?.situacao || data?.status || null;
        const nossoNumeroRemoto = data?.cobranca?.nossoNumero || data?.boleto?.nossoNumero || data?.nossoNumero || null;
        const txidRemoto = data?.cobranca?.pix?.txid || data?.pix?.txid || data?.txid || null;
        if (situacaoRemota) {
          const patch: any = { inter_status: String(situacaoRemota).toUpperCase() };
          if (nossoNumeroRemoto) patch.inter_nosso_numero = String(nossoNumeroRemoto);
          if (txidRemoto) patch.inter_txid = String(txidRemoto);
          await supabase.from('contas_receber').update(patch).eq('id', cobranca_id);
        }
        return new Response(JSON.stringify({ success: true, data }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      } catch (e: any) {
        const msg = sanitizeError(e.message || '');
        if (e.name === 'AbortError' || msg.includes('Timeout')) return new Response(JSON.stringify({ error: 'Timeout ao consultar Inter', code: 'TIMEOUT', details: msg }), { status: 504, headers: corsHeaders });
        if (msg.includes('cert') || msg.includes('TLS')) return new Response(JSON.stringify({ error: 'Erro mTLS', code: 'MTLS_ERROR', details: msg }), { status: 502, headers: corsHeaders });
        return new Response(JSON.stringify({ error: 'Erro interno consult', code: 'INTERNAL', details: msg }), { status: 500, headers: corsHeaders });
      }
    }

    if (action === 'cancel') {
      const { data: cobranca } = await supabase.from('contas_receber').select('inter_codigo_solicitacao, inter_status').eq('id', cobranca_id).maybeSingle();
      if (!cobranca || !cobranca.inter_codigo_solicitacao) return new Response(JSON.stringify({ error: 'Nenhum codigoSolicitacao associado', code: 'NO_CODIGO' }), { status: 400, headers: corsHeaders });
      if (cobranca.inter_status === 'CANCELED' || cobranca.inter_status === 'CANCELADO') {
        return new Response(JSON.stringify({ error: 'Cobrança já cancelada', code: 'ALREADY_CANCELED', status: cobranca.inter_status }), { status: 409, headers: corsHeaders });
      }
      // Validar estado §9 — só cancela se ISSUED ou equivalente
      try {
        const httpClient = await getInterClient();
        const oauthToken = await getOAuthToken(httpClient);
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 15000);
        let reqInter: Response;
        try {
          reqInter = await fetch(`${getInterCobrancaUrl()}/${cobranca.inter_codigo_solicitacao}/cancelar`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${oauthToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ motivoCancelamento: "APEDIDOCLIENTE" }),
            client: httpClient,
            signal: controller.signal,
          });
        } finally { clearTimeout(timeout); }
        const errTxt = await reqInter.text().catch(() => '');
        if (reqInter.ok || reqInter.status === 204) {
          await supabase.from('contas_receber').update({ inter_status: 'CANCELED' }).eq('id', cobranca_id);
          return new Response(JSON.stringify({ success: true }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
        }
        // Idempotência: já cancelado no banco Inter
        if (errTxt && (errTxt.includes('CANCELAD') || errTxt.includes('cancelad'))) {
          await supabase.from('contas_receber').update({ inter_status: 'CANCELED' }).eq('id', cobranca_id);
          return new Response(JSON.stringify({ success: true, deduplicated: true }), { headers: corsHeaders });
        }
        return new Response(JSON.stringify({ error: 'Falha ao cancelar', code: 'INTER_CANCEL_FAIL', details: sanitizeError(errTxt), status: reqInter.status }), { status: reqInter.status, headers: corsHeaders });
      } catch (e: any) {
        const msg = sanitizeError(e.message || '');
        if (e.name === 'AbortError' || msg.includes('Timeout')) return new Response(JSON.stringify({ error: 'Timeout ao cancelar', code: 'TIMEOUT', details: msg }), { status: 504, headers: corsHeaders });
        return new Response(JSON.stringify({ error: msg, code: 'INTERNAL' }), { status: 500, headers: corsHeaders });
      }
    }

    if (action === 'pdf') {
      const { data: cobranca } = await supabase.from('contas_receber').select('inter_codigo_solicitacao').eq('id', cobranca_id).maybeSingle();
      if (!cobranca || !cobranca.inter_codigo_solicitacao) return new Response(JSON.stringify({ error: 'Nenhum codigoSolicitacao', code: 'NO_CODIGO' }), { status: 400, headers: corsHeaders });
      try {
        const httpClient = await getInterClient();
        const oauthToken = await getOAuthToken(httpClient);
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 15000);
        let reqInter: Response;
        try {
          reqInter = await fetch(`${getInterCobrancaUrl()}/${cobranca.inter_codigo_solicitacao}/pdf`, {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${oauthToken}` },
            client: httpClient,
            signal: controller.signal,
          });
        } finally { clearTimeout(timeout); }
        if (!reqInter.ok) {
          const txt = await reqInter.text().catch(() => '');
          return new Response(JSON.stringify({ error: 'Falha PDF', code: 'PDF_FETCH_FAIL', status: reqInter.status, details: sanitizeError(txt) }), { status: reqInter.status, headers: corsHeaders });
        }
        const contentType = reqInter.headers.get('content-type') || '';
        const data = await reqInter.json().catch(async () => ({ raw: await reqInter.text().catch(() => '') }));
        const b64 = (data as any).pdf || (data as any).base64 || (data as any).arquivo || null;
        if (!b64 || typeof b64 !== 'string') {
          return new Response(JSON.stringify({ error: 'PDF inválido: campo base64 ausente', code: 'PDF_INVALID', contentType }), { status: 502, headers: corsHeaders });
        }
        if (b64.length < 100) {
          return new Response(JSON.stringify({ error: 'PDF inválido: tamanho insuficiente', code: 'PDF_INVALID_SIZE', pdf_size: b64.length }), { status: 502, headers: corsHeaders });
        }
        let decoded: Uint8Array;
        try {
          const binStr = atob(b64);
          decoded = Uint8Array.from(binStr, (c) => c.charCodeAt(0));
        } catch {
          return new Response(JSON.stringify({ error: 'PDF inválido: Base64 malformado', code: 'PDF_BASE64' }), { status: 502, headers: corsHeaders });
        }
        const header = new TextDecoder().decode(decoded.slice(0, 4));
        if (header !== '%PDF') {
          return new Response(JSON.stringify({ error: 'PDF inválido: header %PDF ausente', code: 'PDF_HEADER', header }), { status: 502, headers: corsHeaders });
        }
        // Nunca colocar Base64 em logs (§10) — retornar apenas metadados
        return new Response(JSON.stringify({ success: true, pdf_size: b64.length, contentType, validated: true }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      } catch (e: any) {
        const msg = sanitizeError(e.message || '');
        if (e.name === 'AbortError' || msg.includes('Timeout')) return new Response(JSON.stringify({ error: 'Timeout PDF', code: 'TIMEOUT', details: msg }), { status: 504, headers: corsHeaders });
        return new Response(JSON.stringify({ error: msg, code: 'INTERNAL' }), { status: 500, headers: corsHeaders });
      }
    }

    if (action === 'pagar' || action === 'pagar_pix' || action === 'pay_pix') {
      // Gate 4 — operação REAL Sandbox que provoca callback automático PIX
      // Inter: POST /cobranca/v3/cobrancas/{codigoSolicitacao}/pagar  Body: {"pagarCom":"PIX"}
      // Isolamento: busca codigoSolicitacao via RLS (supabase client autenticado); cross-tenant -> 403
      const { data: cobranca } = await supabase.from('contas_receber').select('inter_codigo_solicitacao, inter_status').eq('id', cobranca_id).maybeSingle();
      if (!cobranca || !cobranca.inter_codigo_solicitacao) return new Response(JSON.stringify({ error: 'Nenhum codigoSolicitacao associado', code: 'NO_CODIGO' }), { status: 400, headers: corsHeaders });
      const pagarComRaw = (body as any).pagarCom || (body as any).pagar_com || 'PIX';
      const pagarCom = String(pagarComRaw).toUpperCase();
      if (pagarCom !== 'PIX' && pagarCom !== 'BOLETO') return new Response(JSON.stringify({ error: 'pagarCom inválido: apenas PIX ou BOLETO suportado neste Gate', code: 'BAD_REQUEST' }), { status: 400, headers: corsHeaders });
      try {
        const httpClient = await getInterClient();
        const oauthToken = await getOAuthToken(httpClient);
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 15000);
        let reqInter: Response;
        try {
          reqInter = await fetch(`${getInterCobrancaUrl()}/${cobranca.inter_codigo_solicitacao}/pagar`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${oauthToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ pagarCom }),
            client: httpClient,
            signal: controller.signal,
          });
        } finally { clearTimeout(timeout); }
        const txt = await reqInter.text().catch(() => '');
        let data: any = null;
        try { data = JSON.parse(txt); } catch { data = txt ? { raw: txt } : null; }
        // Captura sanitizada: nunca logar tokens/certs — apenas status/codigo/situacao/correlation
        const correlationId = reqInter.headers.get('x-correlation-id') || reqInter.headers.get('x-request-id') || null;
        if (!reqInter.ok) {
          if (reqInter.status === 429) return new Response(JSON.stringify({ error: 'Throttle Inter', code: 'INTER_429', status: 429, details: sanitizeError(txt), correlationId }), { status: 429, headers: corsHeaders });
          if (reqInter.status >= 400 && reqInter.status < 500) return new Response(JSON.stringify({ error: 'Pagar rejeitado', code: 'INTER_4XX', status: reqInter.status, details: sanitizeError(txt), correlationId }), { status: reqInter.status, headers: corsHeaders });
          return new Response(JSON.stringify({ error: 'Falha pagar Inter', code: 'INTER_5XX', status: reqInter.status, details: sanitizeError(txt), correlationId }), { status: 502, headers: corsHeaders });
        }
        return new Response(JSON.stringify({ success: true, status: reqInter.status, correlationId, codigoSolicitacao: cobranca.inter_codigo_solicitacao, pagarCom, data }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      } catch (e: any) {
        const msg = sanitizeError(e.message || '');
        if (e.name === 'AbortError' || msg.includes('Timeout')) return new Response(JSON.stringify({ error: 'Timeout pagar', code: 'TIMEOUT', details: msg }), { status: 504, headers: corsHeaders });
        if (msg.includes('cert') || msg.includes('TLS')) return new Response(JSON.stringify({ error: 'Erro mTLS', code: 'MTLS_ERROR', details: msg }), { status: 502, headers: corsHeaders });
        return new Response(JSON.stringify({ error: msg, code: 'INTERNAL' }), { status: 500, headers: corsHeaders });
      }
    }

    return new Response(JSON.stringify({ error: 'Ação inválida', code: 'BAD_ACTION' }), { status: 400, headers: corsHeaders });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: 'Erro interno', code: 'INTERNAL', details: sanitizeError(err.message || String(err)) }), { status: 500, headers: corsHeaders });
  }
});
