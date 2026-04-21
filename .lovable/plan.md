

## Painel de execuções do cron (últimos 60 min)

Adiciona um novo card admin-only na aba **Auditoria** de Configurações que mostra o histórico recente do `cron.job_run_details`, com filtros, contagens e duração média.

### Migração SQL

Schema `cron` não é exposto via PostgREST. Criar RPC `SECURITY DEFINER` em `public`:

```sql
CREATE OR REPLACE FUNCTION public.get_cron_run_details(_minutes int DEFAULT 60)
RETURNS TABLE (
  runid bigint, jobid bigint, jobname text, status text,
  start_time timestamptz, end_time timestamptz,
  duration_s numeric, return_message text
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, cron, pg_catalog
AS $$
  SELECT d.runid, d.jobid, j.jobname, d.status,
         d.start_time, d.end_time,
         EXTRACT(EPOCH FROM (d.end_time - d.start_time))::numeric AS duration_s,
         left(d.return_message, 500)
  FROM cron.job_run_details d
  LEFT JOIN cron.job j ON j.jobid = d.jobid
  WHERE d.start_time > now() - make_interval(mins => _minutes)
    AND public.has_role(auth.uid(), 'admin'::app_role)
  ORDER BY d.start_time DESC
  LIMIT 500;
$$;

REVOKE ALL ON FUNCTION public.get_cron_run_details(int) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_cron_run_details(int) TO authenticated;
```

Guard `has_role` dentro do `WHERE` garante que não-admins recebem zero linhas mesmo com SECURITY DEFINER.

### Hook `src/hooks/useCronRuns.ts` (novo)

- Espelha o padrão de `useRateLimitHits`: estado `entries/loading/error/isAdmin`, `reload()`.
- Chama `supabase.rpc("get_cron_run_details", { _minutes: 60 })`.
- Tipo `CronRunEntry { runid, jobid, jobname, status, start_time, end_time, duration_s, return_message }`.

### Componente `src/components/audit/CronRunsTab.tsx` (novo)

Estrutura idêntica a `AuditLogTab` (Card + filtros + Table + EmptyState).

**Header**: ícone `Clock` (lucide), título "Execuções de jobs agendados", descrição "Últimos 60 min de `cron.job_run_details`. Janela rolante.", botão Atualizar.

**Métricas agregadas** (3 mini-cards no topo do CardContent):
- Total de execuções
- % `succeeded` (badge verde se 100%, amarelo 90-99%, vermelho <90%)
- Duração média (segundos, 2 casas)

Calculadas via `useMemo` sobre `entries` filtradas.

**Filtros** (grid 2 colunas):
- `NativeSelect` jobname — opções derivadas de `entries` (distinct) + "Todos"
- `NativeSelect` status — opções: Todos / succeeded / failed / running / starting

**Tabela**: Quando (relativo pt-BR) · Job · Status (Badge: succeeded=default, failed=destructive, running=secondary, outros=outline) · Duração (`Xs` 2 casas) · Mensagem (truncada 80 chars, tooltip com texto completo via `title`).

Estados: loading (5 Skeletons), error, sem dados (EmptyState), sem filtro-match (EmptyState com "Limpar filtros").

### Integração `src/pages/Configuracoes.tsx`

Adicionar import e renderizar `<CronRunsTab />` dentro do `TabsContent value="audit"`, abaixo de `<RateLimitHitsTab />`.

### Não escopo

- Sem realtime (sem subscription — `cron.job_run_details` não publica via `supabase_realtime`). Refresh manual via botão.
- Sem janela configurável na UI nesta iteração (fixo em 60 min). Argumento `_minutes` da RPC fica disponível para uso futuro.
- Sem alertas/notifications de falha — apenas leitura.
- Sem testes automatizados nesta iteração (RPC depende de schema `cron` que mocks não cobrem).

