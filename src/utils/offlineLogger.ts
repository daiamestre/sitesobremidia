import { supabaseConfig } from "@/supabaseConfig";
import { resolveDeviceId } from "@/components/player/playerPlaylist";

const QUEUE_KEY = "codemidia_playback_queue";
/** 2.4: exibições em andamento (abertas). Se a página morrer, viram INTERROMPIDA na próxima abertura. */
const ABERTAS_KEY = "codemidia_exibicoes_abertas";
const MAX_QUEUE_SIZE = 5000;

// v1 (antiga, por tela e aparelho) e v2 (2.4: idempotente por event_id). A v2 é tentada primeiro.
const RPC_V1 = '/rest/v1/rpc/fn_player_registrar_exibicoes';
const RPC_V2 = `${RPC_V1}_v2`;
const LOTE_V2 = 200;
const LOTE_V1 = 50;
const PAUSA_V2_MS = 30 * 60_000; // v2 ausente no banco: tenta de novo daqui a 30 min
const RETENCAO_MS = 7 * 24 * 60 * 60_000; // o servidor recusa exibição com mais de 7 dias

export type ResultadoExibicao = 'OK' | 'FALHA' | 'INTERROMPIDA';

export interface PlaybackLogEntry {
    screen_id: string;
    media_id: string;
    playlist_id: string | null;
    /** duração PLANEJADA do item (segundos) */
    duration: number;
    status: string;
    started_at: string;
    /** F-147: zona em que a mídia foi exibida (ausente = tela cheia) */
    zona_id?: string;
    zona_numero?: number;
    // ---- 2.4 prova de exibição v2 (preenchidos sozinhos quando faltam)
    event_id?: string;
    ended_at?: string;
    /** duração REAL exibida (ms) */
    duracao_real_ms?: number;
    resultado?: ResultadoExibicao;
    hash?: string;
}

/** Exibição em andamento: aberta ANTES de aparecer, fechada com a duração real. */
export interface ExibicaoAberta {
    event_id: string;
    screen_id: string;
    media_id: string;
    playlist_id: string | null;
    duration: number;
    started_at: string;
    zona_id?: string;
    zona_numero?: number;
    /** relógio monotônico (ms) no início */
    t0: number;
}

/** Relógios (trocáveis nos testes): monotônico para a duração e de parede para as datas. */
export const relogio = {
    monotonico: (): number => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now()),
    agora: (): number => Date.now(),
};

let v2IndisponivelAte = 0;

