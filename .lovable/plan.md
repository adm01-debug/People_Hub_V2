

## Migração de DatePicker — auditoria

Auditei todos os formulários das páginas pedidas. **Nenhum deles usa `<input type="date">` nativo nem possui campos de data pendentes de migração.**

### Status por página

| Página | Formulário | Campos de data | Estado |
|---|---|---|---|
| **OneOnOne** | `OneOnOneForm.tsx` | `scheduled_at` | ✅ Já usa `DatePicker` |
| **OneOnOne** | `ActionsList.tsx` | `due_date` da ação | ✅ Já usa `DatePicker` (com componentes locais inline) |
| **Metas** | `ObjectiveForm.tsx` | nenhum (período é `NativeSelect` de trimestres) | — |
| **Metas** | `KeyResultForm.tsx` | nenhum (só métrica numérica) | — |
| **Treinamentos** | `TrainingForm.tsx` | nenhum (título, tipo, duração em horas, capa) | — |
| **Avaliação** | `EvaluationForm.tsx` | nenhum (ratings + comentários) | — |
| **Avaliação** | (criação de ciclo) | não existe formulário de ciclo no UI | — |

Busca por `type="date"` em todo `src/` retornou **0 ocorrências** fora do comentário JSDoc no próprio `date-picker.tsx`.

### Trabalho real que sobra (fora do escopo pedido, mas relacionado)

`src/components/clima/SurveyForm.tsx` **já usa `DatePicker`**, mas serializa as datas com `format(date, "yyyy-MM-dd")` — mesmo bug de fuso que corrigimos em PDI. Vai shiftar 22 → 21 em UTC-3.

### Proposta

Já que a tarefa requisitada não tem nada a fazer, sugiro aplicar a única correção pendente real:

**`src/components/clima/SurveyForm.tsx`**
- Remover `import { format } from "date-fns"`.
- Importar `toLocalDateString` de `@/lib/dates`.
- Trocar `format(startDate, "yyyy-MM-dd")` → `toLocalDateString(startDate)`.
- Trocar `format(endDate, "yyyy-MM-dd")` → `toLocalDateString(endDate)`.

Mudança mínima (3 linhas), mesmo padrão do fix de PDI.

### Validação

1. Em UTC-3, criar pesquisa com início e fim no dia 22 → reabrir → datas mostram 22.
2. Conferir banco: `select start_date, end_date from climate_surveys order by created_at desc limit 1;`.

### Alternativa

Se preferir não tocar em Clima nesta iteração, posso simplesmente confirmar o relatório acima e fechar a tarefa sem mudanças. Me diga qual caminho.

