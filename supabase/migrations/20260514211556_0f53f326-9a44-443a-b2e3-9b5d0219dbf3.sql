-- Revogar acesso de usuários autenticados para funções de infraestrutura/triggers
REVOKE EXECUTE ON FUNCTION public.recalc_training_rating() FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.seed_first_user_data() FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.get_rate_limit_hit_types() FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.audit_user_roles() FROM authenticated;
REVOKE EXECUTE ON FUNCTION public._cleanup_index_created_at() FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.audit_feedback_delete() FROM authenticated;
REVOKE EXECUTE ON FUNCTION public._cleanup_job_id() FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.notify_sensitive_action_burst(uuid, integer, integer) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.get_recent_sensitive_action_bursts(integer, integer) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.get_user_email(uuid) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.audit_profile_update_by_other() FROM authenticated;

-- As funções restantes são necessárias para o frontend:
-- get_my_email, has_role, log_security_event, is_profile_related, get_my_manager_id, is_manager_of, notify_user, replace_user_pinned
