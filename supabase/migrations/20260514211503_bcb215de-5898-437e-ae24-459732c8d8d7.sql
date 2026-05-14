-- Revogar execução pública de funções SECURITY DEFINER por padrão
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM public, anon;

-- Revogar especificamente usando as assinaturas exatas identificadas
REVOKE EXECUTE ON FUNCTION public.get_security_audit_log(integer, integer, text, text, text, text, text, timestamp with time zone, timestamp with time zone) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.get_security_audit_log(integer, integer) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.get_rate_limit_hits(integer, integer, text, timestamp with time zone, text, text, text) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.get_cron_job_history(bigint, integer) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.get_cron_failures_recent(integer) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.cleanup_notification_rate_limits(integer, integer, boolean) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.update_security_alert_settings(text, integer, integer, integer) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.log_security_event(text, text, uuid, uuid, jsonb, jsonb) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.get_user_email(uuid) FROM public, anon;

-- Garantir acesso apenas para autenticados para logar eventos (necessário para auditoria de ações de usuários)
GRANT EXECUTE ON FUNCTION public.log_security_event(text, text, uuid, uuid, jsonb, jsonb) TO authenticated;

-- Corrigir RLS na tabela notification_rate_limits
ALTER TABLE public.notification_rate_limits ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'notification_rate_limits' 
        AND policyname = 'Admins can view all rate limits'
    ) THEN
        CREATE POLICY "Admins can view all rate limits" 
        ON public.notification_rate_limits 
        FOR SELECT 
        USING (public.has_role(auth.uid(), 'admin'));
    END IF;
END $$;

DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'notification_rate_limits' 
        AND policyname = 'System can insert rate limits'
    ) THEN
        CREATE POLICY "System can insert rate limits" 
        ON public.notification_rate_limits 
        FOR INSERT 
        WITH CHECK (auth.uid() IS NOT NULL);
    END IF;
END $$;
