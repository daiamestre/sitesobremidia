import { describe, it, expect } from 'vitest';
import { limparHtmlNota, melhorTrecho, nomeDaNota, sugerirNome } from '@/lib/blocoNotas';

describe('Bloco de notas — limpeza do HTML salvo', () => {
  it('mantém cor, tamanho, negrito e tópicos', () => {
    const h = '<span style="color: rgb(220, 38, 38); font-size: 88px;">Oferta</span><b>forte</b><ol><li>Um</li><li>Dois</li></ol>';
    const l = limparHtmlNota(h);
    expect(l).toContain('color: rgb(220, 38, 38)');
    expect(l).toContain('font-size: 88px');
    expect(l).toContain('<b>forte</b>');
    expect(l).toContain('<ol><li>Um</li><li>Dois</li></ol>');
  });

  it('tira script, eventos, links e estilos perigosos', () => {
    const h = '<img src=x onerror="alert(1)"><script>alert(2)</script><span onclick="x()" style="color:red;background:url(javascript:alert(3))">ok</span><a href="javascript:alert(4)">link</a><iframe src="https://x"></iframe>';
    const l = limparHtmlNota(h);
    expect(l).not.toMatch(/script|onerror|onclick|javascript|iframe|<img|<a\b|url\(/i);
    expect(l).toContain('ok');
    expect(l).toContain('link');
  });

  it('nome nunca vazio e sugestão pela primeira linha', () => {
    expect(nomeDaNota('   ')).toBe('Nota sem nome');
    expect(nomeDaNota('x'.repeat(200))).toHaveLength(120);
    expect(sugerirNome('<div>\u200b</div><div><span style="color:red">Palestra de sexta</span></div><div>resto</div>')).toBe('Palestra de sexta');
  });
});

import { abertasRecentes, dentroDoSegmento, filtrarNotas, ordenarNotas, quandoCurto, segmentoDaData, type NotaResumo } from '@/lib/blocoNotas';

describe('Bloco de notas — pastas, datas, busca e ordem', () => {
  const agora = new Date(2026, 11, 7, 15, 0);
  const dias = (n: number, h = 10) => new Date(2026, 11, 7 - n, h, 0).toISOString();
  const nota = (p: Partial<NotaResumo>): NotaResumo => ({ id: 'x', nome: 'N', pasta_id: null, fixada: false, criado_em: dias(40), atualizado_em: dias(0), aberto_em: null, tamanho: 1, resumo: '', ...p });

  it('separa as notas por data', () => {
    expect(segmentoDaData(dias(0), agora)).toBe('hoje');
    expect(segmentoDaData(dias(1), agora)).toBe('7d');
    expect(segmentoDaData(dias(6), agora)).toBe('7d');
    expect(segmentoDaData(dias(7), agora)).toBe('30d');
    expect(segmentoDaData(dias(29), agora)).toBe('30d');
    expect(segmentoDaData(dias(30), agora)).toBe('antigas');
    expect(dentroDoSegmento(dias(0), '30d', agora)).toBe(true);
    expect(dentroDoSegmento(dias(3), 'hoje', agora)).toBe(false);
  });

  it('filtra por pasta, fixadas e busca sem acento', () => {
    const ns = [
      nota({ id: 'a', nome: 'Promoção açougue', pasta_id: 'p1' }),
      nota({ id: 'b', nome: 'Avisos', resumo: 'reunião amanhã', fixada: true }),
      nota({ id: 'c', nome: 'Velha', atualizado_em: dias(60) }),
    ];
    const ids = (f: Parameters<typeof filtrarNotas>[1]) => filtrarNotas(ns, f, agora).map((n) => n.id);
    expect(ids({ pasta: 'p1', segmento: 'todas', busca: '' })).toEqual(['a']);
    expect(ids({ pasta: 'sem', segmento: 'todas', busca: '' })).toEqual(['b', 'c']);
    expect(ids({ pasta: 'fixadas', segmento: 'todas', busca: '' })).toEqual(['b']);
    expect(ids({ pasta: 'todas', segmento: 'todas', busca: 'promocao acougue' })).toEqual(['a']);
    expect(ids({ pasta: 'todas', segmento: 'todas', busca: 'REUNIAO' })).toEqual(['b']);
    expect(ids({ pasta: 'todas', segmento: 'antigas', busca: '' })).toEqual(['c']);
  });

  it('ordena com fixadas primeiro e mostra as abertas recentes', () => {
    const ns = [
      nota({ id: 'a', nome: 'Beta', atualizado_em: dias(2), aberto_em: dias(0, 9) }),
      nota({ id: 'b', nome: 'alfa', atualizado_em: dias(0), aberto_em: dias(0, 14) }),
      nota({ id: 'c', nome: 'Gama', atualizado_em: dias(5), fixada: true }),
    ];
    expect(ordenarNotas(ns, 'recentes').map((n) => n.id)).toEqual(['c', 'b', 'a']);
    expect(ordenarNotas(ns, 'nome').map((n) => n.id)).toEqual(['c', 'b', 'a']);
    expect(abertasRecentes(ns).map((n) => n.id)).toEqual(['b', 'a']);
    expect(quandoCurto(new Date(agora.getTime() - 5 * 60_000).toISOString(), agora)).toBe('há 5 min');
    expect(quandoCurto(dias(1, 9), agora)).toMatch(/^ontem /);
  });
});

import { hashTexto, notaLocalPendente } from '@/lib/blocoNotas';
describe('nota do /bloco.html levada para o sistema', () => {
  it('nota vazia não vai', () => {
    expect(notaLocalPendente(null, null)).toBeNull();
    expect(notaLocalPendente('<div><br></div>', null)).toBeNull();
  });
  it('nota nova vai, a mesma não repete e a mudada volta com o mesmo id', () => {
    const p = notaLocalPendente('<div><span style="color: red">Lista</span></div><script>x</script>', null)!;
    expect(p.conteudo).not.toContain('script');
    expect(p.idAnterior).toBeNull();
    const marca = JSON.stringify({ id: 'abc', hash: p.hash });
    expect(notaLocalPendente('<div><span style="color: red">Lista</span></div>', marca)).toBeNull();
    const mudou = notaLocalPendente('<div>Lista nova</div>', marca)!;
    expect(mudou.idAnterior).toBe('abc');
    expect(mudou.hash).toBe(hashTexto(mudou.conteudo));
  });
  it('marca estragada não quebra', () => {
    expect(notaLocalPendente('<div>oi</div>', '{x')?.idAnterior).toBeNull();
  });
});

describe('Bloco de notas — a estrutura salva fica igual à do navegador', () => {
  it('títulos, parágrafos, tópicos e linhas continuam separados', () => {
    const h = '<h2>1. Dinâmica em grupo</h2><p>Minha participação foi positiva.</p><ul><li>Ponto A</li><li>Ponto B</li></ul><hr><h3>2. Próximo</h3><blockquote>Citação</blockquote><p>Fim<br>linha 2</p>';
    expect(limparHtmlNota(h)).toBe(h);
  });
  it('salvar e abrir de novo não muda nada (idempotente)', () => {
    const h = '<h1 style="text-align: center;">Título</h1><div><b>Um</b></div><div><br></div><ol><li><p>Item</p><ul><li>Sub</li></ul></li></ol><table><tbody><tr><td colspan="2">Célula</td></tr></tbody></table>';
    const uma = limparHtmlNota(h);
    expect(limparHtmlNota(uma)).toBe(uma);
    expect(uma).toContain('<h1 style="text-align: center">Título</h1>');
    expect(uma).toContain('<td colspan="2">Célula</td>');
  });
  it('blocos de fora (section, article…) viram div e não grudam o texto', () => {
    expect(limparHtmlNota('<section>Um</section><article>Dois</article>')).toBe('<div>Um</div><div>Dois</div>');
  });
  it('continua tirando link, script, evento e estilo perigoso', () => {
    const l = limparHtmlNota('<h2 onclick="x()">T</h2><a href="javascript:x">link</a><script>x()</script><p style="background-color: url(x)">p</p>');
    expect(l).toBe('<h2>T</h2>link<p>p</p>');
  });
  it('o nome sugerido para no fim do título', () => {
    expect(sugerirNome('<h2>1. Dinâmica em grupo</h2><p>Minha participação</p>')).toBe('1. Dinâmica em grupo');
  });
});


describe('Bloco de notas — achar o que foi falado', () => {
  const linhas = ['1. Dinâmica em grupo', 'Quais são seus pontos fortes?', 'Fale sobre um desafio que você superou', 'Pontos fracos e como melhora'];
  it('acha o tópico falado do jeito que está escrito', () => {
    expect(melhorTrecho(linhas, 'quais são seus pontos fortes').indice).toBe(1);
  });
  it('acha mesmo sem acento e com palavra a mais', () => {
    expect(melhorTrecho(linhas, 'vai até o tópico dinamica em grupo').indice).toBe(0);
    expect(melhorTrecho(linhas, 'desafio que voce superou').indice).toBe(2);
  });
  it('não pula quando a fala não tem nada a ver', () => {
    expect(melhorTrecho(linhas, 'amanhã vai chover bastante').indice).toBe(-1);
  });
});
