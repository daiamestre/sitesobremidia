-- F-405 (10.1): base da empresa em volta do sistema — leads, conversas do WhatsApp, funil da página /conheca
-- e peças de marketing (tráfego e postagens).
-- Motivo: a página de vendas (/conheca), o agente do WhatsApp (10.2/10.3), o tráfego (10.5-10.7) e o agente
-- de postagens (10.11-10.14) precisam de um lugar único para guardar quem chegou, o que conversou,
-- até onde viu o vídeo e quais peças foram aprovadas.
-- O que é aditivo: 4 tabelas novas e 1 função nova. Nenhuma tabela, função ou policy existente muda.
--   leads, lead_mensagens, vendas_eventos, marketing_pecas: RLS ligada, só o dono (public.is_owner()) lê e grava.
--   fn_registrar_evento_vendas: única porta aberta (anon), aceita só código SM-XXXX e eventos da lista,
--   com limite de 60 eventos por lead por hora; não devolve nada.
-- Impacto no Player: nenhum (get_player_playlist_for_screen, fn_save_playlist_items, pareamento e
-- device token intocados; o Player 5.7.10 não lê nenhuma destas tabelas).
--
-- ROLLBACK:
--   drop function if exists public.fn_registrar_evento_vendas(text, text, text, jsonb, integer);
--   drop table if exists public.vendas_eventos;
--   drop table if exists public.lead_mensagens;
--   drop table if exists public.marketing_pecas;
--   drop table if exists public.leads;

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique check (codigo ~ '^SM-[A-Z0-9]{4}$'),
  nome text,
  telefone text,
  cidade text,
  segmento text,
  origem text not null default 'direto',
  utm jsonb not null default '{}'::jsonb,
  etapa text not null default 'novo'
    check (etapa in ('novo','conversando','proposta','fechado','perdido')),
  video_max_segundos integer not null default 0,
  recontatos integer not null default 0,
  ultimo_contato_at timestamptz,
  proximo_recontato_at timestamptz,
  observacoes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists leads_etapa_idx on public.leads (etapa, proximo_recontato_at);
create index if not exists leads_telefone_idx on public.leads (telefone);

create table if not exists public.lead_mensagens (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  direcao text not null check (direcao in ('entrada','saida')),
  canal text not null default 'whatsapp',
  autor text not null default 'agente' check (autor in ('cliente','agente','dono')),
  texto text not null,
  created_at timestamptz not null default now()
);
create index if not exists lead_mensagens_lead_idx on public.lead_mensagens (lead_id, created_at);

create table if not exists public.vendas_eventos (
  id bigint generated always as identity primary key,
  lead_id uuid not null references public.leads(id) on delete cascade,
  evento text not null check (evento in ('visita','play','som','p25','p50','p75','p100','cta')),
  segundos integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists vendas_eventos_lead_idx on public.vendas_eventos (lead_id, created_at);
create index if not exists vendas_eventos_evento_idx on public.vendas_eventos (evento, created_at);

create table if not exists public.marketing_pecas (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('video','foto','reel','story','anuncio')),
  rede text not null default 'ambos' check (rede in ('instagram','facebook','ambos','anuncio','google','youtube','tiktok','todas')),
  titulo text not null,
  legenda text,
  arquivo_url text,
  publico jsonb not null default '{}'::jsonb,
  status text not null default 'rascunho'
    check (status in ('rascunho','aguardando_aprovacao','aprovada','publicada','recusada')),
  agendada_para timestamptz,
  publicada_at timestamptz,
  resultado jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists marketing_pecas_status_idx on public.marketing_pecas (status, agendada_para);

alter table public.leads enable row level security;
alter table public.lead_mensagens enable row level security;
alter table public.vendas_eventos enable row level security;
alter table public.marketing_pecas enable row level security;

revoke all on public.leads, public.lead_mensagens, public.vendas_eventos, public.marketing_pecas from anon;

drop policy if exists leads_dono on public.leads;
create policy leads_dono on public.leads for all to authenticated
  using (public.is_owner()) with check (public.is_owner());
drop policy if exists lead_mensagens_dono on public.lead_mensagens;
create policy lead_mensagens_dono on public.lead_mensagens for all to authenticated
  using (public.is_owner()) with check (public.is_owner());
drop policy if exists vendas_eventos_dono on public.vendas_eventos;
create policy vendas_eventos_dono on public.vendas_eventos for all to authenticated
  using (public.is_owner()) with check (public.is_owner());
drop policy if exists marketing_pecas_dono on public.marketing_pecas;
create policy marketing_pecas_dono on public.marketing_pecas for all to authenticated
  using (public.is_owner()) with check (public.is_owner());

create or replace function public.fn_registrar_evento_vendas(
  p_codigo text, p_evento text, p_origem text default 'direto',
  p_utm jsonb default '{}'::jsonb, p_segundos integer default 0
) returns void
language plpgsql security definer set search_path = public
as $fn$
declare
  v_lead uuid;
  v_seg integer := least(greatest(coalesce(p_segundos, 0), 0), 36000);
  v_origem text := left(coalesce(nullif(btrim(p_origem), ''), 'direto'), 40);
  v_utm jsonb := '{}'::jsonb;
begin
  if p_codigo is null or p_codigo !~ '^SM-[A-Z0-9]{4}$' then return; end if;
  if p_evento is null or p_evento not in ('visita','play','som','p25','p50','p75','p100','cta') then return; end if;
  if jsonb_typeof(p_utm) = 'object' and length(p_utm::text) <= 600 then v_utm := p_utm; end if;

  insert into public.leads (codigo, origem, utm, video_max_segundos)
  values (p_codigo, v_origem, v_utm, v_seg)
  on conflict (codigo) do update
    set video_max_segundos = greatest(public.leads.video_max_segundos, excluded.video_max_segundos),
        updated_at = now()
  returning id into v_lead;

  if (select count(*) from public.vendas_eventos
      where lead_id = v_lead and created_at > now() - interval '1 hour') >= 60 then
    return;
  end if;

  insert into public.vendas_eventos (lead_id, evento, segundos) values (v_lead, p_evento, v_seg);
end
$fn$;

revoke all on function public.fn_registrar_evento_vendas(text, text, text, jsonb, integer) from public;
grant execute on function public.fn_registrar_evento_vendas(text, text, text, jsonb, integer) to anon, authenticated;
