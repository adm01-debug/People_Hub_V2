

## Agendar `cleanup_notification_rate_limits` via pg_cron a cada 10 min

A função `public.cleanup_notification_rate_limits()` já existe e remove linhas com `window_start < now() - interval '10 minutes'`. Falta apenas agendar a execução periódica para garantir limpeza contínua, mesmo sem tráfego.

### Mudança

Migration única que:

1. Habilita as extensões `pg_cron` e `pg_net` no schema `extensions` (idempotente — `CREATE EXTENSION IF NOT EXISTS`).
2. Remove qualquer job pré-existente com o mesmo nome (defensivo, evita duplicidade em re-runs).
3. Agenda novo job `cleanup-notification-rate-limits` rodando a cada 10 minutos.

### SQL

```sql
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

-- Remove job antigo se existir (idempotência)
DO $$
DECLARE _jobid bigint;
BEGIN
  SELECT jobid INTO _jobid FROM cron.job WHERE jobname = 'cleanup-notification-rate-limits';
  IF _jobid IS NOT NULL THEN
    PERFORM cron.unschedule(_jobid);
  END IF;
END $$;

-- Agenda execução a cada 10 minutos
SELECT cron.schedule(
  'cleanup-notification-rate-limits',
  '*/10 * * * *',
  $$ SELECT public.cleanup_notification_rate_limits(); $$
);
```

### Validação

Após aplicar, rodar:
```sql
SELECT jobid, jobname, schedule, active
FROM cron.job
WHERE jobname = 'cleanup-notification-rate-limits';
```
Esperado: 1 linha, `active = true`, `schedule = '*/10 * * * *'`.

Em ~10 min, conferir histórico:
```sql
SELECT runid, job_pid, status, return_message, start_time, end_time
FROM cron.job_run_details
WHERE jobid = (SELECT jobid FROM cron.job WHERE jobname = 'cleanup-notification-rate-limits')
ORDER BY start_time DESC LIMIT 5;
```
Esperado: `status = 'succeeded'`.

### Não muda

- Função `cleanup_notification_rate_limits` (já existente, sem alteração).
- `notify_user`, RLS, schema das tabelas `notifications`/`notification_rate_limits`.
- Código frontend (zero impacto).

