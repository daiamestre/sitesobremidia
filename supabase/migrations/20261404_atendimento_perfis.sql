-- F-415 — Central de Atendimento: cliente novo x cliente antigo, memória da conversa e roteiro por perfil.
-- Aditivo:
--   * wa_contatos ganha colunas com padrão: perfil (gestor, anunciante, parceiro...), passo (onde parou o roteiro),
--     respostas (o que o cliente já respondeu) e cliente (número já cadastrado no sistema). Linhas atuais continuam válidas.
--   * função nova wa_e_cliente(telefone): diz se o número já está em empresas, usuários ou contatos (só service_role).
-- Impacto no Player: nenhum (o Player não lê nada disto).
-- ROLLBACK:
--   drop function if exists public.wa_e_cliente(text);
--   alter table public.wa_contatos drop column if exists perfil, drop column if exists passo,
--     drop column if exists respostas, drop column if exists cliente;

alter table public.wa_contatos
  add column if not exists perfil text,
  add column if not exists passo text,
  add column if not exists respostas jsonb not null default '{}'::jsonb,
  add column if not exists cliente boolean not null default false;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'wa_contatos_perfil_check') then
    alter table public.wa_contatos add constraint wa_contatos_perfil_check
      check (perfil is null or perfil in ('sistema','estabelecimento','gestor','anunciante','parceiro','representante','cliente'));
  end if;
end $$;

create or replace function public.wa_e_cliente(p_telefone text)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v text := regexp_replace(coalesce(p_telefone, ''), '[^0-9]', '', 'g');
  f text;
begin
  if length(v) < 10 then return false; end if;
  f := right(v, 8);
  return exists (
      select 1 from public.empresas e
       where e.deleted_at is null
         and (right(regexp_replace(coalesce(e.whatsapp, ''), '[^0-9]', '', 'g'), 8) = f
           or right(regexp_replace(coalesce(e.telefone, ''), '[^0-9]', '', 'g'), 8) = f))
    or exists (
      select 1 from public.usuarios u
       where length(regexp_replace(coalesce(u.telefone, ''), '[^0-9]', '', 'g')) >= 10
         and right(regexp_replace(coalesce(u.telefone, ''), '[^0-9]', '', 'g'), 8) = f)
    or exists (
      select 1 from public.contatos c
       where length(regexp_replace(coalesce(c.telefone, ''), '[^0-9]', '', 'g')) >= 10
         and right(regexp_replace(coalesce(c.telefone, ''), '[^0-9]', '', 'g'), 8) = f);
end $$;

revoke all on function public.wa_e_cliente(text) from public, anon, authenticated;
grant execute on function public.wa_e_cliente(text) to service_role;
