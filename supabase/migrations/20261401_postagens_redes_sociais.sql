-- F-408 — Aprovar postagens: o Claude cria a postagem, o dono aprova no painel e ela sai no Facebook e no Instagram.
-- Aditivo: tabela nova redes_postagens (RLS ligado, sem política: só as RPCs do dono e a função publicar-redes-sociais
-- com service_role mexem), bucket público novo redes_sociais (imagem precisa de link público para o Instagram) e 3 RPCs
-- só do dono. Nada existente é alterado.
-- Impacto no Player: nenhum (o Player não lê nada disto).
-- ROLLBACK:
--   drop function if exists public.redes_postagens_listar(text);
--   drop function if exists public.redes_postagem_recusar(uuid, text);
--   drop function if exists public.redes_postagem_editar(uuid, text, text[]);
--   drop table if exists public.redes_postagens;
--   delete from storage.buckets where id = 'redes_sociais';  -- só se estiver vazio

create table if not exists public.redes_postagens (
  id uuid primary key default gen_random_uuid(),
  plataformas text[] not null default array['facebook','instagram'],
  legenda text not null,
  imagem_url text,
  status text not null default 'aguardando',
  fb_post_id text,
  ig_media_id text,
  erro text,
  motivo_recusa text,
  criado_por text not null default 'claude',
  criado_em timestamptz not null default now(),
  aprovado_em timestamptz,
  publicado_em timestamptz,
  recusado_em timestamptz,
  constraint redes_postagens_status_ck check (status in ('aguardando','publicando','publicado','erro','recusado')),
  constraint redes_postagens_plataformas_ck check (
    cardinality(plataformas) > 0 and plataformas <@ array['facebook','instagram']),
  constraint redes_postagens_insta_imagem_ck check (not ('instagram' = any(plataformas)) or imagem_url is not null)
);

create index if not exists redes_postagens_status_idx on public.redes_postagens (status, criado_em desc);

alter table public.redes_postagens enable row level security;
revoke all on public.redes_postagens from anon, authenticated;

insert into storage.buckets (id, name, public)
values ('redes_sociais', 'redes_sociais', true)
on conflict (id) do nothing;

create or replace function public.redes_postagens_listar(p_status text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
begin
  if not coalesce(public.is_owner(), false) then raise exception 'Só o dono.'; end if;
  return coalesce((
    select jsonb_agg(to_jsonb(p) order by p.criado_em desc)
    from (
      select * from public.redes_postagens
      where p_status is null or status = p_status
      order by criado_em desc
      limit 200
    ) p
  ), '[]'::jsonb);
end;
$$;

create or replace function public.redes_postagem_recusar(p_id uuid, p_motivo text default null)
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
begin
  if not coalesce(public.is_owner(), false) then raise exception 'Só o dono.'; end if;
  update public.redes_postagens
     set status = 'recusado', recusado_em = now(), motivo_recusa = nullif(trim(coalesce(p_motivo, '')), '')
   where id = p_id and status in ('aguardando', 'erro');
  if not found then raise exception 'Postagem não está aguardando.'; end if;
end;
$$;

create or replace function public.redes_postagem_editar(p_id uuid, p_legenda text, p_plataformas text[] default null)
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
begin
  if not coalesce(public.is_owner(), false) then raise exception 'Só o dono.'; end if;
  if coalesce(trim(p_legenda), '') = '' then raise exception 'Legenda vazia.'; end if;
  update public.redes_postagens
     set legenda = p_legenda, plataformas = coalesce(p_plataformas, plataformas)
   where id = p_id and status in ('aguardando', 'erro');
  if not found then raise exception 'Postagem não está aguardando.'; end if;
end;
$$;

revoke all on function public.redes_postagens_listar(text) from public, anon;
revoke all on function public.redes_postagem_recusar(uuid, text) from public, anon;
revoke all on function public.redes_postagem_editar(uuid, text, text[]) from public, anon;
grant execute on function public.redes_postagens_listar(text) to authenticated;
grant execute on function public.redes_postagem_recusar(uuid, text) to authenticated;
grant execute on function public.redes_postagem_editar(uuid, text, text[]) to authenticated;
