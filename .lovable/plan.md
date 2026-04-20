
Já está implementado. Ambos os arquivos (`src/components/pdi/PDIPlanForm.tsx` e `src/components/pdi/PDIActionForm.tsx`) já importam e usam o `DatePicker` do shadcn (Popover + Calendar), com `pointer-events-auto` no Calendar. Não há `<input type="date">` remanescente.

Como não há mudança a fazer, não há plano de implementação. Se você quer algo diferente — por exemplo, trocar o `DatePicker` wrapper por Popover+Calendar inline diretamente nos formulários (sem o wrapper), ou estender para outros formulários (OneOnOneForm, ObjectiveForm, KeyResultForm, TrainingForm) — me diga qual.
