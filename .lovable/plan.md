

## Agenda unificada (treinamentos + 1:1s) com lembretes em D-7, D-3, D-1, D+0 e D+X

### Visão geral

Três entregas integradas:

1. **Página `/agenda`** — visão unificada de treinamentos pendentes (com `due_date`) e reuniões 1:1 agendadas, em formato lista cronológica + filtros.
2. **Edge function `notify-training-deadlines`** — substitui a `notify-training-due-soon` (que só fazia D-3). Dispara lembretes em D-7, D-3, D-1, D+0 e D+7 (atrasado) para aluno + gestor + admins.
3. **Edge function `notify-one-on-one-reminders`** — lembretes de 1:1 agendadas (D-1 e D+0 manhã) para manager e report.

### 1. Página `/agenda` — Agenda unificada

**Rota nova** em `App.tsx`, item de menu novo no `AppSidebar` ("Agenda", ícone `CalendarClock`), entre "Treinamentos" e "1:1".

**Layout**:

```text
┌─ Agenda ───────────────────────────────────────────────────────────┐
│  [Filtros: ▢ Treinamentos  ▢ 1:1  | Período: 30 dias ▾]            │
│                                                                     │
│  HOJE — qua, 23 abr 2026                                            │
│  ⏰ 14:00  1:1 com Maria Silva (30 min)              [Ver →]        │
│  📚       Treinamento "LGPD" — vence hoje            [Continuar →]  │
│                                                                     │
│  AMANHÃ — qui, 24 abr                                               │
│  📚       Treinamento "Excel Avançado" — vence em 1d                │
│                                                                     │
│  PRÓXIMOS 7 DIAS                                                    │
│  📅 seg 28, 10:00  1:1 com João Pereira                             │
│  📚 ter 29         Treinamento "Onboarding" — vence em 6d           │
│                                                                     │
│  ATRASADOS (3)                                                      │
│  ⚠ 📚 "Compliance" — venceu há 2 dias (35% concluído)               │
│  ⚠ 📅 1:1 com Ana — agendada há 3 dias, sem realizar                │
└─────────────────────────────────────────────────────────────────────┘
```

**Hook novo `useAgenda.ts`**:
- Fonte 1: `training_enrollments` do usuário com status ≠ `completed` + join `trainings(title, due_date)` filtrando `due_date IS NOT NULL`.
- Fonte 2: `one_on_ones` onde `manager_id = uid OR report_id = uid` com `status='scheduled'` nos últimos 30d e próximos 60d.
- Para admin, opção "Ver toda a empresa" — query sem filtro de usuário.
- Agrupa por buckets temporais: Hoje / Amanhã / Próximos 7 dias / Próximos 30 dias / Atrasados.
- Realtime: assina mudanças nas duas tabelas (canal único `agenda-rt-${uid}`).

**Componentes**:
- `src/pages/Agenda.tsx` — página com filtros + lista agrupada.
- `src/components/agenda/AgendaItem.tsx` — linha com ícone, título, descrição, data formatada PT-BR, badge de urgência, link.
- `src/components/agenda/AgendaGroup.tsx` — header de bucket + lista.

### 2. Edge function `notify-training-deadlines`

**Substitui** `notify-training-due-soon` (mantém o nome antigo redirecionando para o novo, ou deletamos e atualizamos cron).

**Lógica**:
- Calcula 5 datas-alvo: hoje+7, hoje+3, hoje+1, hoje, hoje-7.
- Para cada treinamento com `due_date IN (...)`:
  - Determina o marco (`D-7`, `D-3`, `D-1`, `D+0`, `D+7`).
  - Para cada `training_enrollment` ativo (`status IN ('not_started','in_progress')`):
    - **Notifica aluno** (sempre): `notify_user(enrollment.user_id, 'training', titleByMarker, message)`.
    - **Notifica gestor direto** se existir (`profiles.manager_id`): apenas em `D-1`, `D+0`, `D+7` (evita ruído em D-7/D-3).
    - **Notifica todos os admins** (`user_roles.role='admin'`): apenas em `D+0` e `D+7` (escalation real).
- Anti-spam: a RPC `notify_user` já tem dedupe de 60s + rate-limit por minuto, então re-execuções idempotentes no mesmo dia não criam duplicatas.

**Títulos por marco**:
- D-7: "Seu treinamento vence em 7 dias"
- D-3: "Seu treinamento vence em 3 dias"
- D-1: "⚠ Seu treinamento vence amanhã"
- D+0: "🚨 Seu treinamento vence hoje"
- D+7: "Treinamento vencido há 7 dias"

