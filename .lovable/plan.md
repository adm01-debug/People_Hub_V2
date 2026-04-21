

## Adicionar caso de teste para atalho global Alt+Shift+H

Estender `src/test/regressions/high-contrast-toggle.test.tsx` com um segundo `it(...)` que valida o atalho global de teclado (`useHighContrastShortcut`), complementando o caso atual que clica no switch da página Configurações.

### Mudança

Em `src/test/regressions/high-contrast-toggle.test.tsx`, adicionar após o caso existente:

```ts
it("toggles 'hc' class via global Alt+Shift+H shortcut", async () => {
  renderWithProviders(<Configuracoes />, { route: "/configuracoes" });

  // estado inicial: sem hc
  expect(document.documentElement.classList.contains("hc")).toBe(false);

  // dispara o atalho global no window (alvo != input/textarea/contentEditable)
  fireEvent.keyDown(window, {
    code: "KeyH",
    key: "H",
    altKey: true,
    shiftKey: true,
  });

  await waitFor(() => {
    expect(document.documentElement.classList.contains("hc")).toBe(true);
    expect(window.localStorage.getItem("rh360-high-contrast")).toBe("true");
  });

  // segundo disparo desativa
  fireEvent.keyDown(window, {
    code: "KeyH",
    key: "H",
    altKey: true,
    shiftKey: true,
  });

  await waitFor(() => {
    expect(document.documentElement.classList.contains("hc")).toBe(false);
    expect(window.localStorage.getItem("rh360-high-contrast")).toBe("false");
  });
});
```

E adicionar `fireEvent` ao import existente: `import { screen, waitFor, fireEvent } from "@testing-library/react";`.

### Por que renderizar `Configuracoes` (e não só um wrapper vazio)

O hook `useHighContrastShortcut` é montado pelo `AppLayout`, que envolve as páginas no `renderWithProviders`. Reusar a mesma página do primeiro teste mantém o setup idêntico e garante que o listener global está ativo.

### Higiene do estado já existente

O `beforeEach` atual já limpa `localStorage` e remove a classe `hc`, então o novo caso herda o reset sem mudanças.

### Validação

Rodar a suíte completa (Vitest) — esperado: 14 arquivos, 69 testes passando, sem regressões.

### Fora de escopo

- Sem alterar `useHighContrastShortcut`, `useTheme` ou `AppHeader`.
- Sem testar supressão em inputs (já coberta conceitualmente pela função `isEditableTarget`; pode virar caso futuro).
- Sem mock de `toast`/`announce` — basta validar efeito no DOM e localStorage.

