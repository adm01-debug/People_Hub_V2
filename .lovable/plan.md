

## Botão admin para executar EXPLAIN do cleanup direto no painel

A funcionalidade já existe parcialmente: o card "Capturar EXPLAIN" em `CleanupDiagnosticsView` chama `runExplainNow('notification_rate_limits')` via RPC `explain_cleanup_rate_limits`. Falta tornar a ação **explícita por tabela** (hoje só dispara para `notification_rate_limits` num único botão genérico) e dar feedback visual mais claro do plano capturado sem precisar rolar até o histórico.

### Arquitetura

```text
CleanupDiagnosticsView ▸ card "Capturar EXPLAIN" (refeito)
   ├─ NativeSelect: tabela alvo
   │     ├─ notification_rate_limits  (default)
   │     └─ notification_rate_limit_hits
   ├─ Botão "Executar EXPLAIN agora"
   │     └─ runExplainNow(table) → RPC explain_cleanup_rate_limits(_table)
   ├─ Resultado inline (último plano capturado nesta sessão):
   │     ├─ PlanSummary (banner verde/amarelo já existente — Index Scan vs Seq Scan)
   │     ├─ stats: cutoff_used, total_cost, actual_time_ms, buffers hit/read
   │     └─ <details> com plan_text completo (collapsed por default)
   └─ Link "Ver histórico completo ↓" → âncora para o card de histórico abaixo
```

### Mudanças

**1. `src/components/audit/CleanupDiagnosticsView.tsx`**

- Substituir o botão único "Capturar EXPLAIN" por:
  - `NativeSelect` controlado (`useState<'notification_rate_limits' | 'notification_rate_limit_hits'>`).
  - Botão "Executar EXPLAIN agora" — desabilitado durante `isRunning`.
  - Estado local `lastExplain: CleanupExplainLogEntry | null` populado pelo retorno de `runExplainNow`.
- Bloco de resultado inline renderizado quando `lastExplain` existe:
  - `<PlanSummary entry={lastExplain} />` (componente já existe na view).
  - Grid 2-col com cutoff, total_cost, actual_time_ms, shared_buffers_hit, shared_buffers_read formatados.
  - `<details><summary>Plano completo (texto)</summary><pre>{plan_text}</pre></details>`.
  - Botão "Limpar" para resetar o `lastExplain` exibido.
- Após capturar com sucesso, também chamar `explainLog.reload()` para atualizar o histórico abaixo.
- Mensagem de não-admin já coberta pelo hook (`isAdmin === false` → não renderiza nada útil); manter empty state.

**2. Sem mudanças de DB**

- RPC `explain_cleanup_rate_limits(_table)` já aceita ambas as tabelas (`notification_rate_limits`, `notification_rate_limit_hits`) — confirmado pelo tipo do parâmetro em `runExplainNow`.
- Sem migração necessária.

**3. Teste de regressão `src/test/regressions/cleanup-explain-button.test.tsx`**

- Mock `explain_cleanup_rate_limits` retornando linha com `out_index_scan_used = true`.
- Render `<CleanupDiagnosticsView />` com mock de admin.
- Trocar select para `notification_rate_limit_hits`, clicar "Executar EXPLAIN agora".
- Verifica:
  - RPC chamada com `{ _table: 'notification_rate_limit_hits' }`.
  - Banner "Index Scan em uso ✓" aparece inline.
  - `plan_text` renderizado dentro de `<details>`.
- Caso erro RPC: toast destrutivo, sem `lastExplain` setado.

### Critérios de sucesso

- Admin escolhe a tabela e dispara EXPLAIN sem sair do painel.
- Resultado aparece imediatamente acima do histórico, com banner verde/amarelo indicando se o índice foi usado.
- Histórico recarrega automaticamente para refletir a nova entrada.
- Não-admin continua sem acesso à ação (RPC é `SECURITY DEFINER` admin-only).

### Detalhes técnicos

- `NativeSelect` (regra de projeto) — Radix Select banido.
- `runExplainNow` já retorna `CleanupExplainLogEntry | null` e já dispara toast — basta capturar o retorno em estado local.
- `PlanSummary` já existe no arquivo e aceita `CleanupExplainLogEntry` — reuso direto.
- `<details>` nativo evita dependência de Collapsible para um caso simples e read-only.

### Fora de escopo

- Permitir EXPLAIN de queries arbitrárias (escopo restrito ao cleanup das duas tabelas de rate limit).
- Diff lado-a-lado entre dois planos capturados (próxima iteração se necessário).
- Persistir a tabela escolhida em URL/localStorage (estado efêmero por sessão é suficiente).
- Auto-disparo programado de EXPLAIN (já existe captura sob demanda + histórico).

