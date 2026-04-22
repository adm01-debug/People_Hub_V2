

## Agenda 1:1 — visão dia/semana com confirmação

Adicionar uma **agenda dedicada** ao módulo 1:1, com criação rápida de encontros, **confirmação por parte do liderado** e visualizações de **dia** e **semana** voltadas ao time de RH/gestores.

### Entrega

**1. Nova aba "Agenda" em `/one-on-one`**
Adicionada como primeira aba (antes de "Próximas"), reaproveitando `useOneOnOnesList` e `useOneOnOneMutations`. Layout em duas seções:
- **Seletor de visualização** (Dia / Semana) + navegação `‹ Hoje ›`.
- **Grade temporal** das reuniões agendadas no período.

```text
[ Dia | Semana ]   ‹  Sem 22–28 abr  ›   [+ Agendar 1:1]

Seg 22       Ter 23       Qua 24       Qui 25       Sex 26
─────────    ─────────    ─────────    ─────────    ─────────
09:00        14:00        ─            10:30        ─
 Maria        João          —          Ana, Pedro     —
 ✓ Confirm.   ⏳ Pend.                  ✓ Confirm.
```

**2. Confirmação de presença** (nova feature)
- Nova coluna `confirmed_at timestamptz` em `one_on_ones`.
- Botão **"Confirmar presença"** visível para `report_id` quando `status='scheduled'` e `confirmed_at IS NULL`.
- Badge de estado: `Confirmada` (verde) / `Aguardando confirmação` (amarelo) / `Atrasada` (vermelha, quando `scheduled_at < now`).
- Notificação automática para o gestor quando o liderado confirma (via `notify_user` RPC).

**3. Lista do dia (painel lateral)**
Card "Hoje" sempre visível na aba Agenda, mostrando reuniões em ordem cronológica com horário, contraparte, duração, status de confirmação e ação rápida (Confirmar / Realizar / Abrir).

**4. Criação rápida na grade**
Clicar em uma célula vazia (dia/hora) abre o `OneOnOneForm` pré-preenchido com a data/hora selecionada.

### Componentes (novos)

- `src/components/oneonone/AgendaView.tsx` — orquestra modo dia/semana, navegação e grade.
- `src/components/oneonone/AgendaWeekGrid.tsx` — grade Seg–Sex × faixas horárias (08–20h, slots de 30 min).
- `src/components/oneonone/AgendaDayList.tsx` — lista cronológica do dia selecionado.
- `src/components/oneonone/AgendaMeetingChip.tsx` — bloco visual da reunião na grade (cor por status).
- `src/components/oneonone/ConfirmAttendanceButton.tsx` — botão + estado otimista.

### Hooks / mutações

- `useOneOnOneMutations` ganha `confirmAttendance(id)` → `update one_on_ones set confirmed_at = now() where id = $1 and report_id = auth.uid()` + notificação ao gestor + `announceSuccess("Presença confirmada")` com delay 120 ms.
- `useOneOnOnesList` já retorna `meetings`; expor helpers `getByDay(date)` e `getByWeek(date)` derivados via `useMemo` no componente AgendaView (sem mudar o hook).

### Mudança de schema (migration)

```sql
alter table public.one_on_ones
  add column confirmed_at timestamptz null;

create index idx_one_on_ones_scheduled_at
  on public.one_on_ones (scheduled_at);
```

RLS atual já cobre `manager_id = auth.uid() OR report_id = auth.uid()`, então o liderado consegue executar o UPDATE de `confirmed_at`. Sem mudança de policy.

### Acessibilidade

- Grade com `role="grid"`, células com `role="gridcell"` e navegação por setas.
- Botão de confirmação dispara `announceSuccess` (assertive, 120 ms) seguindo o contrato do `LiveAnnouncer` documentado em `docs/a11y-assertive-announces.md`.
- Filtros e seletor de visão usam `NativeSelect` (regra do projeto).

### Detalhes técnicos

- Reuso total de realtime: a aba Agenda reage a INSERT/UPDATE/DELETE em `one_on_ones` automaticamente (canal já existe em `useOneOnOnesList`).
- Cálculo de semana: segunda-feira como início (pt-BR), via `date-fns` `startOfWeek({ weekStartsOn: 1 })`.
- Persistência da preferência de visão (Dia/Semana) em `user_view_preferences` com `view_key='oneonone-agenda'`.
- Sem novas dependências.

### Fora do escopo

- Sincronização com Google/Outlook Calendar (pode entrar em iteração futura via connector).
- Reagendamento drag-and-drop na grade (planejável depois; primeira versão usa "Editar" no chip).

