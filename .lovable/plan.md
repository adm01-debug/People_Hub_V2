

## Dashboard de jobs `pg_cron` ativos

Adiciona um card admin-only acima do `CronRunsTab` mostrando os jobs agendados (`cron.job`) com status (ativo/inativo), schedule e o resultado da última execução de cada um.

### Migração SQL

`cron.job` também não é exposto via PostgREST. Criar RPC `SECURITY DEFINER`:

```sql
CREATE OR REPLACE FUNCTION public.get_cron_jobs_status()
RETURNS TABLE (
  jobid bigint,
  jobname text,
  schedule text,
  active boolean,
  command text,
  last_status text,
  last_start_time timestamptz,
  last_duration_s numeric,
  last_message text
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, cron, pg_catalog
AS $$
  SELECT
    j.jobid,
    j.jobname,
    j.schedule,
    j.active,
    left(j.command, 300) AS command,
    last.status AS last_status,
    last.start_time AS last_start_time,
    EXTRACT(EPOCH FROM (last.end_time - last.start_time))::numeric AS last_duration_s,
    left(last.return_message, 300) AS last_message
  FROM cron.job j
  LEFT JOIN LATERAL (
    SELECT d.status, d.start_time, d.end_time, d.return_message
    FROM cron.job_run_details d
    WHERE d.jobid = j.jobid
    ORDER BY d.start_time DESC
    LIMIT 1
  ) last ON true
  WHERE public.has_role(auth.uid(), 'admin'::app_role)
  ORDER BY j.active DESC, j.jobname ASC;
$$;

REVOKE ALL ON FUNCTION public.get_cron_jobs_status() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_cron_jobs_status() TO authenticated;
```

### Hook `src/hooks/useCronJobs.ts` (novo)

Espelha `useCronRuns`. Estado `jobs/loading/error/isAdmin`, `reload()`. Tipo `CronJobStatus { jobid, jobname, schedule, active, command, last_status, last_start_time, last_duration_s, last_message }`.

### Componente `src/components/audit/CronJobsTab.tsx` (novo)

**Header**: ícone `Calendar`, título "Jobs agendados (pg_cron)", descrição "Visão geral dos jobs registrados em `cron.job` e o resultado da última execução de cada um.", botão Atualizar.

**Métricas** (3 mini-cards):
- Total de jobs
- Ativos (badge verde)
- Última falha (timestamp relativo do `last_start_time` mais recente com `last_status='failed'`, ou "—")

**Tabela**:
| Job | Schedule | Ativo | Última execução | Status | Duração | Mensagem |
|---|---|---|---|---|---|---|
| `jobname` (mono) | `schedule` (mono) | Badge `Sim`/`Não` (default/outline) | relativo pt-BR ou "—" | Badge (succeeded=default, failed=destructive, running=secondary, outros=outline) | `Xs` | truncada 80 + tooltip |

Estados: loading (5 Skeletons), error, sem jobs (EmptyState "Nenhum job agendado").

Linha do `command` disponível em tooltip da célula `Job` (full text) — útil para auditar qual SQL/RPC roda.

### Integração `src/pages/Configuracoes.tsx`

Renderizar `<CronJobsTab />` dentro do `TabsContent value="audit"`, **antes** de `<CronRunsTab />`. Ordem final: AuditLog · RateLimitHits · **CronJobs (novo)** · CronRuns.

### Não escopo

- Sem realtime (cron não publica). Refresh manual.
- Sem habilitar/desabilitar/desagendar jobs pela UI (apenas leitura).
- Sem histórico além do "último" — para histórico use o painel `CronRunsTab` já existente.
- Sem testes automatizados (depende de schema `cron`).

