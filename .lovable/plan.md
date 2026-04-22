

## Foco automático no botão "Fixar" do primeiro resultado quando Cmd+K abre via "buscar similar"

### Objetivo

Quando o Cmd+K é aberto com query pré-preenchida vinda do "buscar similar" de um card, o foco deve ir direto para o botão de pin do primeiro resultado — não para o input — permitindo fixar com um Enter sem navegação extra.

### Estado atual

- `GlobalSearch.tsx` escuta o evento `hr:open-global-search` e, se `detail.query` vier preenchida, faz `setQuery(detail.query)` + `setOpen(true)`.
- O `CommandInput` (cmdk) auto-foca ao abrir o dialog, sempre. Não há sinalização de "este open veio de pré-preenchimento".
- Resultados são renderizados em `ResultsSection` com `PinToggleButton` à direita de cada item. Botões de pin não recebem foco programático em nenhum fluxo atual.
- Não existe distinção entre "abrir vazio" e "abrir com query pronta para ação". UX atual obriga: abrir → ler resultado → Tab/click até o botão de pin.

### Solução

**1. Sinalizar intent "pin-first" no evento de abertura**

Estender o detail do `CustomEvent` `hr:open-global-search`:
- Novo campo opcional `focusTarget?: "input" | "first-pin"` (default `"input"`).
- Origem ("buscar similar" do card) passa `focusTarget: "first-pin"` ao despachar.

**2. Capturar intent e agendar foco pós-render**

Em `GlobalSearch.tsx`:
- Novo `pendingFocusRef = useRef<"first-pin" | null>(null)`.
- No handler de `hr:open-global-search`, se `detail.focusTarget === "first-pin"`, setar a ref antes de `setOpen(true)`.
- Novo `useEffect` que dispara quando `open && data && !loading && pendingFocusRef.current === "first-pin"`:
  - `requestAnimationFrame` aninhado (2 frames) para garantir que `ResultsSection` montou e os botões de pin estão no DOM.
  - Localizar `document.querySelector<HTMLButtonElement>('[cmdk-list] [data-pin-toggle="true"]')` (primeiro pin button).
  - `.focus()`. Limpar ref.
  - Se não achar (sem resultados), fallback: deixar foco no input (comportamento default já fará isso).

**3. Marcar `PinToggleButton` para seleção determinística**

- Adicionar `data-pin-toggle="true"` no `<button>` de `PinToggleButton.tsx`. Atributo estável, sem custo, sem mudança visual.

**4. Origem do evento "buscar similar"**

- Procurar handlers que disparem `hr:open-global-search` com query pré-preenchida (cards de objetivos, feedbacks, treinamentos, colaboradores). Atualizar cada call site para passar `focusTarget: "first-pin"`.
- Se não houver call site existente (feature ainda não conectada em algum card), documentar o contrato no JSDoc do handler em `GlobalSearch.tsx` para uso futuro.

**5. Anúncio SR**

- Quando o foco vai para o botão de pin, anunciar via LiveAnnouncer: `"Resultado encontrado. Pressione Enter para fixar [label]."` para deixar a ação clara para usuários de SR que abriram via "buscar similar".

**6. Não quebrar fluxo padrão**

- Sem `focusTarget` ou `focusTarget: "input"`: comportamento idêntico ao atual (input auto-focado pela cmdk).
- Se a query pré-preenchida não retornar nenhum resultado (estado `CommandEmpty`), o foco permanece no input (fallback natural).

### Mudanças

**Modificados:**

- `src/components/layout/GlobalSearch.tsx`:
  - Estender tipo do `CustomEvent` detail com `focusTarget?: "input" | "first-pin"`.
  - Adicionar `pendingFocusRef` e `useEffect` de foco pós-render conforme descrito.
  - Importar/usar `useAnnounce` (já importado) para anúncio SR ao focar pin.

- `src/components/layout/global-search/PinToggleButton.tsx`:
  - Adicionar atributo `data-pin-toggle="true"` no `<button>`.

- Call sites de `hr:open-global-search` com query pré-preenchida (a identificar via `code--search_files` por `hr:open-global-search`):
  - Atualizar para incluir `focusTarget: "first-pin"` quando a intenção é "buscar similar / fixar".

**Sem mudança em:** `usePinnedSearches`, `ResultsSection`, `PinnedSection`, `RecentsSection`, hooks de busca.

**Novos:**

- `src/components/layout/__tests__/GlobalSearch.first-pin-focus.test.tsx`:
  - Despacha `hr:open-global-search` com `{ query: "joão", focusTarget: "first-pin" }`.
  - Aguarda render de resultados (mock `useGlobalSearchIndex` retornando 1 profile).
  - Assert: `document.activeElement` é o botão com `data-pin-toggle="true"` do primeiro item.
  - Assert: `announce` chamado com mensagem contendo "Pressione Enter para fixar".
  - Caso secundário: sem `focusTarget`, foco vai para o `[cmdk-input]` (comportamento atual).
  - Caso terciário: `focusTarget: "first-pin"` mas sem resultados → foco fica no input, sem erro.

### Critérios de sucesso

- "Buscar similar" do card → Cmd+K abre com query → foco direto no botão de pin do primeiro resultado.
- Pressionar Enter no botão de pin fixa imediatamente (comportamento já existente do botão).
- Anúncio SR claro sobre a ação disponível.
- Fluxo padrão de Cmd+K (Ctrl+K manual) inalterado: input recebe foco.
- Sem regressão em `GlobalSearch.test.tsx`, `PinToggleButton.refocus.test.tsx`, `ResultsSection.pinned-indicator.test.tsx`.
- Novo teste passa.

### Detalhes técnicos

- **Por que 2 frames de RAF**: primeiro frame garante commit do `setOpen(true)` + `setQuery(...)`; segundo garante que `useGlobalSearchIndex` re-renderizou com dados (cmdk filtra e monta `CommandItem`s no commit subsequente). Empírico para evitar foco em DOM stale.
- **Por que `data-pin-toggle` em vez de query por `aria-label`**: aria-labels são localizados ("Fixar"/"Desafixar"), variam por estado, e podem mudar. Atributo `data-*` é estável e semanticamente "pino de teste".
- **Por que limpar `pendingFocusRef` após uso**: evita re-foco em re-renders subsequentes (ex.: usuário começa a digitar → resultados mudam → não queremos roubar foco do input).
- **Por que fallback para input**: zero resultados é estado válido (query não casou); roubar foco para um botão inexistente quebraria UX.

### Fora de escopo

- Adicionar atalho de teclado para "abrir Cmd+K em modo pin-first" globalmente — pedido é específico ao fluxo "buscar similar".
- Permitir `focusTarget: "first-result"` (focar item, não pin) — não pedido; pin-first é a intenção declarada.
- Mover seleção da cmdk para o primeiro item automaticamente — cmdk já seleciona o primeiro por default; tabular do botão volta para item se necessário.
- Refatorar todos os event listeners para tipagem global de eventos customizados — escopo maior; manter tipagem inline aqui.

