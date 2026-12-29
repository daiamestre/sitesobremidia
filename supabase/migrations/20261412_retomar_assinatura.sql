-- F-495: retomar assinatura cancelada desfazia a própria gravação (raise depois do update). Agora grava e devolve null.
-- Impacto no Player: nenhum. ROLLBACK: recriar studio_mensalidade_a_pagar da 20261408.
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
    return null;
  end if;
  return public.fn_mensalidade_gerar(a.id, 'MENSALIDADE', public.fn_hoje_br());
end $f$;
