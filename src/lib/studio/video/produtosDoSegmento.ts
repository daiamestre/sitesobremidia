// F-439: produtos de exemplo do vídeo, tirados do CATÁLOGO do sistema (só recortes sem fundo). Sem internet ou sem recorte,
// devolve lista vazia e o modelo usa os exemplos fixos do segmento.
import { nomeSemMedida, fotoDoExemplo } from '@/components/studio/EncartesDoStudio';
import { lerLista } from '@/lib/tabloide/parseProdutos';
import { buscarNoCatalogo } from '@/lib/tabloide/imagens';
import { infoDaPasta } from '../pastasDoSegmento';
import type { ProdutoNoPalco, SegmentoDoStudio } from '../palco';

export async function produtosDoCatalogo(segmento: SegmentoDoStudio | undefined): Promise<ProdutoNoPalco[]> {
  if (!segmento) return [];
  try {
    const lista = lerLista(infoDaPasta(segmento).cestaDaCapa);
    const fotos = await buscarNoCatalogo(lista.flatMap((p) => [p.nome, nomeSemMedida(p.nome)]));
    return lista.map((p) => ({ ...p, imagem: fotoDoExemplo(fotos, p.nome) ?? null })).filter((p) => p.imagem?.recortada);
  } catch { return []; }
}
