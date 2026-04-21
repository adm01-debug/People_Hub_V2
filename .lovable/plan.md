

## Tela de Histórico por Job (`/configuracoes?tab=audit&view=job-history`)

Nova visualização admin para drill-down em um job específico: selecionar `jobname` → ver linha do tempo completa de execuções, com filtros, métricas e link para o `runid` no `CronRunsTab`.

### Arquitetura

```text
CronJobsTab (lista de jobs)
   │
   ├─► botão "Ver histórico" em cada linha
   │     navega para /configuracoes?tab=audit&view=job-history&jobid={jobid}
   │
JobHistoryView (novo componente)
   ├─ select jobname (carrega via get_cron_jobs_status)
   ├─ filtro de janela (1h / 6h / 24h / 7d)
   ├─ métricas: total, % succeeded, duração média/p95, última falha
   ├─ Timeline (lista vertical com bullets coloridos por status)
   │   └─ cada item: timestamp, duração, badge status, return_message truncado
   │       + botão "Investigar" → ?tab=audit&view=runs&runid={runid}
   └─ usa nova RPC get_cron_job_history(_jobid, _minutes)
```

### Mudanças

**1. Migração SQL — RPC `get_cron_job_history`**
- `STABLE SECURITY DEFINER`, `search_path = public, cron, pg_catalog`.
- Apenas admins.
- Args: `_jobid bigint`, `_minutes int default 1440` (24h).
- Retorna mesmas colunas de `get_cron_run_details` mas filtrado por `jobid` específico, sem o limite de 60 min hard-coded. Limite 1000 linhas.

**2. Hook `src/hooks/useCronJobHistory.ts`**
- Padrão idêntico a `useCronRuns`: `supabase.rpc('get_cron_job_history', { _jobid, _minutes })`.
- Retorna `{ entries, loading, error, isAdmin, reload }`.

**3. Componente `src/components/audit/JobHistoryView.tsx`**
- Lê `jobid` e `minutes` de `useSearchParams`.
- Header com `NativeSelect` de jobs (carregado de `useCronJobs`) + select de janela (1h, 6h, 24h, 7d).
- Cards de métricas (mesma estrutura visual do `CronRunsTab`): total, % succeeded (badge colorido), duração média, duração p95, última falha (timestamp relativo + jobname).
- **Timeline visual**: lista vertical com:
  - Bullet circular colorido (verde succeeded, vermelho failed, cinza outros) com linha conectora à esquerda.
  - Coluna direita: timestamp absoluto + relativo, badge status, duração mono, return_message truncado a 120 chars com tooltip completo.
  - Botão "Investigar" (variant outline, size sm) que navega para `?tab=audit&view=runs&runid={runid}` — preserva o `view=runs` para cair no `CronRunsTab` com highlight existente.
- Botão "Voltar" no topo navega para `?tab=audit` (limpa `view`/`jobid`).
- EmptyState quando sem execuções na janela.

**4. Roteamento por query param em `Configuracoes.tsx`**
- Ler `view` (`runs` default | `job-history`) na aba `audit`.
- Quando `view=job-history` && admin → renderizar `<JobHistoryView />` no lugar dos 4 cards atuais.
- Quando `view=runs` ou ausente → manter layout atual (`AuditLogTab`, `RateLimitHitsTab`, `CronJobsTab`, `CronRunsTab`).
- `handleTabChange` limpa `view`, `jobid`, `runid` ao trocar de aba.

**5. Botão "Ver histórico" em `CronJobsTab.tsx`**
- Adicionar coluna "Ações" com botão `outline size-sm` History icon → seta `?tab=audit&view=job-history&jobid={jobid}` via `setSearchParams`.

**6. Link cruzado no `CronRunsTab.tsx`**
- No header da tabela ou no jobname de cada linha, adicionar pequeno botão/link "histórico deste job" que aponta para `?view=job-history&jobid={jobid}`.

**7. Teste de regressão `src/test/regressions/job-history-view.test.tsx`**
- Mock `get_cron_job_history` retorna 3 execuções (1 failed, 2 succeeded).
- Verifica: timeline renderiza 3 itens; métricas calculam 66% succeeded; botão "Investigar" tem `href`/onClick correto contendo `runid={id}&view=runs`.
- Verifica: select de jobname muda URL e re-fetcha.

### Layout da timeline

```text
●─── 14:32:05 (há 3 min)             [succeeded]  0.42s
│    "OK — sent 0 notifications"
│    [Investigar →]
│
●─── 14:27:01 (há 8 min)             [failed]     1.20s
│    "ERROR: rate limit exceeded for user_id=…"
│    [Investigar →]
│
●─── 14:22:00 (há 13 min)            [succeeded]  0.38s
     "OK — sent 2 notifications"
     [Investigar →]
```

Bullet usa `bg-green-500` / `bg-destructive` / `bg-muted-foreground`. Linha conectora `border-l-2 border-border`.

### Critérios de sucesso

- Admin clica "Ver histórico" em qualquer job → tela carrega timeline em <1s para janela de 24h.
- Mudar janela (1h → 7d) re-fetcha sem recarregar página.
- Métricas (% succeeded, p95) batem com cálculo manual sobre as linhas exibidas.
- Botão "Investigar" leva ao `CronRunsTab` com a linha correta destacada (highlight já implementado).
- Não-admin recebe estado vazio com mensagem "apenas administradores".

### Fora de escopo

- Gráfico de duração ao longo do tempo (linha/barra) — segunda iteração.
- Comparação entre jobs lado-a-lado.
- Export CSV das execuções.
- Filtro por status dentro do histórico (já dá para ler visualmente; pode vir depois).

