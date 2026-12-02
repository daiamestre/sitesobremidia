/**
 * Editor de zonas: desfazer/refazer, excluir, duplicar, camadas, tamanho da tela, avisos e alterações não salvas.
 * Tudo é código puro de src/lib/layoutZonas.ts (o editor só guarda o resultado no estado do React).
 */
import { describe, it, expect } from 'vitest';
import {
  LIMITE_DO_HISTORICO, assinaturaDoEditor, avisosDoLayout, desfazer, doBanco, duplicarZona, enviarParaTras, erroDoTamanhoDaTela, excluirZona,
  fecharGrupo, iniciarHistorico, novaZona, paraSalvar, refazer, registrar, trazerParaFrente, validarLayout, type LayoutDaTela, type Zona,
} from '@/lib/layoutZonas';

const W = 1920; const H = 1080;

function tresZonas(): Zona[] {
  const zs: Zona[] = [];
  zs.push(novaZona({ x: 0, y: 0, largura: 1440, altura: 1080 }, zs, W, H));
  zs.push(novaZona({ x: 1440, y: 0, largura: 480, altura: 540 }, zs, W, H));
  zs.push(novaZona({ x: 1440, y: 540, largura: 480, altura: 540 }, zs, W, H));
  return zs;
}
const layout = (zonas: Zona[]): LayoutDaTela => ({ largura: W, altura: H, cor_fundo: '#000000', zonas });

describe('desfazer / refazer', () => {
  it('cada mudança vira um passo; desfazer e refazer andam nos dois sentidos', () => {
    let h = iniciarHistorico(1);
    h = registrar(h, 2); h = registrar(h, 3);
    expect(h.presente).toBe(3);
    h = desfazer(h); expect(h.presente).toBe(2);
    h = desfazer(h); expect(h.presente).toBe(1);
    h = desfazer(h); expect(h.presente).toBe(1); // nada mais para desfazer
    h = refazer(h); h = refazer(h); expect(h.presente).toBe(3);
    h = refazer(h); expect(h.presente).toBe(3);
  });

  it('um arrasto inteiro (mesmo grupo) vira um só passo; depois de fechar o grupo, o próximo é passo novo', () => {
    let h = iniciarHistorico(0);
    for (let i = 1; i <= 30; i++) h = registrar(h, i, 'arrasto-1');
    expect(h.passado).toEqual([0]);
    h = fecharGrupo(h);
    h = registrar(h, 99, 'arrasto-1');
    expect(h.passado).toEqual([0, 30]);
    expect(desfazer(h).presente).toBe(30);
    expect(desfazer(desfazer(h)).presente).toBe(0);
  });

  it('mudança nova depois de desfazer apaga o "refazer"', () => {
    let h = registrar(registrar(iniciarHistorico('a'), 'b'), 'c');
    h = desfazer(h);
    h = registrar(h, 'x');
    expect(h.futuro).toEqual([]);
    expect(refazer(h).presente).toBe('x');
  });

  it('mesmo objeto não cria passo e o histórico tem limite', () => {
    const h0 = iniciarHistorico({ v: 1 });
    expect(registrar(h0, h0.presente)).toBe(h0);
    let h = iniciarHistorico(0);
    for (let i = 1; i <= LIMITE_DO_HISTORICO + 50; i++) h = registrar(h, i);
    expect(h.passado.length).toBe(LIMITE_DO_HISTORICO);
  });
});

describe('excluir e duplicar', () => {
  it('excluir a principal passa a principal para a primeira que sobra (sem playlist própria)', () => {
    const zs = tresZonas();
    zs[1] = { ...zs[1], playlist_id: 'pl-2' };
    const resto = excluirZona(zs, zs[0].chave);
    expect(resto).toHaveLength(2);
    expect(resto.filter((z) => z.principal)).toHaveLength(1);
    expect(resto[0]).toMatchObject({ principal: true, playlist_id: null });
    expect(excluirZona(resto, 'nao-existe')).toHaveLength(2);
    expect(excluirZona([zs[0]], zs[0].chave)).toEqual([]);
  });

  it('duplicar cria número novo, desloca 20 px, fica por cima e nunca copia principal, som ou id', () => {
    const zs = tresZonas().map((z) => ({ ...z, id: `id-${z.numero}`, audio: true }));
    const c = duplicarZona(zs[0], zs, W, H);
    expect(c.numero).toBe(4);
    expect(c.nome).toBe('Zona 4');
    expect(c.id).toBeUndefined();
    expect(c.chave).not.toBe(zs[0].chave);
    expect(c).toMatchObject({ principal: false, audio: false, ordem_z: 3 });
    // a zona ocupava a tela toda na altura: a cópia desce o que dá sem sair da tela
    expect(c.x).toBe(20);
    expect(c.y + c.altura).toBeLessThanOrEqual(H);
    expect(validarLayout(layout([...zs.map((z) => ({ ...z, audio: false })), c]))).toEqual([]);
  });
});

