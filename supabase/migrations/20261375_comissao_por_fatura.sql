-- F-384: o índice antigo idx_comissoes_idempotencia (1 comissão por contrato) fazia o pagamento da 2ª fatura do mesmo
-- contrato FALHAR inteiro (23505 no trg_fn_comissao_na_quitacao) — o webhook/conciliação não conseguia dar baixa.
-- Regra certa: 1 comissão por fatura (uq_comissoes_conta_receber). O índice por contrato fica só para linhas antigas sem fatura.
DROP INDEX IF EXISTS public.idx_comissoes_idempotencia;
CREATE UNIQUE INDEX IF NOT EXISTS idx_comissoes_idempotencia
  ON public.comissoes (empresa_operadora_id, contrato_id) WHERE conta_receber_id IS NULL;
