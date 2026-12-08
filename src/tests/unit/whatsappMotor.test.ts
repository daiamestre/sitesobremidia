import { describe, it, expect, vi } from 'vitest';

import {
  intencao, preencher, temDadoPessoal, respostaGuardavel, linkHumano, decidir, MENU,
  type Config, type Deps,
} from '../../../supabase/functions/whatsapp-webhook/motor';
import { corpoSaida } from '../../../supabase/functions/_shared/whatsapp_corpo';

// F-403: motor do atendimento automático por WhatsApp.
const cfg = (x: Partial<Config> = {}): Config => ({
  ligado: true, numero_humano: '5511999990000', nome_humano: 'nosso atendente', boas_vindas: 'Olá! Escolha:',
  fora_do_menu: 'Não tenho essa resposta.', aprovacao_automatica: false, usar_ia: true, limiar: 0.86, ...x,
});
const deps = (x: Partial<Deps> = {}): Deps => ({
  porGatilho: async () => null, parecidas: async () => [], ia: null, variaveis: {}, ...x,
});

describe('intencao', () => {
  it('botões e textos especiais', () => {
    expect(intencao({ texto: '', idBotao: 'humano', primeiraVez: false })).toBe('humano');
    expect(intencao({ texto: '', idBotao: 'menu', primeiraVez: false })).toBe('menu');
    expect(intencao({ texto: 'x', idBotao: 'menu_precos', primeiraVez: false })).toBe('gatilho');
    expect(intencao({ texto: 'Bom dia!', primeiraVez: false })).toBe('menu');
    expect(intencao({ texto: 'PARAR', primeiraVez: true })).toBe('parar');
    expect(intencao({ texto: 'quero falar com atendente', primeiraVez: true })).toBe('humano');
    expect(intencao({ texto: 'tem tela em Campinas', primeiraVez: true })).toBe('menu');
    expect(intencao({ texto: 'quanto custa anunciar em três telas por um mês', primeiraVez: false })).toBe('livre');
  });
});

describe('travas', () => {
  it('preço nunca é inventado', () => {
    expect(preencher('A partir de {{preco_tela}}/mês', { preco_tela: 'R$ 99' })).toBe('A partir de R$ 99/mês');
    expect(preencher('A partir de {{preco_tela}}', { preco_tela: '' })).toBe('A partir de (o atendente confirma o valor)');
    expect(preencher('{{nao_existe}}', {})).toBe('(o atendente confirma o valor)');
  });
  it('dado pessoal e preço em número não viram memória', () => {
    expect(temDadoPessoal('meu email é a@b.com')).toBe(true);
    expect(temDadoPessoal('cpf 123.456.789-00')).toBe(true);
    expect(temDadoPessoal('me liga 11 98888-7777')).toBe(true);
    expect(temDadoPessoal('vocês atendem padaria?')).toBe(false);
    expect(respostaGuardavel('Custa R$ 150 por mês.')).toBe(false);
    expect(respostaGuardavel('Custa {{preco_tela}} por mês.')).toBe(true);
    expect(respostaGuardavel('ok')).toBe(false);
  });
  it('link do humano só com número completo', () => {
    expect(linkHumano(cfg())).toMatch(/^https:\/\/wa\.me\/5511999990000\?text=/);
    expect(linkHumano(cfg({ numero_humano: '1199999' }))).toBeNull();
    expect(linkHumano(cfg({ numero_humano: null }))).toBeNull();
  });
});

