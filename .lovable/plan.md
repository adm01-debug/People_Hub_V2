

## Promover anúncios críticos para `assertive` com delay

Aplicar o padrão validado (assertive + setTimeout 120ms) às mutações importantes que já usam `useAnnounce` mas estão como `polite` e sendo engolidas pelos toasts do Sonner.

### Mudanças

**`src/hooks/useObjectiveMutations.ts`**
- `createObjective` (sucesso): trocar `announce("Objetivo criado")` por `setTimeout(() => announce("Objetivo criado com sucesso", "assertive"), 120)`.
- `updateKeyResultProgress` (sucesso): trocar `announce("Progresso atualizado")` por `setTimeout(() => announce("Progresso do Key Result atualizado", "assertive"), 120)`.
- Erros (`announce(..., "assertive")` já existem) — mantidos sem delay porque toast de erro é menos verboso e queremos imediatismo.

**`src/hooks/useOneOnOneMutations.ts`**
- `createMeeting` (sucesso): trocar `announce("1:1 agendada")` por `setTimeout(() => announce("Reunião 1:1 agendada", "assertive"), 120)`.
- `completeMeeting` (sucesso): trocar `announce("1:1 concluída")` por `setTimeout(() => announce("Reunião 1:1 marcada como realizada", "assertive"), 120)`.
- Erro do `createMeeting` mantém `assertive` sem delay.

**`src/hooks/useTrainings.ts`**
- `enroll` (sucesso): trocar `announce("Inscrição realizada")` por `setTimeout(() => announce("Matrícula no curso realizada", "assertive"), 120)`.
- `updateProgress` quando `isComplete`: trocar `announce("Treinamento concluído")` por `setTimeout(() => announce("Treinamento concluído com sucesso", "assertive"), 120)`.

### Padrão aplicado (mesmo de feedback/notificações)

```ts
toast.success("...");
setTimeout(() => announce("Mensagem clara para SR", "assertive"), 120);
```

- `assertive` → cai no `role="alert"` do `LiveAnnouncer`, canal isolado das regiões `polite` (toasts, badges, skeletons).
- `120ms` → dá ao Sonner tempo de injetar e consumir seu próprio `aria-live="polite"` antes do nosso anúncio entrar.
- Mensagens reescritas para serem **autoexplicativas fora de contexto visual** (ex: "Reunião 1:1 agendada" em vez de só "1:1 agendada").

### Não-mudanças

- **PDI** (`usePDIMutations`): não chama `useAnnounce` hoje. Adicionar pertence a outra iteração — escopo aqui é só elevar o que já está instrumentado.
- **`updateMeeting`, `addTopic`, `addAction`, `toggleActionCompleted`, `deleteMeeting/Topic/Action`**: ações secundárias sem `announce` atual; manter assim para não saturar o canal assertive (regra: assertive só para criação/conclusão de entidades de alto valor).
- **`updateObjective`, `deleteObjective`, `deleteKeyResult`**: idem — sem announce, mantemos.
- **`unenroll`, `submitReview`, `upsertTraining`, `deleteTraining`**: sem announce hoje; fora de escopo.

### Validação

Com leitor de tela ativo:
1. Criar objetivo em `/metas` → ouvir "Objetivo criado com sucesso" após o toast.
2. Atualizar progresso de KR → ouvir "Progresso do Key Result atualizado".
3. Agendar 1:1 em `/1-1` → ouvir "Reunião 1:1 agendada".
4. Marcar 1:1 como realizada → ouvir "Reunião 1:1 marcada como realizada".
5. Inscrever-se em curso em `/treinamentos` → ouvir "Matrícula no curso realizada".
6. Concluir curso (progresso 100%) → ouvir "Treinamento concluído com sucesso".

