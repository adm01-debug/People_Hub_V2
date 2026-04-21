

## Endpoint admin para EXPLAIN ANALYZE do cleanup + logs persistidos

Permitir que admins capturem `EXPLAIN (ANALYZE, BUFFERS)` do `DELETE` de cleanup sob demanda, persistir cada execução do cleanup com métricas, e comparar planos antes/depois do índice em `window_start`.

### Arquitetura

```text
Configuracoes ▸ tab=audit ▸ view=cleanup-diagnostics (novo)
   ├─ botão "Capturar EXPLAIN agora"
   │     └─► RPC explain_cleanup_rate_limits(_dry_run=true)
   │            └─ EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) do DELETE em sub-tx ROLLBACK
   │
   ├─ botão "Executar cleanup com log"
   │     └─► RPC run_cleanup_rate_limits_logged()
   │            ├─ chama cleanup_notification_rate_limits()
   │            └─ INSERT em cleanup_run_log
   │
   └─ tabela de execuções históricas (cleanup_run_log)
         colunas: quando, tabela, linhas, batches, duração, índice_usado
```

### Mudanças

**1. Migração SQL**

- **Nova tabela `public.cleanup_run_log`**:
  - `id uuid PK`, `created_at timestamptz default now()`
  - `table_name text`, `deleted_rows bigint`, `batches_run int`, `duration_ms int`
  - `triggered_by uuid` (auth.uid() ou null para cron), `notes text`
  - RLS: SELECT só para admins; INSERT só via SECURITY DEFINER (policy `with check false`).
  - Índice em `created_at desc`.

- **Nova tabela `public.cleanup_explain_log`**:
  - `id uuid PK`, `created_at timestamptz default now()`
  - `target_table text`, `cutoff_used timestamptz`
  - `plan_json jsonb` (resultado de `EXPLAIN ... FORMAT JSON`)
  - `plan_text text` (versão textual para leitura rápida)
  - `index_scan_used bool` (extraído do plano), `total_cost numeric`, `actual_time_ms numeric`, `shared_buffers_hit bigint`, `shared_buffers_read bigint`
  - `triggered_by uuid`
  - RLS idêntica a `cleanup_run_log`.

- **Função `public.explain_cleanup_rate_limits(_table text default 'notification_rate_limits')`**:
  - `SECURITY DEFINER`, `search_path = public`, admin-only.
  - Calcula cutoff (10 min para `notification_rate_limits`, 30 dias para `notification_rate_limit_hits`).
  - Em sub-bloco `BEGIN ... EXCEPTION` com SAVEPOINT: roda `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) DELETE FROM ... WHERE ctid IN (SELECT ctid ... ORDER BY window_start LIMIT 1000 FOR UPDATE SKIP LOCKED)` capturando JSON em variável, depois `ROLLBACK TO SAVEPOINT` — **nada é deletado**.
  - Roda também `FORMAT TEXT` para versão legível.
  - Extrai do JSON: presença de `Index Scan` em `idx_nrl_window_start`, `Total Cost`, `Actual Total Time`, `Shared Hit Blocks`, `Shared Read Blocks`.
  - Insere em `cleanup_explain_log` e retorna a linha completa.

- **Função `public.run_cleanup_rate_limits_logged()`**:
  - Wrapper admin-only sobre `cleanup_notification_rate_limits()`.
  - Mede `clock_timestamp()` antes/depois, recebe a tabela de retorno (`table_name, deleted_rows, batches_run`), insere uma linha por tabela em `cleanup_run_log` com `triggered_by = auth.uid()`.
  - Retorna a mesma tabela.

- **Atualizar `cleanup_notification_rate_limits()` (já planejada)** para também aceitar opcional `_log boolean default false`. Quando chamada pelo cron, fica `true` → grava em `cleanup_run_log` com `triggered_by = null` (origem cron). Garante log contínuo sem precisar do wrapper.

- **Função `public.get_cleanup_run_log(_limit int default 50)`** e **`public.get_cleanup_explain_log(_limit int default 20)`**: SELECTs paginados admin-only para a UI consumir via `supabase.rpc`.

**2. Hooks**

- `src/hooks/useCleanupDiagnostics.ts`:
  - `useCleanupRunLog()` → entries + reload (paginação simples client-side).
  - `useCleanupExplainLog()` → entries + reload.
  - `runExplainNow(table)` → chama `explain_cleanup_rate_limits` e dá toast de sucesso.
  - `runCleanupNow()` → chama `run_cleanup_rate_limits_logged` e dá toast com nº de linhas removidas.