describe('decidir', () => {
  it('saudação abre a lista do menu', async () => {
    const d = await decidir({ texto: 'oi', primeiraVez: true }, cfg(), deps());
    expect(d.saidas[0].tipo).toBe('lista');
    expect(d.origem).toBe('roteiro');
    expect(MENU.length).toBeLessThanOrEqual(10);
    MENU.forEach((m) => expect(m.titulo.length).toBeLessThanOrEqual(24));
  });
  it('humano vira botão de link (ou texto sem número)', async () => {
    const a = await decidir({ texto: '', idBotao: 'humano', primeiraVez: false }, cfg(), deps());
    expect(a.saidas[0].tipo).toBe('link');
    expect(a.etapa).toBe('quer_humano');
    const b = await decidir({ texto: '', idBotao: 'humano', primeiraVez: false }, cfg({ numero_humano: null }), deps());
    expect(b.saidas[0].tipo).toBe('texto');
  });
  it('parar marca a etapa', async () => {
    const d = await decidir({ texto: 'sair', primeiraVez: false }, cfg(), deps());
    expect(d.etapa).toBe('parou');
  });
  it('gatilho do roteiro preenche a variável', async () => {
    const d = await decidir({ texto: 'Preços', idBotao: 'menu_precos', primeiraVez: false }, cfg(), deps({
      porGatilho: async () => ({ id: 'm1', pergunta: 'preços', resposta: 'Plano: {{preco_tela}}' }), variaveis: { preco_tela: 'R$ 99' },
    }));
    expect(d.origem).toBe('roteiro');
    expect(d.memoriaId).toBe('m1');
    expect(d.interesse).toBe('preços');
    expect(d.saidas[0]).toMatchObject({ tipo: 'botoes', texto: 'Plano: R$ 99' });
  });
  it('memória parecida responde sem IA', async () => {
    const ia = vi.fn();
    const d = await decidir({ texto: 'vocês têm telas em mercados da cidade?', primeiraVez: false }, cfg(), deps({
      parecidas: async () => [{ id: 'm2', pergunta: 'p', resposta: 'Sim, temos.', similaridade: 0.9 }], ia,
    }));
    expect(d.origem).toBe('memoria');
    expect(ia).not.toHaveBeenCalled();
  });
  it('pergunta nova usa IA e aprende só o que é guardável', async () => {
    const boa = await decidir({ texto: 'como funciona o anúncio nas telas?', primeiraVez: false }, cfg(), deps({
      ia: async () => 'O anúncio passa em rodízio nas TVs dos comércios.',
    }));
    expect(boa.origem).toBe('ia');
    expect(boa.aprender?.pergunta).toBe('como funciona o anúncio nas telas?');
    const ruim = await decidir({ texto: 'quanto custa o anúncio nas telas?', primeiraVez: false }, cfg(), deps({
      ia: async () => 'Custa R$ 200 por mês.',
    }));
    expect(ruim.aprender).toBeUndefined();
  });
  it('sem memória nem IA oferece humano', async () => {
    const d = await decidir({ texto: 'qual a cor preferida de vocês?', primeiraVez: false }, cfg({ usar_ia: false }), deps());
    expect(d.origem).toBe('sistema');
    expect(d.saidas[0]).toMatchObject({ tipo: 'botoes', texto: 'Não tenho essa resposta.' });
  });
});

describe('corpoSaida (Cloud API)', () => {
  it('respeita os limites da Meta', () => {
    const b = corpoSaida('5511', { tipo: 'botoes', texto: 't', botoes: [1, 2, 3, 4].map((i) => ({ id: `b${i}`, titulo: 'Um título bem comprido demais' })) }) as any;
    expect(b.interactive.action.buttons).toHaveLength(3);
    expect(b.interactive.action.buttons[0].reply.title.length).toBeLessThanOrEqual(20);
    const l = corpoSaida('5511', { tipo: 'lista', texto: 't', botao: 'Ver opções', linhas: MENU }) as any;
    expect(l.interactive.type).toBe('list');
    expect(l.interactive.action.sections[0].rows).toHaveLength(MENU.length);
    const c = corpoSaida('5511', { tipo: 'link', texto: 't', rotulo: 'Falar com atendente', url: 'https://wa.me/1' }) as any;
    expect(c.interactive.type).toBe('cta_url');
    expect(c.interactive.action.parameters.url).toBe('https://wa.me/1');
  });
});
