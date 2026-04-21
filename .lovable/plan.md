

## Aplicar validação inline de range de datas no `SurveyForm` (Clima)

Replicar o padrão já consolidado em `PDIPlanForm` no formulário de criação de pesquisa de clima: mensagem inline com `role="alert"`, `aria-invalid` no trigger do DatePicker de fim e botão de submit desabilitado quando `end < start`.

### Arquivo a editar

`src/components/clima/SurveyForm.tsx`

### Mudanças

1. **Derivar flag de validação** logo após o estado:
   ```tsx
   const dateRangeInvalid = !!(startDate && endDate && endDate < startDate);
   ```

2. **Guard no `handleSubmit`**: estender a checagem de saída para incluir o range inválido:
   ```tsx
   if (!name.trim() || !startDate || !endDate || dateRangeInvalid) return;
   ```

3. **DatePicker de Término** — adicionar atributos de a11y e mensagem inline irmã:
   ```tsx
   <DatePicker
     id="end"
     value={endDate}
     onChange={setEndDate}
     placeholder="Data de término"
     disabledDates={startDate ? (d) => d < startDate : undefined}
     aria-invalid={dateRangeInvalid}
     aria-describedby={dateRangeInvalid ? "survey-end-error" : undefined}
   />
   {dateRangeInvalid && (
     <p id="survey-end-error" role="alert" className="text-xs text-destructive">
       A data de término deve ser igual ou posterior ao início.
     </p>
   )}
   ```

4. **Botão "Criar rascunho"** — incluir `dateRangeInvalid` na prop `disabled`:
   ```tsx
   <Button type="submit" disabled={saving || dateRangeInvalid}>
     {saving ? "Criando..." : "Criar rascunho"}
   </Button>
   ```

### Por que essa abordagem

- Espelha 1:1 o padrão de `PDIPlanForm` (já validado manualmente no fluxo aprovado anteriormente), mantendo consistência de UX e a11y entre módulos.
- O `disabledDates` do DatePicker de fim continua bloqueando seleções inválidas no calendário; a mensagem inline cobre o caso em que o usuário muda o **início** para uma data posterior ao **fim** já selecionado — exatamente o gap que motivou a validação derivada.
- Texto "término" (não "fim") para alinhar com o label visível do campo neste form.

### Critério de sucesso

- Selecionar início 22/04 e término 25/04 → sem mensagem, botão habilitado.
- Mudar início para 26/04 → mensagem em vermelho com `role="alert"` aparece, trigger do término ganha `aria-invalid="true"`, botão "Criar rascunho" desabilita e o submit é bloqueado mesmo se forçado.
- Teste de regressão existente `clima-survey-dates.test.tsx` continua passando (datas iguais ao dia 22 não disparam `dateRangeInvalid`).

