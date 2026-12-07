-- F-402 (pedido do dono 07/12/2026) — BLOCO DE NOTAS SALVO NO SOBRE MÍDIA: cada nota (nome + texto com cores, tamanhos e
-- tópicos) fica guardada no banco, na empresa, organizada em PASTAS. O dono e os ADM da empresa veem a mesma lista em
-- qualquer conta, aparelho ou navegador; a tela mostra as abertas recentemente, fixadas e busca.
-- Aditivo: 2 tabelas novas + funções novas; nada existente muda. Sem impacto no Player (não toca playlist, telas ou aparelhos).
-- Visibilidade: só proprietário e ADM da empresa (studio_ai_escopo().admin); ninguém lê as tabelas direto, tudo passa pelas funções.
-- Apagar uma pasta NÃO apaga as notas: elas vão para "Sem pasta".
-- ROLLBACK:
--   drop function if exists public.bloco_notas_listar();
--   drop function if exists public.bloco_notas_abrir(uuid);
--   drop function if exists public.bloco_notas_salvar(uuid, text, text, uuid);
--   drop function if exists public.bloco_notas_apagar(uuid);
--   drop function if exists public.bloco_notas_mover(uuid, uuid);
--   drop function if exists public.bloco_notas_fixar(uuid, boolean);
--   drop function if exists public.bloco_notas_duplicar(uuid);
--   drop function if exists public.bloco_notas_pastas_listar();
--   drop function if exists public.bloco_notas_pasta_salvar(uuid, text, text);
--   drop function if exists public.bloco_notas_pasta_apagar(uuid);
--   drop table if exists public.bloco_notas;
--   drop table if exists public.bloco_notas_pastas;

create table if not exists public.bloco_notas_pastas (
  id uuid primary key default gen_random_uuid(),
  empresa_operadora_id uuid not null,
  criado_por uuid not null,
  nome text not null,
  cor text not null default '#2563eb',
  criado_em timestamptz not null default now()
);
create index if not exists bloco_notas_pastas_empresa on public.bloco_notas_pastas (empresa_operadora_id, nome);

create table if not exists public.bloco_notas (
  id uuid primary key default gen_random_uuid(),
  empresa_operadora_id uuid not null,
  pasta_id uuid null references public.bloco_notas_pastas(id) on delete set null,
  criado_por uuid not null,
  atualizado_por uuid not null,
  nome text not null,
  conteudo text not null default '',
  fixada boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  aberto_em timestamptz null,
  aberto_por uuid null
);
create index if not exists bloco_notas_empresa_data on public.bloco_notas (empresa_operadora_id, atualizado_em desc);
create index if not exists bloco_notas_pasta on public.bloco_notas (pasta_id);

alter table public.bloco_notas enable row level security;
alter table public.bloco_notas_pastas enable row level security;
-- sem políticas: ninguém lê nem grava direto; tudo passa pelas funções abaixo
revoke all on public.bloco_notas from anon, authenticated;
revoke all on public.bloco_notas_pastas from anon, authenticated;

-- lista com resumo (texto sem formatação) para os cartões da tela
create or replace function public.bloco_notas_listar()
returns table (id uuid, nome text, pasta_id uuid, fixada boolean, criado_em timestamptz, atualizado_em timestamptz,
               aberto_em timestamptz, tamanho integer, resumo text)
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare e record;
begin
  select * into e from public.studio_ai_escopo();
  if not coalesce(e.admin, false) or e.empresa is null then raise exception 'Só o proprietário e os administradores.' using errcode = '42501'; end if;
  return query
    select n.id, n.nome, n.pasta_id, n.fixada, n.criado_em, n.atualizado_em, n.aberto_em, length(n.conteudo),
           left(btrim(regexp_replace(regexp_replace(replace(left(n.conteudo, 4000), '&nbsp;', ' '), '<[^>]*>', ' ', 'g'), '\s+', ' ', 'g')), 200)
      from public.bloco_notas n
     where n.empresa_operadora_id = e.empresa
     order by n.atualizado_em desc
     limit 1000;
end $$;

