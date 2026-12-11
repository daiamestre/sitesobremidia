import { describe, it, expect } from 'vitest';

import { decidir, type Config, type Deps, type Entrada } from '../../../supabase/functions/whatsapp-webhook/motor';
import type { Saida } from '../../../supabase/functions/_shared/whatsapp_corpo';

// F-415: cliente novo x cliente da casa, memória de onde parou e roteiro por perfil.
const cfg: Config = {
  ligado: true, numero_humano: '5511999990000', nome_humano: 'nosso atendente', boas_vindas: 'Olá! Escolha:',
  fora_do_menu: 'Não tenho essa resposta.', aprovacao_automatica: false, usar_ia: false, limiar: 0.86,
};
const deps: Deps = { porGatilho: async () => null, parecidas: async () => [], ia: null, variaveis: {} };
const txt = (s: Saida[]) => JSON.stringify(s);
const ent = (x: Partial<Entrada>): Entrada => ({ texto: '', primeiraVez: false, ...x });

describe('roteiro F-415', () => {
  it('cliente novo: boas-vindas humanizadas, apresentação e opções', async () => {
    const d = await decidir(ent({ texto: 'oi', primeiraVez: true, nome: 'Carlos Silva', hora: 9 }), cfg, deps);
    const t = txt(d.saidas);
    expect(t).toMatch(/Bom dia/);
    expect(t).toMatch(/Carlos/);
    expect(t).toMatch(/SOBRE MÍDIA/);
    expect(d.saidas.some((s) => s.tipo === 'lista')).toBe(true);
    expect(t).toMatch(/perfil_gestor/);
    expect(t).toMatch(/perfil_sistema/);
    expect(d.cliente).toBe(false);
  });

  it('cliente da casa é reconhecido no primeiro contato', async () => {
    const d = await decidir(ent({ texto: 'boa tarde', primeiraVez: true, cliente: true, nome: 'Ana' }), cfg, deps);
    expect(txt(d.saidas)).toMatch(/já é cliente/);
    expect(d.perfil).toBe('cliente');
  });

  it('gestor: pergunta telas, quantidade, experiência e cidade, depois fecha com a proposta', async () => {
    let d = await decidir(ent({ idBotao: 'perfil_gestor', texto: 'Sou gestor de mídias' }), cfg, deps);
    expect(d.perfil).toBe('gestor');
    expect(d.passo).toBe('telas');
    expect(txt(d.saidas)).toMatch(/paga por tela/);
    expect(txt(d.saidas)).toMatch(/telas instaladas/);

    d = await decidir(ent({ idBotao: 'r_tem', texto: 'Já tenho telas', perfil: 'gestor', passo: 'telas', respostas: {} }), cfg, deps);
    expect(d.passo).toBe('qtd');
    expect(txt(d.saidas)).toMatch(/Quantas telas você tem/);

    d = await decidir(ent({ texto: '12', perfil: 'gestor', passo: 'qtd', respostas: d.respostas }), cfg, deps);
    expect(d.passo).toBe('experiencia');
    d = await decidir(ent({ idBotao: 'r_inic', texto: 'Estou começando', perfil: 'gestor', passo: 'experiencia', respostas: d.respostas }), cfg, deps);
    d = await decidir(ent({ texto: 'Campinas', perfil: 'gestor', passo: 'cidade', respostas: d.respostas }), cfg, deps);
    expect(d.passo).toBe('fim');
    expect(d.respostas).toMatchObject({ telas: 'Já tenho telas', qtd: '12', experiencia: 'Estou começando', cidade: 'Campinas' });
    const t = txt(d.saidas);
    expect(t).toMatch(/por tela/);
    expect(t).toMatch(/começando/);
    expect(t).not.toMatch(/R\$/); // preço vazio nunca é inventado

    d = await decidir(ent({ idBotao: 'proposta', texto: 'Quero a proposta', perfil: 'gestor', passo: 'fim', respostas: d.respostas }), cfg, deps);
    expect(d.etapa).toBe('quer_humano');
    expect(d.resumo).toMatch(/Gestor de mídias/);
    expect(d.resumo).toMatch(/Campinas/);
  });

  it('número que volta lembra onde parou', async () => {
    const d = await decidir(ent({ texto: 'oi', perfil: 'anunciante', passo: 'regiao', respostas: { negocio: 'Pizzaria' } }), cfg, deps);
    expect(txt(d.saidas)).toMatch(/de onde parou/);
    expect(txt(d.saidas)).toMatch(/"continuar"/);
    const c = await decidir(ent({ idBotao: 'continuar', texto: 'Continuar', perfil: 'anunciante', passo: 'regiao', respostas: { negocio: 'Pizzaria' } }), cfg, deps);
    expect(txt(c.saidas)).toMatch(/cidade ou bairro/);
  });

  it('cada perfil tem as próprias perguntas', async () => {
    for (const p of ['anunciante', 'parceiro', 'estabelecimento', 'representante']) {
      const d = await decidir(ent({ idBotao: `perfil_${p}`, texto: p }), cfg, deps);
      expect(d.perfil).toBe(p);
      expect(d.passo).toBeTruthy();
    }
  });

  it('limites do WhatsApp: botões ≤ 3 e título ≤ 20, lista ≤ 10 e título ≤ 24', async () => {
    const casos = [
      ent({ texto: 'oi', primeiraVez: true }), ent({ idBotao: 'perfil_sistema', texto: 'x' }),
      ent({ idBotao: 'perfil_gestor', texto: 'x' }), ent({ idBotao: 'menu_cliente', texto: 'x' }),
    ];
    for (const e of casos) {
      for (const s of (await decidir(e, cfg, deps)).saidas as any[]) {
        if (s.tipo === 'botoes') { expect(s.botoes.length).toBeLessThanOrEqual(3); s.botoes.forEach((b: any) => expect(b.titulo.length).toBeLessThanOrEqual(20)); }
        if (s.tipo === 'lista') { expect(s.linhas.length).toBeLessThanOrEqual(10); s.linhas.forEach((l: any) => expect(l.titulo.length).toBeLessThanOrEqual(24)); }
      }
    }
  });
});
