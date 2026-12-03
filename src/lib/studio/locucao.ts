/**
 * P-33 / F-300 — LOCUTOR do SOBRE MÍDIA (vozes da ElevenLabs).
 * O "agente locutor" monta o ROTEIRO a partir do que a pessoa já escreveu no sistema (nome da loja + produtos e preços),
 * no jeito de falar dos locutores de oferta (referência: o concorrente e as ofertas do dono):
 *   abertura  → "Vem conferir as ofertas do Mercadinho Economia!"
 *   uma frase por produto → "Arroz Tio João, cinco quilos, por apenas vinte e quatro e noventa e nove!"
 *   fechamento → "Vem pra cá economizar!"
 * Preço, peso e unidade saem POR EXTENSO (a voz fala certo, sem ler "R$" nem "kg"). A voz é gerada no servidor
 * (função studio-locucao), cada frase uma vez só (fica guardada) — o navegador nunca vê a chave da ElevenLabs.
 */
import type { SegmentoDoStudio } from './palco';

export type IdDaVoz = 'dono' | 'leonardo' | 'carlos' | 'aline' | 'diego' | 'eletro';

export interface VozDoLocutor {
  id: IdDaVoz; nome: string; descricao: string; genero: 'masculina' | 'feminina';
  /** frase de exemplo já gravada (para "Ouvir" sem gastar crédito) */
  amostra: string;
  /** segmento em que ela é a voz padrão */
  segmento: SegmentoDoStudio;
}

export const VOZES_DO_LOCUTOR: VozDoLocutor[] = [
  { id: 'dono', nome: 'Sérgio Vaz', descricao: 'Locutor da casa · animado, de supermercado', genero: 'masculina', amostra: '/studio/locucao/dono-mercado.mp3', segmento: 'mercado' },
  { id: 'aline', nome: 'Aline', descricao: 'Locutora firme e confiável', genero: 'feminina', amostra: '/studio/locucao/aline-farmacia.mp3', segmento: 'farmacia' },
  { id: 'carlos', nome: 'Carlos', descricao: 'Locutor de ofertas · forte', genero: 'masculina', amostra: '/studio/locucao/carlos-acougue.mp3', segmento: 'acougue' },
  { id: 'leonardo', nome: 'Leonardo', descricao: 'Locutor de varejo · voz quente', genero: 'masculina', amostra: '/studio/locucao/leonardo-hortifruti.mp3', segmento: 'hortifruti' },
  { id: 'diego', nome: 'Diego', descricao: 'Locutor confiante de comercial', genero: 'masculina', amostra: '/studio/locucao/diego-adega.mp3', segmento: 'adega' },
  // F-344 (19/11/2026): a voz do dono (timbre modificado por IA) com a pegada do locutor de impacto, por conversão
  { id: 'eletro', nome: 'Sérgio Vaz — Eletro', descricao: 'Sua voz · pegada de locutor de impacto', genero: 'masculina', amostra: '/studio/locucao/dono-eletro.mp3', segmento: 'eletronicos' },
];
export const vozPadraoDo = (s: SegmentoDoStudio): IdDaVoz => VOZES_DO_LOCUTOR.find((v) => v.segmento === s)?.id ?? 'dono';


// A lógica do roteiro mora no código compartilhado com o servidor (mesmo texto no site e na narração do vídeo).
export * from "../../../supabase/functions/_shared/studio/locucao.ts";
