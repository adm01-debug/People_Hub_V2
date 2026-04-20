

## Testes para `GlobalSearch` (Vitest + Testing Library)

Criar `src/components/layout/__tests__/GlobalSearch.test.tsx` com mocks dos hooks de dados/navegação e três casos cobrindo abertura por atalho, busca e navegação.

### Estratégia de mocks

- **`react-router-dom`**: mockar `useNavigate` retornando `vi.fn()` capturado, mantendo o restante real (re-export via `await vi.importActual`).
- **`@/hooks/useGlobalSearchIndex`**: retornar `{ data: { profiles: [{ id: "p1", full_name: "Ana Costa", job_title: "Engineer", department: "Tech", avatar_url: null }], objectives: [...1 item], feedbacks: [], trainings: [] }, loading: false }`.
- **`@/hooks/useRecentSearches`**: retornar `{ items: [], add: vi.fn(), clear: vi.fn() }`.
- Render via `renderWithProviders` (já existente em `src/test/utils/renderWithProviders.tsx`).

### Casos de teste

1. **Abre por atalho `Ctrl+K`**
   - Render `<GlobalSearch />`.
   - Disparar `fireEvent.keyDown(window, { key: "k", ctrlKey: true })`.
   - Esperar `screen.findByPlaceholderText(/Buscar colaboradores/i)` no documento.

2. **Filtra resultados ao digitar**
   - Abrir via clique no botão "Abrir busca global".
   - `userEvent.type` no input com `"Ana"`.
   - Esperar item `Ana Costa` visível e item de objetivo (com título distinto, ex: `"Aumentar receita"`) ausente — `cmdk` filtra por `value` que inclui `full_name`.

3. **Navega ao selecionar resultado**
   - Abrir, digitar `"Ana"`, clicar no item `Ana Costa`.
   - Esperar `navigateMock` chamado com `/feedback?to=p1`.
   - Esperar `addRecent` chamado com payload `{ id: "p1", kind: "profile", label: "Ana Costa", ... }`.
   - Diálogo deve fechar (input some do DOM).

### Notas técnicas

- `userEvent.setup()` para inputs reais; `cmdk` reage a `onValueChange` síncrono.
- Não precisa mockar Supabase — `useGlobalSearchIndex` está mockado por completo.
- `setup.ts` já provê `matchMedia`, `IntersectionObserver`, `ResizeObserver`, `scrollIntoView` e `hasPointerCapture` — suficiente para Radix Dialog usado pelo `CommandDialog`.
- Sem mudanças em config; `vitest.config.ts` já inclui `src/**/*.test.tsx`.

### Validação

Rodar `npx vitest run src/components/layout/__tests__/GlobalSearch.test.tsx` — três testes passam.

