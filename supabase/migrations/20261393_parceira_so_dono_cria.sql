-- F-395: só o dono/ADM cria tela PARCEIRA (catálogo visível a todos os anunciantes).
-- Motivo: a trava trg_screens_parceira_protegida é só BEFORE UPDATE. Um anunciante (scr_insert_own)
--   ou gestor podia INSERIR tela com tipo_tela='PARCEIRA' e ela apareceria para todos os anunciantes,
--   quebrando a regra do dono: cada cliente vê só as próprias telas.
-- Aditivo: função e gatilho NOVOS, só BEFORE INSERT. Nada existente muda; nenhuma linha é alterada.
-- Impacto no Player: nenhum (Player não insere telas; pareamento e service_role têm auth.uid() nulo e passam).
-- ROLLBACK:
--   drop trigger if exists trg_screens_parceira_so_dono_cria on public.screens;
--   drop function if exists public.trg_fn_screens_parceira_so_dono_cria();

create or replace function public.trg_fn_screens_parceira_so_dono_cria()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(new.tipo_tela, '') <> 'PARCEIRA' then
    return new;
  end if;
  if auth.uid() is null
     or coalesce(current_setting('sobremidia.sistema', true), '') = 'on'
     or public.fn_eh_owner_ou_admin() then
    return new;
  end if;
  raise exception 'Só o dono ou ADM cria tela de ponto parceiro (F-395)' using errcode = '42501';
end;
$$;

drop trigger if exists trg_screens_parceira_so_dono_cria on public.screens;
create trigger trg_screens_parceira_so_dono_cria
  before insert on public.screens
  for each row execute function public.trg_fn_screens_parceira_so_dono_cria();
