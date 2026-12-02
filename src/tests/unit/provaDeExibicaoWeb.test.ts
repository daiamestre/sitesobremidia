import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import path from 'node:path';

// 2.4 — prova de exibição v2 no Player web: event_id antes de aparecer, duração REAL, OK/FALHA/INTERROMPIDA,
// envio idempotente pela fn_player_registrar_exibicoes_v2 e volta para a v1 se a v2 não existir.

const QUEUE_KEY = 'codemidia_playback_queue';
const ABERTAS_KEY = 'codemidia_exibicoes_abertas';

type Ev = { event_id: string; resultado: string; duracao_real_ms: number; started_at: string; ended_at: string };
type Corpo = { p_eventos?: Ev[]; p_registros?: Array<{ duration: number; media_id: string }> };

/** Servidor falso: a v2 é idempotente por event_id (como a função do banco). */
function servidor(opcoes: { v2Existe?: boolean } = {}) {
  const gravados = new Map<string, Ev>();
  const chamadas: Array<{ url: string; corpo: Corpo }> = [];
  let perderResposta = false;
  const v1: Array<{ duration: number; media_id: string }> = [];
  const fetchFalso = vi.fn(async (url: string, init: { body: string }) => {
    const corpo = JSON.parse(init.body) as Corpo;
    chamadas.push({ url, corpo });
    if (url.endsWith('_v2')) {
      if (opcoes.v2Existe === false) {
        return { ok: false, status: 404, json: async () => ({}), text: async () => '{"code":"PGRST202"}' };
      }
      let aceitos = 0; let duplicados = 0;
      for (const e of corpo.p_eventos ?? []) { if (gravados.has(e.event_id)) duplicados++; else { gravados.set(e.event_id, e); aceitos++; } }
      if (perderResposta) return { ok: false, status: 504, json: async () => ({}), text: async () => 'timeout' };
      return { ok: true, status: 200, json: async () => ({ aceitos, duplicados }), text: async () => '' };
    }
    v1.push(...(corpo.p_registros ?? []));
    return { ok: true, status: 200, json: async () => ({ status: 'SUCCESS', gravados: corpo.p_registros?.length }), text: async () => '' };
  });
  return {
    gravados, chamadas, v1, fetchFalso,
    perder: (s: boolean) => { perderResposta = s; },
  };
}

let online = false;
const fila = () => JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]') as Ev[];

async function carregar() {
  vi.resetModules();
  const m = await import('@/utils/offlineLogger');
  m.offlineLogger._reiniciarParaTeste();
  return m;
}

