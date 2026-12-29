/**
 * F-303 (pedido do dono, 12/11/2026: "grave os vídeos e deixe salvos para rodar em loop como capa, num formato leve") —
 * o ÍNDICE das capas em vídeo: um MP4 leve (H.264, 360 px, 20 qps, sem som, ~250–350 KB) + uma imagem fixa por modelo
 * de encarte e de palco, gravados por `scripts/studio/gravar-capas.mjs` em public/studio/capas/.
 * As capas do Studio TOCAM esses vídeos (o chip de vídeo do aparelho decodifica; quase nada de processador) em vez de
 * desenhar a arte ao vivo quadro a quadro — era isso que travava o tablet. Modelo mudou → rodar o script de novo.
 */
import indice from './capasEmVideo.json';

export interface CapaEmVideo { video: string; poster: string; largura: number; altura: number; segundos: number; kb?: number; nome?: string; segmento?: string; tipo?: 'encarte' | 'palco' | 'modelo' }
const CAPAS = indice as Record<string, CapaEmVideo>;

/** a capa gravada do modelo (`encarte-<id>` ou `palco-<id>`), se existir */
export const capaEmVideo = (id: string): CapaEmVideo | null => CAPAS[id] ?? null;
export const capaDoEncarte = (idDoModelo: string) => capaEmVideo(`encarte-${idDoModelo}`);
/** F-378: fundo "todos os segmentos" tem uma capa POR segmento (logo e produtos da pasta); mercado fica com a chave antiga */
export const chaveDaCapaDoPalco = (f: { id: string; todosSegmentos?: boolean }, segmento?: string | null) => (f.todosSegmentos && segmento && segmento !== "mercado" ? `palco-${f.id}--${segmento}` : `palco-${f.id}`);
export const capaDoPalco = (f: { id: string; todosSegmentos?: boolean }, segmento?: string | null) => capaEmVideo(chaveDaCapaDoPalco(f, segmento));
/** F-303: todas as capas gravadas (a Biblioteca de Loop) */
export const todasAsCapas = () => Object.entries(CAPAS).map(([id, c]) => ({ id, ...c }));
/** o segmento vem da própria chave (`modelo-<id>--<segmento>-h`), para nunca depender de uma marca que se perde */
const segmentoDaCapa = (id: string) => /--(.+?)(-h)?$/.exec(id)?.[1] ?? 'mercado';
/** F-472: os MODELOS DE VÍDEO já gravados (nunca em tempo real), que passam nos cards junto com encartes e palcos */
export const capasDosModelos = (formato: '16:9' | '9:16', segmento = 'mercado') => todasAsCapas()
  .filter((c) => c.id.startsWith('modelo-') && segmentoDaCapa(c.id) === segmento && (formato === '16:9') === (c.largura > c.altura))
  .map((c) => ({ ...c, modelo: c.id.replace(/^modelo-/, '').replace(/-h$/, '').replace(/--.+$/, '') }));
/** F-488 (pedido do dono): a amostra gravada com os produtos DAQUELE segmento (mercado fica com a chave antiga) */
export const chaveDaCapaDoModelo = (modelo: string, formato: string, segmento = 'mercado') => `modelo-${modelo}${segmento === 'mercado' ? '' : `--${segmento}`}${formato === '16:9' ? '-h' : ''}`;
