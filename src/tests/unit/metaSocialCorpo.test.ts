// F-407: Messenger e Instagram Direct usam o mesmo motor do WhatsApp.
import { describe, it, expect } from 'vitest';
import { lerEventosSociais, corpoSocial } from '../../../supabase/functions/_shared/meta_social_corpo';
import { MENU } from '../../../supabase/functions/whatsapp-webhook/motor';
import { LINHA_CLIENTE } from '../../../supabase/functions/whatsapp-webhook/roteiro';

const PAGINA = '111222333444';

describe('lerEventosSociais', () => {
  it('lê texto do Messenger e ignora eco da própria Página', () => {
    const ev = lerEventosSociais({ object: 'page', entry: [{ id: PAGINA, messaging: [
      { sender: { id: '998877665544' }, recipient: { id: PAGINA }, timestamp: 1, message: { mid: 'm1', text: 'Quanto custa?' } },
      { sender: { id: PAGINA }, recipient: { id: '998877665544' }, timestamp: 2, message: { mid: 'm2', text: 'eco', is_echo: true } },
    ] }] });
    expect(ev).toEqual([{ canal: 'messenger', chave: '998877665544', msgId: 'm1', tipo: 'text', texto: 'Quanto custa?', idBotao: null, nome: null }]);
  });

  it('Instagram: resposta rápida e botão (postback) viram interactive', () => {
    const ev = lerEventosSociais({ object: 'instagram', entry: [{ id: PAGINA, messaging: [
      { sender: { id: '5566778899' }, timestamp: 3, message: { mid: 'q1', text: 'Planos', quick_reply: { payload: 'planos' } } },
      { sender: { id: '5566778899' }, timestamp: 4, postback: { payload: 'humano', title: 'Falar com atendente' } },
    ] }] });
    expect(ev.map((e) => [e.canal, e.tipo, e.idBotao])).toEqual([['instagram', 'interactive', 'planos'], ['instagram', 'interactive', 'humano']]);
    expect(ev[1].msgId).toBe('pb_5566778899_4');
  });

  it('foto vira "outro"; objeto desconhecido e remetente inválido são ignorados', () => {
    expect(lerEventosSociais({ object: 'page', entry: [{ id: PAGINA, messaging: [
      { sender: { id: '12345678' }, message: { mid: 'f1', attachments: [{ type: 'image' }] } },
      { sender: { id: 'abc' }, message: { mid: 'x', text: 'oi' } },
    ] }] }).map((e) => e.tipo)).toEqual(['outro']);
    expect(lerEventosSociais({ object: 'whatsapp_business_account', entry: [] })).toEqual([]);
  });

  it('clique em anúncio sem mensagem vira entrada de menu (o robô cumprimenta)', () => {
    const ev = lerEventosSociais({ object: 'page', entry: [{ id: PAGINA, messaging: [
      { sender: { id: '445566778899' }, timestamp: 9, referral: { source: 'ADS', type: 'OPEN_THREAD', ad_id: '12000' } },
    ] }] });
    expect(ev).toEqual([{ canal: 'messenger', chave: '445566778899', msgId: 'ref_445566778899_9', tipo: 'interactive',
      texto: '[veio de anúncio 12000]', idBotao: 'menu', nome: null }]);
  });
});

describe('corpoSocial', () => {
  it('botões do Instagram/Messenger cabem em 20 letras sem cortar palavra', () => {
    const s = { tipo: 'botoes', texto: 'O que você procura?', botoes: [
      { id: 'perfil_sistema', titulo: 'Quero conhecer o sistema' }, { id: 'estabelecimento', titulo: 'Tenho um estabelecimento' },
      { id: 'x', titulo: 'Falar com um atendente agora' }] } as never;
    const q = (corpoSocial('1', s, 'instagram') as any).message.quick_replies.map((r: any) => r.title);
    expect(q).toEqual(['Conhecer o sistema', 'Tenho uma loja', 'Falar']);
    for (const t of q) expect([...t].length).toBeLessThanOrEqual(20);
  });

  it('F-425: opções do menu viram botões com sentido no Instagram (nada de "Tenho" ou "Gestor" soltos)', () => {
    const linhas = [...MENU, LINHA_CLIENTE];
    const s = { tipo: 'lista', texto: 'O que você procura?', botao: 'Ver opções', linhas } as never;
    const q: string[] = (corpoSocial('1', s, 'instagram') as any).message.quick_replies.map((r: any) => r.title);
    expect(q).toContain('Tenho um negócio');
    expect(q).toContain('Sou gestor de mídia');
    expect(q).toContain('Já sou cliente');
    for (const t of q) {
      expect([...t].length).toBeLessThanOrEqual(20);
      expect(t.split(' ').length).toBeGreaterThan(1);
    }
  });


  it('lista do menu vira respostas rápidas com título até 20', () => {
    const c = corpoSocial('123456', { tipo: 'lista', texto: 'Escolha', botao: 'Ver', linhas: [{ id: 'planos', titulo: 'Planos e preços da SOBRE MÍDIA' }] } as never, 'messenger') as any;
    expect(c.recipient.id).toBe('123456');
    expect(c.message.quick_replies[0]).toEqual({ content_type: 'text', title: 'Planos e preços', payload: 'planos' });
  });

  it('link: botão no Messenger, endereço no texto no Instagram', () => {
    const s = { tipo: 'link', texto: 'Fale com a equipe', rotulo: 'Abrir WhatsApp', url: 'https://wa.me/5500000000000' } as never;
    expect((corpoSocial('1', s, 'messenger') as any).message.attachment.payload.buttons[0].url).toBe('https://wa.me/5500000000000');
    expect((corpoSocial('1', s, 'instagram') as any).message.text).toContain('https://wa.me/5500000000000');
  });

  it('Instagram corta texto em 1000', () => {
    expect((corpoSocial('1', { tipo: 'texto', texto: 'a'.repeat(3000) }, 'instagram') as any).message.text).toHaveLength(1000);
  });
});
