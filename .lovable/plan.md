

## Banner admin-only de jobs com falha recente em CronJobsTab

Banner destacado no topo da tabela de jobs que detecta automaticamente execuções falhadas dentro de uma janela configurável e oferece atalho para a linha do job correspondente.

### Arquitetura

```text
CronJobsTab
   ├─ NativeSelect "Janela" (15/30/60/120 min, default 60)
   ├─ FailedJobsBanner (renderiza só se há falhas na janela)
   │     ├─ AlertCircle vermelho + "{N} job(s) com falha nos últimos {X} min"
   │     ├─ Lista compacta: jobname · há quanto tempo · status
   │     └─ Botão "Ir para linha" por item → scroll + highlight temporário
   └─ Tabela existente (com filtros já implementados)
         └─ TableRow recebe ref + classe ring-2 ring-destructive quando highlighted
```

### Mudanças

**`src/components/audit/CronJobsTab.tsx`**

- Estado novo:
  - `failedWindowMin: number` — janela em minutos (default 60), via `NativeSelect`.
  - `highlightedJobId: number | null` — id do job destacado temporariamente.
  - `rowRefs: Map<number, HTMLTableRowElement>` via `useRef`.
- Cálculo derivado em `useMemo`:
  - `recentFailures = jobs.filter(j => j.last_status === 'failed' && j.last_start_time && (now - parseISO(j.last_start_time) < failedWindowMin*60_000))`.
  - Ordenado por `last_start_time` desc.
- Banner renderizado **acima** da toolbar de filtros quando `recentFailures.length > 0`:
  - Variant destrutivo (`Alert` do shadcn ou div com `border-destructive bg-destructive/10`).
  - Título: `⚠ {N} job(s) falharam nos últimos {X} min`.
  - Lista (max 5 visíveis, "+N mais" se exceder): cada item com `jobname` (mono), `safeFormatDistanceToNow` e botão "Ir para linha".
  - Botão "Ir para linha" chama `goToJob(jobid)`:
    1. Limpa filtros conflitantes (busca, "apenas ativos") se o job não passa pelos filtros atuais — caso contrário a linha não existe no DOM.
    2. `rowRefs.get(jobid)?.scrollIntoView({ behavior: 'smooth', block: 'center' })`.
    3. `setHighlightedJobId(jobid)` + `setTimeout(() => setHighlightedJobId(null), 2500)`.
- `NativeSelect` "Janela de detecção" ao lado do título do banner (15/30/60/120 min).
- `<TableRow>` recebe `ref={(el) => { if (el) rowRefs.current.set(j.jobid, el); }}` e `className={cn(..., highlightedJobId === j.jobid && "ring-2 ring-destructive ring-offset-2 transition-shadow")}`.
- Banner é **admin-only** automaticamente: o componente todo já só renderiza para admin (early return quando `!isAdmin`). Sem checagem extra necessária.

A11y:
- Banner com `role="alert"` e `aria-live="polite"`.
- Botão "Ir para linha" com `aria-label="Ir para a linha do job {jobname}"`.
- Linha destacada recebe `tabIndex={-1}` temporariamente + `.focus()` após scroll para que leitores de tela anunciem o contexto.

### Critérios de sucesso

- Quando há ≥1 job com `last_status='failed'` e `last_start_time` dentro da janela, o banner aparece automaticamente no topo.
- Mudar a janela (15→30→60→120) recalcula a lista em tempo real.
- Clicar "Ir para linha" rola até a linha, aplica destaque visual de ~2.5s e dá foco.
- Se filtros ativos esconderiam a linha, eles são limpos automaticamente para garantir visibilidade.
- Sem falhas recentes: banner não renderiza (zero ruído visual).
- Não-admin não vê nada (já coberto pelo early return existente).

### Detalhes técnicos

- `NativeSelect` (regra do projeto, Radix Select banido).
- Detecção 100% client-side sobre o array já carregado por `useCronJobs` — sem nova RPC ou query.
- Janela em ms calculada com `Date.now() - parseISO(last_start_time).getTime()`; usa `safeFormatDistanceToNow` para texto humano.
- `Map` de refs sobrevive a re-renders via `useRef(new Map())`; entradas órfãs são aceitáveis (job pode sumir entre reloads, mas o `Map` é descartado a cada unmount).
- Sem persistência de janela em URL/localStorage — estado exploratório efêmero, consistente com os outros filtros.

### Fora de escopo

- Notificação push/in-app quando uma falha nova surge (já coberto pela edge `notify-cron-failures`).
- Filtrar a tabela apenas pelas falhas recentes (banner já lista; tabela permanece visão completa).
- Persistir janela escolhida (próxima iteração se houver demanda).
- Snooze/dismiss do banner — banner é informativo e auto-some quando falhas saem da janela.

