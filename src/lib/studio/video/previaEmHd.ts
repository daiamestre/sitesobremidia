/**
 * F-487: a prévia em ALTA DEFINIÇÃO.
 * Desenhar o vídeo ao vivo na tela travava (há quadros que levam mais de 200 ms) e, para aliviar, a prévia saía em meia
 * resolução. Aqui o vídeo real é montado fora da tela em HD (720p), pelo MESMO motor que gera o arquivo final, e a prévia
 * só TOCA o resultado: o que se vê é o que sai. Fica na memória (nada no disco nem no servidor), no máximo 2 por vez.
 */
import { MotorDeVideo, podeExportarQuadroAQuadro } from './motor';
import { inicios, type ProjetoDeVideo } from './linha';

const GUARDADOS = 2;
const EM_HD = 2 / 3; // 720×1280 em pé, 1280×720 deitado: HD de verdade, com menos da metade do peso do arquivo final
const prontos = new Map<string, string>(); // chave do projeto → endereço do vídeo na memória
let fila: Promise<unknown> = Promise.resolve(); // um motor por vez: o modo exato dos efeitos vale para todos

/** A mesma chave para o mesmo vídeo: os códigos internos (id) mudam a cada montagem e não contam. */
export function chaveDaPrevia(p: ProjetoDeVideo): string {
  const txt = JSON.stringify(p, (k, v) => (k === 'id' ? undefined : v));
  let a = 5381, b = 52711;
  for (let i = 0; i < txt.length; i++) { const c = txt.charCodeAt(i); a = (a * 33) ^ c; b = (b * 31) ^ c; }
  return `${txt.length}-${a >>> 0}-${b >>> 0}`;
}

export const previaPronta = (chave: string): string | null => prontos.get(chave) ?? null;
export const podeMontarPrevia = podeExportarQuadroAQuadro;

export function guardarPrevia(chave: string, url: string, soltar: (u: string) => void = (u) => URL.revokeObjectURL(u)) {
  prontos.delete(chave);
  prontos.set(chave, url);
  while (prontos.size > GUARDADOS) {
    const [velha, u] = prontos.entries().next().value as [string, string];
    prontos.delete(velha);
    soltar(u);
  }
}

/** O segundo em que o primeiro produto já está parado com o preço à vista. */
export function momentoDaFoto(p: ProjetoDeVideo): number {
  const ini = inicios(p.clipes);
  const i = p.clipes.length > 2 ? 1 : 0; // o 1º clipe é a abertura
  return (ini[i] ?? 0) + Math.min(3, (p.clipes[i]?.duracao ?? 2) * 0.6);
}

/** Endereço em texto: some sozinho da memória, sem precisar soltar. */
const emTexto = (b: Blob) => new Promise<string>((ok, erro) => {
  const l = new FileReader(); l.onload = () => ok(l.result as string); l.onerror = () => erro(l.error); l.readAsDataURL(b);
});

/** Monta o vídeo em segundo plano; `sinal` cancela no meio. */
export function montarPrevia(p: ProjetoDeVideo, sinal: AbortSignal, aoProgredir: (f: number) => void, aoFoto?: (endereco: string) => void): Promise<string> {
  const chave = chaveDaPrevia(p);
  const vez = fila.then(async () => {
    const ja = prontos.get(chave);
    if (ja) return ja;
    if (sinal.aborted) throw new DOMException('Montagem cancelada', 'AbortError');
    const motor = new MotorDeVideo(document.createElement('canvas'));
    try {
      await motor.definir(p);
      const v = await motor.exportarQuadroAQuadro({ fps: 30, escala: EM_HD, bitsPorSegundo: 5_000_000, sinal, fotoEm: momentoDaFoto(p), aoFoto: aoFoto && ((b) => { void emTexto(b).then(aoFoto); }) }, aoProgredir);
      const url = URL.createObjectURL(v.video);
      guardarPrevia(chave, url);
      return url;
    } finally { motor.destruir(); }
  });
  fila = vez.catch(() => undefined);
  return vez;
}
