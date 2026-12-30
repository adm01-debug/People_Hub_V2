-- Bucket publico de avatares de perfil.
-- O bucket e publico (leitura por URL) porque os avatares aparecem na sidebar,
-- em cards de feedback, ranking e objetivos. Escrita fica restrita ao dono da pasta.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'avatars',
  'avatars',
  true,
  2097152,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE
  SET public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Leitura: bucket publico, qualquer usuario autenticado (avatares sao dado de diretorio).
DROP POLICY IF EXISTS "Avatares sao publicos para leitura" ON storage.objects;
CREATE POLICY "Avatares sao publicos para leitura"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'avatars');

-- Escrita: apenas na propria pasta <auth.uid()>/...
DROP POLICY IF EXISTS "Usuario envia o proprio avatar" ON storage.objects;
CREATE POLICY "Usuario envia o proprio avatar"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'avatars'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "Usuario atualiza o proprio avatar" ON storage.objects;
CREATE POLICY "Usuario atualiza o proprio avatar"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'avatars'
  AND (storage.foldername(name))[1] = auth.uid()::text
)
WITH CHECK (
  bucket_id = 'avatars'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Exclusao: o dono da pasta ou um administrador (moderacao de conteudo).
DROP POLICY IF EXISTS "Usuario ou admin exclui avatar" ON storage.objects;
CREATE POLICY "Usuario ou admin exclui avatar"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'avatars'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR public.has_role(auth.uid(), 'admin')
  )
);