**Cron**: roda 1×/dia às 09:00 BRT (12:00 UTC) via `pg_cron`. Migração inclui `cron.schedule(...)`.

### 3. Edge function `notify-one-on-one-reminders`

**Lógica**:
- Janela: `scheduled_at` entre agora+23h e agora+25h (D-1) **OU** entre agora-1h e agora+2h (D+0 manhã).
- Para cada `one_on_one` com `status='scheduled'`:
  - Notifica `manager_id` e `report_id` com mensagem distinta:
    - D-1: "Lembrete: 1:1 com {outraPessoa} amanhã às {hora}"
    - D+0: "Hoje: 1:1 com {outraPessoa} às {hora}"
  - Link: `/one-on-one?id={meeting.id}`.

**Cron**: roda a cada 60min via `pg_cron`.

### Mudanças de arquivos

**Novos**:
- `src/pages/Agenda.tsx`
- `src/components/agenda/AgendaItem.tsx`
- `src/components/agenda/AgendaGroup.tsx`
- `src/hooks/useAgenda.ts`
- `supabase/functions/notify-training-deadlines/index.ts`
- `supabase/functions/notify-one-on-one-reminders/index.ts`

**Modificados**:
- `src/App.tsx` — registra rota `/agenda`.
- `src/components/layout/AppSidebar.tsx` — adiciona item "Agenda".
- `src/components/layout/global-search/buildPinnableMap.ts` — registra "Agenda" como rota pinnable.

**Migrações SQL** (uma só):
- Cron schedule para `notify-training-deadlines` (diário 12:00 UTC).
- Cron schedule para `notify-one-on-one-reminders` (a cada hora).
- Remove cron antigo de `notify-training-due-soon` se existir.

**Edge function antiga**:
- `notify-training-due-soon/index.ts` — manter por compatibilidade redirecionando para `notify-training-deadlines` (ou remover via `delete_edge_functions` + atualizar cron). **Decisão: remover**, já que o cron novo cobre o cenário antigo (D-3) e mais.

### Critérios de sucesso

- `/agenda` carrega com itens agrupados corretamente, ordenados por data, com bucket "Atrasados" em destaque visual (vermelho).
- Filtros (Treinamentos / 1:1) escondem/mostram seções; Período (7/30/60 dias) ajusta janela.
- Realtime: criar uma 1:1 ou matricular em treinamento atualiza a agenda sem reload.
- Edge function `notify-training-deadlines` chamada manualmente via curl com `x-cron-secret` cria notificações nos 3 destinatários para um treinamento com `due_date = hoje+3`.
- Edge function `notify-one-on-one-reminders` chamada manualmente cria notificações para manager e report de uma 1:1 agendada para amanhã.
- Rate-limit/dedupe da RPC `notify_user` evita notificações duplicadas se a função rodar 2x no mesmo dia.
- Sem regressão no Dashboard, no card de Treinamentos ou na página `/one-on-one`.

### Detalhes técnicos

- **Por que edge function única para treinamentos com 5 marcos?** Reduz overhead de cron e simplifica idempotência. A função processa todos os marcos em uma única execução diária.
- **Por que admin só em D+0 e D+7?** Notificar admin em D-7/D-3/D-1 gera ruído operacional sem ação clara. Em D+0 (vence hoje) e D+7 (vencido há semana) há sinal real.
- **Por que cron horário para 1:1?** Reuniões podem ser agendadas a qualquer hora; a janela ±1h em D+0 garante lembrete próximo ao horário real.
- **Auth nas edge functions**: ambas usam o padrão atual de `x-cron-secret` OU `Authorization: Bearer <SERVICE_ROLE_KEY>` (igual `notify-training-due-soon`).
- **Dedupe**: `notify_user` já faz dedupe de 60s no servidor por `(user_id, type, title, message)`. Como cada marco usa título distinto, não há colisão entre marcos no mesmo treinamento.
- **Fuso**: `due_date` é `date` (sem hora). Comparação feita em UTC dentro da edge function (`new Date(Date.UTC(...))`), igual ao código atual.

### Fora de escopo

- Visualização de calendário (mês/semana grid) — esta iteração entrega lista agrupada; calendário visual fica para depois.
- Notificação por email (Lovable Emails) — só notificações in-app via `notify_user`. Ativar email é trivial depois.
- Configuração por usuário dos marcos (preferências) — todos recebem todos os marcos; opt-out fica para depois.
- Snooze/dismiss de itens da agenda.
- Integração com calendário externo (Google/Outlook).
- Lembretes de PDI, objetivos ou ciclos de avaliação na agenda — só treinamentos + 1:1 nesta iteração.

