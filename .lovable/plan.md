

## Correção de shift de fuso em datas `YYYY-MM-DD`

### Causa raiz

`new Date("2026-04-22")` é parseado como **UTC** (meia-noite UTC = 21h do dia 21 em UTC-3). `toLocaleDateString` então mostra **21/04** em vez de 22/04. O padrão correto (já usado em `ObjectiveCard`) é forçar componente local: `new Date("2026-04-22" + "T00:00:00")`.

Datas vindas do backend como `timestamptz` (ex.: `created_at`, `completed_at`, `scheduled_at`) **não têm o problema** — elas já vêm com offset. O bug é exclusivo de colunas `date` (string `YYYY-MM-DD`).

### Solução: helper centralizado

Adicionar em `src/lib/dates.ts`:

```ts
/** Converte string "YYYY-MM-DD" (coluna `date` do Postgres) para Date local,
 *  evitando shift de fuso causado por parsing UTC de ISO date-only. */
export function parseLocalDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  // Aceita "YYYY-MM-DD" e "YYYY-MM-DDTHH:..." — só ancora se for date-only.
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const d = new Date(dateOnly ? `${value}T00:00:00` : value);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Atalho: parseLocalDate + toLocaleDateString("pt-BR"). */
export function formatLocalDateBR(
  value: string | null | undefined,
  options?: Intl.DateTimeFormatOptions,
  fallback = "—"
): string {
  const d = parseLocalDate(value);
  return d ? d.toLocaleDateString("pt-BR", options) : fallback;
}
```

### Sites a corrigir (colunas `date` apenas)

| Arquivo | Linha | Campo | Fix |
|---|---|---|---|
| `src/components/clima/SurveyCard.tsx` | 58 | `survey.end_date` | usar `formatLocalDateBR` |
| `src/components/pdi/PDIPlanCard.tsx` | 41, 77, 78, 174 | `plan.start_date`, `plan.end_date`, `a.due_date` | `formatLocalDateBR` + `parseLocalDate` no `overdue` |
| `src/components/pdi/PDITimeline.tsx` | 28, 36, 71 | `a.due_date` | `parseLocalDate` (compare e exibe) |
| `src/components/oneonone/ActionsList.tsx` | 43 | `a.due_date` | `formatLocalDateBR` |
| `src/pages/Avaliacao.tsx` | 165, 166, 277 | `cycle.start_date`/`end_date` | `formatLocalDateBR` |
| `src/components/trainings/TrainingForm.tsx` | 69 | `training.due_date` (já corrigido com `+T00:00:00`) | trocar por `parseLocalDate` para consistência |
| `src/components/trainings/TrainingCard.tsx` | já ok (`+T00:00:00`) | — | trocar por `parseLocalDate` para consistência |
| `src/components/objectives/ObjectiveCard.tsx` | já ok (`+T00:00:00`) | — | trocar por `formatLocalDateBR` para consistência |

**Não tocar** (são `timestamptz`, comportamento correto):
- `CommentsTab` (`created_at`)
- `OneOnOneCard` (`scheduled_at`)
- `CertificateDialog` (`completed_at`)
- `useClimate` `enpsHistory` (`created_at`)
- `PDITimeline` `completed_at` (linha 77)

### Validação

1. UTC-3, criar pesquisa de clima com `end_date = 22/04` → card mostra **"Encerra em 22/04/2026"** (não 21).
2. Repetir teste com PDI (start/end), ações com `due_date`, ciclos de avaliação.
3. Confirmar que `created_at`/`scheduled_at`/`completed_at` continuam mostrando data correta (não regressão).
4. Lint check: `grep -r "new Date(.*\.\(start_date\|end_date\|due_date\))" src/` deve retornar vazio fora de comparações via helper.

### Não escopo

- Não alterar campos `timestamptz`.
- Não alterar lógica de input/serialização (já corrigida via `toLocalDateString`).
- Não criar testes unitários nesta iteração (próxima tarefa, se quiser).

