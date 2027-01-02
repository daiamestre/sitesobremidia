/**
 * F-483 (pedido do dono): todo texto do vídeo pode ser editado. Aqui ficam os campos que CADA modelo tem, lidos do próprio
 * vídeo montado: modelo com faixa mostra a faixa, modelo com letreiro mostra o letreiro, e a Oferta Relâmpago mostra os dela.
 * As frases do início e do fim e a cápsula já têm campo próprio (FrasesDoVideo).
 */
import type { ProjetoDeVideo } from './linha';

export interface CampoDeTexto { chave: string; rotulo: string; padrao: string; limite: number }

export const TEXTOS_DA_RELAMPAGO: CampoDeTexto[] = [
  { chave: 'fita', rotulo: 'Fita da abertura', padrao: 'SÓ HOJE', limite: 40 },
  { chave: 'selo', rotulo: 'Selo com o número de ofertas', padrao: 'OFERTAS', limite: 24 },
  { chave: 'de', rotulo: 'Antes do preço antigo', padrao: 'DE', limite: 10 },
  { chave: 'por', rotulo: 'Antes do preço da oferta', padrao: 'POR', limite: 10 },
  { chave: 'economize', rotulo: 'Estrela do desconto', padrao: 'ECONOMIZE', limite: 24 },
  { chave: 'estrela', rotulo: 'Estrela sem desconto', padrao: 'SÓ HOJE', limite: 30 },
  { chave: 'calendario', rotulo: 'Selo do fechamento', padrao: 'SÓ HOJE', limite: 30 },
  { chave: 'estoque', rotulo: 'Fita do fechamento', padrao: 'OU ENQUANTO DURAR O ESTOQUE', limite: 70 },
  { chave: 'convite', rotulo: 'Convite em cima do endereço', padrao: 'Venha nos visitar', limite: 40 },
  { chave: 'chamada', rotulo: 'Chamada final', padrao: 'OFERTAS', limite: 50 },
  { chave: 'aviso', rotulo: 'Aviso pequeno do rodapé', padrao: 'Imagens ilustrativas. Ofertas válidas enquanto durarem os estoques.', limite: 120 },
];

/** F-534: o aviso de remédio vai no fim da fita e continua nela quando a pessoa troca o texto */
export const AVISO_NA_FITA = 'SE PERSISTIREM OS SINTOMAS, O MÉDICO DEVERÁ SER CONSULTADO';
const ehLetreiro = (x: { tipo: string; nome: string }) => x.tipo === 'texto' && x.nome === 'Letreiro';

/** os textos editáveis que existem neste vídeo (montado sem os textos da pessoa, para o padrão aparecer no campo) */
export function camposDeTexto(projeto: ProjetoDeVideo): CampoDeTexto[] {
  const achados = new Map<string, CampoDeTexto>();
  for (const c of projeto.clipes) for (const x of c.documento?.camadas ?? []) {
    if (x.tipo !== 'texto') continue;
    if (/^Faixa \d+$/.test(x.nome) && !achados.has('faixa')) achados.set('faixa', { chave: 'faixa', rotulo: 'Texto da faixa amarela', padrao: x.texto, limite: 60 });
    if (ehLetreiro(x) && !achados.has('letreiro')) achados.set('letreiro', { chave: 'letreiro', rotulo: 'Texto do letreiro', padrao: x.texto.split(AVISO_NA_FITA)[0].replace(/\s*•\s*$/, ''), limite: 120 });
  }
  return [...achados.values()];
}

/** põe no letreiro a frase da pessoa (a faixa já nasce com ela no palco) */
export function comTextosDaPessoa(projeto: ProjetoDeVideo, textos?: Record<string, string>): ProjetoDeVideo {
  const t = textos?.letreiro?.trim();
  if (!t) return projeto;
  const frase = `${t.toUpperCase()}  •`;
  return { ...projeto, clipes: projeto.clipes.map((c) => (c.documento?.camadas.some(ehLetreiro)
    ? { ...c, documento: { ...c.documento, camadas: c.documento.camadas.map((x) => (ehLetreiro(x) && x.tipo === 'texto' ? { ...x, texto: x.texto.includes(AVISO_NA_FITA) && !frase.includes(AVISO_NA_FITA) ? `${frase}  ${AVISO_NA_FITA}  •` : frase } : x)) } } : c)) };
}
