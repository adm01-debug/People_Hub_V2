-- CORRECAO 270104: policies de leitura publica sem clausula TO. Sem TO, o
-- Postgres aplica a policy a PUBLIC, o que inclui o papel `anon` (visitante
-- sem login). Trilhas de carreira e configuracoes de ponto nao sao dado
-- publico: sao dado interno de RH. Restringir a `authenticated` mantem o
-- comportamento para o app (todo acesso passa por login) e fecha o vazamento
-- para visitantes anonimos.

ALTER POLICY "Everyone can view career paths" ON public.career_paths
  TO authenticated;

ALTER POLICY "Everyone can view career steps" ON public.career_steps
  TO authenticated;

ALTER POLICY "Everyone can view configurations" ON public.time_configurations
  TO authenticated;