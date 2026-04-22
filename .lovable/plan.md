

## Refocar input do Cmd+K após clicar em "Fixar"

### Objetivo

Após clicar no botão de fixar/desafixar (PinToggleButton) dentro do Cmd+K, o input de busca deve recuperar o foco automaticamente, permitindo continuar digitando sem clique extra.

### Estado atual

- `PinToggleButton` (`src/components/layout/global-search/PinToggleButton.tsx`) chama `e.preventDefault()` no `onMouseDown` para evitar perda de foco — mas isso só funciona parcialmente: o `<button>` ainda recebe foco no `onClick`, e o `CommandInput` perde o cursor de digitação.
- Reproduzido na sessão: usuário clica em "Fixar", caret some do input, precisa clicar de volta.
- O `CommandInput` (`src/components/ui/command.tsx`) é um `CommandPrimitive.Input` (cmdk) que já tem auto-focus ao abrir o dialog, mas não há mecanismo para refocá-lo após interação com filhos.
- Botões de pin existem em 3 contextos dentro do dialog: `ResultsSection`, `RecentsSection`, `PinnedSection` (via `SortablePinnedRow`).

### Solução

**1. Refocar via querySelector após o click**

No `PinToggleButton.onClick`:
- Após chamar `onToggle(item)`, agendar `requestAnimationFrame(() => { ... })` que busca `document.querySelector<HTMLInputElement>('[cmdk-input]')` (atributo padrão da cmdk) e chama `.focus()`.
- `requestAnimationFrame` garante que aconteça depois do re-render do toggle/lista, mas antes do próximo paint — sem flicker.
- Preserva a posição do cursor: como o input mantém seu valor controlado (`query` state), o caret volta ao fim naturalmente; se o usuário tinha selection, não recuperamos (caso raro, aceitável).

**2. Não interferir em outros fluxos**

- Quando o botão é acionado por teclado (atalho `Cmd+D` global): o foco já está no input ou no item selecionado — o `togglePinItem` é chamado direto pelo `GlobalSearch`, sem passar por `PinToggleButton.onClick`. Sem mudança necessária.
- Quando acionado via `Enter`/`Space` no próprio botão: navegador dispara `click` → mesma lógica re-foca o input (comportamento desejado: usuário tabou até o pin, pinou, e provavelmente quer voltar a digitar).

**3. Escopo restrito ao dialog**

- A query `[cmdk-input]` é única dentro do `CommandDialog` aberto. Fora dele, o seletor não acha nada e o `.focus()` é no-op. Seguro.

### Mudanças

**Modificados:**

- `src/components/layout/global-search/PinToggleButton.tsx`:
  - No `onClick`, após `onToggle(item)`, adicionar:
    ```ts
    requestAnimationFrame(() => {
      const input = document.querySelector<HTMLInputElement>('[cmdk-input]');
      input?.focus();
    });
    ```

**Sem mudança em:** `GlobalSearch.tsx`, `ResultsSection`, `PinnedSection`, `RecentsSection`, `command.tsx`, hooks de favoritos.

**Novos:**

- `src/components/layout/global-search/__tests__/PinToggleButton.refocus.test.tsx`:
  - Render `<Command>` com `<CommandInput />` + `<PinToggleButton />`.
  - Tira foco do input (foca em outro elemento).
  - Click no `PinToggleButton`.
  - `await` próximo frame; assert `document.activeElement === input`.
  - Caso secundário: sem `[cmdk-input]` no DOM, click não lança erro.

### Critérios de sucesso

- Após clicar em "Fixar"/"Desafixar" no Cmd+K, o input volta a ter foco no mesmo frame visual.
- Usuário pode digitar imediatamente sem clique extra.
- Sem regressão em testes existentes (`ResultsSection.pinned-indicator`, `GlobalSearch.test.tsx`, `GlobalSearch.keyboard-reorder.test.tsx`).
- Atalho `Cmd+D` continua funcionando (não passa por esse caminho).
- Click fora do dialog (cenários de reuso futuro do componente) não causa erro.

### Detalhes técnicos

- **Por que `requestAnimationFrame`**: o re-render do botão (mudança de `Pin` → `PinOff`) e da lista (item entra na seção fixada) acontece depois do `onClick`. RAF garante foco após o React commit, evitando que o re-render roube o foco de volta.
- **Por que `[cmdk-input]` em vez de ref**: o input pertence a um componente UI compartilhado (`CommandInput`); evitar prop drilling de ref através de 3 níveis de seções. O atributo é estável (parte do contrato cmdk).
- **Por que não usar `e.target.blur()`**: tirar foco do botão não garante que vai para o input — pode ir para `body`. Foco explícito é mais previsível.

### Fora de escopo

- Recuperar selection range do input — caso raro; o caret vai ao final, suficiente para continuar digitando.
- Refocar input após click em itens (selecionar resultado) — esse fluxo navega e fecha o dialog; não há para onde focar.
- Refatorar `CommandInput` para expor ref — overkill para um único caso de uso.

