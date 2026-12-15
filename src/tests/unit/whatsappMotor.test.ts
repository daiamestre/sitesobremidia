import { describe, it, expect, vi } from 'vitest';

import {
  intencao, preencher, roboVoltaAResponder, JANELA_VOLTA_MS, temDadoPessoal, respostaGuardavel, linkHumano, decidir, MENU, assuntoImportante, detalhesDoPedido, lerTriagem,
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
  it('pedido de humano sem detalhes pede para explicar (sem botão nem link)', async () => {
    const a = await decidir({ texto: '', idBotao: 'humano', primeiraVez: false }, cfg(), deps());
    expect(a.saidas).toHaveLength(1);
    expect(a.saidas[0].tipo).toBe('texto');
    expect(a.etapa).toBe('coletando');
    const b = await decidir({ texto: 'quero falar com atendente', primeiraVez: false }, cfg(), deps());
    expect(b.etapa).toBe('coletando');
  });
  it('assunto importante explicado vai para a fila com resumo e prioridade', async () => {
    const d = await decidir({ texto: 'a tela da minha loja está apagada desde ontem e não liga', primeiraVez: false, etapaAtual: 'coletando' }, cfg(), deps());
    expect(d.etapa).toBe('quer_humano');
    expect(d.motivo).toBe('Problema técnico');
    expect(d.prioridade).toBe('alta');
    expect(d.resumo).toContain('apagada');
    expect(d.saidas[0].tipo).toBe('texto');
    expect(d.saidas[0].texto).toContain('direcionando');
  });
  it('pedido com detalhes na mesma frase já é avaliado', async () => {
    const d = await decidir({ texto: 'quero falar com atendente sobre o boleto do mês que veio errado', primeiraVez: false }, cfg(), deps());
    expect(d.etapa).toBe('quer_humano');
    expect(d.motivo).toBe('Financeiro');
  });
  it('em coletando, o que a memória sabe o robô explica e não passa', async () => {
    const d = await decidir({ texto: 'como funciona o anúncio nas telas dos mercados', primeiraVez: false, etapaAtual: 'coletando' }, cfg(), deps({
      parecidas: async () => [{ id: 'm9', pergunta: 'p', resposta: 'O anúncio passa em rodízio.', similaridade: 0.95 }],
    }));
    expect(d.etapa).toBe('conversando');
    expect(d.saidas[0].texto).toContain('rodízio');
  });
  it('em coletando, assunto sem importância não vai para atendente', async () => {
    const d = await decidir({ texto: 'qual time vocês torcem', primeiraVez: false, etapaAtual: 'coletando' }, cfg({ usar_ia: true }), deps({
      ia: async (p) => (p.includes('JSON') ? '{"pode_responder":false,"importante":false,"resumo":"","motivo":"","prioridade":"normal"}' : 'Não sei.'),
    }));
    expect(d.etapa).not.toBe('quer_humano');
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
  it('sem memória nem IA pede detalhes (sem botão)', async () => {
    const d = await decidir({ texto: 'qual a cor preferida de vocês?', primeiraVez: false }, cfg({ usar_ia: false }), deps());
    expect(d.origem).toBe('sistema');
    expect(d.saidas[0].tipo).toBe('texto');
    expect(d.saidas[0].texto).toContain('Não tenho essa resposta.');
    expect(d.etapa).toBe('coletando');
  });
  it('triagem: palavras e JSON', () => {
    expect(assuntoImportante('quero cancelar o contrato')?.motivo).toBe('Cancelamento');
    expect(assuntoImportante('bom dia tudo bem')).toBeNull();
    expect(detalhesDoPedido('quero falar com um atendente')).toBe('');
    expect(lerTriagem('ok {"pode_responder":true,"importante":false,"resumo":"x","motivo":"","prioridade":"normal"} fim')?.pode_responder).toBe(true);
    expect(lerTriagem('sem json')).toBeNull();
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

// F-425: o robô volta a responder depois de 24 h sem atendente (antes ficava mudo para sempre).
describe('roboVoltaAResponder', () => {
  const agora = Date.parse('2026-12-15T12:00:00Z');
  const ha = (h: number) => new Date(agora - h * 3600_000).toISOString();
  it('conversa normal: sempre responde', () => {
    expect(roboVoltaAResponder({ etapa: 'conversando', ultimaEntradaAnterior: ha(1) }, agora)).toBe(true);
    expect(roboVoltaAResponder({ etapa: null }, agora)).toBe(true);
  });
  it('pediu humano há pouco: robô espera o atendente', () => {
    expect(roboVoltaAResponder({ etapa: 'quer_humano', pedidoHumanoEm: ha(2), ultimaEntradaAnterior: ha(2) }, agora)).toBe(false);
    expect(roboVoltaAResponder({ etapa: 'humano', ultimaRespostaHumana: ha(3), ultimaEntradaAnterior: ha(1) }, agora)).toBe(false);
  });
  it('pediu humano há mais de 24 h: robô volta a atender', () => {
    expect(roboVoltaAResponder({ etapa: 'quer_humano', pedidoHumanoEm: ha(30), ultimaEntradaAnterior: ha(30) }, agora)).toBe(true);
    expect(roboVoltaAResponder({ etapa: 'humano', ultimaRespostaHumana: ha(25), pedidoHumanoEm: ha(40) }, agora)).toBe(true);
    expect(roboVoltaAResponder({ etapa: 'humano' }, agora)).toBe(true);
  });
  it('cliente que pediu para parar volta a ser atendido se escrever depois de 24 h', () => {
    expect(roboVoltaAResponder({ etapa: 'parou', ultimaEntradaAnterior: ha(2) }, agora)).toBe(false);
    expect(roboVoltaAResponder({ etapa: 'parou', ultimaEntradaAnterior: ha(26) }, agora)).toBe(true);
    expect(JANELA_VOLTA_MS).toBe(24 * 3600_000);
  });
});
