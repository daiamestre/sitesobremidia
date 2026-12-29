// F-235 — Criador de Logos 3D do Studio: desde a F-440, só os dois modelos de texto que o dono manteve (ouro vermelho e prata),
// PNG transparente, e a logo salva indo para os encartes e o Palco de Ofertas.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { ESTILOS_DE_LOGO, clonarConfig, estiloPorId } from '@/lib/studio/logo3d';
import { palcoDoProduto } from '@/lib/studio/palco';
import { ENCARTES, configDoEncarte } from '@/lib/tabloide/encartes';
import { configPadrao } from '@/lib/tabloide/cartaz';

describe('texto 3D: só os dois modelos que o dono manteve', () => {
  it('ouro vermelho e prata; todo id antigo guardado num encarte ou rascunho cai num dos dois', () => {
    expect(ESTILOS_DE_LOGO.map((e) => e.id)).toEqual(['ouro-vermelho-3d', 'prata-3d']);
    for (const e of ESTILOS_DE_LOGO) for (const l of e.config.linhas) expect(l.texto.trim().length, e.id).toBeGreaterThan(0);
    for (const id of ['mega-oferta', 'hortifruti', 'nao-existe']) expect(ESTILOS_DE_LOGO.map((e) => e.id)).toContain(estiloPorId(id).id);
  });
  it('mexer numa cópia não estraga o modelo de fábrica', () => {
    const c = clonarConfig(ESTILOS_DE_LOGO[0].config);
    c.linhas[0].texto = 'FEIRA';
    expect(ESTILOS_DE_LOGO[0].config.linhas[0].texto).toBe('SUPER');
  });
});

describe('a logo salva vale nos encartes e no palco', () => {
  it('encarte com a logo usa a logo no cabeçalho (sem o título desenhado)', () => {
    const cfg = configDoEncarte({ ...ENCARTES[0], logoCabecalhoId: 'logo-1' }, configPadrao());
    expect(cfg).toMatchObject({ logoCabecalhoId: 'logo-1', cabecalhoEmTexto: false });
    expect(configDoEncarte(ENCARTES[0], configPadrao())).toMatchObject({ logoCabecalhoId: null, cabecalhoEmTexto: true });
  });
  it('no palco, a logo 3D ocupa o lugar do título, inteira e flutuando', () => {
    const d = palcoDoProduto({ nome: 'Arroz', preco: 5, precoDe: null, unidade: null, imagem: null }, '9:16', { logoTitulo: { url: 'https://x/logo.png', largura: 1600, altura: 700 } });
    const t = d.camadas.filter((c) => c.nome === 'Logo do palco');
    expect(t).toHaveLength(1);
    expect(t[0]).toMatchObject({ tipo: 'imagem', src: 'https://x/logo.png', ajuste: 'conter', opacidade: 1 });
  });
  it('F-441: o Texto 3D saiu das logos; ouro vermelho e prata são o 2º e 3º modelo de texto do vídeo', async () => {
    expect(fs.readFileSync('src/App.tsx', 'utf8')).toMatch(/path="logos" element={<Navigate to="\/studio\/video" replace \/>}/);
    expect(fs.readFileSync('src/components/studioai/StudioAILayout.tsx', 'utf8')).not.toMatch(/Logos 3D/);
    expect(fs.readFileSync('src/components/studio/PastaDeLogos.tsx', 'utf8')).not.toMatch(/Criar logo 3D/);
    const { MODELOS_DE_TEXTO } = await import('@/lib/studio/impacto');
    expect(MODELOS_DE_TEXTO.map((m) => m.nome).slice(0, 3)).toEqual(['Letras 3D do segmento', 'Texto prata 3D', 'Texto impacto 3D']);
  });
});
