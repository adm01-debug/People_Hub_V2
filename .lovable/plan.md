

## Teste de regressão: anúncio assertive de nova notificação

Validar que, quando o realtime de `notifications` dispara um INSERT, a região `role="alert"` do `LiveAnnouncer` recebe `"Nova notificação: <título>"` após o delay de 150ms.

### Arquivo novo

**`src/test/regressions/notifications-announce.test.tsx`**

Estrutura:

1. **Imports**: `../mocks/auth`, `../mocks/supabase` (`supabaseMock`), `vitest`, `@testing-library/react` (`render`, `screen`, `act`, `waitFor`), `LiveAnnouncer`, `NotificationsBell`, `MemoryRouter`, `QueryClientProvider`.

2. **Mock de `@/lib/realtime`**: substituir `createRealtimeChannel` por uma função que captura os handlers passados em um `Map<string, OnChange>` indexado por `event` (`INSERT`/`UPDATE`/`DELETE`) e expõe um trigger global (`(globalThis as any).__triggerNotifInsert`) para disparar o callback de INSERT com payload sintético.

   ```ts
   vi.mock("@/lib/realtime", () => {
     const handlers = new Map();
     (globalThis as any).__triggerNotifInsert = (newRow) =>
       handlers.get("INSERT")?.({ new: newRow });
     return {
       createRealtimeChannel: (_name, configs) => {
         configs.forEach((c) => handlers.set(c.event, c.onChange));
         return { __mock: true };
       },
     };
   });
   ```

3. **Render**: `<LiveAnnouncer><NotificationsBell /></LiveAnnouncer>` envolvido em `QueryClientProvider` + `MemoryRouter` (NotificationsBell usa `useNavigate`). Pode reaproveitar `renderWithProviders` se ele suportar children customizados; senão wrapper local.

4. **Asserções**:
   - Antes do trigger: `screen.getByRole("alert")` está vazio.
   - Disparar INSERT sintético dentro de `act()`:
     ```ts
     act(() => {
       (globalThis as any).__triggerNotifInsert({
         id: "n1", title: "Novo feedback de Ana", user_id: "test-user-id",
       });
     });
     ```
   - Avançar timers fake (`vi.useFakeTimers()` + `vi.advanceTimersByTime(200)`) ou usar `waitFor` com timeout > 200ms para cobrir o `setTimeout(..., 150)` + o `requestAnimationFrame` interno do `LiveAnnouncer`.
   - `expect(screen.getByRole("alert")).toHaveTextContent("Nova notificação: Novo feedback de Ana")`.

5. **Cleanup**: limpar o trigger global em `afterEach`.

### Considerações

- `LiveAnnouncer` usa `requestAnimationFrame` antes de setar a mensagem; com fake timers precisa também flushar via `await act(async () => { await new Promise(r => requestAnimationFrame(() => r(null))); })` antes do assert. Alternativa: usar timers reais e `waitFor({ timeout: 500 })`.
- Roda em `src/test/regressions/`, coberto pelo workflow `regressions.yml` existente.

### Fora de escopo

- Sem alterar produção.
- Sem testar dedupe/cooldown (já cobertos em `useNotifications.cooldown*.test.ts`).
- Sem validar Sonner/toast.

