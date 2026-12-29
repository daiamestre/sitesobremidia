import type { EstiloDeBalao } from '@/lib/studio/palco';

/** F-487: os balões de cada segmento (as estrelas de oferta servem para todos); "Todos os segmentos" mostra o catálogo inteiro */
const ESTRELAS: EstiloDeBalao[] = ['estrela-oferta', 'estrela-vermelha', 'estrela-azul', 'estrela-laranja'];
/** os dos modelos de vídeo novos servem para todos os segmentos */
const DOS_MODELOS: EstiloDeBalao[] = ['circulo-preto', 'etiqueta-preta', 'placa-natal'];
export const BALOES_POR_SEGMENTO: Record<string, (EstiloDeBalao | null)[]> = {
  mercado: [null, 'placa-vermelha', 'placa-amarela', 'oval-vermelho', ...ESTRELAS, ...DOS_MODELOS],
  acougue: [null, 'placa-vermelha', 'oval-vermelho', ...ESTRELAS, ...DOS_MODELOS],
  farmacia: [null, 'placa-verde', 'estrela-azul', 'estrela-verde', 'estrela-vermelha', ...DOS_MODELOS],
  padaria: [null, 'placa-caramelo', 'placa-amarela', 'estrela-oferta', 'estrela-laranja', ...DOS_MODELOS],
  hortifruti: [null, 'oval-verde', 'placa-verde', 'estrela-verde', 'estrela-oferta', ...DOS_MODELOS],
  adega: [null, 'placa-dourada', 'oval-preto', 'estrela-black', 'estrela-oferta', ...DOS_MODELOS],
  pet: [null, 'oval-roxo', 'oval-laranja', 'estrela-laranja', 'estrela-azul', ...DOS_MODELOS],
  beleza: [null, 'placa-rosa', 'oval-roxo', 'estrela-vermelha', ...DOS_MODELOS],
  suplementos: [null, 'oval-laranja', 'oval-preto', 'estrela-laranja', 'estrela-black', ...DOS_MODELOS],
  eletronicos: [null, 'placa-neon', 'estrela-azul', 'estrela-black', ...DOS_MODELOS],
  moda: [null, 'oval-preto', 'placa-rosa', 'estrela-black', 'estrela-vermelha', ...DOS_MODELOS],
  'black-friday': [null, 'estrela-black', 'oval-preto', 'placa-dourada', 'placa-amarela', ...DOS_MODELOS],
};
