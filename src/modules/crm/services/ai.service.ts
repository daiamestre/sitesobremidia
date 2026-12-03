import { supabase } from '@/integrations/supabase/client';
import { mensagemDoErroDaFuncao } from '@/lib/erroDaFuncao';

export type AIProvider = 'GEMINI' | 'OPENAI' | 'ANTHROPIC' | 'AZURE_OPENAI' | 'AWS_BEDROCK' | 'OLLAMA';

export interface AIResponse {
  answer: string;
  confidenceScore: number;
  sources: string[];
  executionTimeMs: number;
}

export class AIService {
  constructor(private provider: AIProvider = 'GEMINI') {}

  /**
   * Copilot Executivo: pergunta ao assistente real (agente-ia), que consulta os dados da empresa
   */
  async askExecutiveCopilot(prompt: string, empresaOperadoraId?: string): Promise<AIResponse> {
    const startTime = Date.now();

    // Resposta REAL: o assistente "Trabalhar com IA" (agente-ia) lê os dados da empresa com o login da pessoa,
    // tem limite por hora e registra o uso. Antes aqui voltavam números fixos inventados (MRR, ROI, uptime).
    const { data, error } = await supabase.functions.invoke("agente-ia", {
      body: { acao: "perguntar", pergunta: prompt.trim().slice(0, 2000) },
    });
    if (error) throw new Error(await mensagemDoErroDaFuncao(error, data, "A IA não respondeu agora. Tente de novo."));
    const answer = String((data as { resposta?: unknown } | null)?.resposta ?? "").trim();
    if (!answer) throw new Error("A IA não respondeu agora. Tente de novo.");
    const provedor = String((data as { provedor?: unknown } | null)?.provedor ?? "agente-ia");

    const executionTimeMs = Date.now() - startTime;

    // Auditoria imutável de IA (tabela restaurada pela migration 20261103).
    // Grava apenas com tenant definido; nunca bloqueia a resposta.
    if (empresaOperadoraId) {
      void (async () => {
        try {
          let usuarioId: string | null = null;
          try {
            const { data: authData } = await supabase.auth.getUser();
            usuarioId = authData?.user?.id ?? null;
          } catch {
            // sessão indisponível — auditoria segue sem usuário
          }
          await supabase.from('ai_auditoria').insert({
            empresa_operadora_id: empresaOperadoraId,
            usuario_id: usuarioId,
            prompt,
            resposta: answer,
            tempo_ms: executionTimeMs,
            detalhes: { provider: provedor, sources: ['agente-ia'] },
          });
        } catch (e) {
          console.warn('[AIService] auditoria ignorada:', e);
        }
      })();
    }

    return {
      answer,
      confidenceScore: 0,
      sources: ['agente-ia', provedor],
      executionTimeMs,
    };
  }
}

export const aiService = new AIService();
