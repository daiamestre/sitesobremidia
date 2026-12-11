-- F-410 — Concorrentes, referências do dono e fábrica diária de postagens (feed e stories, imagem e vídeo).
-- Aditivo:
--   * tabela nova redes_concorrentes (contas do Instagram de concorrentes e referências que o robô analisa);
--   * tabela nova redes_concorrentes_posts (postagens coletadas pela API oficial business_discovery + análise quadro a quadro);
--   * tabela nova redes_referencias (texto/imagem que o dono manda explicando como quer);
--   * redes_postagens ganha video_url, formato (feed|story), origem e receita (colunas novas com padrão; linhas atuais
--     continuam válidas: formato='feed'); a trava do Instagram passa a aceitar vídeo no lugar da imagem;
--   * RPCs só do dono e política de upload do dono só na pasta referencias/ do bucket redes_sociais.
-- Impacto no Player: nenhum (o Player não lê nada disto).
-- ROLLBACK:
--   drop function if exists public.redes_concorrentes_listar();
--   drop function if exists public.redes_concorrente_salvar(text, text, text);
--   drop function if exists public.redes_concorrente_remover(uuid);
--   drop function if exists public.redes_referencias_listar();
--   drop function if exists public.redes_referencia_salvar(text, text);
--   drop function if exists public.redes_referencia_remover(uuid);
--   drop policy if exists redes_referencias_upload_dono on storage.objects;
--   drop table if exists public.redes_concorrentes_posts; drop table if exists public.redes_concorrentes;
--   drop table if exists public.redes_referencias;
--   alter table public.redes_postagens drop constraint if exists redes_postagens_insta_midia_ck;
--   alter table public.redes_postagens drop constraint if exists redes_postagens_formato_ck;
--   alter table public.redes_postagens drop column if exists video_url, drop column if exists formato,
--     drop column if exists origem, drop column if exists receita;
--   alter table public.redes_postagens add constraint redes_postagens_insta_imagem_ck
--     check (not ('instagram' = any(plataformas)) or imagem_url is not null);

create table if not exists public.redes_concorrentes (
  id uuid primary key default gen_random_uuid(),
  usuario text not null unique,
  nome text,
  tipo text not null default 'concorrente',
  segmento text not null default 'indoor',
  ativo boolean not null default true,
  seguidores integer,
  total_posts integer,
  coletado_em timestamptz,
  erro text,
  criado_em timestamptz not null default now(),
  constraint redes_concorrentes_tipo_ck check (tipo in ('concorrente','referencia')),
  constraint redes_concorrentes_segmento_ck check (segmento in ('indoor','outdoor','corporativa','outro')),
  constraint redes_concorrentes_usuario_ck check (usuario ~ '^[a-z0-9._]{1,30}$')
);

create table if not exists public.redes_concorrentes_posts (
  id text primary key,
  concorrente_id uuid not null references public.redes_concorrentes(id) on delete cascade,
  tipo text,
  midia text,
  curtidas integer not null default 0,
  comentarios integer not null default 0,
  engajamento numeric not null default 0,
  legenda text,
  link text,
  midia_url text,
  publicado_em timestamptz,
  analise jsonb,
  analisado_em timestamptz,
  coletado_em timestamptz not null default now()
);
create index if not exists redes_concorrentes_posts_rank_idx
  on public.redes_concorrentes_posts (concorrente_id, engajamento desc);

create table if not exists public.redes_referencias (
  id uuid primary key default gen_random_uuid(),
  texto text,
  imagem_url text,
  ativo boolean not null default true,
  usado_em timestamptz,
  criado_em timestamptz not null default now(),
  constraint redes_referencias_algo_ck check (coalesce(texto,'') <> '' or imagem_url is not null)
);

alter table public.redes_concorrentes enable row level security;
alter table public.redes_concorrentes_posts enable row level security;
alter table public.redes_referencias enable row level security;
revoke all on public.redes_concorrentes, public.redes_concorrentes_posts, public.redes_referencias from anon, authenticated;

alter table public.redes_postagens add column if not exists video_url text;
alter table public.redes_postagens add column if not exists formato text not null default 'feed';
alter table public.redes_postagens add column if not exists origem text;
alter table public.redes_postagens add column if not exists receita jsonb;
alter table public.redes_postagens drop constraint if exists redes_postagens_formato_ck;
alter table public.redes_postagens add constraint redes_postagens_formato_ck check (formato in ('feed','story'));
alter table public.redes_postagens drop constraint if exists redes_postagens_insta_imagem_ck;
alter table public.redes_postagens drop constraint if exists redes_postagens_insta_midia_ck;
alter table public.redes_postagens add constraint redes_postagens_insta_midia_ck
  check (not ('instagram' = any(plataformas)) or imagem_url is not null or video_url is not null);

