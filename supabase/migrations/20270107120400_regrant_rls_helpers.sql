-- CORRECAO 270104: reconcede EXECUTE das funcoes auxiliares de RLS e de auditoria.
--
-- Causa: 20260723153721_0470eb19 revoga EXECUTE de authenticated e PUBLIC, sem
-- nenhum GRANT de volta em nenhuma migration posterior (as 30 migrations
-- seguintes nao reconcedem nada). Sao elas:
--   has_role(uuid, app_role), is_manager_of(uuid, uuid), is_profile_related(uuid),
--   get_my_manager_id(), log_security_event(text, text, uuid, uuid, jsonb, jsonb)
--
-- Impacto medido no repo: 179 linhas de CREATE POLICY / USING / WITH CHECK
-- chamam public.has_role(...) e 17 chamam public.is_manager_of(...). Uma policy
-- que chama funcao sem EXECUTE falha com
--   ERROR: permission denied for function has_role
-- e o RLS inteiro cai para o usuario autenticado: as SELECT/INSERT/UPDATE/DELETE
-- protegidas por essas policies passam a devolver erro ou zero linhas mesmo para
-- admin. 20270105090000 (LGPD) chegou a criar log_own_security_event() como
-- contorno justamente porque reconheceu esse REVOKE -- o contorno permanece
-- valido e nao e afetado por esta migration.
--
-- O comentario de 20260514211556 lista explicitamente essas funcoes como
-- "necessarias para o frontend": get_my_email, has_role, log_security_event,
-- is_profile_related, get_my_manager_id, is_manager_of, notify_user,
-- replace_user_pinned. O REVOKE de 23/07 contraria a propria decisao anterior.
--
-- Nao ha escalada de privilegio: todas as 5 sao SECURITY DEFINER e checam
-- auth.uid() internamente; nenhuma aceita parametro arbitrario de outro usuario
-- que permita ler dado alheio (has_role/is_manager_of/is_profile_related/
-- get_my_manager_id recebem um uuid e devolvem booleano ou o proprio manager;
-- log_security_event grava log com _actor = auth.uid()).
--
-- As 4 funcoes de 20260723153819 (check_absence_overlap, sync_asset_status,
-- check_cleanup_staleness, enqueue_webhook) NAO sao reconcedidas: as tres
-- primeiras sao de trigger e rodam como dono, e enqueue_webhook foi restringida
-- a service_role deliberadamente em 20260723153615:26.

GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_manager_of(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_profile_related(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_manager_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.log_security_event(text, text, uuid, uuid, jsonb, jsonb) TO authenticated;