describe('Prova de exibição v2 — Player web (2.4)', () => {
  beforeEach(() => {
    localStorage.clear();
    online = false;
    Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => online });
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it('reenviar o mesmo lote 3 vezes não muda o total (mesmos event_id em todo reenvio)', async () => {
    const { offlineLogger, relogio } = await carregar();
    let t = 0;
    vi.spyOn(relogio, 'monotonico').mockImplementation(() => t);
    for (const [midia, res] of [['m1', 'OK'], ['m2', 'FALHA'], ['m3', 'INTERROMPIDA']] as const) {
      const a = offlineLogger.abrirExibicao({ screen_id: 'tela-1', media_id: midia, playlist_id: null, duration: 10 });
      t += 10_000;
      offlineLogger.fecharExibicao(a, res);
    }
    expect(fila()).toHaveLength(3);

    const s = servidor();
    vi.stubGlobal('fetch', s.fetchFalso);
    online = true;
    s.perder(true); // o servidor grava, mas a resposta se perde: a fila guarda e reenvia
    await offlineLogger.flush();
    await offlineLogger.flush();
    expect(fila()).toHaveLength(3);
    s.perder(false);
    await offlineLogger.flush();

    expect(s.chamadas).toHaveLength(3);
    const ids = s.chamadas.map((c) => (c.corpo.p_eventos ?? []).map((e) => e.event_id).sort().join(','));
    expect(new Set(ids).size).toBe(1); // os 3 envios levaram exatamente os mesmos ids
    expect(s.gravados.size).toBe(3); // total não muda
    expect(fila()).toHaveLength(0);
    expect([...s.gravados.values()].map((e) => e.resultado).sort()).toEqual(['FALHA', 'INTERROMPIDA', 'OK']);
  });

  it('duração real bate com o relógio (±1 s), e o corpo segue o contrato da v2', async () => {
    const { offlineLogger, relogio } = await carregar();
    let t = 5_000;
    vi.spyOn(relogio, 'monotonico').mockImplementation(() => t);
    const a = offlineLogger.abrirExibicao({ screen_id: 'tela-1', media_id: 'm1', playlist_id: null, duration: 15 });
    expect(a.event_id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(JSON.parse(localStorage.getItem(ABERTAS_KEY) || '{}')[a.event_id]).toBeTruthy(); // gravada ANTES de aparecer
    t += 12_340; // ficou 12,34 s na tela (planejado: 15 s)
    offlineLogger.fecharExibicao(a, 'OK');
    expect(JSON.parse(localStorage.getItem(ABERTAS_KEY) || '{}')[a.event_id]).toBeUndefined();

    const [e] = fila();
    expect(Math.abs(e.duracao_real_ms - 12_340)).toBeLessThanOrEqual(1_000);
    expect(Date.parse(e.ended_at) - Date.parse(e.started_at)).toBe(e.duracao_real_ms);

    const s = servidor();
    vi.stubGlobal('fetch', s.fetchFalso);
    online = true;
    await offlineLogger.flush();
    const enviado = s.chamadas[0].corpo.p_eventos![0] as Record<string, unknown>;
    expect(s.chamadas[0].url.endsWith('/rest/v1/rpc/fn_player_registrar_exibicoes_v2')).toBe(true);
    expect(typeof enviado.device_id).toBe('string');
    expect((enviado.device_id as string).length).toBeGreaterThan(0); // sem device_id a v2 rejeita o evento
    expect(Object.keys(enviado).sort()).toEqual(['campanha_id', 'device_id', 'duracao_real_ms', 'ended_at', 'event_id', 'hash',
      'media_id', 'playlist_id', 'resultado', 'screen_id', 'started_at', 'zona_id'].sort());
    if (enviado.hash !== null) expect(enviado.hash).toMatch(/^[0-9a-f]{64}$/);
  });

  it('sem a v2 no banco: volta para a v1 só com as OK (duração real); FALHA/INTERROMPIDA esperam', async () => {
    const { offlineLogger, relogio } = await carregar();
    let t = 0;
    vi.spyOn(relogio, 'monotonico').mockImplementation(() => t);
    for (const [midia, res, ms] of [['m1', 'OK', 29_600], ['m2', 'FALHA', 3_000], ['m3', 'INTERROMPIDA', 4_000]] as const) {
      const a = offlineLogger.abrirExibicao({ screen_id: 'tela-1', media_id: midia, playlist_id: null, duration: 10 });
      t += ms;
      offlineLogger.fecharExibicao(a, res);
    }
    const s = servidor({ v2Existe: false });
    vi.stubGlobal('fetch', s.fetchFalso);
    online = true;
    await offlineLogger.flush();
    expect(s.v1).toEqual([expect.objectContaining({ media_id: 'm1', duration: 30 })]); // 29,6 s reais, não os 10 planejados
    expect(fila().map((e) => e.resultado).sort()).toEqual(['FALHA', 'INTERROMPIDA']);

    // durante a pausa de 30 min nem tenta a v2 de novo
    await offlineLogger.flush();
    expect(s.chamadas.filter((c) => c.url.endsWith('_v2'))).toHaveLength(1);
  });

  it('registro antigo da fila (sem id) ganha event_id gravado antes do envio: reenvio não duplica', async () => {
    localStorage.setItem(QUEUE_KEY, JSON.stringify([
      { screen_id: 'tela-1', media_id: 'm1', playlist_id: null, duration: 8, status: 'completed', started_at: new Date().toISOString() },
    ]));
    const { offlineLogger } = await carregar();
    const s = servidor();
    s.perder(true);
    vi.stubGlobal('fetch', s.fetchFalso);
    online = true;
    await offlineLogger.flush();
    const id = fila()[0].event_id;
    expect(id).toBeTruthy();
    expect(fila()[0].duracao_real_ms).toBe(8_000);
    s.perder(false);
    await offlineLogger.flush();
    expect(s.chamadas.map((c) => c.corpo.p_eventos![0].event_id)).toEqual([id, id]);
    expect(s.gravados.size).toBe(1);
  });

  it('exibição que ficou aberta (página fechada) vira INTERROMPIDA na próxima abertura', async () => {
    localStorage.setItem(ABERTAS_KEY, JSON.stringify({
      'id-aberto': { event_id: 'id-aberto', screen_id: 'tela-1', media_id: 'm1', playlist_id: null, duration: 10,
        started_at: '2026-12-02T12:00:00.000Z' },
    }));
    await carregar();
    expect(fila()).toEqual([expect.objectContaining({ event_id: 'id-aberto', resultado: 'INTERROMPIDA', duracao_real_ms: 0 })]);
    expect(localStorage.getItem(ABERTAS_KEY)).toBeNull();
  });

  it('funcaoInexistente reconhece a v2 ausente e não confunde com outros erros', async () => {
    const { funcaoInexistente } = await carregar();
    expect(funcaoInexistente(404, '')).toBe(true);
    expect(funcaoInexistente(400, '{"code":"PGRST202"}')).toBe(true);
    expect(funcaoInexistente(400, 'ERROR: 42883')).toBe(true);
    expect(funcaoInexistente(500, 'timeout')).toBe(false);
    expect(funcaoInexistente(401, 'JWT expired')).toBe(false);
  });
});

describe('PlayerEngine (protegido): a prova de exibição não muda a reprodução', () => {
  const arq = 'src/components/player/PlayerEngine.tsx';
  const src = readFileSync(path.join(process.cwd(), arq), 'utf8').replace(/\r\n/g, '\n');
  const sha = (s: string) => createHash('sha256').update(s).digest('hex');
  const bloco = (t: string, ini: string, fim: string) => {
    const i = t.indexOf(ini); const j = t.indexOf(fim, i);
    expect(i).toBeGreaterThan(-1); expect(j).toBeGreaterThan(i);
    return t.slice(i, j + fim.length);
  };
  const TIMER: [string, string] = ['        // --- ROBUST BACKGROUND TIMER', '}, [currentIndex, playlist, triggerNext, audioEnabled]);'];
  const VIDEO: [string, string] = ["        if (item.type === 'video') {", '        return null;\n    };'];
  // sha256 dos blocos como estavam antes da 2.4 (commit 1315255), com \n
  const TIMER_ORIGINAL = '26f3b741fa6426a1ca0f7e3844bc735031ca7c34d7a6cddbb7c858fa7ad4b468';
  const VIDEO_ORIGINAL = '8438a3a1159d4aa6bdc441f440c464073233092a1bfcd663acd0e6be31c8b9da';

  it('o temporizador (worker, vídeo, ended/error) e o desenho do vídeo ficaram byte a byte iguais', () => {
    expect(sha(bloco(src, ...TIMER))).toBe(TIMER_ORIGINAL);
    expect(sha(bloco(src, ...VIDEO))).toBe(VIDEO_ORIGINAL);
    // conferência extra com o arquivo do git, quando disponível
    let orig = '';
    try { orig = execSync(`git show 1315255:${arq}`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().replace(/\r\n/g, '\n'); } catch { /* sem git */ }
    if (orig) {
      expect(sha(bloco(orig, ...TIMER))).toBe(TIMER_ORIGINAL);
      expect(sha(bloco(orig, ...VIDEO))).toBe(VIDEO_ORIGINAL);
    }
  });

  it('o avanço continua igual: registra e depois troca de item; imagem com erro ainda avança', () => {
    const trigger = bloco(src, '    const triggerNext = useCallback(() => {', '    }, [activeScreenId, currentIndex, logPlayback]);');
    expect(trigger.indexOf('logPlayback(currentItem, currentIndex)')).toBeLessThan(trigger.indexOf('setCurrentIndex(prev =>'));
    expect(trigger).toContain('if (prev >= len - 1) setPendingPlaylist(p => { if (p) { setPlaylist(p); return null; } return null; });');
    expect(trigger).toContain('const next = (prev + 1) % len;');
    expect(src).toContain('onError={() => { if (isActive) { falhaRef.current = true; triggerNext(); } }}');
  });

  it('abre a exibição quando o item entra e fecha INTERROMPIDA se ele sair sem o fim natural', () => {
    const abre = bloco(src, '        if (!item?.mediaId || !activeScreenId) return;', '    }, [currentIndex, playlist, activeScreenId]);');
    expect(abre).toContain('offlineLogger.abrirExibicao(');
    expect(abre).toContain("offlineLogger.fecharExibicao(a, 'INTERROMPIDA')");
    expect(abre).toContain("window.addEventListener('pagehide', interromper)");
    const log = bloco(src, '    const logPlayback = useCallback(', '    }, []);');
    expect(log).toContain("offlineLogger.fecharExibicao(aberta, falhou ? 'FALHA' : 'OK')");
    expect(log).toContain('videoRefs.current.get(idx)?.error');
    expect(log).not.toContain('new Date().toISOString()'); // não registra mais o início no FIM
  });
});
