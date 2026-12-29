// F-481: a entrada do preço e do produto dos fundos novos; o que a pessoa escolheu e os modelos de vídeo não mudam.
import { describe, expect, it } from 'vitest';
import { FUNDOS_DO_PALCO, projetoDoCarrossel, type OpcoesDoPalco } from '@/lib/studio/palco';
import { efeitosDoFundo } from '@/lib/studio/video/efeitosDosFundos';
import { ESTILOS_DOS_CONCORRENTES, projetoNoModelo } from '@/lib/studio/video/modelosDeVideo';
import { inicios, type ProjetoDeVideo } from '@/lib/studio/video/linha';

const produtos = ['Arroz Teste', 'Feijão Teste'].map((nome, i) => ({ id: `p${i}`, nome, preco: 9.9 + i, precoDe: null, unidade: 'un', imagem: { url: '/logo-3d.png', fonte: 'link' } })) as never as Parameters<typeof projetoDoCarrossel>[0];
const com = (id: string, o: Partial<OpcoesDoPalco> = {}): OpcoesDoPalco => { const fundo = FUNDOS_DO_PALCO.find((f) => f.id === id)!; return { fundo, textoBotao: fundo.botoes[0], movimento: {}, ...o }; };
const entrada = (p: ProjetoDeVideo, nome: string) => p.clipes[1].documento!.camadas.find((c) => c.nome === nome)?.animacao?.tipo;
const novos = FUNDOS_DO_PALCO.filter((f) => efeitosDoFundo(f.id));

describe('F-481: efeitos dos fundos novos', () => {
  it('os 12 fundos têm troca própria e nada muda de hora', () => {
    expect(novos).toHaveLength(12);
    for (const f of novos) for (const formato of ['9:16', '16:9'] as const) {
      const antes = projetoDoCarrossel(produtos, formato, com(f.id)), p = projetoNoModelo(null, produtos, formato, com(f.id), 'mercado');
      expect(p.clipes[1].transicao.tipo, f.id).toBe(efeitosDoFundo(f.id)!.troca);
      inicios(p.clipes).forEach((t, k) => expect(t, `${f.id} ${k}`).toBeCloseTo(inicios(antes.clipes)[k], 2));
    }
  });
  it('preço gigante no laranja e produto girando no painel vermelho, só sem escolha da pessoa', () => {
    const v = (id: string, o?: Partial<OpcoesDoPalco>) => projetoNoModelo(null, produtos, '9:16', com(id, o), 'mercado');
    expect(entrada(v('natal-laranja-1'), 'Preço')).toBe('chegar-gigante');
    expect(entrada(v('natal-painel-vermelho-2'), 'Produto')).toBe('pular-girando');
    expect(entrada(v('natal-laranja-1', { movimento: { preco: 'zoom' } }), 'Preço')).toBe('zoom');
    const meu = { tipo: 'surgir' as const, atraso: 0.2, duracao: 0.5 };
    expect(entrada(v('natal-painel-vermelho-1', { ajustes: { '9:16': { Produto: { animacao: meu } } } as OpcoesDoPalco['ajustes'] }), 'Produto')).toBe('surgir');
  });
  it('com modelo de vídeo, a luz do fundo não entra', () => {
    for (const e of ESTILOS_DOS_CONCORRENTES) expect(JSON.stringify(projetoNoModelo(e.id, produtos, '9:16', com('natal-laranja-1'), 'mercado')), e.id).not.toMatch(/pontos-de-luz/);
  });
});
