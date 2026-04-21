

## Índice composto `(user_id, window_start)` em `notification_rate_limits`

Adicionar índice composto para suportar futuros cleanups/queries que filtrem por `user_id` + janela de tempo, mantendo o índice atual `idx_nrl_window_start` para o cleanup global por tempo.

### Arquitetura

```text
notification_rate_limits
   ├─ idx_nrl_window_start (existente)         ── usado pelo cleanup global por tempo
   └─ idx_nrl_user_window  (novo, composto)    ── suporta filtros (user_id, window_start)
                                                  e também queries só por user_id (prefix match)
```

### Mudanças

**1. Migração SQL**

- `CREATE INDEX IF NOT EXISTS idx_nrl_user_window ON public.notification_rate_limits (user_id, window_start DESC);`
  - Ordem das colunas: `user_id` primeiro (igualdade) → `window_start` segundo (range), padrão Postgres para queries `WHERE user_id = X AND window_start > Y`.
  - `DESC` em `window_start` favorece "últimas janelas do usuário" (padrão de queries de rate limit).
  - Cobre também buscas só por `user_id` via prefix match — não precisa de índice separado.
- Comentário SQL explicando o propósito (cleanup futuro por user_id + suporte a queries `notify_user`).
- `ANALYZE public.notification_rate_limits;` no fim para o planner atualizar estatísticas imediatamente.

**2. Atualização da view de diagnóstico**

- Em `CleanupDiagnosticsView` / `PlanSummary` (`src/components/audit/CleanupDiagnosticsView.tsx`):
  - Banner de detecção de Index Scan já procura `idx_nrl_window_start`. Estender para também aceitar `idx_nrl_user_window` como índice válido (mensagem ajustada para "Index Scan em uso ✓ (idx_nrl_window_start ou idx_nrl_user_window)").
  - Texto da mensagem de erro atualizado para citar ambos os índices esperados.

**3. Função SQL de extração de índice (se aplicável)**

- Se `explain_cleanup_rate_limits` faz parsing do `Index Name` (memória do plano anterior menciona `Index Name = 'idx_nrl_window_start'`), atualizar o regex/jsonb_path para aceitar qualquer um dos dois índices (`idx_nrl_window_start` OU `idx_nrl_user_window`) como sinal positivo de `index_scan_used = true`.

**4. Teste de regressão `src/test/regressions/notification-rate-limits-indexes.test.ts`**

- Mock de `pg_indexes`/RPC inspect: verifica que ambos os índices existem em `notification_rate_limits`.
- Mock de plano EXPLAIN com `Node Type: Index Scan` e `Index Name: idx_nrl_user_window` → verifica que `index_scan_used` é `true` e banner verde aparece.

### Critérios de sucesso

- `idx_nrl_user_window` existe em `notification_rate_limits` após a migração (verificável via `\d notification_rate_limits` ou `pg_indexes`).
- Cleanup atual (filtro só por `window_start`) continua usando `idx_nrl_window_start` — sem regressão de performance.
- Queries hipotéticas `WHERE user_id = X AND window_start > Y` passam a usar `idx_nrl_user_window` (verificável capturando EXPLAIN no painel quando o cleanup futuro existir).
- Tamanho da tabela continua aceitável: índice composto adiciona ~32 bytes/linha, mas o cleanup mantém a tabela enxuta (linhas >10min são removidas).

### Detalhes técnicos

- **Por que não substituir o índice atual?** O índice composto `(user_id, window_start)` **não** substitui eficientemente `(window_start)` — Postgres precisa varrer todos os `user_id` para filtros só por tempo. Manter ambos é a escolha correta.
- **Custo**: dois índices em uma tabela com retenção curta (10 min) custa MB, não GB. Inserts ficam ~10% mais lentos (negligível para o volume de rate limits).
- **`CONCURRENTLY`?** Não é necessário em migração — tabela é pequena (cleanup mantém <100k linhas). `CREATE INDEX` simples é instantâneo e seguro.
- **Memória do projeto**: anotar em `mem://design/cleanup-indexes` os dois índices e seus papéis, para que iterações futuras (cleanup por user_id, queries de auditoria por usuário) já saibam qual índice esperar.

### Fora de escopo

- Implementar agora o cleanup que filtra por `user_id` (índice é preparação — cleanup atual continua global por tempo).
- Reescrever queries em `notify_user` / hooks para tirar proveito imediato (não há ganho mensurável até haver query que case com o índice).
- Índice em `notification_rate_limit_hits (user_id, created_at)` — outra iteração se surgir necessidade.
- Benchmark sintético com pgbench — validação fica via painel de diagnóstico em produção.

