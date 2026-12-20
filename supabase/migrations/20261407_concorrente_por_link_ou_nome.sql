-- F-437 — O dono manda SÓ o link (Instagram, Facebook, TikTok, YouTube, site) ou o NOME do concorrente.
-- O pedido entra nesta fila; scripts/ops/descobrir-concorrente.mjs --pendentes descobre o Instagram, cadastra em
-- redes_concorrentes e estuda os vídeos. Só objetos NOVOS: nada do que existe muda.
-- Voltar atrás:
--   drop function if exists public.redes_concorrente_pedir(text, text, text), public.redes_concorrentes_pedidos_listar();
--   drop table if exists public.redes_concorrentes_pedidos;

create table if not exists public.redes_concorrentes_pedidos (
  id uuid primary key default gen_random_uuid(),
  texto text not null check (char_length(texto) between 2 and 300),
  tipo text not null default 'concorrente' check (tipo in ('concorrente', 'referencia')),
  segmento text not null default 'indoor' check (segmento in ('indoor', 'outdoor', 'corporativa', 'outro')),
  situacao text not null default 'pendente' check (situacao in ('pendente', 'achado', 'nao_achado')),
  usuario text,
  resposta text,
  criado_em timestamptz not null default now(),
  atendido_em timestamptz
);
alter table public.redes_concorrentes_pedidos enable row level security;
revoke all on public.redes_concorrentes_pedidos from anon, authenticated;

create or replace function public.redes_concorrente_pedir(p_texto text, p_tipo text default 'concorrente', p_segmento text default 'indoor')
returns uuid language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare v_id uuid; v_texto text := btrim(coalesce(p_texto, ''));
begin
  if not coalesce(public.is_owner(), false) then raise exception 'Só o dono.'; end if;
  if char_length(v_texto) < 2 then raise exception 'Escreva o link ou o nome do concorrente.'; end if;
  if char_length(v_texto) > 300 then raise exception 'Texto grande demais. Mande só o link ou o nome.'; end if;
  select id into v_id from public.redes_concorrentes_pedidos where situacao = 'pendente' and lower(texto) = lower(v_texto) limit 1;
  if v_id is not null then return v_id; end if;
  if (select count(*) from public.redes_concorrentes_pedidos where situacao = 'pendente') >= 30 then
    raise exception 'Já há 30 pedidos esperando. Aguarde o robô atender.';
  end if;
  insert into public.redes_concorrentes_pedidos (texto, tipo, segmento) values (v_texto, p_tipo, p_segmento) returning id into v_id;
  return v_id;
end $$;

create or replace function public.redes_concorrentes_pedidos_listar()
returns jsonb language plpgsql stable security definer set search_path to 'public', 'pg_temp' as $$
begin
  if not coalesce(public.is_owner(), false) then raise exception 'Só o dono.'; end if;
  return coalesce((select jsonb_agg(to_jsonb(p) order by p.criado_em desc)
                   from (select id, texto, situacao, usuario, resposta, criado_em from public.redes_concorrentes_pedidos
                         where situacao = 'pendente' or atendido_em > now() - interval '7 days'
                         order by criado_em desc limit 20) p), '[]'::jsonb);
end $$;

revoke all on function public.redes_concorrente_pedir(text, text, text), public.redes_concorrentes_pedidos_listar() from public, anon;
grant execute on function public.redes_concorrente_pedir(text, text, text), public.redes_concorrentes_pedidos_listar() to authenticated;
