
-- organization-docs
CREATE POLICY "orgdocs read authenticated" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'organization-docs');
CREATE POLICY "orgdocs write admin" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'organization-docs' AND has_role(auth.uid(),'admin'));
CREATE POLICY "orgdocs update admin" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'organization-docs' AND has_role(auth.uid(),'admin'))
  WITH CHECK (bucket_id = 'organization-docs' AND has_role(auth.uid(),'admin'));
CREATE POLICY "orgdocs delete admin" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'organization-docs' AND has_role(auth.uid(),'admin'));

-- candidate-resumes (pasta por user_id: primeira pasta = uid)
CREATE POLICY "resumes read own or admin" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'candidate-resumes'
    AND (has_role(auth.uid(),'admin') OR (storage.foldername(name))[1] = auth.uid()::text));
CREATE POLICY "resumes write own" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'candidate-resumes' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "resumes update own" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'candidate-resumes' AND (storage.foldername(name))[1] = auth.uid()::text)
  WITH CHECK (bucket_id = 'candidate-resumes' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "resumes delete own or admin" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'candidate-resumes'
    AND (has_role(auth.uid(),'admin') OR (storage.foldername(name))[1] = auth.uid()::text));
