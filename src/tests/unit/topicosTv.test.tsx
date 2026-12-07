import { describe, it, expect } from 'vitest';
import {
  mover, topicosDeTexto, limparEstado, novoTopico, PALETA, duplicarApresentacao, novaApresentacao,
  textoDaSequencia, formatarTempo, TAMANHO_MAX,
} from '@/lib/topicosTv';

describe('Tópicos para TV — regras puras', () => {
  it('mover troca a ordem sem mexer na lista original', () => {
    const l = ['a', 'b', 'c', 'd'];
    expect(mover(l, 0, 2)).toEqual(['b', 'c', 'a', 'd']);
    expect(mover(l, 3, 0)).toEqual(['d', 'a', 'b', 'c']);
    expect(mover(l, 1, 9)).toBe(l);
    expect(l).toEqual(['a', 'b', 'c', 'd']);
  });

  it('colar vários: uma linha por tópico, sem numeração nem linhas vazias', () => {
    const t = topicosDeTexto('1. Abertura\n\n2) Problema\n- Solução\n• Fechamento\n   ', 0);
    expect(t.map((x) => x.texto)).toEqual(['Abertura', 'Problema', 'Solução', 'Fechamento']);
  });

  it('cada tópico novo ganha a próxima cor da paleta', () => {
    const cores = [0, 1, 2].map((i) => novoTopico(i).cor);
    expect(cores).toEqual([PALETA[0].cor, PALETA[1].cor, PALETA[2].cor]);
    expect(novoTopico(PALETA.length).cor).toBe(PALETA[0].cor);
  });

  it('limparEstado rejeita lixo e corrige valores fora da regra', () => {
    expect(limparEstado(null)).toBeNull();
    expect(limparEstado({ apresentacoes: [] })).toBeNull();
    const e = limparEstado({
      apresentacoes: [{ id: 'x', nome: 'P', topicos: [{ texto: 'Oi', cor: 'vermelho', tamanho: 99 }] }],
      atualId: 'nao-existe',
    })!;
    expect(e.atualId).toBe('x');
    expect(e.apresentacoes[0].topicos[0].tamanho).toBe(TAMANHO_MAX);
    expect(e.apresentacoes[0].topicos[0].cor).toMatch(/^#[0-9a-f]{6}$/i);
  });

  it('duplicar apresentação cria ids novos e sequência numerada', () => {
    const a = novaApresentacao('Palestra', [novoTopico(0, 'Um'), novoTopico(1, 'Dois')]);
    const c = duplicarApresentacao(a);
    expect(c.id).not.toBe(a.id);
    expect(c.nome).toBe('Palestra (cópia)');
    expect(c.topicos[0].id).not.toBe(a.topicos[0].id);
    expect(textoDaSequencia(a)).toBe('1. Um\n\n2. Dois');
    expect(formatarTempo(3725)).toBe('1:02:05');
  });
});
