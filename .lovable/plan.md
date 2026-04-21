

## Teste de regressão: anúncios assertivos em mutações-chave

Adicionar teste automatizado que valida os anúncios `assertive` emitidos por três mutações importantes — **criar objetivo**, **agendar 1:1** e **concluir treinamento** — usando o mesmo padrão do teste recém-criado para notificações.

### Por que teste automatizado em vez de leitor de tela real

Lovable não tem acesso a leitores de tela (NVDA/JAWS/VoiceOver). O equivalente determinístico é validar que o `LiveAnnouncer` recebe a mensagem correta na região `role="alert"` após cada mutação. Isso cobre o invariante real (mensagem chega ao canal assertive) sem depender de hardware/SO.

### Arquivo novo

**`src/test/regressions/mutations-announce.test.tsx`**

Estrutura:

1. **Mocks**:
   - `../mocks/auth`, `../mocks/supabase` (já existentes).
   - Mock de `@/integrations/supabase/client` para retornar `{ error: null }` em `insert`/`update`/`delete` das tabelas `objectives`, `one_on_ones`, `training_enrollments`, `trainings`. Reaproveitar `supabaseMock` se já cobrir; caso não, sobrescrever via `vi.mock` local com builder fluente mínimo (`.from().insert().select()` etc.).
   - Mock de `@/hooks/useNotifications` → `createNotification` como `vi.fn().mockResolvedValue(undefined)` (evita chamadas reais).
   - Mock de `sonner` → `{ toast: { success: vi.fn(), error: vi.fn() } }`.

2. **Helper de render**: monta `<LiveAnnouncer>` com um componente de teste que chama o hook alvo e expõe a mutação via botão. Envolve em `QueryClientProvider` + `MemoryRouter` + `MockAuthProvider` (já em mocks).

3. **Três casos de teste**:

   **a) `useObjectiveMutations.createObjective`**
   - Renderiza componente que chama `createObjective({ title: "OKR Q1", scope: "individual", period: "2025-Q1" })`.
   - Click no botão → `waitFor` (timeout 500ms) que `role="alert"` contém `"Objetivo criado com sucesso"`.

   **b) `useOneOnOneMutations.createMeeting`**
   - Componente chama `createMeeting({ report_id: "user-b", scheduled_at: ISO, duration_minutes: 30 })`.
   - Assert: `role="alert"` contém `"Reunião 1:1 agendada"`.

   **c) `useTrainingMutations.updateProgress` com 100%**
   - Mock do select `enrollments(*, trainings(title))` retornando `{ id: "enr1", trainings: { title: "Curso X" } }`.
   - Componente chama `updateProgress("enr1", 100)`.
   - Assert: `role="alert"` contém `"Treinamento concluído com sucesso"`.

4. **Padrão de espera**: usar timers reais + `waitFor({ timeout: 500 })` para cobrir o `setTimeout(120ms)` + `requestAnimationFrame` do `LiveAnnouncer` (mesma técnica do `notifications-announce.test.tsx`).

5. **Cleanup**: `afterEach` limpa mocks (`vi.clearAllMocks()`).

### Considerações técnicas

- Os hooks já chamam `setTimeout(() => announce(msg, "assertive"), 120)` após sucesso da mutação. Não há mudança de produção.
- `useTrainings.ts` usa `createNotification` e `announce` na conclusão; mockar `createNotification` evita ruído de RPC.
- Roda em `src/test/regressions/`, coberto pelo workflow `regressions.yml`.
- Se `supabaseMock` não suportar a cadeia `.select(...).eq(...).maybeSingle()` necessária para `updateProgress`, fazer `vi.mock("@/integrations/supabase/client", ...)` local apenas neste arquivo com um builder mínimo dedicado.

### Critérios de sucesso

- 3 testes verdes.
- Cada um confirma a string exata que um leitor de tela falaria.
- Sem regressão nas suítes existentes.

### Fora de escopo

- Sem testar toasts Sonner (já cobertos indiretamente).
- Sem testar erros (somente happy path dos anúncios).
- Sem alterar produção.
- Sem teste manual com NVDA/VoiceOver (fora das capacidades do ambiente).