**3. Componente `src/components/audit/CleanupDiagnosticsView.tsx`**

- Botão "← Voltar" → `?tab=audit`.
- Card "Capturar EXPLAIN agora": dois botões (um por tabela: `notification_rate_limits` / `notification_rate_limit_hits`). Após captura, abre `<Sheet>` lateral com:
  - Banner verde/vermelho: "Index Scan em idx_nrl_window_start ✓" ou "Seq Scan ⚠".
  - Métricas: Total Cost, Actual Time (ms), Buffers Hit/Read.
  - `<pre>` com `plan_text` (rolável, fonte mono).
  - Link "Baixar JSON" → `Blob` do `plan_json`.
- Card "Executar cleanup agora (com log)": botão único + tabela das últimas 50 execuções (`get_cleanup_run_log`): timestamp relativo, tabela, linhas removidas, batches, duração, origem (cron / admin@email).
- Card "Histórico de EXPLAIN": tabela das últimas 20 capturas com badge Index/Seq Scan, custo, tempo real. Click abre o mesmo `<Sheet>` reutilizado para revisão. Permite **comparar duas linhas** via checkboxes (máx 2) → painel side-by-side mostrando deltas de custo/tempo/buffers (chave para validar "antes/depois do índice").

**4. Roteamento em `Configuracoes.tsx`**

- Estender o switch da aba `audit` para também aceitar `view=cleanup-diagnostics` → renderiza `<CleanupDiagnosticsView />`.
- `handleTabChange` já limpa `view` — nada a alterar.

**5. Botão de entrada**

- Em `RateLimitHitsTab.tsx`: adicionar botão `outline size-sm` no header "Diagnóstico de cleanup" → `setSearchParams({ tab: 'audit', view: 'cleanup-diagnostics' })`.

**6. Teste de regressão `src/test/regressions/cleanup-diagnostics.test.tsx`**

- Mock `explain_cleanup_rate_limits` retorna plano JSON com `Node Type: Index Scan` em `idx_nrl_window_start`.
- Render `CleanupDiagnosticsView`, clica botão de captura → verifica banner "Index Scan ✓".
- Mock segundo plano com `Seq Scan` → verifica banner ⚠ ao comparar.
- Mock `get_cleanup_run_log` com 3 linhas → verifica tabela renderiza linhas + duração formatada.

### Critérios de sucesso

- Admin captura EXPLAIN sem deletar nenhuma linha (verificar `count(*)` antes/depois iguais).
- Plano JSON e textual ficam persistidos para auditoria histórica.
- Comparação lado-a-lado mostra claramente: Index Scan substituiu Seq Scan, custo caiu de N para M, buffers lidos diminuíram.
- Cron grava cada execução em `cleanup_run_log` automaticamente — UI mostra ritmo real (a cada 5 min).
- Não-admin recebe estado vazio + mensagem padrão.

### Detalhes técnicos

- `EXPLAIN ... FORMAT JSON` em PL/pgSQL: usar `EXECUTE 'EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ' || dynamic_sql INTO plan_json` com `FOR UPDATE SKIP LOCKED` no DELETE para evitar conflitos com `notify_user`.
- SAVEPOINT: `SAVEPOINT explain_sp; … ; ROLLBACK TO SAVEPOINT explain_sp;` dentro da function. Como function roda em uma única transação, o ROLLBACK descarta os efeitos do DELETE mas mantém os INSERTs em `cleanup_explain_log` (feitos APÓS o rollback).
- Extração de `Index Scan` no JSON: navegar `plan_json->0->'Plan'` recursivamente procurando `Node Type IN ('Index Scan','Index Only Scan','Bitmap Index Scan')` com `Index Name = 'idx_nrl_window_start'`. Helper SQL `jsonb_path_query` cobre isso.
- `cleanup_run_log` tem retenção própria: adicionar limpeza no próprio `cleanup_notification_rate_limits` (apaga linhas >90 dias) — evita auto-crescimento descontrolado.

### Fora de escopo

- Diff visual gráfico dos planos (D3/treemap) — a comparação tabular já entrega o sinal.
- Disparar EXPLAIN automaticamente toda hora — usuário aciona quando quiser.
- Exportar relatório PDF da comparação.
- Capturar EXPLAIN de outras queries do sistema — escopo restrito ao cleanup.

