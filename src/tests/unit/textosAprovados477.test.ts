import { describe, expect, it } from 'vitest';
import { MODELOS_DE_TEXTO, impactoResolvido } from '@/lib/studio/impacto';
import type { CamadaTexto } from '@/lib/studio/documento';
import { fraseDeLetras } from '@/lib/studio/palco';
import { MEDIDAS, arranjarLinha, caixaDoModelo, idDasLetras, temCorPropria } from '@/lib/studio/letrasDeImagem';
import { ESTILOS_TEXTO_3D } from '@/lib/studio/texto3d';
import { RECEITAS, usaSegunda } from '@/lib/studio/textosAprovados';
import { TEXTO_DO_MODELO } from '@/lib/studio/video/frasesDosModelos';

const APROVADOS = ['bold-3d', 'charlie', 'cinema-3d', 'luz-3d', 'pipoca', 'cursiva', 'fofinho', 'super-ouro', 'bombom',
  'ouro-real', 'quadrinhos', 'aco-polido', 'papel-3d', 'neon', 'brasa', 'leite', 'italico-limpo'];
const ANTIGOS = ['ouro-vermelho-3d', 'prata-3d', 'fogo-3d', 'ouro-3d', 'aco-3d', 'azul-3d', 'verde-3d', 'vermelho-3d', 'rosa-3d'];

describe('F-477: os 17 textos aprovados pelo dono', () => {
  it('aparecem na lista, com cor editável', () => {
    const lista = MODELOS_DE_TEXTO.map((m) => m.id as string);
    for (const id of APROVADOS) { expect(lista, id).toContain(id); expect(RECEITAS[id], id).toBeTruthy(); expect(temCorPropria(id), id).toBe(true); }
  });
  it('escrevem qualquer texto: acentos, números, sinais e aspas do celular', () => {
    for (const id of APROVADOS) for (const m of [MEDIDAS[id]]) for (const t of ['Pão de Açúcar', 'À VISTA R$ 19,99', 'leve 3, pague 2!', '50% + brinde', 'çãõéíúâêô', 'WXYZ KJQ 0123456789', '“só hoje”']) {
      const letras = [...caixaDoModelo(t, m)].filter((c) => c.trim()).length;
      expect(arranjarLinha(caixaDoModelo(t, m), m).postas.length, `${id}: ${t}`).toBe(letras);
    }
  });
  it('os antigos saem da lista, mas as artes salvas com eles continuam abrindo', () => {
    const lista = MODELOS_DE_TEXTO.map((m) => m.id as string);
    for (const id of ANTIGOS) { expect(lista, id).not.toContain(id); expect(MEDIDAS[id], id).toBeTruthy(); expect(ESTILOS_TEXTO_3D.some((e) => e.id === id), id).toBe(true); }
  });
  it('a fonte guardada de um estilo anterior não passa por cima do estilo aprovado', () => {
    const c = { x: 0, y: 0, w: 1000, h: 500 }, tela = { w: 1080, h: 1920 };
    for (const id of APROVADOS) {
      const com = fraseDeLetras('f', 'Carrinho cheio\npagando menos', c, tela, '#ff0000', { ...impactoResolvido({ modeloDeTexto: id as never }, 'mercado', ''), fonteDoTexto: 'letras-quadradas' }) as CamadaTexto;
      const sem = fraseDeLetras('f', 'Carrinho cheio\npagando menos', c, tela, '#ff0000', impactoResolvido({ modeloDeTexto: id as never }, 'mercado', ''));
      expect(com.opcoesLetras?.fonte, id).toBeUndefined(); expect(idDasLetras(id, { fonte: 'letras-quadradas' }), id).toBe(id); expect([com.w, com.h], id).toEqual([sem.w, sem.h]);
    }
  });
  it('os modelos de vídeo usam só textos aprovados', () => {
    for (const id of Object.values(TEXTO_DO_MODELO)) expect(APROVADOS).toContain(id);
    expect(typeof usaSegunda('ouro-real', 'n', 1)).toBe('boolean');
  });
});
