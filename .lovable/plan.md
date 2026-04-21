

## Alertas para falhas de jobs agendados

Notificar todos os admins quando algum `cron.job_run_details` registrar status diferente de `succeeded` (e diferente de `running`/`starting`, que são transientes) nos últimos 10 minutos.

### Arquitetura

```text
pg_cron (a cada 5 min)
   └─► net.http_post → edge function `notify-cron-failures`
                          ├─ lê get_cron_failures_recent(_minutes=10)
                          ├─ para cada falha nova, chama notify_user
                          │  para cada admin (type='system')
                          └─ dedupe por (jobid, runid) já notificados
```

Dedupe é necessário porque a função roda a cada 5 min com janela de 10 min → mesma falha apareceria 2×. Usamos a coluna `link` da notificação no formato `cron-failure://{runid}` para checar duplicatas via SELECT antes de notificar.

### Mudanças

**1. Migração SQL — RPC `get_cron_failures_recent`**
- `STABLE SECURITY DEFINER`, `search_path = public, cron, pg_catalog`.
- Acesso permitido a admins **OU** quando chamada com role `service_role` (edge function).
- Retorna `runid, jobid, jobname, status, start_time, end_time, return_message` para `start_time > now() - _minutes` e `status NOT IN ('succeeded','running','starting')`.

**2. Edge function `supabase/functions/notify-cron-failures/index.ts`**
- Padrão idêntico a `notify-training-due-soon`: aceita `x-cron-secret` OU `Authorization: Bearer SERVICE_ROLE_KEY`.
- `verify_jwt = false` em `supabase/config.toml`.
- Fluxo:
  1. `admin.rpc('get_cron_failures_recent', { _minutes: 10 })`.
  2. Para cada falha: `SELECT id FROM notifications WHERE link = 'cron-failure://{runid}' LIMIT 1`. Se existe → skip.
  3. Buscar admins: `SELECT user_id FROM user_roles WHERE role = 'admin'`.
  4. Para cada admin × falha: `notify_user(_user_id, 'system', '⚠️ Job agendado falhou: {jobname}', '{status} — {return_message truncado a 500}', 'cron-failure://{runid}')`.
  5. Retorna `{ failures_found, notifications_sent, skipped_dupes, errors }`.

**3. Cron schedule (insert via tool, não migração — contém URL/anon key)**
```sql
select cron.schedule(
  'notify-cron-failures-every-5min',
  '*/5 * * * *',
  $$ select net.http_post(
    url:='https://ylwiaaelvwkdaocpojke.supabase.co/functions/v1/notify-cron-failures',
    headers:='{"Content-Type":"application/json","Authorization":"Bearer <ANON_KEY>"}'::jsonb,
    body:='{}'::jsonb
  ); $$
);
```

**4. UI — link clicável no `CronRunsTab`**
- Linhas com `status !== 'succeeded'` ganham borda esquerda destrutiva e tooltip já existente mostra `return_message` completo. Sem mudança de UX além disso — o alerta principal é a notificação no sino.

**5. Teste de regressão `src/test/regressions/cron-failure-notifications.test.ts`**
- Mock `supabase.rpc('get_cron_failures_recent')` retorna 1 falha.
- Mock `from('notifications').select(...).eq('link', ...)` retorna vazio (sem dupe).
- Verifica que `notify_user` foi chamado com `type='system'`, `link='cron-failure://{runid}'`, título contém jobname.
- Segundo cenário: link já existe → `notify_user` não é chamado.

### Critérios de sucesso

- Job falhando em produção gera ≤1 notificação por admin por `runid`.
- Notificações `system` aparecem no `NotificationsBell` (já suportado pelo enum).
- Janela rolante 10 min + execução 5 min = cobertura total sem gaps; dedupe garante não-duplicação.
- Limpar manualmente: dedupe sobrevive a reinício do cron porque vive em `notifications.link`.

### Fora de escopo

- E-mail / Slack — apenas notificação in-app por enquanto.
- Alertar em jobs `running` há muito tempo (stuck jobs) — outra iteração.
- Página dedicada de "alertas de infraestrutura" — admins consomem via sino + aba `CronRunsTab`.

