-- F-494: o painel do dono mostra os dias de tolerância já gravados. Aditivo: só a chave 'dias' na resposta.
-- Impacto no Player: nenhum. ROLLBACK: recriar studio_precos da 20261408.
create or replace function public.studio_precos() returns jsonb
language sql stable security definer set search_path = public, pg_temp as $f$
  select jsonb_build_object('studio', valor_studio, 'tela', valor_tela, 'aberto', cadastro_aberto, 'dias', dias_tolerancia)
    from public.studio_planos_config where empresa_operadora_id = '7d62aaec-e24d-4273-b257-867183cf658c'
$f$;