-- abrir marca a hora (alimenta o cartão "Abertas recentemente")
create or replace function public.bloco_notas_abrir(p_id uuid)
returns table (id uuid, nome text, conteudo text, pasta_id uuid, fixada boolean, atualizado_em timestamptz)
language plpgsql security definer set search_path = public, pg_temp as $$
declare e record;
begin
  select * into e from public.studio_ai_escopo();
  if not coalesce(e.admin, false) or e.empresa is null then raise exception 'Só o proprietário e os administradores.' using errcode = '42501'; end if;
  update public.bloco_notas n set aberto_em = now(), aberto_por = auth.uid()
   where n.id = p_id and n.empresa_operadora_id = e.empresa;
  return query
    select n.id, n.nome, n.conteudo, n.pasta_id, n.fixada, n.atualizado_em
      from public.bloco_notas n
     where n.id = p_id and n.empresa_operadora_id = e.empresa;
end $$;

-- p_id nulo cria nota nova (na pasta p_pasta_id); com id, atualiza nome, texto e pasta. Devolve o id.
create or replace function public.bloco_notas_salvar(p_id uuid, p_nome text, p_conteudo text, p_pasta_id uuid default null)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare e record; v_id uuid; v_nome text; v_total integer; v_pasta uuid;
begin
  select * into e from public.studio_ai_escopo();
  if not coalesce(e.admin, false) or e.empresa is null then raise exception 'Só o proprietário e os administradores.' using errcode = '42501'; end if;
  v_nome := left(btrim(coalesce(p_nome, '')), 120);
  if v_nome = '' then v_nome := 'Nota sem nome'; end if;
  if length(coalesce(p_conteudo, '')) > 2000000 then raise exception 'A nota ficou grande demais para salvar.'; end if;
  select p.id into v_pasta from public.bloco_notas_pastas p where p.id = p_pasta_id and p.empresa_operadora_id = e.empresa;
  if p_id is not null then
    update public.bloco_notas
       set nome = v_nome, conteudo = coalesce(p_conteudo, ''), pasta_id = v_pasta, atualizado_por = auth.uid(), atualizado_em = now()
     where id = p_id and empresa_operadora_id = e.empresa
     returning id into v_id;
    if v_id is not null then return v_id; end if;
  end if;
  select count(*) into v_total from public.bloco_notas where empresa_operadora_id = e.empresa;
  if v_total >= 1000 then raise exception 'Limite de 1000 notas atingido. Apague alguma para criar outra.'; end if;
  insert into public.bloco_notas (empresa_operadora_id, pasta_id, criado_por, atualizado_por, nome, conteudo, aberto_em, aberto_por)
  values (e.empresa, v_pasta, auth.uid(), auth.uid(), v_nome, coalesce(p_conteudo, ''), now(), auth.uid())
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.bloco_notas_apagar(p_id uuid)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
declare e record; v_n integer;
begin
  select * into e from public.studio_ai_escopo();
  if not coalesce(e.admin, false) or e.empresa is null then raise exception 'Só o proprietário e os administradores.' using errcode = '42501'; end if;
  delete from public.bloco_notas where id = p_id and empresa_operadora_id = e.empresa;
  get diagnostics v_n = row_count;
  return v_n > 0;
end $$;

-- mover para outra pasta (nulo = Sem pasta)
create or replace function public.bloco_notas_mover(p_id uuid, p_pasta_id uuid)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
declare e record; v_pasta uuid; v_n integer;
begin
  select * into e from public.studio_ai_escopo();
  if not coalesce(e.admin, false) or e.empresa is null then raise exception 'Só o proprietário e os administradores.' using errcode = '42501'; end if;
  select p.id into v_pasta from public.bloco_notas_pastas p where p.id = p_pasta_id and p.empresa_operadora_id = e.empresa;
  if p_pasta_id is not null and v_pasta is null then raise exception 'Pasta não encontrada.'; end if;
  update public.bloco_notas set pasta_id = v_pasta where id = p_id and empresa_operadora_id = e.empresa;
  get diagnostics v_n = row_count;
  return v_n > 0;
end $$;

create or replace function public.bloco_notas_fixar(p_id uuid, p_fixada boolean)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
declare e record; v_n integer;
begin
  select * into e from public.studio_ai_escopo();
  if not coalesce(e.admin, false) or e.empresa is null then raise exception 'Só o proprietário e os administradores.' using errcode = '42501'; end if;
  update public.bloco_notas set fixada = coalesce(p_fixada, false) where id = p_id and empresa_operadora_id = e.empresa;
  get diagnostics v_n = row_count;
  return v_n > 0;
end $$;

