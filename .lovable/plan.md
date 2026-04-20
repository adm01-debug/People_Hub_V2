

## Teste de regressão: toggle de alto contraste

Criar `src/test/regressions/high-contrast-toggle.test.tsx` que monta `/configuracoes`, clica no Switch de alto contraste e valida o efeito colateral no DOM e no `localStorage`.

### Arquivo novo

**`src/test/regressions/high-contrast-toggle.test.tsx`**

```tsx
import { describe, it, expect, beforeEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@/test/mocks/auth";
import { renderWithProviders } from "@/test/utils/renderWithProviders";
import Configuracoes from "@/pages/Configuracoes";

describe("regression: high contrast toggle persists to DOM and localStorage", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove("hc");
  });

  it("activates 'hc' class and stores 'true' under rh360-high-contrast", async () => {
    const user = userEvent.setup();
    renderWithProviders(<Configuracoes />, { route: "/configuracoes" });

    // Tab "Acessibilidade"
    const tab = await screen.findByRole("tab", { name: /acessibilidade/i });
    await user.click(tab);

    const toggle = await screen.findByRole("switch", {
      name: /alternar modo de alto contraste/i,
    });
    expect(toggle).toHaveAttribute("aria-checked", "false");

    await user.click(toggle);

    await waitFor(() => {
      expect(document.documentElement.classList.contains("hc")).toBe(true);
      expect(window.localStorage.getItem("rh360-high-contrast")).toBe("true");
      expect(toggle).toHaveAttribute("aria-checked", "true");
    });
  });
});
```

### Notas técnicas

- Usa `@/test/mocks/auth` (já existe) para bypass de `ProtectedRoute` e fornecer `useAuth` com `hasRole` permissivo — necessário porque `Configuracoes` usa `useAuth` e está envolvida em `AppLayout`.
- Usa `renderWithProviders` (já existe) que monta `ThemeProvider` + `MemoryRouter` + `QueryClient`, garantindo que `useTheme` funciona e o `useEffect` que escreve `hc` na `<html>` e persiste no `localStorage` execute.
- `beforeEach` limpa `localStorage` e remove a classe `hc` para isolar do estado deixado por outros testes (relevante porque o `documentElement` é compartilhado em jsdom).
- `userEvent` (em vez de `fireEvent.click`) garante que o `Switch` do Radix processe o clique como interação real.
- Aguarda via `waitFor` porque os efeitos do `ThemeProvider` (DOM + storage) rodam após o re-render.

### Dependência

`@testing-library/user-event` já está no projeto (usado em `GlobalSearch.test.tsx`). Sem novas instalações.

### Validação

Rodar `vitest run src/test/regressions/high-contrast-toggle.test.tsx` — esperado verde. Falha futura indicaria regressão no `ThemeProvider` (chave de storage renomeada, classe `hc` removida, ou Switch desconectado do `toggleHighContrast`).

