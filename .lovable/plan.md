

## OneOnOneForm já está padronizado com o DatePicker

Verifiquei `src/components/oneonone/OneOnOneForm.tsx` e a padronização solicitada **já está aplicada** desde a aprovação anterior do plano:

- `import { DatePicker } from "@/components/ui/date-picker"` presente.
- Estado `const [date, setDate] = useState<Date | undefined>(undefined)`.
- Campo Data renderizado via `<DatePicker id="oneonone-date" value={date} onChange={setDate} ... />` (sem `<Input type="date">`).
- `handleSubmit` constrói o ISO com componentes locais (`local.setHours(hh, mm, 0, 0)`) — sem shift de fuso.
- Reset usa `setDate(undefined)`.
- Campo Hora segue como `<Input type="time">` (fora do escopo).

### Nada a fazer no código

Nenhuma alteração é necessária neste arquivo. A UX de seleção de data já está alinhada com PDI/Ações.

### Próximos candidatos para padronização (não inclusos aqui)

Se quiser estender a padronização do `DatePicker` para os outros formulários que ainda usam input nativo ou outro padrão:

- `src/components/objectives/ObjectiveForm.tsx`
- `src/components/objectives/KeyResultForm.tsx`
- `src/components/evaluation/EvaluationForm.tsx`
- `src/components/trainings/TrainingForm.tsx`

Basta confirmar e abro um plano dedicado para esses.

### Validação sugerida

- Abrir "Agendar 1:1" no preview e confirmar popover do calendário, seleção e gravação sem shift de fuso.
- Repetir via "Minha Equipe" → "Agendar" no card de um liderado.

