-- Onda 2 / item 8: comissão do representante gerada sozinha quando a conta é paga (tabela canônica: comissoes).
--
-- Antes: nenhuma função gravava em comissoes (as 2 linhas de hoje foram lançadas à mão); comissoes_representantes
-- não é usada (0 linhas, aponta para a tabela cobrancas).
-- Agora: conta de contas_receber com contrato que passa a PAGA/PAGO/CONCILIADA (UPDATE ou INSERT já paga), e o
-- contrato tem representante_id → 1 comissão por conta (comissoes.conta_receber_id, único):
--   vendedor_id     = representantes.usuario_id (FK de comissoes.vendedor_id é usuarios)
--   valor_base      = valor_pago (se > 0) senão valor da conta
--   porcentagem     = contratos.percentual_comissao → representantes.comissao_porcentagem → 5 (padrão da tabela)
--   valor_comissao  = round(valor_base * porcentagem / 100, 2)
--   status          = LIBERADA, data_liberacao = hoje (Brasília)
-- Estorno (conta sai de paga): a comissão daquela conta vira CANCELADA se ainda não estiver PAGA.
-- tg_fluxo_comissao (já existente) leva a comissão ao fluxo de caixa como sempre.
-- Comissões antigas (sem conta_receber_id) não são tocadas.
--
-- ROLLBACK:
--   DROP TRIGGER IF EXISTS trg_comissao_na_quitacao ON public.contas_receber;
--   DROP FUNCTION IF EXISTS public.trg_fn_comissao_na_quitacao();
--   DROP INDEX IF EXISTS public.uq_comissoes_conta_receber;
--   ALTER TABLE public.comissoes DROP COLUMN IF EXISTS conta_receber_id;   -- (apaga o vínculo das comissões geradas)

ALTER TABLE public.comissoes
  ADD COLUMN IF NOT EXISTS conta_receber_id uuid REFERENCES public.contas_receber(id) ON DELETE SET NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_comissoes_conta_receber ON public.comissoes (conta_receber_id) WHERE conta_receber_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.trg_fn_comissao_na_quitacao()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $fn$
DECLARE
  v_pago_novo  boolean := NEW.status IN ('PAGA', 'PAGO', 'CONCILIADA');
  v_pago_velho boolean := TG_OP = 'UPDATE' AND OLD.status IN ('PAGA', 'PAGO', 'CONCILIADA');
  ct    record;
  v_base numeric;
  v_pct  numeric;
BEGIN
  IF v_pago_velho AND NOT v_pago_novo THEN
    UPDATE public.comissoes SET status = 'CANCELADA'
     WHERE conta_receber_id = NEW.id AND status IN ('PENDENTE', 'LIBERADA');
    RETURN NULL;
  END IF;
  IF NOT v_pago_novo OR v_pago_velho OR NEW.contrato_id IS NULL THEN RETURN NULL; END IF;

  SELECT c.id, c.empresa_operadora_id, c.percentual_comissao, r.usuario_id, r.comissao_porcentagem
    INTO ct
    FROM public.contratos c JOIN public.representantes r ON r.id = c.representante_id
   WHERE c.id = NEW.contrato_id;
  IF NOT FOUND THEN RETURN NULL; END IF;  -- contrato sem representante: sem comissão

  v_base := coalesce(nullif(NEW.valor_pago, 0), NEW.valor, 0);
  v_pct  := coalesce(ct.percentual_comissao, ct.comissao_porcentagem, 5);
  IF v_base <= 0 OR v_pct <= 0 THEN RETURN NULL; END IF;

  -- Pagamento de volta depois de estorno: reabre a comissão cancelada daquela conta.
  UPDATE public.comissoes
     SET status = 'LIBERADA', valor_base = v_base, porcentagem = v_pct,
         valor_comissao = round(v_base * v_pct / 100, 2),
         data_liberacao = (now() AT TIME ZONE 'America/Sao_Paulo')::date
   WHERE conta_receber_id = NEW.id AND status = 'CANCELADA';
  IF FOUND THEN RETURN NULL; END IF;

  INSERT INTO public.comissoes (empresa_operadora_id, contrato_id, vendedor_id, valor_base, porcentagem, valor_comissao,
                                status, data_liberacao, conta_receber_id)
  VALUES (coalesce(NEW.empresa_operadora_id, ct.empresa_operadora_id), ct.id, ct.usuario_id, v_base, v_pct,
          round(v_base * v_pct / 100, 2), 'LIBERADA', (now() AT TIME ZONE 'America/Sao_Paulo')::date, NEW.id)
  ON CONFLICT (conta_receber_id) WHERE conta_receber_id IS NOT NULL DO NOTHING;
  RETURN NULL;
END;
$fn$;
REVOKE ALL ON FUNCTION public.trg_fn_comissao_na_quitacao() FROM public, anon, authenticated;

DROP TRIGGER IF EXISTS trg_comissao_na_quitacao ON public.contas_receber;
CREATE TRIGGER trg_comissao_na_quitacao
  AFTER INSERT OR UPDATE OF status ON public.contas_receber
  FOR EACH ROW EXECUTE FUNCTION public.trg_fn_comissao_na_quitacao();
