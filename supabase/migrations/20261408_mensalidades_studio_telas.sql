-- 20261408 (F-490) DOIS PRODUTOS: Studio (R$ 49,99/mês) e Telas (+ R$ 19,99/mês por tela), numa cobrança só.
-- Motivo: ordem do dono de 29/12/2026 (docs/PLANO_DOIS_PRODUTOS.md).
-- ADITIVO: 3 tabelas novas, funções novas, gatilhos que só agem em quem tem linha em studio_assinaturas.
--   Funções existentes alteradas (definição viva + trecho): fn_cliente_inadimplente_desde (mensalidade: 2 dias;
--   demais contas continuam em 4), fn_reavaliar_bloqueio_cliente (texto do aviso), studio_ai_escopo (assinante em dia).
-- PLAYER: nenhum contrato, RPC ou coluna lida pelo Player muda. Cliente sem assinatura: nada muda.
-- ROLLBACK:
--   select cron.unschedule('studio-mensalidades');
--   drop trigger if exists trg_zz_mensalidade_paga on contas_receber;
--   drop trigger if exists trg_screens_assinante_ins on screens; drop trigger if exists trg_screens_assinante_upd on screens;
--   reaplicar docs/engineering/evidence/F-490_dois_produtos/definicoes_antes.json; drop function studio_*/fn_mensalidade_*;
--   drop table studio_faturas, studio_assinaturas, studio_planos_config;

create table if not exists public.studio_planos_config (
  empresa_operadora_id uuid primary key,
  valor_studio numeric(10,2) not null default 49.99 check (valor_studio >= 0),
  valor_tela numeric(10,2) not null default 19.99 check (valor_tela >= 0),
  dias_tolerancia int not null default 2 check (dias_tolerancia between 0 and 30),
  dias_antecedencia int not null default 10 check (dias_antecedencia between 1 and 20),
  cadastro_aberto boolean not null default true,
  updated_at timestamptz not null default now()
);
insert into public.studio_planos_config (empresa_operadora_id)
values ('7d62aaec-e24d-4273-b257-867183cf658c') on conflict do nothing;