insert into public.redes_concorrentes (usuario, nome, tipo, segmento) values
  ('eletromidia', 'Eletromidia', 'concorrente', 'outdoor'),
  ('jcdecauxbrasil', 'JCDecaux Brasil', 'concorrente', 'outdoor'),
  ('4yousee', '4YouSee', 'concorrente', 'indoor'),
  ('mupibrasil', 'Mupi Brasil', 'concorrente', 'outdoor')
on conflict (usuario) do nothing;

-- Upload de imagem de referência pelo painel: só o dono, só em referencias/.
drop policy if exists redes_referencias_upload_dono on storage.objects;
create policy redes_referencias_upload_dono on storage.objects for insert to authenticated
  with check (bucket_id = 'redes_sociais' and name like 'referencias/%' and coalesce(public.is_owner(), false));

create or replace function public.redes_concorrentes_listar()
returns jsonb language plpgsql stable security definer set search_path to 'public', 'pg_temp' as $$
begin
  if not coalesce(public.is_owner(), false) then raise exception 'Só o dono.'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', c.id, 'usuario', c.usuario, 'nome', c.nome, 'tipo', c.tipo, 'segmento', c.segmento, 'ativo', c.ativo,
      'seguidores', c.seguidores, 'total_posts', c.total_posts, 'coletado_em', c.coletado_em, 'erro', c.erro,
      'melhores', coalesce((
        select jsonb_agg(jsonb_build_object('id', p.id, 'tipo', p.tipo, 'midia', p.midia, 'curtidas', p.curtidas,
                 'comentarios', p.comentarios, 'engajamento', p.engajamento, 'link', p.link,
                 'publicado_em', p.publicado_em, 'legenda', left(p.legenda, 160),
                 'por_que', p.analise->>'por_que', 'gancho', p.analise->>'gancho',
                 'cortes', p.analise->'quadros'->'cortes', 'duracao', p.analise->'quadros'->'duracao_s')
               order by p.engajamento desc)
        from (select * from public.redes_concorrentes_posts where concorrente_id = c.id
              order by engajamento desc limit 5) p), '[]'::jsonb)
    ) order by c.tipo, c.seguidores desc nulls last)
    from public.redes_concorrentes c
  ), '[]'::jsonb);
end $$;

create or replace function public.redes_concorrente_salvar(p_usuario text, p_tipo text default 'concorrente', p_segmento text default 'indoor')
returns uuid language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare v_id uuid; v_usuario text := lower(trim(both '@ ' from coalesce(p_usuario, '')));
begin
  if not coalesce(public.is_owner(), false) then raise exception 'Só o dono.'; end if;
  v_usuario := regexp_replace(v_usuario, '^https?://(www\.)?instagram\.com/', '');
  v_usuario := split_part(split_part(v_usuario, '/', 1), '?', 1);
  insert into public.redes_concorrentes (usuario, tipo, segmento) values (v_usuario, p_tipo, p_segmento)
  on conflict (usuario) do update set tipo = excluded.tipo, segmento = excluded.segmento, ativo = true
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.redes_concorrente_remover(p_id uuid)
returns void language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
begin
  if not coalesce(public.is_owner(), false) then raise exception 'Só o dono.'; end if;
  delete from public.redes_concorrentes where id = p_id;
end $$;

create or replace function public.redes_referencias_listar()
returns jsonb language plpgsql stable security definer set search_path to 'public', 'pg_temp' as $$
begin
  if not coalesce(public.is_owner(), false) then raise exception 'Só o dono.'; end if;
  return coalesce((select jsonb_agg(to_jsonb(r) order by r.criado_em desc)
                   from (select * from public.redes_referencias where ativo order by criado_em desc limit 100) r), '[]'::jsonb);
end $$;

create or replace function public.redes_referencia_salvar(p_texto text, p_imagem_url text default null)
returns uuid language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare v_id uuid;
begin
  if not coalesce(public.is_owner(), false) then raise exception 'Só o dono.'; end if;
  insert into public.redes_referencias (texto, imagem_url) values (nullif(trim(p_texto), ''), nullif(trim(p_imagem_url), ''))
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.redes_referencia_remover(p_id uuid)
returns void language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
begin
  if not coalesce(public.is_owner(), false) then raise exception 'Só o dono.'; end if;
  update public.redes_referencias set ativo = false where id = p_id;
end $$;

revoke all on function public.redes_concorrentes_listar(), public.redes_concorrente_salvar(text, text, text),
  public.redes_concorrente_remover(uuid), public.redes_referencias_listar(), public.redes_referencia_salvar(text, text),
  public.redes_referencia_remover(uuid) from public, anon;
grant execute on function public.redes_concorrentes_listar(), public.redes_concorrente_salvar(text, text, text),
  public.redes_concorrente_remover(uuid), public.redes_referencias_listar(), public.redes_referencia_salvar(text, text),
  public.redes_referencia_remover(uuid) to authenticated;