describe('camadas (frente / trás)', () => {
  it('trazer para frente põe a zona no topo e renumera 0..n-1 sem buracos', () => {
    const zs = tresZonas();
    const r = trazerParaFrente(zs, zs[0].chave);
    expect(r.map((z) => z.ordem_z)).toEqual([2, 0, 1]);
    const t = enviarParaTras(r, r[2].chave);
    expect(t.map((z) => z.ordem_z)).toEqual([2, 1, 0]);
    expect(trazerParaFrente(zs, 'nao-existe')).toBe(zs);
  });
});

describe('tamanho da tela digitado', () => {
  it('aceita só inteiros entre 16 e 32768 px', () => {
    expect(erroDoTamanhoDaTela(1920, 1080)).toBeNull();
    expect(erroDoTamanhoDaTela(16, 32768)).toBeNull();
    expect(erroDoTamanhoDaTela(19, 1080)).toBeNull();
    expect(erroDoTamanhoDaTela(1, 1080)).toMatch(/entre 16 e 32768/);
    expect(erroDoTamanhoDaTela(1920, 40000)).not.toBeNull();
    expect(erroDoTamanhoDaTela(Number.NaN, 1080)).not.toBeNull();
    expect(erroDoTamanhoDaTela(1920.5, 1080)).not.toBeNull();
  });
});

describe('validação e avisos', () => {
  it('posição inválida (NaN) é erro, não passa como válida', () => {
    const zs = tresZonas();
    zs[1] = { ...zs[1], x: Number.NaN };
    expect(validarLayout(layout(zs)).join(' ')).toMatch(/zona 2/i);
  });

  it('todas as zonas ocultas é erro; principal oculta é aviso', () => {
    const ocultas = tresZonas().map((z) => ({ ...z, visivel: false }));
    expect(validarLayout(layout(ocultas))).toContain('Deixe pelo menos uma zona visível (zona oculta não aparece na tela).');
    const zs = tresZonas();
    zs[0] = { ...zs[0], visivel: false };
    expect(validarLayout(layout(zs))).toEqual([]);
    expect(avisosDoLayout(layout(zs))).toContain('A zona principal está oculta: a playlist da tela não vai aparecer.');
  });

  it('nome com mais de 80 letras é erro', () => {
    const zs = tresZonas();
    zs[2] = { ...zs[2], nome: 'x'.repeat(81) };
    expect(validarLayout(layout(zs))).toContain('O nome da zona pode ter no máximo 80 letras.');
  });

  it('sobreposição vira aviso com a contagem dos outros pares; divisão limpa não tem aviso', () => {
    expect(avisosDoLayout(layout(tresZonas()))).toEqual([]);
    const zs = tresZonas();
    zs.push(novaZona({ x: 1000, y: 0, largura: 920, altura: 1080 }, zs, W, H));
    const [aviso] = avisosDoLayout(layout(zs));
    expect(aviso).toMatch(/^Atenção: as zonas 1 e 4 estão uma sobre a outra \(e mais 2 pares\)/);
  });
});

describe('alterações não salvas (salvar e recarregar dá o mesmo resultado)', () => {
  it('o que volta do banco tem a mesma assinatura do que foi salvo', () => {
    const l = layout(tresZonas().map((z, i) => ({ ...z, nome: ` Zona ${i + 1} `, valor_anuncio: i === 1 ? 49.999 : null })));
    const salvo = paraSalvar(l.zonas);
    // o banco devolve as linhas com id e na ordem que quiser
    const linhas = salvo.map((s, i) => ({ ...s, id: `id-${i}`, nome: s.nome, valor_anuncio: s.valor_anuncio })).reverse();
    const recarregado: LayoutDaTela = { ...l, zonas: linhas.map((r) => doBanco(r as unknown as Record<string, unknown>)) };
    const semId = (x: LayoutDaTela) => ({ ...x, zonas: x.zonas.map((z) => ({ ...z, id: undefined })) });
    expect(assinaturaDoEditor(semId(recarregado))).toBe(assinaturaDoEditor({ ...l, zonas: l.zonas.map((z) => ({ ...z, nome: z.nome.trim() })) }));
  });

  it('qualquer mudança que vai para o banco muda a assinatura; trocar só a chave interna não', () => {
    const l = layout(tresZonas());
    const base = assinaturaDoEditor(l);
    expect(assinaturaDoEditor({ ...l, zonas: l.zonas.map((z, i) => (i === 0 ? { ...z, x: z.x + 1 } : z)) })).not.toBe(base);
    expect(assinaturaDoEditor({ ...l, largura: 3840 })).not.toBe(base);
    expect(assinaturaDoEditor({ ...l, zonas: l.zonas.map((z) => ({ ...z, chave: `${z.chave}-x` })) })).toBe(base);
    expect(assinaturaDoEditor({ ...l, zonas: [...l.zonas].reverse() })).toBe(base);
  });
});
