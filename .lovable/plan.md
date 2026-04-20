
Nada a fazer. Os arquivos `src/components/pdi/PDIPlanForm.tsx` e `src/components/pdi/PDIActionForm.tsx` já usam o `DatePicker` do shadcn (Popover + Calendar com `pointer-events-auto`). Não há `<input type="date">` remanescente.

Se quiser uma mudança diferente, me diga qual:
- Inlinar Popover+Calendar nos formulários (sem o wrapper `DatePicker`).
- Estender o padrão para `OneOnOneForm`, `ObjectiveForm`, `KeyResultForm` ou `TrainingForm`.