export function novoEventId(): string {
    const c = (globalThis as { crypto?: Crypto }).crypto;
    if (c?.randomUUID) return c.randomUUID();
    const b = new Uint8Array(16);
    if (c?.getRandomValues) c.getRandomValues(b); else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
    b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
    const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** v2 não existe no banco: 404 do PostgREST, PGRST202 ou 42883 (undefined_function). */
export function funcaoInexistente(status: number | null | undefined, corpo: string | null | undefined): boolean {
    const c = corpo ?? '';
    return status === 404 || c.includes('PGRST202') || c.includes('42883') ||
        /could not find the function/i.test(c) || (/function/i.test(c) && /does not exist/i.test(c));
}

function lerJson<T>(chave: string, vazio: T): T {
    try { const s = localStorage.getItem(chave); return s ? (JSON.parse(s) as T) : vazio; } catch { return vazio; }
}
function lerFila(): PlaybackLogEntry[] { return lerJson<PlaybackLogEntry[]>(QUEUE_KEY, []); }
function gravarFila(q: PlaybackLogEntry[]) {
    if (q.length > MAX_QUEUE_SIZE) q = q.slice(q.length - MAX_QUEUE_SIZE);
    localStorage.setItem(QUEUE_KEY, JSON.stringify(q));
}
function lerAbertas(): Record<string, Omit<ExibicaoAberta, 't0'>> { return lerJson(ABERTAS_KEY, {}); }

/** Completa um registro para a v2. Registro antigo da fila (sem id) recebe um event_id que fica gravado. */
function normalizar(e: PlaybackLogEntry, fimAgora: boolean): PlaybackLogEntry {
    if (e.event_id && e.resultado && e.ended_at && typeof e.duracao_real_ms === 'number') return e;
    const inicio = Date.parse(e.started_at);
    let dur = e.duracao_real_ms;
    let fim = e.ended_at;
    if (typeof dur !== 'number') {
        if (fimAgora && !Number.isNaN(inicio)) dur = Math.max(0, relogio.agora() - inicio); // chamada ao fim da exibição
        else dur = Math.max(0, Math.round((e.duration || 0) * 1000)); // fila antiga: o melhor dado é o planejado
    }
    if (!fim) fim = Number.isNaN(inicio) ? e.started_at : new Date(inicio + dur).toISOString();
    return { ...e, event_id: e.event_id || novoEventId(), resultado: e.resultado ?? 'OK', ended_at: fim, duracao_real_ms: dur };
}

async function sha256(texto: string): Promise<string | undefined> {
    try {
        const sub = (globalThis as { crypto?: Crypto }).crypto?.subtle;
        if (!sub) return undefined; // página sem contexto seguro (http): vai sem hash
        const d = await sub.digest('SHA-256', new TextEncoder().encode(texto));
        return Array.from(new Uint8Array(d), (x) => x.toString(16).padStart(2, '0')).join('');
    } catch { return undefined; }
}

/** Mesmo formato do Player Android: sha256("device|event|screen|media|started|ended|dur|resultado"). */
export function textoDoHash(device: string | null | undefined, e: PlaybackLogEntry): string {
    return [device ?? '', e.event_id ?? '', e.screen_id, e.media_id, e.started_at, e.ended_at ?? '',
        String(e.duracao_real_ms ?? 0), e.resultado ?? ''].join('|');
}

/** device_id vai no corpo: a v2 autentica pelo x-device-id OU pelo device_id do evento (sem ele, o evento é rejeitado). */
function paraV2(e: PlaybackLogEntry, deviceId: string) {
    return {
        event_id: e.event_id, device_id: deviceId, screen_id: e.screen_id, media_id: e.media_id, playlist_id: e.playlist_id ?? null,
        zona_id: e.zona_id ?? null, campanha_id: null, started_at: e.started_at, ended_at: e.ended_at ?? null,
        duracao_real_ms: e.duracao_real_ms ?? 0, resultado: e.resultado ?? 'OK', hash: e.hash ?? null,
    };
}

/** v1 só entende exibição completa: vai só o OK, com a duração REAL em segundos (mínimo 1). */
function paraV1(e: PlaybackLogEntry): PlaybackLogEntry {
    const r: PlaybackLogEntry = {
        screen_id: e.screen_id, media_id: e.media_id, playlist_id: e.playlist_id ?? null,
        duration: Math.max(1, Math.round((e.duracao_real_ms ?? (e.duration || 0) * 1000) / 1000)),
        status: 'completed', started_at: e.started_at,
    };
    if (e.zona_id) { r.zona_id = e.zona_id; r.zona_numero = e.zona_numero; }
    return r;
}

function cabecalhos() {
    return {
        'apikey': supabaseConfig.key,
        'Authorization': `Bearer ${supabaseConfig.key}`,
        'Content-Type': 'application/json',
    };
}

function deviceAtual(): string {
    return resolveDeviceId(
        (globalThis as Record<string, unknown>).NativePlayer as { getDeviceId?: () => string } | undefined
    );
}

/** Exibições que ficaram abertas numa página que morreu: INTERROMPIDA, sem inventar duração. */
function recuperarAbertas() {
    try {
        const abertas = lerAbertas();
        const ids = Object.keys(abertas);
        if (ids.length === 0) return;
        const q = lerFila();
        const ja = new Set(q.map((e) => e.event_id));
        for (const id of ids) {
            const a = abertas[id];
            if (ja.has(id)) continue;
            q.push({ screen_id: a.screen_id, media_id: a.media_id, playlist_id: a.playlist_id, duration: a.duration,
                status: 'interrompida', started_at: a.started_at, zona_id: a.zona_id, zona_numero: a.zona_numero,
                event_id: id, ended_at: a.started_at, duracao_real_ms: 0, resultado: 'INTERROMPIDA' });
        }
        gravarFila(q);
        localStorage.removeItem(ABERTAS_KEY);
    } catch { /* sem armazenamento: nada a recuperar */ }
}

export const offlineLogger = {
    log: (entry: PlaybackLogEntry) => {
        try {
            const e = normalizar(entry, true);
            console.log("OfflineLogger: Queueing log", e);
            // mesmo event_id de novo (ex.: fechada depois de dada como interrompida): fica o mais recente
            const queue = lerFila().filter((x) => x.event_id !== e.event_id);
            queue.push(e);
            gravarFila(queue);

            if (navigator.onLine) offlineLogger.flush();
        } catch (err) {
            console.error("OfflineLogger: Save failed", err);
        }
    },

    /** 2.4: ANTES de a mídia aparecer — gera o event_id e o started_at. */
    abrirExibicao: (base: Omit<ExibicaoAberta, 'event_id' | 'started_at' | 't0'>): ExibicaoAberta => {
        const a: ExibicaoAberta = { ...base, event_id: novoEventId(), started_at: new Date(relogio.agora()).toISOString(), t0: relogio.monotonico() };
        try {
            const abertas = lerAbertas();
            const { t0: _t0, ...duravel } = a;
            abertas[a.event_id] = duravel;
            localStorage.setItem(ABERTAS_KEY, JSON.stringify(abertas));
        } catch { /* segue só na memória */ }
        return a;
    },

    /** 2.4: ao terminar — ended_at, duração REAL e resultado (OK / FALHA / INTERROMPIDA). */
    fecharExibicao: (a: ExibicaoAberta | null | undefined, resultado: ResultadoExibicao) => {
        if (!a) return;
        const dur = Math.max(0, Math.round(relogio.monotonico() - a.t0));
        try {
            const abertas = lerAbertas();
            delete abertas[a.event_id];
            localStorage.setItem(ABERTAS_KEY, JSON.stringify(abertas));
        } catch { /* ok */ }
        const fim = Date.parse(a.started_at) + dur;
        offlineLogger.log({
            screen_id: a.screen_id, media_id: a.media_id, playlist_id: a.playlist_id, duration: a.duration,
            status: resultado === 'OK' ? 'completed' : resultado.toLowerCase(), started_at: a.started_at,
            ...(a.zona_id ? { zona_id: a.zona_id, zona_numero: a.zona_numero } : {}),
            event_id: a.event_id, ended_at: new Date(fim).toISOString(), duracao_real_ms: dur, resultado,
        });
    },

    flush: async () => {
        if (!navigator.onLine) return;

        try {
            let queue = lerFila();
            if (queue.length === 0) return;

            // poda (o servidor recusa mais de 7 dias) e completa os registros antigos — gravados ANTES do envio,
            // para que um reenvio use os MESMOS event_id
            const corte = relogio.agora() - RETENCAO_MS;
            queue = queue.filter((e) => { const t = Date.parse(e.started_at); return Number.isNaN(t) || t >= corte; })
                .map((e) => normalizar(e, false));
            gravarFila(queue);
            if (queue.length === 0) return;

            const deviceId = deviceAtual();

            // 1) v2: idempotente por event_id — o que o servidor confirmou sai da fila
            if (relogio.agora() >= v2IndisponivelAte) {
                const lote = queue.slice(0, LOTE_V2);
                for (const e of lote) if (!e.hash) e.hash = await sha256(textoDoHash(deviceId, e));
                gravarFila(queue);
                const resp = await fetch(`${supabaseConfig.url}${RPC_V2}`, {
                    method: 'POST', headers: cabecalhos(), body: JSON.stringify({ p_eventos: lote.map((e) => paraV2(e, deviceId)) }),
                });
                if (resp.ok) {
                    const r = (await resp.json().catch(() => null)) as { aceitos?: unknown; duplicados?: unknown } | null;
                    const n = (v: unknown) => (Array.isArray(v) ? v.length : Number(v) || 0);
                    console.log(`OfflineLogger: v2 ${n(r?.aceitos)} aceita(s), ${n(r?.duplicados)} já registrada(s).`);
                    const enviados = new Set(lote.map((e) => e.event_id));
                    const resto = lerFila().filter((e) => !enviados.has(e.event_id));
                    gravarFila(resto);
                    if (resto.length > 0) setTimeout(() => offlineLogger.flush(), 1000);
                    return;
                }
                const corpo = await resp.text().catch(() => '');
                if (!funcaoInexistente(resp.status, corpo)) {
                    console.error(`OfflineLogger: envio recusado (${resp.status}). Os registros ficam na fila.`);
                    return;
                }
                v2IndisponivelAte = relogio.agora() + PAUSA_V2_MS;
                console.warn("OfflineLogger: v2 indisponível; usando a v1 (só exibições OK).");
            }

            // 2) v1 (reserva): só as exibições OK. FALHA/INTERROMPIDA esperam a v2.
            // F-147: a tabela não aceita gravação sem login (o envio direto era sempre recusado). O registro agora
            // entra pela função fn_player_registrar_exibicoes, que só aceita o aparelho vinculado à tela.
            // Um envio por tela, até 50 registros por vez.
            const oks = queue.filter((e) => e.resultado === 'OK');
            if (oks.length === 0) return;
            const tela = oks[0].screen_id;
            const batch = oks.filter((e) => e.screen_id === tela).slice(0, LOTE_V1);

            const resp = await fetch(`${supabaseConfig.url}${RPC_V1}`, {
                method: 'POST',
                headers: cabecalhos(),
                body: JSON.stringify({ p_identifier: tela, p_device_id: deviceId, p_registros: batch.map(paraV1) }),
            });

            if (!resp.ok) {
                console.error(`OfflineLogger: envio recusado (${resp.status}). Os registros ficam na fila.`);
                return;
            }
            const r = (await resp.json().catch(() => null)) as { status?: string; gravados?: number } | null;
            // SUCCESS: gravou os válidos (mídia apagada fica de fora). SEM_ACESSO: este aparelho não é o da tela, então
            // esses registros nunca poderão entrar — saem da fila para não travar os das outras telas.
            if (r?.status !== 'SUCCESS') console.warn(`OfflineLogger: ${batch.length} registro(s) descartado(s): ${r?.status ?? 'resposta inválida'}.`);
            const enviados = new Set(batch.map((e) => e.event_id));
            const remaining = lerFila().filter((item) => !enviados.has(item.event_id));
            gravarFila(remaining);
            if (remaining.some((e) => e.resultado === 'OK')) setTimeout(() => offlineLogger.flush(), 1000);
        } catch (e) {
            console.error("OfflineLogger: Flush error", e);
        }
    },

    /**
     * Get queue status for debugging
     */
    getStatus: () => {
        const queueStr = localStorage.getItem(QUEUE_KEY);
        const queue = queueStr ? JSON.parse(queueStr) : [];
        return { count: queue.length };
    },

    /** Só para testes: esquece a pausa da v2. */
    _reiniciarParaTeste: () => { v2IndisponivelAte = 0; },
};

recuperarAbertas();

// Auto-flush periodically
setInterval(() => {
    offlineLogger.flush();
}, 60000); // Check every minute

// Flush when coming online
window.addEventListener('online', () => offlineLogger.flush());
