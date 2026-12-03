/** Erro das Edge Functions de IA (studio-ai, agente-ia, studio-locucao) vira frase clara em português. */
import { describe, it, expect } from 'vitest';
import { lerErroDaFuncao, mensagemDoErroDaFuncao, MUITOS_PEDIDOS, SEM_CONEXAO, SERVICO_FORA, SESSAO_EXPIRADA } from '@/lib/erroDaFuncao';

const http = (status: number, corpo: string) => ({ name: 'FunctionsHttpError', message: 'Edge Function returned a non-2xx status code', context: new Response(corpo, { status }) });

describe('erro das funções de IA', () => {
  it('usa a mensagem que o servidor mandou e mantém o corpo (ex.: sem_creditos)', async () => {
    const r = await lerErroDaFuncao(http(402, JSON.stringify({ error: 'Você não tem créditos.', sem_creditos: true })), null, 'padrão');
    expect(r).toMatchObject({ mensagem: 'Você não tem créditos.', status: 402 });
    expect(r.corpo?.sem_creditos).toBe(true);
  });

  it('sem internet vira aviso de conexão, nunca o texto em inglês', async () => {
    expect(await mensagemDoErroDaFuncao({ name: 'FunctionsFetchError', message: 'Failed to send a request to the Edge Function' }, null, 'padrão')).toBe(SEM_CONEXAO);
    expect(await mensagemDoErroDaFuncao(new TypeError('Failed to fetch'), null, 'padrão')).toBe(SEM_CONEXAO);
  });

  it('status sem corpo legível: 401, 429 e 5xx têm frase própria; o resto usa o padrão', async () => {
    expect(await mensagemDoErroDaFuncao(http(401, ''), null, 'padrão')).toBe(SESSAO_EXPIRADA);
    expect(await mensagemDoErroDaFuncao(http(429, 'Too Many Requests'), null, 'padrão')).toBe(MUITOS_PEDIDOS);
    expect(await mensagemDoErroDaFuncao(http(502, '<html>Bad gateway</html>'), null, 'padrão')).toBe(SERVICO_FORA);
    expect(await mensagemDoErroDaFuncao({ name: 'FunctionsRelayError', message: 'Relay Error invoking the Edge Function' }, null, 'padrão')).toBe(SERVICO_FORA);
    expect(await mensagemDoErroDaFuncao(http(400, '{}'), null, 'Não foi possível gerar.')).toBe('Não foi possível gerar.');
  });

  it('sem erro do SDK, lê o { error } que veio em data; corpo já lido não quebra', async () => {
    expect(await mensagemDoErroDaFuncao(null, { error: 'Limite diário de locução atingido.' }, 'padrão')).toBe('Limite diário de locução atingido.');
    expect(await mensagemDoErroDaFuncao(null, null, 'Não foi possível gerar a locução.')).toBe('Não foi possível gerar a locução.');
    const usado = http(503, JSON.stringify({ error: 'x' }));
    await usado.context.text();
    expect(await mensagemDoErroDaFuncao(usado, null, 'padrão')).toBe(SERVICO_FORA);
  });

  it('mensagem do servidor muito longa é cortada em 400 letras', async () => {
    expect((await mensagemDoErroDaFuncao(http(500, JSON.stringify({ error: 'a'.repeat(900) })), null, 'p')).length).toBe(400);
  });
});
