/**
 * F-352 (pedido do dono, 20/11/2026):
 *  - "os vídeos criados pelo passo a passo não mostram os produtos": o MP4 começava a ser gravado sem esperar as fotos das
 *    cenas — a cena sem as fotos saía vazia. O motor agora espera TODAS as fotos (e tenta de novo as que falharam) antes de gravar;
 *  - "na etapa Logo e fundo aparece um vídeo e não a logo e os fundos": escolhas primeiro, prévia depois;
 *  - F-485 ("esse fundo não existe no sistema, exclua"): o palco desenhado saiu; sem escolha vale um fundo oficial.
 */
import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { palcoDoProduto, projetoDoCarrossel } from '@/lib/studio/palco';
import type { Documento } from '@/lib/studio/documento';

const motor = fs.readFileSync('src/lib/studio/video/motor.ts', 'utf8');
const palco = fs.readFileSync('src/components/studio/PalcoDeOfertas.tsx', 'utf8');
const logo3d = fs.readFileSync('src/lib/studio/logo3d.ts', 'utf8');
const produto = { nome: 'Feijão Carioca Camil 1kg', preco: 6.49, precoDe: 8.99, unidade: 'UN', imagem: { url: 'https://x/y.png', fonte: 'MARCA' as const } };

describe('F-352: vídeo sem cena vazia e passo 1 com escolhas', () => {
  it('as DUAS gravações (quadro a quadro e tocando) esperam todas as fotos antes de gravar', () => {
    expect(motor).toMatch(/async aguardarMidias\(/);
    const qa = motor.slice(motor.indexOf('async exportarQuadroAQuadro('), motor.indexOf('const plano = await escolherCodificacao'));
    expect(qa).toContain('await this.aguardarMidias()');
    const rt = motor.slice(motor.indexOf('async exportar(aoProgredir'), motor.indexOf('this.ligarSom();', motor.indexOf('async exportar(aoProgredir')));
    expect(rt).toContain('await this.aguardarMidias()');
    // tenta de novo as fotos que faltaram (cada cena confere TODAS as imagens dela)
    expect(motor).toMatch(/imagensDo\(a\.doc\)\.some\(\(s\) => !a\.imgs!\.has\(s\)\)/);
    expect(motor).toMatch(/this\.preparando = Promise\.all\(pend\)/);
  });

  it('tela sem tamanho não derruba o desenho da logo 3D', () => {
    expect(logo3d).toContain("!ctx.canvas.width || !ctx.canvas.height) return;");
  });

  it('passo 1: a prévia fica à esquerda (presa no alto do celular), as escolhas à direita, e o palco desenhado não existe mais', () => {
    const visual = palco.slice(palco.indexOf("id: 'visual'"), palco.indexOf("id: 'loja'"));
    expect(visual).toContain("{caixaDaPrevia('visual')}");
    expect(palco).not.toMatch(/escolhaDosFundos|Palco desenhado|assistente-titulo/);
  });

  it('sem fundo escolhido: fundo oficial de verdade e nenhum "SUA LOGO AQUI" quando há logo', () => {
    const o = { fundo: null, logoUrl: '/minha-logo.png' };
    const docs = [palcoDoProduto(produto, '9:16', o), ...(projetoDoCarrossel([produto, produto], '9:16', o).clipes.map((c) => c.documento).filter(Boolean) as Documento[])];
    for (const d of docs) {
      expect(d.camadas.some((c) => c.nome === 'Fundo oficial' && c.tipo === 'imagem')).toBe(true);
      expect(d.camadas.some((c) => c.nome === 'Sua logo')).toBe(false);
    }
    expect(docs.filter((d) => d.camadas.some((c) => c.tipo === 'imagem' && c.src === '/minha-logo.png')).length).toBeGreaterThanOrEqual(2);
  });
});
