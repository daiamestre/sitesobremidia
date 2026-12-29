// F-465: o motor de criação monta vídeos diferentes, no tema da data e no segmento, só com o que existe no Studio.
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { TEMAS_DE_VIDEO, assinaturaDaReceita, criarReceita, estiloDaReceita, logoDaReceita, receitaValida, temaDoMomento, temasParaEscolher } from '@/lib/studio/video/criacao';
import { ESTILOS_DOS_CONCORRENTES, SEGMENTOS_DE_VIDEO, estiloDoModelo, movimentoDoModelo, projetoDoModeloDeVideo, projetoNoModelo, TROCAS_DE_IMPACTO } from '@/lib/studio/video/modelosDeVideo';
import { fundosDoSegmento } from '@/lib/studio/palco';
import { LOGOS_DE_PROMOCAO } from '@/lib/studio/logosDePromocao';

const dia = (d: string) => new Date(`${d}T12:00:00`);
const ids = new Set(LOGOS_DE_PROMOCAO.map((l) => l.id));

describe('motor de criação de vídeos', () => {
  it('todo tema usa logos que existem', () => {
    for (const [t, v] of Object.entries(TEMAS_DE_VIDEO)) {
      expect(v.logos.length, t).toBeGreaterThan(0);
      expect(v.logos.filter((l) => !ids.has(l) && !ids.has(`promocao-${l}`)), t).toEqual([]);
    }
  });

  it('entende a data do dia', () => {
    expect(temaDoMomento(dia('2026-12-24'))).toBe('natal');
    expect(temaDoMomento(dia('2026-12-27'))).toBe('ano-novo');
    expect(temaDoMomento(dia('2026-09-28'))).toBe('fecha-mes');
    expect(temaDoMomento(dia('2026-10-02'))).toBe('nordestino');
    const temas = temasParaEscolher(dia('2026-12-24')).map((t) => t.id);
    expect(new Set(temas).size).toBe(temas.length);
    expect(temas).toContain('geral');
  });

  it('a mesma semente repete a receita; o que já saiu ou foi aprovado não volta', () => {
    const p = { segmento: 'mercado', tema: 'geral', hoje: dia('2026-09-10') };
    expect(criarReceita({ ...p, semente: 7 })).toEqual(criarReceita({ ...p, semente: 7 }));
    const saiu: string[] = [];
    const aprovados = [criarReceita({ ...p, semente: 1 })];
    for (let i = 2; i < 22; i += 1) {
      const a = assinaturaDaReceita(criarReceita({ ...p, semente: i, evitar: saiu, aprovados }));
      expect(saiu).not.toContain(a);
      expect(a).not.toBe(assinaturaDaReceita(aprovados[0]));
      saiu.push(a);
    }
  });

  it('todo segmento e tema monta um vídeo com a logo e o cenário da receita', () => {
    for (const s of SEGMENTOS_DE_VIDEO) for (const [i, tema] of Object.keys(TEMAS_DE_VIDEO).entries()) {
      const r = criarReceita({ segmento: s.id, tema, semente: 100 + i, hoje: dia('2026-12-24') });
      const onde = `${s.id} ${tema}`;
      expect(receitaValida(r), onde).toBe(true);
      expect(logoDaReceita(r), onde).not.toBeNull();
      const cenario = fundosDoSegmento(s.trilha ?? 'mercado').find((f) => f.id === r.palco);
      expect(cenario, onde).toBeTruthy();
      const e = estiloDaReceita(r);
      expect(estiloDoModelo(e.id)?.id).toBe(r.id);
      const p = projetoDoModeloDeVideo(e.id, s.id);
      // abertura, ofertas (o encarte inteiro é uma cena só) e fechamento
      expect(p.clipes.length, onde).toBeGreaterThanOrEqual(3);
      expect(JSON.stringify(p), onde).toContain(logoDaReceita(r)!.url);
    }
  }, 300_000);

  it('o jeito rápido ainda dá tempo de ler o preço', () => {
    for (let semente = 0; semente < 30; semente++) expect(criarReceita({ segmento: 'mercado', semente, jeito: 'rapido' }).segundos).toBeGreaterThanOrEqual(2.6);
  });

  it('recusa receita estragada', () => {
    const boa = criarReceita({ segmento: 'mercado', semente: 1 });
    expect(receitaValida(boa)).toBe(true);
    for (const x of [null, 3, 'x', {}, { id: 'video-criado.a' }, { ...boa, logo: 'nao-existe' }]) expect(receitaValida(x)).toBe(false);
  });

  it('o motor nunca troca o que a pessoa escolheu (balão, texto e fundo)', () => {
    const e = estiloDaReceita(criarReceita({ segmento: 'mercado', semente: 7 }));
    const antes = { balao: 'balao-da-pessoa', impacto: { modeloDeTexto: 'texto-da-pessoa' } } as never;
    const m = movimentoDoModelo(e.id, antes, {}, { anterior: null, balao: true, texto: true });
    expect(m.balao).toBe('balao-da-pessoa');
    expect(m.impacto?.modeloDeTexto).toBe('texto-da-pessoa');
    const volta = movimentoDoModelo(null, m, {}, { anterior: e.id, balao: true, texto: true });
    expect(volta.balao).toBe('balao-da-pessoa');
    // balão que veio do modelo anterior não é escolha da pessoa: o novo modelo traz o dele
    const outro = ESTILOS_DOS_CONCORRENTES.find((x) => x.balao !== e.balao)!;
    expect(movimentoDoModelo(e.id, { balao: outro.balao }, {}, { anterior: outro.id }).balao).toBe(e.balao);
    const tela = readFileSync('src/components/studio/PalcoDeOfertas.tsx', 'utf8'), i = tela.indexOf('const usarReceita');
    expect(tela.slice(i, tela.indexOf('const usarFundoSugerido', i))).not.toContain('trocarFundo(');
  });

  it('o vídeo criado leva a receita junto, para ser aprendida quando salvar', () => {
    const r = criarReceita({ segmento: 'mercado', semente: 9 }), e = estiloDaReceita(r), fundo = fundosDoSegmento('mercado')[0];
    const produtos = [{ nome: 'Arroz 5 kg', preco: 9.99, precoDe: null, unidade: null, imagem: '/logo-3d.png' }] as never;
    const p = projetoNoModelo(e.id, produtos, '16:9', { fundo, textoBotao: fundo.botoes[0], movimento: {} }, 'mercado');
    expect(receitaValida(p.receita)).toBe(true);
  });

  it('todo vídeo criado sai no padrão: produto e preço grandes, frase dentro da tela e longe do botão', () => {
    const vistas = new Set<string>(), amostra = ['Leite integral 1 L', 'Óleo de soja 900 ml'].map((nome, i) => ({ nome, preco: 9.99 + i, precoDe: null, unidade: null, imagem: '/logo-3d.png' })) as never;
    for (const formato of ['9:16', '16:9'] as const) for (const tema of Object.keys(TEMAS_DE_VIDEO)) for (let semente = 0; semente < 6; semente++) {
      const receita = criarReceita({ segmento: 'mercado', tema, semente });
      vistas.add(receita.troca);
      const estilo = estiloDaReceita(receita), fundo = fundosDoSegmento('mercado').find((f) => f.id === receita.palco)!, logo = logoDaReceita(receita)!;
      const p = projetoNoModelo(estilo.id, amostra, formato, { fundo, textoBotao: fundo.botoes[0], logoDoPalco: logo, segundos: estilo.segundos, logoDaLoja: { url: '/logo-3d.png' } as never,
        movimento: { transicao: TROCAS_DE_IMPACTO[estilo.troca].tipo, balao: estilo.balao, impacto: { ...estilo.impacto, textoAbertura: receita.frase, textoFechamento: 'VEM PRA CÁ APROVEITAR AS OFERTAS' } } }, 'mercado');
      const W = formato === '9:16' ? 1080 : 1920, H = formato === '9:16' ? 1920 : 1080, onde = `${formato} ${receita.id}`;
      for (const c of p.clipes) {
        const camadas = c.documento?.camadas ?? [], acha = (n: string) => camadas.find((x) => x.nome === n);
        const produto = acha('Produto'), preco = acha('Preço'), botao = acha('Botão'), fim = acha('Frase do fechamento');
        if (produto && preco) {
          const entra = preco.animacao ?? { atraso: 0, duracao: 0 };
          expect(c.duracao - entra.atraso - entra.duracao, `${onde}: tempo de ler o preço`).toBeGreaterThan(1.5);
        }
        if (produto && preco && receita.troca !== 'natal') {
          expect((produto.w * produto.h) / (W * H), onde).toBeGreaterThan(formato === '9:16' ? 0.3 : 0.2); // F-488, deitado: os 3 produtos juntos cabem entre o nome e o balão, então a caixa de cada um é mais estreita (a altura não muda)
          expect(Math.max(preco.w / W, preco.h / H), onde).toBeGreaterThan(formato === '9:16' ? 0.35 : 0.15);
          expect(preco.y + preco.h, onde).toBeLessThanOrEqual((botao?.y ?? H) + H * 0.02);
        }
        for (const n of ['Frase da abertura', 'Frase do fechamento']) { const f = acha(n); if (f) expect(f.w, onde).toBeLessThanOrEqual(Math.ceil(W * 0.84)); }
        if (fim && botao) expect(fim.y + fim.h, onde).toBeLessThanOrEqual(botao.y);
      }
    }
    expect(vistas.size).toBeGreaterThan(4);
  }, 300_000); // monta todos os temas nos dois formatos: passa de 5 s com a máquina ocupada
});
