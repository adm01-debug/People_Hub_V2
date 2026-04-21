

## Auditoria: usos de `format(date, 'yyyy-MM-dd')` no projeto

### Resultado da auditoria

**Nenhum uso encontrado.** A migração para `toLocalDateString` já está completa.

### Buscas executadas

| Padrão | Resultado |
|---|---|
| `format(..., "yyyy-MM-dd")` (date-fns) | 0 ocorrências |
| `toISOString().slice(0,10)` / `.substring` / `.substr` | 0 ocorrências |
| `toISOString().split('T')[0]` | 0 ocorrências |
| Literal `"yyyy-MM-dd"` em código | apenas comentários em `src/lib/dates.ts` e no teste de regressão |

### Usos legítimos de `format()` remanescentes (não migrar)

Estes formatam para **exibição visual**, não serialização para banco — devem permanecer como estão:

- `src/pages/Dashboard.tsx:309` → `format(new Date(u.at), "dd/MM HH:mm", { locale: ptBR })` — exibe timestamp de notificação no feed.
- `src/components/ui/date-picker.tsx:57` → `format(value, "PPP", { locale: ptBR })` — label do botão do DatePicker (ex.: "22 de junho de 2099").

### Usos legítimos de `toISOString()` remanescentes (não migrar)

Todos serializam **timestamptz** (data + hora), não colunas `date`:

- `useEvaluationDetail.ts:92` — `submitted_at` (timestamptz)
- `usePDIMutations.ts:103` — `completed_at` (timestamptz)
- `useTrainings.ts:228` — `completed_at` (timestamptz)
- `OneOnOneForm.tsx:41` — `scheduled_at` (timestamptz, hora local convertida para UTC corretamente via construtor `setHours`)
- `useDashboard.ts:102-105` — bounds de query em `created_at`/`scheduled_at` (timestamptz)
- Mocks de teste e fallbacks de timestamp

### Pontos de serialização para colunas `date` (já corretos)

Confirmados usando `toLocalDateString`:

- `src/components/clima/SurveyForm.tsx` — `start_date`, `end_date`
- `src/components/pdi/PDIActionForm.tsx` — `due_date`

### Conclusão

Nenhuma mudança de código necessária. O projeto está **100% aderente** à convenção de usar `toLocalDateString` para colunas `date` do Postgres e `toISOString` apenas para `timestamptz`. A blindagem contra o bug de shift de timezone está consistente em toda a base.

Nenhuma ação a executar — auditoria fechada como aprovada.

