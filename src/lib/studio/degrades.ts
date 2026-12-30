import type { FormatoDoc } from '@/lib/studio/documento';

/** F-504 (pedido do dono): cores em degradê para o fundo "Só cor". Serve em qualquer modelo de vídeo e nos dois formatos. */
export const DEGRADES: { id: string; nome: string; cores: [string, string, string] }[] = [
  { id: 'por-do-sol', nome: 'Pôr do sol', cores: ['#FF8A3D', '#F0457D', '#7A1FD1'] },
  { id: 'roxo-neon', nome: 'Roxo neon', cores: ['#B04DFF', '#5D1BFF', '#1B0B5E'] },
  { id: 'rosa-choque', nome: 'Rosa choque', cores: ['#FF7AC6', '#E5127D', '#6A0572'] },
  { id: 'vermelho-fogo', nome: 'Vermelho fogo', cores: ['#FF5A36', '#D90429', '#5C0011'] },
  { id: 'laranja-quente', nome: 'Laranja quente', cores: ['#FFC145', '#FF7A00', '#C62B00'] },
  { id: 'amarelo-ouro', nome: 'Amarelo ouro', cores: ['#FFF05A', '#FFC400', '#E07B00'] },
  { id: 'verde-feira', nome: 'Verde feira', cores: ['#A8E063', '#2EAF4A', '#0B5A2B'] },
  { id: 'verde-agua', nome: 'Verde água', cores: ['#5EF2C2', '#0FB5A6', '#064E5B'] },
  { id: 'azul-ceu', nome: 'Azul céu', cores: ['#6FE3FF', '#1E90FF', '#0A3BB0'] },
  { id: 'azul-noite', nome: 'Azul noite', cores: ['#2F6BFF', '#16308F', '#070B2E'] },
  { id: 'azul-e-roxo', nome: 'Azul e roxo', cores: ['#22D3EE', '#5B5BF0', '#A21CAF'] },
  { id: 'algodao-doce', nome: 'Algodão doce', cores: ['#FFD1E8', '#C7B2FF', '#8FD3FF'] },
  { id: 'cafe', nome: 'Café', cores: ['#D9A066', '#8A4B20', '#2E1408'] },
  { id: 'vinho', nome: 'Vinho', cores: ['#C9184A', '#7B0D34', '#2A0414'] },
  { id: 'grafite', nome: 'Grafite', cores: ['#6B7280', '#2B303B', '#0B0D12'] },
  { id: 'branco-gelo', nome: 'Branco gelo', cores: ['#FFFFFF', '#EEF2F7', '#CBD5E1'] },
];

/** A imagem do degradê. `data-fixo` avisa o desenho para não trocar as cores dela. */
export function srcDoDegrade(id: string, formato: FormatoDoc): string {
  const d = DEGRADES.find((x) => x.id === id) ?? DEGRADES[0];
  const [w, h] = formato === '16:9' ? [1920, 1080] : [1080, 1920];
  return `data:image/svg+xml,${encodeURIComponent(`<svg data-fixo="${d.id}" xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${d.cores[0]}"/><stop offset=".5" stop-color="${d.cores[1]}"/><stop offset="1" stop-color="${d.cores[2]}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/></svg>`)}`;
}

export function degradeDoSrc(src: string | null | undefined) {
  const id = src?.match(/data-fixo%3D%22([a-z0-9-]+)%22/)?.[1];
  return id ? DEGRADES.find((d) => d.id === id) ?? null : null;
}
