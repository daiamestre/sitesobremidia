-- F-493: aviso de bloqueio por atraso (e-mail + WhatsApp) da mensalidade do Studio/telas.
-- Motivo: a rotina enfileirava 'COLLECTION_...' e o billing-worker só consome 'COLECTION%' (grafia da fila);
-- o aviso nunca sairia. Aditivo: 1 evento, 1 modelo de e-mail e a grafia certa na rotina (só o nome muda).
-- Impacto no Player: nenhum.
-- ROLLBACK: delete from comunicacao_templates where template_key='mensalidade_bloqueio';
--   delete from comunicacao_eventos_catalogo where event_name='COLECTION_BLOQUEIO_MENSALIDADE';
--   recriar studio_rotina_mensalidades da 20261408.
do $m$
declare d text;
begin
  select pg_get_functiondef(oid) into d from pg_proc where proname='studio_rotina_mensalidades' and pronamespace='public'::regnamespace;
  if position('COLLECTION_BLOQUEIO_MENSALIDADE' in d) > 0 then
    execute replace(d, 'COLLECTION_BLOQUEIO_MENSALIDADE', 'COLECTION_BLOQUEIO_MENSALIDADE');
  end if;
end $m$;

insert into public.comunicacao_eventos_catalogo (event_name, domain, descricao, canais_habilitados, template_key_padrao, prioridade, max_tentativas, backoff_segundos, tenant_scope, ativo)
select 'COLECTION_BLOQUEIO_MENSALIDADE', domain, 'Mensalidade em atraso: acesso e telas bloqueados', canais_habilitados, 'mensalidade_bloqueio', 'CRITICO', max_tentativas, backoff_segundos, tenant_scope, true
  from public.comunicacao_eventos_catalogo where event_name='COLECTION_OVERDUE_C1'
   and not exists (select 1 from public.comunicacao_eventos_catalogo where event_name='COLECTION_BLOQUEIO_MENSALIDADE');

insert into public.comunicacao_templates (empresa_operadora_id, template_key, event_name, canal, assunto, corpo, variaveis, versao, status)
select null, 'mensalidade_bloqueio', 'COLECTION_BLOQUEIO_MENSALIDADE', 'email', 'Seu acesso foi bloqueado: mensalidade em atraso',
  replace(replace(replace(corpo, 'Fatura em atraso</h1>', 'Acesso bloqueado por atraso</h1>'),
    'Não identificamos o pagamento da fatura abaixo, vencida há {{dias_em_atraso}} dias.',
    'Sua mensalidade está com {{dias_em_atraso}} dias de atraso. Por isso o Studio e as suas telas foram bloqueados.'),
    'Regularize o quanto antes. Se já pagou, responda este e-mail com o comprovante para conferirmos.',
    'Nada foi apagado. Assim que o PIX for confirmado, tudo volta na hora, sozinho.'),
  variaveis, 1, 'ACTIVE'
  from public.comunicacao_templates where template_key='collection_overdue' and canal='email' and status='ACTIVE'
   and not exists (select 1 from public.comunicacao_templates where template_key='mensalidade_bloqueio');
