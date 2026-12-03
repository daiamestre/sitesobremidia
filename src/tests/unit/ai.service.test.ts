import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AIService, AIProvider } from '@/modules/crm/services/ai.service';

// O Copilot Executivo pergunta ao assistente REAL (agente-ia, só IA grátis). Antes devolvia números fixos inventados
// (MRR, ROI, uptime, 98.5); estes testes garantem que nada inventado volta e que a auditoria só grava com o tenant.
const { invoke, from, insert } = vi.hoisted(() => {
  const insert = vi.fn().mockResolvedValue({ data: null, error: null });
  return { invoke: vi.fn(), insert, from: vi.fn(() => ({ insert })) };
});

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    functions: { invoke },
    from,
    auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'user-01' } } }) },
  },
}));

const esperarAuditoria = () => new Promise((r) => setTimeout(r, 0));

describe('AIService', () => {
  let service: AIService;

  beforeEach(() => {
    vi.clearAllMocks();
    invoke.mockResolvedValue({ data: { resposta: 'Você tem 3 contratos ativos.', provedor: 'groq' }, error: null });
    service = new AIService('GEMINI');
  });

  it('aceita qualquer provider na construção', () => {
    const providers: AIProvider[] = ['GEMINI', 'OPENAI', 'ANTHROPIC', 'AZURE_OPENAI', 'AWS_BEDROCK', 'OLLAMA'];
    providers.forEach((p) => expect(new AIService(p)).toBeInstanceOf(AIService));
  });

  it('pergunta ao agente-ia e devolve a resposta real', async () => {
    const r = await service.askExecutiveCopilot('  Quantos contratos ativos?  ');
    expect(invoke).toHaveBeenCalledWith('agente-ia', { body: { acao: 'perguntar', pergunta: 'Quantos contratos ativos?' } });
    expect(r.answer).toBe('Você tem 3 contratos ativos.');
    expect(r.sources).toEqual(['agente-ia', 'groq']);
    expect(r.executionTimeMs).toBeGreaterThanOrEqual(0);
  });

  it('não inventa números (sem MRR/ROI/uptime fixos nem confiança 98.5)', async () => {
    const r = await service.askExecutiveCopilot('Qual é o MRR projetado?');
    expect(r.confidenceScore).toBe(0);
    expect(r.answer).not.toMatch(/Uptime|98\.5/);
  });

  it('limita a pergunta a 2000 caracteres', async () => {
    await service.askExecutiveCopilot('x'.repeat(5000));
    expect(invoke.mock.calls[0][1].body.pergunta).toHaveLength(2000);
  });

  it('avisa quando a IA não responde (erro ou resposta vazia)', async () => {
    invoke.mockResolvedValueOnce({ data: { resposta: '   ' }, error: null });
    await expect(service.askExecutiveCopilot('Oi')).rejects.toThrow('A IA não respondeu agora');
    invoke.mockResolvedValueOnce({ data: null, error: new Error('falhou') });
    await expect(service.askExecutiveCopilot('Oi')).rejects.toThrow();
  });

  it('grava auditoria quando empresaOperadoraId é fornecido', async () => {
    await service.askExecutiveCopilot('Consulta auditada', 'empresa-uuid-01');
    await esperarAuditoria();
    expect(from).toHaveBeenCalledWith('ai_auditoria');
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({
      empresa_operadora_id: 'empresa-uuid-01', usuario_id: 'user-01', prompt: 'Consulta auditada', resposta: 'Você tem 3 contratos ativos.',
    }));
  });

  it('NÃO grava auditoria sem empresaOperadoraId', async () => {
    await service.askExecutiveCopilot('Consulta sem tenant');
    await esperarAuditoria();
    expect(from).not.toHaveBeenCalled();
  });
});
