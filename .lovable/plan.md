

## Fallback de reordenação para favoritos no Dashboard quando DnD não funciona

### Objetivo

Estender o sistema de fallback de DnD (já presente no Cmd+K via `useDndFallbackDetection`) para o `PinnedShortcuts` do Dashboard, garantindo que usuários em ambientes onde drag-and-drop falha (automação, navegadores antigos, modo touch problemático, leitores de tela) consigam reordenar favoritos via botões "subir/descer" visíveis e acessíveis. Adicionar também um menu inline no card do pin para acessar essas ações sem depender de hover/foco.

### Estado atual (auditoria)

**O que existe:**
- `useDndFallbackDetection` (`src/hooks/useDndFallbackDetection.ts`): singleton compartilhado entre instâncias com modo `auto | forced-on | forced-off`. Detecta falhas via `recordDragOutcome("no-drop" | "success" | "cancelled")` e `recordHandleActivation`/`clearHandleActivation` (watchdog 800ms). Persiste preferência manual em localStorage com sync cross-tab. Já testado.
- `DndErrorBoundary` (`src/components/pinned/DndErrorBoundary.tsx`): captura erros do `DndContext` e ativa fallback.
- `DndFallbackBanner` (`src/components/pinned/DndFallbackBanner.tsx`): banner de status com botão para alternar modo.
- `PinnedReorderControls` (`src/components/pinned/PinnedReorderControls.tsx`): botões ↑/↓/Topo/Fim com `aria-label` posicional; modo `srOnly` quando DnD ativo, visível em fallback.
- `PinnedSection` no Cmd+K já consome todo esse aparato.
- **`PinnedShortcuts` no Dashboard**: usa `DndContext` direto, **sem** detecção de fallback, **sem** ErrorBoundary, **sem** botões alternativos. É o gap.

**Cenários problemáticos hoje no Dashboard:**
1. Automação (Playwright/Cypress) com `dispatchEvent` simples não dispara PointerSensor → reorder impossível, sem alternativa.
2. Touch em alguns Android com gesture conflicting → drag não inicia, sem alternativa.
3. Erro inesperado do dnd-kit (raríssimo, mas possível) → card inteiro quebra sem ErrorBoundary.
4. Usuário sem mouse fino (trackpad ruim, mobilidade reduzida) → grip handle pequeno difícil de ativar.
5. Usuário SR avançado: KeyboardSensor exige Tab→Space→setas; muitos preferem botões diretos.

### Solução

**1. Integrar `useDndFallbackDetection` em `PinnedShortcuts`**

- Importar e consumir o hook singleton (mesma instância compartilhada com Cmd+K — modo manual já se propaga).
- No `handleDragEnd`: chamar `recordDragOutcome("success" | "no-drop")`.
- No `onDragCancel`: chamar `recordDragOutcome("cancelled")`.
- No grip handle: `onPointerDown` chama `recordHandleActivation(sortableId)`, `onPointerUp/Cancel` chama `clearHandleActivation`.

**2. Renderizar `DndFallbackBanner` quando ativo**

- Acima do grid de cards no `PinnedShortcuts`, mostrar `DndFallbackBanner` quando `fallback.fallbackActive`.
- Botão "Voltar para arrastar" / "Tentar arrastar novamente" reusa `fallback.disableFallback` / `fallback.resetToAuto`.

**3. Wrap em `DndErrorBoundary`**

- Envolver `<DndContext>...</DndContext>` no Dashboard com `DndErrorBoundary`, chamando `fallback.enableFallback("error")` no `onError`.
- Fallback do boundary renderiza os cards sem DnD (mesmo grid, mas sem `useSortable`).

**4. Adicionar `PinnedReorderControls` em cada card**

- Em `SortableShortcutCard`: aceitar props `index`, `total`, `items`, `onReorder`, `fallbackActive`.
- Quando `fallbackActive`: renderizar `PinnedReorderControls` visível no canto inferior do card (logo acima do botão X) com layout horizontal compacto: `↑ ↓ ⤒ ⤓`.
- Quando DnD ativo: renderizar `PinnedReorderControls srOnly` para SR avançado (mesmo padrão do Cmd+K).
- Grip handle continua visível mas vira `disabled` + `aria-disabled` + tooltip "Use os botões para reordenar" quando fallback ativo (idêntico ao padrão do Cmd+K).

**5. Menu de ações no card (popover) — opção sempre disponível**

- Adicionar pequeno botão `MoreVertical` (3 pontinhos) no canto superior do card que abre `Popover` com:
  - "Mover para cima" (disabled se index 0)
  - "Mover para baixo" (disabled se último)
  - "Mover para o topo"
  - "Mover para o fim"
  - separador
  - "Buscar similares" (reusa fluxo `+ Fixar`)
  - "Desafixar"
- Esse menu é **sempre acessível** (não depende de fallback ativo). Cobre o caso do usuário que prefere clique-direito-like.
- Implementação: `Popover` do shadcn já existe; trigger `Button variant="ghost" size="icon"` com `MoreVertical`.
- `aria-label` do trigger: `"Ações para ${item.label}"`.
- Anúncios após cada ação reusam `announceReorderResult` / mensagens existentes.

**6. Persistência da preferência manual**

