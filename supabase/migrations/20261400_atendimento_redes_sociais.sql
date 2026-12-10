-- F-407 — Atendimento automático também no Messenger (Página do Facebook) e no Instagram Direct.
-- Motivo: o dono quer o mesmo agente do WhatsApp (mesmo motor, mesmas respostas aprovadas) nas redes sociais.
-- Aditivo: wa_contatos ganha "canal" (padrão 'whatsapp') e "externo_id" (id da pessoa no Messenger/Instagram).
--   telefone deixa de ser obrigatório só para contatos de Messenger/Instagram; as linhas atuais (WhatsApp)
--   continuam válidas pela nova regra. Nenhuma função do painel muda (to_jsonb já leva as colunas novas).
-- Impacto no Player: nenhum (tabelas só do atendimento).
-- ROLLBACK (só se não houver contatos de Messenger/Instagram; senão apagar antes):
--   DELETE FROM public.wa_contatos WHERE canal <> 'whatsapp';
--   ALTER TABLE public.wa_contatos DROP CONSTRAINT IF EXISTS wa_contatos_canal_externo_key;
--   ALTER TABLE public.wa_contatos DROP CONSTRAINT IF EXISTS wa_contatos_canal_identidade_chk;
--   ALTER TABLE public.wa_contatos DROP COLUMN IF EXISTS externo_id;
--   ALTER TABLE public.wa_contatos DROP COLUMN IF EXISTS canal;
--   ALTER TABLE public.wa_contatos ALTER COLUMN telefone SET NOT NULL;

ALTER TABLE public.wa_contatos
  ADD COLUMN IF NOT EXISTS canal text NOT NULL DEFAULT 'whatsapp',
  ADD COLUMN IF NOT EXISTS externo_id text;

ALTER TABLE public.wa_contatos ALTER COLUMN telefone DROP NOT NULL;

DO $$
BEGIN
  -- Recria a regra: externo_id vazio (NULL) não pode escapar da checagem.
  ALTER TABLE public.wa_contatos DROP CONSTRAINT IF EXISTS wa_contatos_canal_identidade_chk;
  ALTER TABLE public.wa_contatos ADD CONSTRAINT wa_contatos_canal_identidade_chk CHECK (
    canal IN ('whatsapp','messenger','instagram') AND (
      (canal = 'whatsapp' AND telefone IS NOT NULL)
      OR (canal <> 'whatsapp' AND externo_id IS NOT NULL AND externo_id ~ '^[0-9]{5,30}$')));
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'wa_contatos_canal_externo_key') THEN
    ALTER TABLE public.wa_contatos ADD CONSTRAINT wa_contatos_canal_externo_key UNIQUE (canal, externo_id);
  END IF;
END $$;