-- cópia da nota na mesma pasta, com " (cópia)" no nome. Devolve o id novo.
create or replace function public.bloco_notas_duplicar(p_id uuid)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare e record; v_id uuid; v_total integer;
begin
  select * into e from public.studio_ai_escopo();
  if not coalesce(e.admin, false) or e.empresa is null then raise exception 'Só o proprietário e os administradores.' using errcode = '42501'; end if;
  select count(*) into v_total from public.bloco_notas where empresa_operadora_id = e.empresa;
  if v_total >= 1000 then raise exception 'Limite de 1000 notas atingido. Apague alguma para criar outra.'; end if;
  insert into public.bloco_notas (empresa_operadora_id, pasta_id, criado_por, atualizado_por, nome, conteudo)
  select n.empresa_operadora_id, n.pasta_id, auth.uid(), auth.uid(), left(n.nome, 110) || ' (cópia)', n.conteudo
    from public.bloco_notas n where n.id = p_id and n.empresa_operadora_id = e.empresa
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.bloco_notas_pastas_listar()
returns table (id uuid, nome text, cor text, criado_em timestamptz, total integer)
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare e record;
begin
  select * into e from public.studio_ai_escopo();
  if not coalesce(e.admin, false) or e.empresa is null then raise exception 'Só o proprietário e os administradores.' using errcode = '42501'; end if;
  return query
    select p.id, p.nome, p.cor, p.criado_em,
           (select count(*)::integer from public.bloco_notas n where n.pasta_id = p.id)
      from public.bloco_notas_pastas p
     where p.empresa_operadora_id = e.empresa
     order by lower(p.nome)
     limit 200;
end $$;

-- p_id nulo cria pasta; com id, renomeia/troca a cor. Devolve o id.
create or replace function public.bloco_notas_pasta_salvar(p_id uuid, p_nome text, p_cor text)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare e record; v_id uuid; v_nome text; v_cor text; v_total integer;
begin
  select * into e from public.studio_ai_escopo();
  if not coalesce(e.admin, false) or e.empresa is null then raise exception 'Só o proprietário e os administradores.' using errcode = '42501'; end if;
  v_nome := left(btrim(coalesce(p_nome, '')), 60);
  if v_nome = '' then raise exception 'Dê um nome para a pasta.'; end if;
  v_cor := case when coalesce(p_cor, '') ~ '^#[0-9a-fA-F]{6}$' then p_cor else '#2563eb' end;
  if p_id is not null then
    update public.bloco_notas_pastas set nome = v_nome, cor = v_cor
     where id = p_id and empresa_operadora_id = e.empresa
     returning id into v_id;
    if v_id is not null then return v_id; end if;
  end if;
  select count(*) into v_total from public.bloco_notas_pastas where empresa_operadora_id = e.empresa;
  if v_total >= 200 then raise exception 'Limite de 200 pastas atingido.'; end if;
  insert into public.bloco_notas_pastas (empresa_operadora_id, criado_por, nome, cor)
  values (e.empresa, auth.uid(), v_nome, v_cor)
  returning id into v_id;
  return v_id;
end $$;

-- apaga só a pasta; as notas dela vão para "Sem pasta"
create or replace function public.bloco_notas_pasta_apagar(p_id uuid)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
declare e record; v_n integer;
begin
  select * into e from public.studio_ai_escopo();
  if not coalesce(e.admin, false) or e.empresa is null then raise exception 'Só o proprietário e os administradores.' using errcode = '42501'; end if;
  update public.bloco_notas set pasta_id = null where pasta_id = p_id and empresa_operadora_id = e.empresa;
  delete from public.bloco_notas_pastas where id = p_id and empresa_operadora_id = e.empresa;
  get diagnostics v_n = row_count;
  return v_n > 0;
end $$;

revoke all on function public.bloco_notas_listar(), public.bloco_notas_abrir(uuid), public.bloco_notas_salvar(uuid, text, text, uuid),
  public.bloco_notas_apagar(uuid), public.bloco_notas_mover(uuid, uuid), public.bloco_notas_fixar(uuid, boolean),
  public.bloco_notas_duplicar(uuid), public.bloco_notas_pastas_listar(), public.bloco_notas_pasta_salvar(uuid, text, text),
  public.bloco_notas_pasta_apagar(uuid) from public, anon;
grant execute on function public.bloco_notas_listar(), public.bloco_notas_abrir(uuid), public.bloco_notas_salvar(uuid, text, text, uuid),
  public.bloco_notas_apagar(uuid), public.bloco_notas_mover(uuid, uuid), public.bloco_notas_fixar(uuid, boolean),
  public.bloco_notas_duplicar(uuid), public.bloco_notas_pastas_listar(), public.bloco_notas_pasta_salvar(uuid, text, text),
  public.bloco_notas_pasta_apagar(uuid) to authenticated;
