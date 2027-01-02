-- CORRECAO 270104: a migration 20260514211523 revogou EXECUTE de notify_user
-- de `public` e `anon`, mas nunca reconcedeu a `authenticated`. A funcao e
-- chamada pelo frontend com o token do usuario em:
--   src/hooks/useNotifications.ts:79
--   src/hooks/ponto/useAbsences.ts:200
--   src/hooks/ponto/useTimeAdjustments.ts:194
-- Resultado: "permission denied for function notify_user" em notificacoes,
-- ausencias e ajustes de ponto.
--
-- notify_user e SECURITY DEFINER e ja decide internamente quem pode notificar
-- quem (self, admin, gestor do alvo, autor do feedback/avaliacao, ou
-- service_role), com validacao de tipo, tamanho e rate limit de 20/min.
-- Reconceder EXECUTE a `authenticated` restaura o frontend sem ampliar acesso:
-- quem nao tem vinculo recebe 'not authorized to notify this user'.
-- `anon` permanece sem EXECUTE.

GRANT EXECUTE ON FUNCTION public.notify_user(uuid, text, text, text, text) TO authenticated;