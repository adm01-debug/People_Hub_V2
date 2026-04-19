
User wants axe-core a11y tests for 8 pages. Need vitest setup + jest-axe (vitest-axe doesn't exist as mature pkg; jest-axe works with vitest).

# Plano — Testes a11y automatizados (axe-core)

## 1. Setup de testes
- Adicionar deps: `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `jest-axe`, `@types/jest-axe`, `jsdom`
- `vitest.config.ts`, `src/test/setup.ts` (jest-dom + matchMedia + IntersectionObserver mocks + extend axe matcher)
- `tsconfig.app.json`: adicionar `vitest/globals` e `jest-axe` aos types
- Script `package.json`: `"test": "vitest run"`, `"test:a11y": "vitest run src/test/a11y"`

## 2. Helper de renderização
`src/test/utils/renderWithProviders.tsx`:
- Envolve com `MemoryRouter`, `QueryClientProvider`, `ThemeProvider`, `TooltipProvider`
- Mock de `useAuth` (usuário fake autenticado)
- Mock global do `supabase` client (retorna dados vazios — foco é a11y do shell, não dos dados)

## 3. Mocks
`src/test/mocks/supabase.ts`:
- Mock de `@/integrations/supabase/client` retornando chains que resolvem `{ data: [], error: null }` para todos os métodos
- Mock dos channels realtime (no-op subscribe)

## 4. Suíte de testes a11y
`src/test/a11y/pages.test.tsx` — uma suíte com 8 testes (um por página):

```ts
import { axe, toHaveNoViolations } from "jest-axe";
expect.extend(toHaveNoViolations);

describe.each([
  ["Dashboard", Dashboard],
  ["Metas", Metas],
  ["Feedback", Feedback],
  ["OneOnOne", OneOnOne],
  ["Avaliacao", Avaliacao],
  ["PDI", PDI],
  ["Clima", Clima],
  ["Treinamentos", Treinamentos],
])("%s a11y", (_, Page) => {
  it("não tem violações WCAG 2 AA", async () => {
    const { container } = renderWithProviders(<Page />);
    await waitFor(() => /* aguardar loading */);
    const results = await axe(container, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] },
    });
    expect(results).toHaveNoViolations();
  });
});
```

## 5. CI (GitHub Actions)
`.github/workflows/a11y.yml`:
- Trigger: `push` + `pull_request` em `main`
- Steps: checkout → setup-node 20 → `npm ci` → `npm run test:a11y`
- Falha o build se houver violação

## 6. Regras axe ajustadas
- Desabilitar `color-contrast` em testes JSDOM (não computa cores reais — falsos negativos). Documentar no setup que contraste foi auditado manualmente em etapa anterior.
- Habilitar todas as outras regras WCAG 2 A/AA

## 7. Entregáveis
1. `package.json` (deps + scripts)
2. `vitest.config.ts`
3. `src/test/setup.ts`
4. `src/test/utils/renderWithProviders.tsx`
5. `src/test/mocks/supabase.ts`
6. `src/test/a11y/pages.test.tsx` (8 testes)
7. `.github/workflows/a11y.yml`
8. `tsconfig.app.json` (types update)

## Modo
Default mode (instalar deps + ~7 arquivos novos + rodar `npm run test:a11y` para validar zero violações antes de entregar; se houver violações, corrigir nos componentes antes de fechar).
