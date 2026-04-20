

## Validação inline de datas no formulário de Novo PDI

### Comportamento

- Se `end < start`, mostrar mensagem inline em vermelho abaixo do campo "Fim": **"A data de fim deve ser igual ou posterior ao início."**
- Botão "Criar PDI" fica desabilitado enquanto a validação falha (além das condições já existentes: `!title || !start || !end`).
- Mensagem some assim que o usuário corrige (qualquer alteração em `start` ou `end`).

### Mudanças

**`src/components/pdi/PDIPlanForm.tsx`**

1. Derivar flag de erro:
   ```tsx
   const dateRangeInvalid = !!(start && end && end < start);
   ```

2. No campo "Fim", logo abaixo do `<DatePicker>`, renderizar condicionalmente:
   ```tsx
   {dateRangeInvalid && (
     <p id="pdi-end-error" role="alert" className="text-xs text-destructive">
       A data de fim deve ser igual ou posterior ao início.
     </p>
   )}
   ```

3. Adicionar `aria-invalid={dateRangeInvalid}` e `aria-describedby="pdi-end-error"` (quando inválido) ao `DatePicker` de fim — para leitores de tela.

4. Estender o `disabled` do botão submit:
   ```tsx
   disabled={saving || !title || !start || !end || dateRangeInvalid}
   ```

5. Guard duplo no `handleSubmit` (defesa contra submit programático):
   ```tsx
   if (!start || !end || end < start) return;
   ```

### Reforço já existente

O `DatePicker` de fim já recebe `disabledDates={start ? (date) => date < start : undefined}`, o que impede a seleção via calendário. A validação adicionada cobre o caso em que o usuário troca o `start` **depois** de já ter escolhido um `end` válido — cenário em que o `end` antigo fica órfão e inválido sem o calendário ser reaberto.

### Não escopo

- Não alterar `PDIActionForm` (campo único de prazo, sem range).
- Não validar datas no passado (negócio pode querer registrar PDI retroativo).
- Não usar `react-hook-form` / `zod` — formulário é controlado e simples; introduzir framework aqui seria over-engineering.

### Validação manual

1. Abrir "Novo PDI" → escolher início = 22/04, fim = 25/04 → sem erro, botão habilitado.
2. Trocar início para 26/04 (fim 25/04 fica órfão) → mensagem aparece, botão desabilita.
3. Ajustar fim para 27/04 → mensagem some, botão habilita.
4. Selecionar mesmo dia para início e fim → válido (igual permitido).