create table if not exists public.studio_assinaturas (
  id uuid primary key default gen_random_uuid(),
  empresa_operadora_id uuid not null,
  cliente_id uuid not null unique references public.clientes(id),
  usuario_id uuid not null,
  status text not null default 'AGUARDANDO_PAGAMENTO'
    check (status in ('AGUARDANDO_PAGAMENTO','ATIVA','BLOQUEADA','CANCELADA')),
  painel_telas boolean not null default false,
  telas_contratadas int not null default 0 check (telas_contratadas >= 0),
  dia_ancora int check (dia_ancora between 1 and 31),
  proximo_vencimento date,
  ativa_desde timestamptz,
  cancelada_em timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_studio_assinaturas_usuario on public.studio_assinaturas (usuario_id);

create table if not exists public.studio_faturas (
  id uuid primary key default gen_random_uuid(),
  assinatura_id uuid not null references public.studio_assinaturas(id),
  conta_receber_id uuid not null unique references public.contas_receber(id) on delete cascade,
  tipo text not null check (tipo in ('MENSALIDADE','TELAS')),
  competencia date not null,
  telas int not null default 0,
  valor numeric(10,2) not null,
  paga_em timestamptz,
  cancelada_em timestamptz,
  avisada_bloqueio_em timestamptz,
  created_at timestamptz not null default now()
);
create unique index if not exists uq_studio_fatura_mes on public.studio_faturas (assinatura_id, competencia)
  where tipo = 'MENSALIDADE' and cancelada_em is null;

alter table public.studio_planos_config enable row level security;
alter table public.studio_assinaturas enable row level security;
alter table public.studio_faturas enable row level security;
revoke all on public.studio_planos_config, public.studio_assinaturas, public.studio_faturas from anon, authenticated;
grant select on public.studio_planos_config, public.studio_assinaturas, public.studio_faturas to authenticated;
grant all on public.studio_planos_config, public.studio_assinaturas, public.studio_faturas to service_role;

drop policy if exists studio_cfg_ver on public.studio_planos_config;
create policy studio_cfg_ver on public.studio_planos_config for select to authenticated
  using (empresa_operadora_id = public.get_user_empresa_operadora_id(auth.uid()));
drop policy if exists studio_ass_ver on public.studio_assinaturas;
create policy studio_ass_ver on public.studio_assinaturas for select to authenticated
  using (usuario_id = auth.uid()
         or (public.fn_eh_owner_ou_admin() and empresa_operadora_id = public.get_user_empresa_operadora_id(auth.uid())));
drop policy if exists studio_fat_ver on public.studio_faturas;
create policy studio_fat_ver on public.studio_faturas for select to authenticated
  using (exists (select 1 from public.studio_assinaturas a where a.id = assinatura_id));

create or replace function public.fn_hoje_br() returns date language sql stable set search_path = public, pg_temp
as $f$ select (now() at time zone 'America/Sao_Paulo')::date $f$;

-- Mesmo dia do mês seguinte (31 vira o último dia do mês curto e volta a 31 depois).
create or replace function public.fn_mensalidade_proximo_mes(p_data date, p_dia int) returns date
language sql immutable set search_path = public, pg_temp as $f$
  select (date_trunc('month', p_data) + interval '1 month')::date
       + (least(coalesce(p_dia, extract(day from p_data)::int),
                extract(day from (date_trunc('month', p_data) + interval '2 months - 1 day'))::int) - 1)
$f$;

-- Assinatura de quem está logado (nulo = cliente comum, sem o produto novo).
create or replace function public.fn_minha_assinatura() returns uuid
language sql stable security definer set search_path = public, pg_temp as $f$
  select a.id from public.studio_assinaturas a join public.usuarios u on u.cliente_id = a.cliente_id
   where u.id = auth.uid() and u.ativo limit 1
$f$;

-- Cria a conta a receber + fatura. Uso interno.
create or replace function public.fn_mensalidade_gerar(p_assinatura uuid, p_tipo text, p_vencimento date, p_telas int default 0)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $f$
declare a public.studio_assinaturas; c public.studio_planos_config; v numeric; v_conta uuid; v_txt text; n int;
begin
  select * into a from public.studio_assinaturas where id = p_assinatura for update;
  if not found then raise exception 'assinatura não encontrada'; end if;
  select * into c from public.studio_planos_config where empresa_operadora_id = a.empresa_operadora_id;
  if p_tipo = 'MENSALIDADE' then
    select f.conta_receber_id into v_conta from public.studio_faturas f
     where f.assinatura_id = a.id and f.tipo = 'MENSALIDADE' and f.competencia = p_vencimento and f.cancelada_em is null;
    if v_conta is not null then return v_conta; end if;
    n := a.telas_contratadas;
    v := c.valor_studio + n * c.valor_tela;
    v_txt := 'Mensalidade Sobre Mídia Studio' || case when n > 0 then ' + ' || n || case when n = 1 then ' tela' else ' telas' end else '' end;
  else
    n := p_telas;
    v := n * c.valor_tela;
    v_txt := 'Criação de ' || n || case when n = 1 then ' tela' else ' telas' end || ' (depois soma na mensalidade)';
  end if;
  insert into public.contas_receber (empresa_operadora_id, cliente_id, contrato_id, valor, data_vencimento, status, metodo_cobranca, recorrencia, notes)
  values (a.empresa_operadora_id, a.cliente_id, null, v, p_vencimento, 'ABERTA', 'PIX',
          case when p_tipo = 'MENSALIDADE' then 'MENSAL' else 'AVULSA' end, v_txt)
  returning id into v_conta;
  insert into public.studio_faturas (assinatura_id, conta_receber_id, tipo, competencia, telas, valor)
  values (a.id, v_conta, p_tipo, p_vencimento, n, v);
  return v_conta;
end $f$;

-- Pagamento confirmado: libera na hora. Repetir a chamada não soma duas vezes (paga_em).
create or replace function public.fn_mensalidade_quitar(p_conta uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $f$
declare f public.studio_faturas; a public.studio_assinaturas; h date := public.fn_hoje_br();
begin
  select * into f from public.studio_faturas where conta_receber_id = p_conta for update;
  if not found or f.paga_em is not null then return; end if;
  update public.studio_faturas set paga_em = now(), cancelada_em = null where id = f.id;
  select * into a from public.studio_assinaturas where id = f.assinatura_id for update;
  if f.tipo = 'TELAS' then
    update public.studio_assinaturas set telas_contratadas = telas_contratadas + f.telas, painel_telas = true, updated_at = now() where id = a.id;
    perform public.fn_avisar_cliente(a.cliente_id, a.empresa_operadora_id, 'TELAS_LIBERADAS', 'Tela liberada',
      'Pagamento confirmado. Já pode criar sua tela no painel.', 'CONTA_RECEBER', p_conta, 'SUCESSO', 'INFO');
  else
    update public.studio_assinaturas set
      status = 'ATIVA', cancelada_em = null, ativa_desde = coalesce(ativa_desde, now()),
      dia_ancora = case when a.proximo_vencimento is null or a.proximo_vencimento <= h then extract(day from h)::int else a.dia_ancora end,
      proximo_vencimento = case when a.proximo_vencimento is null or a.proximo_vencimento <= h
                                then public.fn_mensalidade_proximo_mes(h, extract(day from h)::int) else a.proximo_vencimento end,
      updated_at = now()
    where id = a.id;
    if a.status = 'CANCELADA' then
      perform set_config('sobremidia.bloqueio_auto', 'on', true);
      update public.screens set is_active = true, bloqueada_por_inadimplencia = false, updated_at = now()
       where cliente_id = a.cliente_id and bloqueada_por_inadimplencia;
      perform set_config('sobremidia.bloqueio_auto', '', true);
    end if;
    perform public.fn_avisar_cliente(a.cliente_id, a.empresa_operadora_id, 'MENSALIDADE_PAGA', 'Pagamento confirmado',
      'Seu acesso ao Studio está liberado.', 'CONTA_RECEBER', p_conta, 'SUCESSO', 'INFO');
  end if;
end $f$;

-- Nunca derruba a confirmação do pagamento: se algo falhar aqui, a rotina de hora em hora refaz.
create or replace function public.fn_trg_mensalidade_paga() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $f$
begin
  if upper(coalesce(new.status,'')) in ('PAGA','PAGO','CONCILIADA')
     and upper(coalesce(old.status,'')) is distinct from upper(coalesce(new.status,'')) then
    begin
      perform public.fn_mensalidade_quitar(new.id);
    exception when others then
      raise warning 'mensalidade %: %', new.id, sqlerrm;
    end;
  end if;
  return null;
end $f$;
drop trigger if exists trg_zz_mensalidade_paga on public.contas_receber;
create trigger trg_zz_mensalidade_paga after update of status on public.contas_receber
  for each row execute function public.fn_trg_mensalidade_paga();

-- Cadastro do cliente do Studio. Só o servidor chama (depois do captcha e da criação da conta).
create or replace function public.studio_provisionar_cliente(p_auth_user uuid, p_nome text, p_email text, p_telefone text, p_empresa text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $f$
declare e uuid := '7d62aaec-e24d-4273-b257-867183cf658c'; v_cli uuid; v_ass uuid; v_conta uuid; v_perfil uuid; v_cod int;
  v_nome text := left(trim(coalesce(p_nome,'')),120); v_emp text; v_tel text := regexp_replace(coalesce(p_telefone,''),'[^0-9]','','g');
begin
  v_emp := left(coalesce(nullif(trim(p_empresa),''), v_nome),160);
  if v_nome = '' or length(v_tel) < 10 then return jsonb_build_object('ok',false,'erro','Informe nome e WhatsApp com DDD.'); end if;
  if not exists (select 1 from public.studio_planos_config where empresa_operadora_id = e and cadastro_aberto) then
    return jsonb_build_object('ok',false,'erro','O cadastro está fechado no momento.'); end if;
  if not exists (select 1 from auth.users where id = p_auth_user and lower(email) = lower(trim(p_email)))
     or exists (select 1 from public.usuarios where id = p_auth_user or lower(email) = lower(trim(p_email))) then
    return jsonb_build_object('ok',false,'erro','Este e-mail já tem cadastro. Entre com a sua senha.'); end if;
  select id into v_perfil from public.perfis where upper(nome) = 'ANUNCIANTE' limit 1;
  perform pg_advisory_xact_lock(hashtext('codigo_cliente:' || e));
  select coalesce(max(codigo_cliente),0) + 1 into v_cod from public.clientes where empresa_operadora_id = e;
  insert into public.clientes (empresa_operadora_id, codigo_cliente, status, modalidade)
  values (e, v_cod, 'ACTIVE', 'ANUNCIANTE') returning id into v_cli;
  insert into public.empresas (cliente_id, razao_social, nome_fantasia, whatsapp, email)
  values (v_cli, v_emp, v_emp, v_tel, lower(trim(p_email)));
  insert into public.usuarios (id, empresa_operadora_id, perfil_id, nome, email, telefone, ativo, status, status_ciclo_vida, cliente_id)
  values (p_auth_user, e, v_perfil, v_nome, lower(trim(p_email)), v_tel, true, 'ACTIVE', 'ACTIVE', v_cli);
  insert into public.solicitacoes_acesso (empresa_operadora_id, auth_user_id, usuario_id, tipo_acesso, nome_usuario, email_usuario, telefone, status, approved_at, dados_cadastro)
  values (e, p_auth_user, p_auth_user, 'ANUNCIANTE', v_nome, lower(trim(p_email)), v_tel, 'APPROVED', now(),
          jsonb_build_object('produto','STUDIO','empresa',v_emp));
  insert into public.studio_assinaturas (empresa_operadora_id, cliente_id, usuario_id) values (e, v_cli, p_auth_user) returning id into v_ass;
  v_conta := public.fn_mensalidade_gerar(v_ass, 'MENSALIDADE', public.fn_hoje_br());
  return jsonb_build_object('ok',true,'cliente_id',v_cli,'conta_id',v_conta);
end $f$;

-- Preços públicos (página de vendas e cadastro).
create or replace function public.studio_precos() returns jsonb
language sql stable security definer set search_path = public, pg_temp as $f$
  select jsonb_build_object('studio', valor_studio, 'tela', valor_tela, 'aberto', cadastro_aberto)
    from public.studio_planos_config where empresa_operadora_id = '7d62aaec-e24d-4273-b257-867183cf658c'
$f$;

create or replace function public.studio_meu_acesso() returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $f$
declare a public.studio_assinaturas; c public.studio_planos_config; j jsonb; n int;
begin
  select * into a from public.studio_assinaturas where id = public.fn_minha_assinatura();
  if not found then return jsonb_build_object('assinante',false,'pode_criar',true,'painel_telas',true); end if;
  select * into c from public.studio_planos_config where empresa_operadora_id = a.empresa_operadora_id;
  select count(*) into n from public.screens where cliente_id = a.cliente_id;
  select coalesce(jsonb_agg(jsonb_build_object('conta_id',cr.id,'tipo',f.tipo,'telas',f.telas,'valor',f.valor,'vencimento',cr.data_vencimento) order by f.tipo, cr.data_vencimento),'[]')
    into j from public.studio_faturas f join public.contas_receber cr on cr.id = f.conta_receber_id
   where f.assinatura_id = a.id and f.paga_em is null and f.cancelada_em is null
     and upper(coalesce(cr.status,'')) not in ('PAGA','PAGO','CONCILIADA','CANCELADA','CANCELADO');
  return jsonb_build_object('assinante',true,'status',a.status,'pode_criar',a.status='ATIVA','painel_telas',a.painel_telas,
    'telas_contratadas',a.telas_contratadas,'telas_criadas',n,'telas_livres',greatest(a.telas_contratadas-n,0),
    'valor_studio',c.valor_studio,'valor_tela',c.valor_tela,'valor_mensal',c.valor_studio+a.telas_contratadas*c.valor_tela,
    'proximo_vencimento',a.proximo_vencimento,'cancelada_em',a.cancelada_em,'dias_tolerancia',c.dias_tolerancia,'faturas',j);
end $f$;

-- Mensalidade a pagar agora (cria se a anterior foi cancelada ou se está adiantando).
create or replace function public.studio_mensalidade_a_pagar() returns uuid
language plpgsql security definer set search_path = public, pg_temp as $f$
declare a public.studio_assinaturas; v uuid;
begin
  select * into a from public.studio_assinaturas where id = public.fn_minha_assinatura() for update;
  if not found then raise exception 'Você não tem mensalidade do Studio.'; end if;
  select cr.id into v from public.studio_faturas f join public.contas_receber cr on cr.id = f.conta_receber_id
   where f.assinatura_id = a.id and f.tipo = 'MENSALIDADE' and f.paga_em is null and f.cancelada_em is null
     and upper(coalesce(cr.status,'')) not in ('CANCELADA','CANCELADO') order by cr.data_vencimento limit 1;
  if v is not null then return v; end if;
  if a.status = 'ATIVA' and a.cancelada_em is null then raise exception 'Sua mensalidade está em dia.'; end if;
  update public.studio_faturas f set cancelada_em = now() where f.assinatura_id = a.id and f.paga_em is null and f.cancelada_em is null and f.tipo = 'MENSALIDADE';
  if a.status = 'ATIVA' then
    update public.studio_assinaturas set cancelada_em = null, updated_at = now() where id = a.id;
    raise exception 'Sua assinatura voltou a valer. A próxima mensalidade chega antes do vencimento.';
  end if;
  return public.fn_mensalidade_gerar(a.id, 'MENSALIDADE', public.fn_hoje_br());
end $f$;

-- Upgrade: abre o painel de telas e pontos parceiros (sem custo até criar tela ou anunciar).
create or replace function public.studio_ativar_painel_telas() returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $f$
declare a public.studio_assinaturas;
begin
  select * into a from public.studio_assinaturas where id = public.fn_minha_assinatura() for update;
  if not found then return public.studio_meu_acesso(); end if;
  if a.status <> 'ATIVA' then raise exception 'Pague a mensalidade do Studio para continuar.'; end if;
  update public.studio_assinaturas set painel_telas = true, updated_at = now() where id = a.id;
  return public.studio_meu_acesso();
end $f$;

create or replace function public.studio_contratar_telas(p_quantidade int) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $f$
declare a public.studio_assinaturas; r record;
begin
  if p_quantidade is null or p_quantidade not between 1 and 20 then raise exception 'Escolha de 1 a 20 telas.'; end if;
  select * into a from public.studio_assinaturas where id = public.fn_minha_assinatura() for update;
  if not found or a.status <> 'ATIVA' then raise exception 'Pague a mensalidade do Studio para criar telas.'; end if;
  for r in select f.id, f.telas, f.conta_receber_id from public.studio_faturas f join public.contas_receber cr on cr.id = f.conta_receber_id
            where f.assinatura_id = a.id and f.tipo = 'TELAS' and f.paga_em is null and f.cancelada_em is null
              and upper(coalesce(cr.status,'')) not in ('PAGA','PAGO','CONCILIADA','CANCELADA','CANCELADO') loop
    if r.telas = p_quantidade then return r.conta_receber_id; end if;
    update public.contas_receber set status = 'CANCELADA' where id = r.conta_receber_id;
    update public.studio_faturas set cancelada_em = now() where id = r.id;
  end loop;
  return public.fn_mensalidade_gerar(a.id, 'TELAS', public.fn_hoje_br(), p_quantidade);
end $f$;

create or replace function public.studio_criar_tela(p_nome text, p_local text, p_em_pe boolean default false) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $f$
declare a public.studio_assinaturas; n int; v uuid;
begin
  select * into a from public.studio_assinaturas where id = public.fn_minha_assinatura() for update;
  if not found or a.status <> 'ATIVA' then raise exception 'Pague a mensalidade para criar telas.'; end if;
  if length(trim(coalesce(p_nome,''))) < 2 then raise exception 'Dê um nome para a tela.'; end if;
  select count(*) into n from public.screens where cliente_id = a.cliente_id;
  if n >= a.telas_contratadas then raise exception 'Todas as telas pagas já foram criadas. Adicione mais uma tela para continuar.'; end if;
  perform set_config('sobremidia.tela_assinante','on',true);
  insert into public.screens (empresa_operadora_id, user_id, cliente_id, name, location, orientation, resolution, rotacao_tela, status, is_active)
  values (a.empresa_operadora_id, auth.uid(), a.cliente_id, left(trim(p_nome),80), left(trim(coalesce(p_local,'')),160),
          case when p_em_pe then 'portrait' else 'landscape' end, case when p_em_pe then '9x16' else '16x9' end,
          case when p_em_pe then 270 else 0 end, 'offline', true) returning id into v;
  perform set_config('sobremidia.tela_assinante','',true);
  insert into public.financeiro_auditoria (empresa_operadora_id, evento, usuario_id, detalhes)
  values (a.empresa_operadora_id, 'TELA_CRIADA_ASSINANTE', auth.uid(), jsonb_build_object('tela_id',v,'cliente_id',a.cliente_id));
  return v;
end $f$;

-- Diminuir a quantidade paga a partir da próxima mensalidade (nunca abaixo das telas criadas).
create or replace function public.studio_reduzir_telas(p_total int) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $f$
declare a public.studio_assinaturas; n int;
begin
  select * into a from public.studio_assinaturas where id = public.fn_minha_assinatura() for update;
  if not found then raise exception 'Assinatura não encontrada.'; end if;
  select count(*) into n from public.screens where cliente_id = a.cliente_id;
  if p_total is null or p_total < n or p_total > a.telas_contratadas then raise exception 'Exclua a tela antes de diminuir a quantidade.'; end if;
  update public.studio_assinaturas set telas_contratadas = p_total, updated_at = now() where id = a.id;
  return public.studio_meu_acesso();
end $f$;

create or replace function public.studio_cancelar_assinatura() returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $f$
declare a public.studio_assinaturas; v_ate date;
begin
  select * into a from public.studio_assinaturas where id = public.fn_minha_assinatura() for update;
  if not found then raise exception 'Assinatura não encontrada.'; end if;
  -- fatura do próximo mês já emitida e não paga: o acesso vale até o vencimento dela
  select min(f.competencia) into v_ate from public.studio_faturas f
   where f.assinatura_id = a.id and f.tipo = 'MENSALIDADE' and f.paga_em is null and f.cancelada_em is null;
  update public.contas_receber cr set status = 'CANCELADA' from public.studio_faturas f
   where f.conta_receber_id = cr.id and f.assinatura_id = a.id and f.paga_em is null and f.cancelada_em is null;
  update public.studio_faturas set cancelada_em = now() where assinatura_id = a.id and paga_em is null and cancelada_em is null;
  update public.studio_assinaturas set cancelada_em = now(), proximo_vencimento = coalesce(v_ate, proximo_vencimento),
    updated_at = now() where id = a.id;
  perform public.studio_rotina_mensalidades(a.id);
  return public.studio_meu_acesso();
end $f$;

-- Rotina de hora em hora: refaz liberação perdida, gera a cobrança do mês, bloqueia após a tolerância, encerra canceladas.
create or replace function public.studio_rotina_mensalidades(p_assinatura uuid default null) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $f$
declare r record; h date := public.fn_hoje_br(); v_ger int := 0; v_blo int := 0; v_can int := 0; v_nome text;
begin
  for r in select f.conta_receber_id from public.studio_faturas f join public.contas_receber cr on cr.id = f.conta_receber_id
            where f.paga_em is null and upper(cr.status) in ('PAGA','PAGO','CONCILIADA')
              and (p_assinatura is null or f.assinatura_id = p_assinatura) loop
    perform public.fn_mensalidade_quitar(r.conta_receber_id);
  end loop;

  -- pedido de tela não pago em 3 dias e primeira mensalidade abandonada há 15 dias: cancela sem bloquear nada
  for r in select f.id, f.conta_receber_id from public.studio_faturas f join public.studio_assinaturas a on a.id = f.assinatura_id
             join public.contas_receber cr on cr.id = f.conta_receber_id
            where f.paga_em is null and f.cancelada_em is null and (p_assinatura is null or a.id = p_assinatura)
              and coalesce(cr.valor_pago,0) = 0
              and ((f.tipo = 'TELAS' and cr.data_vencimento + 3 <= h)
                or (f.tipo = 'MENSALIDADE' and a.status in ('AGUARDANDO_PAGAMENTO','CANCELADA') and cr.data_vencimento + 15 <= h)) loop
    update public.contas_receber set status = 'CANCELADA' where id = r.conta_receber_id;
    update public.studio_faturas set cancelada_em = now() where id = r.id;
    v_can := v_can + 1;
  end loop;

  for r in select a.*, c.dias_antecedencia from public.studio_assinaturas a join public.studio_planos_config c using (empresa_operadora_id)
            where a.status = 'ATIVA' and a.cancelada_em is null and a.proximo_vencimento - c.dias_antecedencia <= h
              and (p_assinatura is null or a.id = p_assinatura)
              and not exists (select 1 from public.studio_faturas f where f.assinatura_id = a.id and f.tipo = 'MENSALIDADE' and f.paga_em is null and f.cancelada_em is null) loop
    perform public.fn_mensalidade_gerar(r.id, 'MENSALIDADE', greatest(r.proximo_vencimento, h));
    update public.studio_assinaturas set proximo_vencimento = public.fn_mensalidade_proximo_mes(r.proximo_vencimento, r.dia_ancora), updated_at = now() where id = r.id;
    v_ger := v_ger + 1;
  end loop;

  for r in select a.id, a.cliente_id, a.empresa_operadora_id, f.id fatura, f.conta_receber_id, f.valor, cr.data_vencimento
             from public.studio_assinaturas a join public.studio_planos_config c using (empresa_operadora_id)
             join public.studio_faturas f on f.assinatura_id = a.id and f.tipo = 'MENSALIDADE' and f.paga_em is null and f.cancelada_em is null
             join public.contas_receber cr on cr.id = f.conta_receber_id
            where a.status = 'ATIVA' and cr.data_vencimento + c.dias_tolerancia <= h
              and upper(cr.status) not in ('PAGA','PAGO','CONCILIADA','CANCELADA','CANCELADO')
              and (p_assinatura is null or a.id = p_assinatura) loop
    update public.studio_assinaturas set status = 'BLOQUEADA', updated_at = now() where id = r.id;
    perform public.fn_reavaliar_bloqueio_cliente(r.cliente_id);
    perform public.fn_avisar_cliente(r.cliente_id, r.empresa_operadora_id, 'MENSALIDADE_BLOQUEADA', 'Acesso bloqueado por atraso',
      'Sua mensalidade está em atraso. Pague o PIX e tudo volta na hora, sem perder nada.', 'CONTA_RECEBER', r.conta_receber_id, 'CRITICO', 'ALERTA');
    select nome_fantasia into v_nome from public.empresas where cliente_id = r.cliente_id limit 1;
    perform public.enfileirar_job(r.empresa_operadora_id, 'COLECTION_BLOQUEIO_MENSALIDADE',
      jsonb_build_object('conta_receber_id',r.conta_receber_id,'cliente_id',r.cliente_id,'cliente_nome',v_nome,'valor',r.valor,
        'vencimento',r.data_vencimento,'dias_em_atraso',h - r.data_vencimento),
      'mensalidade-bloqueio:' || r.conta_receber_id, 'ALTO', now(), 5);
    update public.studio_faturas set avisada_bloqueio_em = now() where id = r.fatura;
    v_blo := v_blo + 1;
  end loop;

  for r in select * from public.studio_assinaturas a where a.cancelada_em is not null and a.status <> 'CANCELADA'
              and (a.status <> 'ATIVA' or a.proximo_vencimento is null or a.proximo_vencimento <= h)
              and (p_assinatura is null or a.id = p_assinatura) loop
    update public.studio_assinaturas set status = 'CANCELADA', updated_at = now() where id = r.id;
    perform set_config('sobremidia.bloqueio_auto','on',true);
    update public.screens set is_active = false, bloqueada_por_inadimplencia = true, updated_at = now() where cliente_id = r.cliente_id and is_active;
    perform set_config('sobremidia.bloqueio_auto','',true);
  end loop;
  return jsonb_build_object('geradas',v_ger,'bloqueadas',v_blo,'pedidos_cancelados',v_can);
end $f$;

-- Dono: ver assinantes e mudar preços.
create or replace function public.studio_assinantes() returns table (
  id uuid, cliente text, email text, whatsapp text, status text, telas int, valor_mensal numeric, proximo_vencimento date, desde timestamptz, total_pago numeric)
language sql stable security definer set search_path = public, pg_temp as $f$
  select a.id, e.nome_fantasia::text, e.email::text, e.whatsapp::text, a.status, a.telas_contratadas,
         c.valor_studio + a.telas_contratadas * c.valor_tela, a.proximo_vencimento, a.created_at,
         (select coalesce(sum(f.valor),0) from public.studio_faturas f where f.assinatura_id = a.id and f.paga_em is not null)
    from public.studio_assinaturas a join public.studio_planos_config c using (empresa_operadora_id)
    left join lateral (select * from public.empresas x where x.cliente_id = a.cliente_id limit 1) e on true
   where public.fn_eh_owner_ou_admin() and a.empresa_operadora_id = public.get_user_empresa_operadora_id(auth.uid())
   order by a.created_at desc
$f$;
create or replace function public.studio_salvar_precos(p_studio numeric, p_tela numeric, p_dias int) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $f$
begin
  if not public.fn_eh_owner_ou_admin() then raise exception 'Só o dono pode mudar os preços.' using errcode = '42501'; end if;
  if p_studio is null or p_studio < 1 or p_tela is null or p_tela < 1 or p_dias is null then raise exception 'Preencha os valores.'; end if;
  update public.studio_planos_config set valor_studio = p_studio, valor_tela = p_tela, dias_tolerancia = p_dias, updated_at = now()
   where empresa_operadora_id = public.get_user_empresa_operadora_id(auth.uid());
  return public.studio_precos();
end $f$;

-- Travas de tela: só para quem tem assinatura do produto novo.
create or replace function public.fn_trg_screens_assinante() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $f$
declare v uuid;
begin
  if auth.uid() is null or coalesce(current_setting('sobremidia.tela_assinante',true),'') = 'on'
     or coalesce(current_setting('sobremidia.bloqueio_auto',true),'') = 'on' then return new; end if;
  v := public.fn_minha_assinatura();
  if v is null then return new; end if;
  if tg_op = 'INSERT' then
    raise exception 'Adicione a tela pela página Minhas telas.' using errcode = '42501';
  end if;
  if new.cliente_id is distinct from old.cliente_id or new.user_id is distinct from old.user_id
     or new.empresa_operadora_id is distinct from old.empresa_operadora_id
     or new.bloqueada_por_inadimplencia is distinct from old.bloqueada_por_inadimplencia
     or (new.is_active and not old.is_active and (old.bloqueada_por_inadimplencia
         or not exists (select 1 from public.studio_assinaturas where id = v and status = 'ATIVA'))) then
    raise exception 'Tela bloqueada por atraso ou cancelamento. Pague a mensalidade para voltar.' using errcode = '42501';
  end if;
  return new;
end $f$;
drop trigger if exists trg_screens_assinante_ins on public.screens;
create trigger trg_screens_assinante_ins before insert on public.screens for each row execute function public.fn_trg_screens_assinante();
drop trigger if exists trg_screens_assinante_upd on public.screens;
create trigger trg_screens_assinante_upd before update of is_active, bloqueada_por_inadimplencia, bloqueio_auto_liberado_em, cliente_id, user_id, empresa_operadora_id
  on public.screens for each row execute function public.fn_trg_screens_assinante();

-- Dias de tolerância: mensalidade usa a configuração (2); pedido de tela não pago nunca bloqueia; o resto continua em 4.
create or replace function public.fn_conta_tolerancia(p_conta uuid) returns int
language sql stable security definer set search_path = public, pg_temp as $f$
  select coalesce((select case when f.tipo = 'TELAS' then 36500 else c.dias_tolerancia end
                     from public.studio_faturas f join public.studio_assinaturas a on a.id = f.assinatura_id
                     join public.studio_planos_config c on c.empresa_operadora_id = a.empresa_operadora_id
                    where f.conta_receber_id = p_conta), 4)
$f$;

CREATE OR REPLACE FUNCTION public.fn_cliente_inadimplente_desde(p_cliente uuid)
 RETURNS date
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  SELECT min(cr.data_vencimento + public.fn_conta_tolerancia(cr.id))
    FROM public.contas_receber cr
   WHERE cr.cliente_id = p_cliente
     AND upper(coalesce(cr.status, '')) NOT IN ('PAGA', 'PAGO', 'CONCILIADA', 'CANCELADA', 'CANCELADO')
     AND coalesce(cr.saldo, cr.valor - coalesce(cr.valor_pago, 0)) > 0
     AND cr.data_vencimento + public.fn_conta_tolerancia(cr.id) <= (now() AT TIME ZONE 'America/Sao_Paulo')::date;
$function$;

CREATE OR REPLACE FUNCTION public.fn_reavaliar_bloqueio_cliente(p_cliente uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_desde date;
  v_bloq int := 0;
  v_reat int := 0;
  v_tenant uuid;
BEGIN
  IF p_cliente IS NULL THEN RETURN jsonb_build_object('status', 'SEM_CLIENTE'); END IF;
  PERFORM set_config('sobremidia.bloqueio_auto', 'on', true);
  v_desde := public.fn_cliente_inadimplente_desde(p_cliente);

  IF v_desde IS NOT NULL THEN
    UPDATE public.screens s
       SET is_active = false, bloqueada_por_inadimplencia = true, updated_at = now()
     WHERE s.cliente_id = p_cliente
       AND s.is_active IS TRUE
       AND (s.bloqueio_auto_liberado_em IS NULL
            OR s.bloqueio_auto_liberado_em < (v_desde::timestamp AT TIME ZONE 'America/Sao_Paulo'));
    GET DIAGNOSTICS v_bloq = ROW_COUNT;
  ELSE
    UPDATE public.screens s
       SET is_active = true, bloqueada_por_inadimplencia = false, updated_at = now()
     WHERE s.cliente_id = p_cliente
       AND s.bloqueada_por_inadimplencia;
    GET DIAGNOSTICS v_reat = ROW_COUNT;
  END IF;

  PERFORM set_config('sobremidia.bloqueio_auto', '', true);
  IF v_bloq > 0 OR v_reat > 0 THEN
    SELECT empresa_operadora_id INTO v_tenant FROM public.clientes WHERE id = p_cliente;
    INSERT INTO public.financeiro_auditoria (empresa_operadora_id, evento, usuario_id, detalhes)
    VALUES (v_tenant,
            CASE WHEN v_bloq > 0 THEN 'TELAS_BLOQUEADAS_INADIMPLENCIA' ELSE 'TELAS_REATIVADAS_PAGAMENTO' END,
            NULL,
            jsonb_build_object('cliente_id', p_cliente, 'bloqueadas', v_bloq, 'reativadas', v_reat, 'atraso_desde', v_desde));
    -- F-106: aviso ao cliente (um por evento/dia)
    PERFORM public.fn_avisar_cliente(
      p_cliente, v_tenant,
      CASE WHEN v_bloq > 0 THEN 'MIDIA_PAUSADA_' ELSE 'MIDIA_REATIVADA_' END || to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'YYYYMMDD'),
      CASE WHEN v_bloq > 0 THEN 'Sua mídia foi pausada' ELSE 'Sua mídia voltou ao ar' END,
      CASE WHEN v_bloq > 0 THEN 'Há fatura em atraso. Assim que o pagamento for confirmado, a mídia volta ao ar automaticamente.'
           ELSE 'Pagamento confirmado: suas telas foram reativadas.' END,
      'CLIENTE', p_cliente,
      CASE WHEN v_bloq > 0 THEN 'CRITICO' ELSE 'SUCESSO' END,
      CASE WHEN v_bloq > 0 THEN 'ALERTA' ELSE 'INFO' END);
  END IF;
  RETURN jsonb_build_object('status', 'OK', 'bloqueadas', v_bloq, 'reativadas', v_reat);
END;
$function$;

CREATE OR REPLACE FUNCTION public.studio_ai_escopo()
 RETURNS TABLE(empresa uuid, cliente uuid, admin boolean, pode boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select u.empresa_operadora_id,
         case when upper(coalesce(p.nome, '')) in ('ANUNCIANTE', 'CLIENTE') and not coalesce(u.is_owner, false) then u.cliente_id end,
         (coalesce(u.is_owner, false) or upper(coalesce(p.nome, '')) in ('OWNER', 'ADMIN') or public.has_role(u.id, 'admin'::app_role)),
         u.empresa_operadora_id is not null
         and not exists (select 1 from public.studio_assinaturas a where a.cliente_id = u.cliente_id and a.status <> 'ATIVA')
    from public.usuarios u left join public.perfis p on p.id = u.perfil_id
   where u.id = auth.uid();
$function$;

do $g$ declare r record; begin
  for r in select p.oid::regprocedure f, p.proname n from pg_proc p join pg_namespace s on s.oid = p.pronamespace
            where s.nspname = 'public' and p.proname in ('fn_hoje_br','fn_mensalidade_proximo_mes','fn_minha_assinatura','fn_mensalidade_gerar',
              'fn_mensalidade_quitar','fn_trg_mensalidade_paga','fn_conta_tolerancia','fn_trg_screens_assinante','studio_provisionar_cliente','studio_precos',
              'studio_meu_acesso','studio_mensalidade_a_pagar','studio_ativar_painel_telas','studio_contratar_telas','studio_criar_tela','studio_reduzir_telas',
              'studio_cancelar_assinatura','studio_rotina_mensalidades','studio_assinantes','studio_salvar_precos') loop
    execute format('revoke all on function %s from public, anon, authenticated', r.f);
    execute format('grant execute on function %s to service_role', r.f);
    if r.n like 'studio\_%' and r.n not in ('studio_provisionar_cliente','studio_rotina_mensalidades') then
      execute format('grant execute on function %s to authenticated', r.f);
    end if;
  end loop;
end $g$;
grant execute on function public.studio_precos() to anon;

select cron.schedule('studio-mensalidades', '5 * * * *', 'select public.studio_rotina_mensalidades()');
