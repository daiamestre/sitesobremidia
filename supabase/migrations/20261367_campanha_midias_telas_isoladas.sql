-- C1 + C2 (docs/studio-ai/EVOLUTION_BASELINE_2026.md) — criativos, telas e arquivos de campanha isolados por cliente.
-- Achado (simulação scripts/ops/teste-isolamento-campanhas.sql, 02/12/2026, banco vivo):
--   * campanha_midias / campanha_telas: as regras de 20261001 só olham a empresa; hoje NÃO vazam porque o EXISTS em
--     "campanhas" herda as regras restritivas de 20261293 (externo_so_o_proprio / so_o_proprio). Isso é frágil: se
--     alguém mexer em "campanhas", o vazamento volta. Esta migração deixa a regra EXPLÍCITA nas duas tabelas.
--   * storage campanhas_midia: a regra "Public Access to Campanhas Midia" deixava QUALQUER UM (até sem login) LISTAR
--     os arquivos de todas as campanhas pela API do storage. ANUNCIANTE/CLIENTE/PARCEIRO/GESTOR/REPRESENTANTE viam
--     o arquivo de campanha alheia (5 vazamentos na simulação).
--   * gravação no bucket já estava fechada no ar (pasta = id de campanha do próprio cliente) — mantida.
-- O que muda (só ACRESCENTA restrição; ninguém ganha acesso novo):
--   1. Regra RESTRITIVA nas duas tabelas: só linhas de campanha da própria empresa, e
--      perfil externo → só do próprio cliente; GESTOR/REPRESENTANTE → só o que criou ou da carteira dele.
--   2. Storage: leitura pela API (listar/baixar autenticado) só da pasta de campanha que o usuário enxerga.
--      O bucket CONTINUA PÚBLICO: a URL pública (/storage/v1/object/public/campanhas_midia/...) não passa por RLS e é
--      a que o Player recebe em fn_widget_campanha_dados (20261243) e o painel monta com getPublicUrl. Nada muda
--      para o Player nem para o widget de Publicidade.
--   3. Bucket aceita só imagem e vídeo (antes aceitava qualquer tipo de arquivo).
-- Impacto no Player: nenhum (não lê estas tabelas com login; lê pela RPC SECURITY DEFINER e pela URL pública).
--
-- ROLLBACK:
--   DROP POLICY IF EXISTS cmidias_so_campanha_visivel ON public.campanha_midias;
--   DROP POLICY IF EXISTS ctelas_so_campanha_visivel ON public.campanha_telas;
--   DROP POLICY IF EXISTS campanhas_midia_le_so_visivel ON storage.objects;
--   CREATE POLICY "Public Access to Campanhas Midia" ON storage.objects FOR SELECT USING (bucket_id = 'campanhas_midia');
--   UPDATE storage.buckets SET allowed_mime_types = NULL WHERE id = 'campanhas_midia';

-- Campanha que o usuário logado pode enxergar (mesma regra de "campanhas", escrita sem depender das regras dela).
CREATE OR REPLACE FUNCTION public.fn_campanha_visivel(p_campanha_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.campanhas c
     WHERE c.id = p_campanha_id
       AND (c.empresa_operadora_id = public.get_user_empresa_operadora_id(auth.uid())
            OR public.has_role(auth.uid(), 'admin'::public.app_role))
       AND (NOT public.fn_perfil_cliente_externo() OR c.cliente_id = public.get_user_cliente_id())
       AND (NOT public.fn_perfil_so_proprias_telas()
            OR c.created_by = auth.uid()
            OR c.cliente_id IN (SELECT public.fn_meus_clientes()))
  );
$$;
REVOKE ALL ON FUNCTION public.fn_campanha_visivel(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_campanha_visivel(uuid) TO authenticated;

-- 1. Tabelas: regra restritiva (soma-se às permissivas cmidias_* / ctelas_*).
DROP POLICY IF EXISTS cmidias_so_campanha_visivel ON public.campanha_midias;
CREATE POLICY cmidias_so_campanha_visivel ON public.campanha_midias AS RESTRICTIVE FOR ALL TO authenticated
  USING (public.fn_campanha_visivel(campanha_id))
  WITH CHECK (public.fn_campanha_visivel(campanha_id));

DROP POLICY IF EXISTS ctelas_so_campanha_visivel ON public.campanha_telas;
CREATE POLICY ctelas_so_campanha_visivel ON public.campanha_telas AS RESTRICTIVE FOR ALL TO authenticated
  USING (public.fn_campanha_visivel(campanha_id))
  WITH CHECK (public.fn_campanha_visivel(campanha_id));

-- 2. Storage: sem listagem pública; leitura pela API só da pasta (= id da campanha) visível ao usuário.
DROP POLICY IF EXISTS "Public Access to Campanhas Midia" ON storage.objects;
DROP POLICY IF EXISTS campanhas_midia_le_so_visivel ON storage.objects;
CREATE POLICY campanhas_midia_le_so_visivel ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'campanhas_midia'
    AND (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
    AND public.fn_campanha_visivel(((storage.foldername(name))[1])::uuid)
  );

-- 3. Bucket continua público (Player), mas só aceita imagem e vídeo.
UPDATE storage.buckets
   SET public = true,
       allowed_mime_types = ARRAY['image/png','image/jpeg','image/webp','image/gif','video/mp4','video/webm','video/quicktime']
 WHERE id = 'campanhas_midia';
