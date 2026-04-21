

## Índice em `notification_rate_limits(window_start)`

Acelera o `DELETE FROM notification_rate_limits WHERE window_start < now() - interval '10 minutes'` executado por `cleanup_notification_rate_limits` (rodado pelo cron job periódico). Hoje a tabela tem PK composta `(user_id, window_start)`, mas não há índice que comece por `window_start` — o DELETE faz seq scan.

### Migração SQL

```sql
CREATE INDEX IF NOT EXISTS idx_nrl_window_start
  ON public.notification_rate_limits (window_start);
```

`CREATE INDEX IF NOT EXISTS` é idempotente. Sem `CONCURRENTLY` (não permitido dentro de migration transaction; a tabela é pequena e churn é alto, então o lock breve é aceitável).

### Validação pós-migração

- `EXPLAIN` mental: o planner passa a usar `Index Scan using idx_nrl_window_start` no `DELETE` do cleanup.
- Próxima execução do job `cleanup_notification_rate_limits` aparece no painel de cron (Configurações → Auditoria) com `duration_s` menor.

### Não escopo

- Não toca em `notification_rate_limit_hits` (já tem `created_at` em uso, mas volume baixo e cleanup roda só uma vez ao dia — sem ganho prático).
- Não altera a função `cleanup_notification_rate_limits` nem o agendamento do cron.
- Não mexe em RLS, código de aplicação ou tipos gerados.

