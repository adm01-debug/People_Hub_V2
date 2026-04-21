

## Teste manual: badge de prazo vencido em Treinamentos sem shift de fuso

Validar via browser tools que ao criar um curso com `due_date` no passado, o `TrainingCard` exibe o badge `destructive` com a data correta (sem shift de timezone) — confirmando que `toLocalDateString` + `parseLocalDate` funcionam fim-a-fim.

### Passos

1. `browser--navigate_to_sandbox` → `/treinamentos`. Se redirecionar para `/auth`, parar e pedir login ao usuário.
2. `browser--observe` para confirmar que o botão **Novo Curso** está visível (requer `isAdmin`). Se não estiver, parar e reportar — usuário do preview não tem permissão de admin.
3. `browser--act` → clicar em **Novo Curso**.
4. `browser--act` (fill) → **Título**: `QA prazo vencido`.
5. `browser--act` → abrir o DatePicker **Prazo (opcional)** e navegar até **22/04/2025** (um ano no passado, garantidamente vencido em 2026‑04‑21).
6. `browser--screenshot` → snapshot do form preenchido para confirmar a data selecionada como "22 de abril de 2025".
7. `browser--act` → clicar em **Criar**.
8. `browser--observe` → localizar o card `QA prazo vencido` no catálogo.
9. `browser--screenshot` → snapshot do card.
10. Verificar no screenshot:
    - Badge com ícone `CalendarClock` exibindo **22/04/25** (formato `dd/MM/yy` pt-BR).
    - Badge usando variante `destructive` (fundo vermelho), pois `dueDate < today` e não há matrícula concluída.
    - `aria-label="Prazo vencido"` no badge (validar via `observe`).

### Critério de sucesso

- Texto do badge é exatamente **22/04/25** (não 21/04/25 nem 23/04/25 — qualquer shift de ±1 dia indica regressão de timezone).
- Cor vermelha confirma branch `isOverdue === true`.

### Pós-teste (cleanup)

- `browser--act` → no card recém-criado, clicar no ícone de lixeira e confirmar exclusão no `confirm()` nativo. Se `confirm()` não puder ser dispensado pela automação, reportar e pedir limpeza manual ao usuário.

### Caso falhe

- Se a data exibir 21/04/25: regressão em `parseLocalDate` ou no caminho de leitura — inspecionar `TrainingCard.tsx:40-44` e `useTrainings.ts` para conferir se `due_date` chega como `"YYYY-MM-DD"` puro.
- Se a data exibir 23/04/25: regressão em `toLocalDateString` ou no `TrainingForm` ao salvar — inspecionar `TrainingForm.tsx:73`.
- Se o badge não for vermelho: revisar comparação `dueDate.getTime() < todayLocal.getTime()` em `TrainingCard.tsx:46`.

