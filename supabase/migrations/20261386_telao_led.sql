-- Telão de LED: marca a tela que toca pelo /led num computador ligado ao processador do telão.
-- Coluna nova, com padrão false: nenhuma tela atual muda; nenhum RPC do player lê screens.* (conferido).
ALTER TABLE public.screens ADD COLUMN IF NOT EXISTS telao_led boolean NOT NULL DEFAULT false;
COMMENT ON COLUMN public.screens.telao_led IS 'Tela é um telão de LED tocado pelo /led (PC + processador). Só informativo para o painel.';