- Já existe via `useDndFallbackDetection` (modo `forced-on`/`forced-off` em localStorage).
- Toggle do banner no Dashboard afeta também o Cmd+K (singleton). Documentar via tooltip do botão: "Aplica-se a todos os locais onde você reordena favoritos."

**7. Anúncios consistentes**

- Reorder via botão visível ou via menu popover usa `announceReorderResult(announce, label, newIndex, total, oldIndex)` do helper centralizado.
- No-op (já está no topo/fim) usa `announceReorderNoOp`.
- `PinnedReorderControls` já faz isso via `announceReorderResult` interno; menu popover idem.

### Mudanças

**Modificados:**

- `src/components/dashboard/PinnedShortcuts.tsx`:
  - Consumir `useDndFallbackDetection`.
  - Wrap `DndContext` em `DndErrorBoundary`.
  - Renderizar `DndFallbackBanner` quando `fallbackActive`.
  - Passar `fallbackActive` + `index`/`total`/`items`/`onReorder` para `SortableShortcutCard`.
  - Hooks `recordDragOutcome` em `onDragEnd`/`onDragCancel`.
  - `recordHandleActivation`/`clearHandleActivation` no grip handle (via prop).

- `src/components/dashboard/PinnedShortcuts.tsx` (interna `SortableShortcutCard`):
  - Receber novas props.
  - Grip handle aceita callbacks de activation/release e estado `disabled` quando fallback ativo.
  - Renderizar `PinnedReorderControls` (visível ou srOnly conforme fallback).
  - Adicionar trigger `MoreVertical` + `Popover` com menu de ações de reordenação + buscar similares + desafixar.

**Novos:**

- `src/components/pinned/PinnedActionsMenu.tsx`:
  - Componente reutilizável que recebe `item`, `index`, `total`, `items`, `onReorder`, `onUnpin`, opcional `onSearchSimilar`.
  - Renderiza `Popover` com botão trigger `MoreVertical` e itens de menu acessíveis.
  - Anuncia ações via `useAnnounce` + helpers de reorder.
  - Pode ser reusado futuramente em `/configuracoes/favoritos`.

- `src/test/regressions/dashboard-pinned-fallback-reorder.test.tsx`:
  - Cenário 1: `fallback.enableFallback("manual")` → banner visível no Dashboard, botões ↑/↓ visíveis em cada card, grip disabled.
  - Cenário 2: clique em botão ↑ no segundo card → `reorder` chamado com IDs corretos, anúncio com nova posição.
  - Cenário 3: clique em botão "Mover para o topo" no último card → reorder ao index 0, anúncio inclui origem.
  - Cenário 4: 3 falhas seguidas de DnD (`recordDragOutcome("no-drop")`) → banner aparece automaticamente.
  - Cenário 5: erro lançado dentro do `DndContext` → `DndErrorBoundary` ativa fallback, cards continuam renderizados.
  - Cenário 6: menu `MoreVertical` aberto → mostra opções com estados disabled corretos no primeiro/último card.
  - Cenário 7: `disableFallback` via banner → grip volta a funcionar, botões somem.
  - Cenário 8: preferência manual persistida → reload (re-import) mantém fallback ativo.

### Critérios de sucesso

- `PinnedShortcuts` no Dashboard tem fallback completo: banner + botões visíveis + ErrorBoundary.
- Detecção automática de falhas funciona (mesma lógica do Cmd+K via singleton).
- Menu de ações `MoreVertical` sempre disponível em cada card, independente do fallback.
- Reordenação via botões/menu dispara `reorder()` corretamente e anuncia via LiveAnnouncer.
- Preferência manual de fallback é compartilhada Dashboard ↔ Cmd+K.
- Sem regressão em: `dashboard-pinned-keyboard-nav`, `dashboard-pinned-order-sync`, `pinned-dnd-fallback`, `pinned-cross-tab-storage-sync`.

### Detalhes técnicos

- **Por que reusar o singleton do hook**: estado de fallback é da preferência do usuário, não do componente; consistência entre Cmd+K e Dashboard é esperada.
- **Por que adicionar menu `MoreVertical` mesmo sem fallback**: cobre usuários que querem ação direta (clique único) sem precisar arrastar nem ativar modo manual; padrão consagrado (Notion, Linear).
- **Por que `Popover` do shadcn em vez de `DropdownMenu`**: mais flexível para ações com ícones e divisores; já usado em outros pontos do projeto.
- **Por que grip continua visível em fallback (disabled) em vez de ocultar**: previne layout shift e mantém affordance visual ("aqui é zona de reordenação"); padrão idêntico ao Cmd+K.
- **Por que componente `PinnedActionsMenu` separado**: reutilização futura em `/configuracoes/favoritos`; testabilidade isolada.

### Fora de escopo

- Aplicar fallback em `/configuracoes/favoritos` — pode ser próximo plano (componente reutilizável já fica preparado).
- Drag-and-drop touch melhorado — investir em fallback robusto é melhor ROI que perseguir bugs de touch.
- Configuração granular "apenas Dashboard / apenas Cmd+K" — overengineering; preferência única é mais simples.
- Animação de transição ao reordenar via botão — `dnd-kit` cuida quando ativo; replicar manualmente em fallback exigiria FLIP technique custosa.
- Atalhos de teclado dedicados no Dashboard (Alt+setas) — Cmd+K já cobre o caso; cards do Dashboard são clicáveis para navegar, não foco principal de reorder.

