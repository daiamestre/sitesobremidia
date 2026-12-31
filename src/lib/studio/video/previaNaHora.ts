/**
 * F-496 (pedido do dono): trocar o fundo, a logo, o balão ou o modelo aparece NA HORA na prévia, sem gerar vídeo nenhum.
 * O vídeo é desenhado ao vivo, pelo mesmo motor do arquivo final. A versão nova é preparada FORA da tela, enquanto a
 * anterior continua tocando, e entra no mesmo segundo: a tela nunca fica preta nem volta ao começo.
 */
import { MotorDeVideo } from './motor';
import { momentoDaFoto } from './previaEmHd';
import type { ProjetoDeVideo } from './linha';

/** Do mais nítido ao mais leve: desce sozinho quando o aparelho não dá conta. */
export const ESCALAS_AO_VIVO = [0.5, 0.36, 0.25];
/** O desenho deixa sempre uma folga do aparelho: os botões continuam respondendo. */
export const intervaloDoDesenho = (ms: number) => Math.max(33, Math.round(ms * 1.4));

/** Em que segundo a versão nova entra: no mesmo em que a anterior estava; modelo novo começa com o primeiro produto à vista. */
export function segundoDeEntrada(novo: ProjetoDeVideo, total: number, anterior: { base: string; tempo: number } | null, base: string): number {
  if (anterior && anterior.base === base && anterior.tempo < total) return anterior.tempo;
  return Math.min(momentoDaFoto(novo), Math.max(0, total - 0.1));
}

export interface AoVivo { motor: MotorDeVideo; tela: HTMLCanvasElement; chave: string; base: string; tempo: number; nivel: number; ms: number }

let atual: AoVivo | null = null; // fica entre um passo e outro: voltar à prévia é instantâneo
let descanso: ReturnType<typeof setTimeout> | undefined;

export const previaAoVivo = () => atual;

/** Prepara a versão nova por trás e só então troca. Devolve null se a pessoa já mudou outra coisa. */
export async function trocarAoVivo(p: ProjetoDeVideo, chave: string, base: string, sinal: AbortSignal): Promise<AoVivo | null> {
  if (atual?.chave === chave && atual.base === base) return atual;
  const tela = document.createElement('canvas');
  const motor = new MotorDeVideo(tela);
  motor.leve = true;
  // sem som aqui: o som toca no vídeo gerado
  const tudo = motor.definir({ ...p, audios: [], sons: [] }).then(() => motor.aguardarMidias(6000)).catch(() => undefined);
  // F-524: a prévia abre assim que a cena de entrada está pronta; as outras cenas terminam de chegar enquanto ela toca
  await Promise.race([tudo, motor.esperarCena(segundoDeEntrada(p, motor.total, atual, base))]);
  if (sinal.aborted) { motor.destruir(); return null; }
  const velho = atual;
  const nivel = velho?.nivel ?? 0;
  motor.mudarEscala(ESCALAS_AO_VIVO[nivel]);
  const tempo = segundoDeEntrada(p, motor.total, velho, base);
  motor.ir(tempo);
  atual = { motor, tela, chave, base, tempo, nivel, ms: velho?.ms ?? 0 };
  velho?.motor.destruir();
  return atual;
}

/** Desenha o quadro do instante e alivia a resolução se o aparelho não acompanhar. */
export function desenharAoVivo(v: AoVivo) {
  const t0 = performance.now();
  v.motor.tempo = v.tempo; // um efeito que chega depois redesenha neste mesmo instante
  v.motor.desenhar(v.tempo);
  v.ms = v.ms ? v.ms * 0.85 + (performance.now() - t0) * 0.15 : performance.now() - t0;
  if (v.ms > (v.nivel ? 30 : 16) && v.nivel < ESCALAS_AO_VIVO.length - 1) { v.nivel++; v.ms = 0; v.motor.mudarEscala(ESCALAS_AO_VIVO[v.nivel]); v.motor.desenhar(v.tempo); }
}

/** A prévia saiu da tela: guarda por um tempo (troca de passo) e depois solta a memória. */
export function descansarAoVivo() {
  clearTimeout(descanso);
  descanso = setTimeout(() => { atual?.motor.destruir(); atual = null; }, 30_000);
}
export const acordarAoVivo = () => clearTimeout(descanso);
