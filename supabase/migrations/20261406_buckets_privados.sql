-- F-424 — Nenhuma pasta pública de dados de cliente.
-- Motivo: avatars, redes_sociais, screenshots e proof_of_play estavam públicas
--   (qualquer pessoa com o link, ou listando a pasta media sem login, via os arquivos).
-- O que muda:
--   * as 4 pastas viram privadas; o painel mostra por link temporário (src/lib/arquivoPrivado.ts)
--     e a função publicar-redes-sociais assina o link para a Meta (24 h);
--   * leitura só com login: avatars (qualquer usuário logado, inclusive cliente do portal),
--     redes_sociais (só dono/admin), screenshots e proof_of_play (dono/admin + quem já via a tela);
--   * pasta media: sai a leitura anônima ("Public Access", que permitia LISTAR tudo sem login);
--     fica leitura só para usuário logado. O link público dos arquivos continua igual.
--   * limite de tamanho e tipo de arquivo nas 4 pastas.
-- Aditivo/impacto no Player: o Player 5.7.10 só baixa media, campanhas_midia e escudos-times
--   pelo link público, que NÃO muda (pasta continua pública até o APK 593 substituir o 5.7.10).
--   screenshots/proof_of_play continuam aceitando envio do aparelho (políticas *_own intactas).
-- ROLLBACK:
--   update storage.buckets set public=true, file_size_limit=null, allowed_mime_types=null
--     where id in ('avatars','redes_sociais','screenshots','proof_of_play');
--   create policy "Public Access" on storage.objects for select to public using (bucket_id='media');
--   create policy avatars_public_read on storage.objects for select to public using (bucket_id='avatars');
--   drop policy if exists media_leitura_logado on storage.objects;
--   drop policy if exists avatars_leitura_logado on storage.objects;
--   drop policy if exists redes_leitura_gestao on storage.objects;
--   drop policy if exists scr_shot_leitura_gestao on storage.objects;
--   drop policy if exists pop_shot_leitura_gestao on storage.objects;

begin;

update storage.buckets set public = false, file_size_limit = 10485760,
  allowed_mime_types = array['image/png','image/jpeg','image/webp','image/gif']
  where id = 'avatars';
update storage.buckets set public = false, file_size_limit = 209715200,
  allowed_mime_types = array['image/png','image/jpeg','image/webp','video/mp4','video/quicktime']
  where id = 'redes_sociais';
update storage.buckets set public = false, file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg','image/png','image/webp']
  where id in ('screenshots','proof_of_play');

drop policy if exists "Public Access" on storage.objects;
drop policy if exists avatars_public_read on storage.objects;

drop policy if exists media_leitura_logado on storage.objects;
create policy media_leitura_logado on storage.objects for select to authenticated
  using (bucket_id = 'media');

drop policy if exists avatars_leitura_logado on storage.objects;
create policy avatars_leitura_logado on storage.objects for select to authenticated
  using (bucket_id = 'avatars');

drop policy if exists redes_leitura_gestao on storage.objects;
create policy redes_leitura_gestao on storage.objects for select to authenticated
  using (bucket_id = 'redes_sociais' and public.fn_eh_owner_ou_admin());

drop policy if exists scr_shot_leitura_gestao on storage.objects;
create policy scr_shot_leitura_gestao on storage.objects for select to authenticated
  using (bucket_id = 'screenshots' and public.fn_eh_owner_ou_admin());

drop policy if exists pop_shot_leitura_gestao on storage.objects;
create policy pop_shot_leitura_gestao on storage.objects for select to authenticated
  using (bucket_id = 'proof_of_play' and public.fn_eh_owner_ou_admin());

commit;
