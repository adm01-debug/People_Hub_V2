

## Reordenação por teclado dos fixados no Cmd+K com anúncios LiveAnnouncer

### Objetivo

Permitir reordenar itens fixados no Cmd+K usando apenas teclado, com atalhos intuitivos (Alt+setas/Home/End) e anúncios completos via LiveAnnouncer para usuários de leitor de tela. Endurecer o suporte existente, fechando lacunas e cobrindo todos os modos de interação.

### Estado atual (auditoria)

**O que já funciona:**
- `GlobalSearch.tsx` já tem handler global para `Alt+↑/↓/Home/End` que detecta o item pinned selecionado pela cmdk e chama `reorder(...)`. Coberto por `GlobalSearch.keyboard-reorder.test.tsx`.
- `dndA11y.ts` define announcements DnD (drag start/over/end/cancel) integrados ao LiveAnnouncer global via `useAnnounce`.
- `PinnedSection.tsx` instancia `KeyboardSensor` do `@dnd-kit/core` com `sortableKeyboardCoordinates`, permitindo modo "DnD por teclado" no handle (Tab→Space→setas→Space).
- `PinnedReorderControls.tsx` (componente botões "↑/↓") existe e é renderizado em modo `srOnly` quando DnD está disponível, e visível quando `fallbackActive`.
- `pinnedScreenReaderInstructions` em PT-BR já documenta o fluxo do KeyboardSensor.

**Lacunas identificadas:**

1. **Handler `Alt+seta` no GlobalSearch usa apenas `announce()` direto**, mas a mensagem não inclui posição "de N" no `Alt+Home`/`Alt+End` (só posição final, sem origem). Inconsistente com `dndA11y` (que diz "movido para posição X de N").
2. **Sem anúncio de "no-op" para `Alt+↑` no topo / `Alt+↓` no fim**. Usuário SR pressiona e nada é anunciado — silêncio confuso. Hoje os testes garantem que é silencioso, mas isso degrada UX. Plano: anunciar `"<label> já está na primeira posição"` / `"...última posição"` em modo polite.
3. **Sem atalho dedicado para "iniciar modo de reordenação por teclado" sem usar mouse no handle**. Hoje o KeyboardSensor exige Tab até o handle (button com aria-label) e Space — funciona, mas o anúncio inicial só dispara quando o drag começa de fato. Não há instrução proativa quando o foco entra no item pinned. Plano: instrução curta no `aria-describedby` da row pinned.
4. **`PinnedReorderControls` em modo srOnly**: os botões ↑/↓ existem, mas o `aria-label` não inclui posição atual ("Mover Bruno Lima para cima" sem dizer "de posição 2"). Anúncio após click usa `announce` mas sem indicar nova posição.
5. **`Alt+Shift+↑/↓` para mover múltiplos passos** (ex.: 5 posições) — não pedido explicitamente, mas natural. Deixar fora de escopo; manter implementação só com 1 passo + Home/End.
6. **Falta atalho documentado em `KeyboardShortcutsDialog`**: o diálogo de atalhos não menciona `Alt+↑/↓/Home/End` para reordenação no Cmd+K. Usuários não descobrem a feature.
7. **Quando reordenação ocorre via KeyboardSensor (DnD interno)**, `dndA11y.onDragEnd` anuncia. Mas se ocorrer via handler `Alt+seta` direto, mensagens podem se confundir (não há DnD ativo). Garantir que mensagens são consistentes em PT-BR e contém label + nova posição + total.

### Solução

**1. Endurecer handler `Alt+setas` em `GlobalSearch.tsx`**

- Manter detecção do item pinned selecionado via `[cmdk-item][data-value^="fixado "][data-selected="true"]`.
- Para `Alt+↑/↓`:
  - Se já está no topo/fim (no-op): `announce(`<label> já está na ${posição} posição.`, "polite")` em vez de silêncio absoluto.
  - Se mutação ocorre: já chama `reorder()`; após, anunciar mensagem unificada `"<label> movido para posição N de M."` (já está; manter formato).
- Para `Alt+Home/End`:
  - Anúncio incluir "movido da posição X para a posição Y de M".
- Garantir `event.preventDefault()` em todos os ramos para não navegar lista cmdk.

**2. Melhorar `PinnedReorderControls.tsx`**

- `aria-label` dos botões ↑/↓ passar a incluir posição atual e total: `"Mover Bruno Lima para cima (atualmente 2 de 5)"`.
- Após click, anunciar via `useAnnounce`: `"Bruno Lima movido para posição 1 de 5."` (consistente com handler de teclado e DnD).
- Adicionar `Home`/`End` virtuais como botões "Mover para o topo" / "Mover para o fim" quando o item não estiver na ponta correspondente — apenas em modo `fallbackActive` (visível). No modo `srOnly` (DnD ativo), manter apenas ↑/↓ para não poluir SR.

**3. Instrução proativa no foco do item pinned**

- Em `SortablePinnedRow.tsx`: adicionar `aria-describedby` referenciando um `<span id="pinned-row-instructions" className="sr-only">` montado uma vez no `PinnedSection` com texto: `"Pressione Alt+seta para cima ou para baixo para reordenar. Alt+Home para mover ao topo, Alt+End para o fim."`.
- O elemento de instruções é único por seção (não duplicado por linha) e referenciado por todas as rows via mesmo `id`.

**4. Anúncio consistente: helper centralizado**

- Criar `src/components/pinned/pinnedReorderAnnounce.ts` com:
  ```ts
  export function announceReorderResult(
    announce: AnnounceFn,
    label: string,
    newIndex: number,
    total: number,
    oldIndex?: number,
  ): void
  ```
- Mensagem: `"<label> movido${oldIndex != null ? ` da posição ${oldIndex+1}` : ""} para posição ${newIndex+1} de ${total}."`
- Usado por: handler `Alt+setas` no GlobalSearch, `PinnedReorderControls` (botões), e `dndA11y.onDragEnd` (substitui texto inline).
- Mensagem de no-op: `announceReorderNoOp(announce, label, position, total, edge: "first" | "last")` → `"<label> já está na primeira posição."` / `"...última posição."`.

**5. Documentar atalhos em `KeyboardShortcutsDialog`**

- Adicionar nova seção "Reordenar fixados (Cmd+K)" com:
  - `Alt+↑` / `Alt+↓` — mover item selecionado uma posição.
  - `Alt+Home` / `Alt+End` — mover para o topo / fim.
  - `Tab → Espaço → setas → Espaço` — modo arrastar via teclado (drag-and-drop).
  - `Esc` — cancelar arraste em andamento.

**6. Endurecer `dndA11y.ts`**

- Refatorar `onDragEnd` para usar `announceReorderResult` (não duplicar string).
- `onDragOver`: manter formato atual ("movido para posição X de N") — também via helper.
- `onDragCancel`: já usa "assertive"; manter.

### Mudanças

**Modificados:**

- `src/components/layout/GlobalSearch.tsx`:
  - No handler `Alt+setas`: incluir `oldIndex` na mensagem; tratar no-op com anúncio polite (não mais silencioso).
  - Importar e usar `announceReorderResult` / `announceReorderNoOp`.
  - **Atenção**: ajustar testes existentes em `GlobalSearch.keyboard-reorder.test.tsx` que esperam `expect(announceMock).not.toHaveBeenCalled()` no caso de no-op — agora deve esperar a mensagem nova. Atualizar assertions.

- `src/components/pinned/PinnedReorderControls.tsx`:
  - `aria-label` mais descritivo (inclui posição atual / total).
  - Adicionar botões "Mover ao topo" / "Mover ao fim" no modo `fallbackActive` (visível).
  - Usar `announceReorderResult` após click.

- `src/components/pinned/dndA11y.ts`:
  - Usar `announceReorderResult` no `onDragEnd` para mensagem unificada.
  - Manter `onDragStart`/`onDragOver`/`onDragCancel` mas centralizar formatação via helpers.

- `src/components/layout/global-search/SortablePinnedRow.tsx`:
  - Adicionar `aria-describedby="pinned-row-instructions"` no CommandItem.

- `src/components/layout/global-search/PinnedSection.tsx`:
  - Renderizar `<span id="pinned-row-instructions" className="sr-only">…</span>` uma vez (após o `CommandGroup heading`, antes da lista).

- `src/components/layout/KeyboardShortcutsDialog.tsx`:
  - Adicionar seção "Reordenar fixados (Cmd+K)" com os atalhos listados.

**Novos:**

- `src/components/pinned/pinnedReorderAnnounce.ts`:
  - Helpers `announceReorderResult` e `announceReorderNoOp`.
  - Mensagens em PT-BR; cobertos por testes unitários.

- `src/components/pinned/__tests__/pinnedReorderAnnounce.test.ts`:
  - Cenário 1: `announceReorderResult(announce, "Ana", 0, 3)` → `"Ana movido para posição 1 de 3."`.
  - Cenário 2: idem com `oldIndex=2` → `"Ana movido da posição 3 para posição 1 de 3."`.
  - Cenário 3: `announceReorderNoOp(..., "first")` → `"Ana já está na primeira posição."`.
  - Cenário 4: idem com `"last"` → `"Ana já está na última posição."`.

- `src/test/regressions/cmdk-keyboard-reorder-announce.test.tsx`:
  - Cenário 1: `Alt+↑` no topo → anúncio "já está na primeira posição" (polite).
  - Cenário 2: `Alt+↓` no fim → anúncio "já está na última posição".
  - Cenário 3: `Alt+Home` no item 3 (de 3) → anúncio "movido da posição 3 para posição 1 de 3".
  - Cenário 4: click no botão `↑` em `PinnedReorderControls` → `reorder` chamado + anúncio com nova posição.
  - Cenário 5: aria-describedby presente em row pinned aponta para `pinned-row-instructions` montado.
  - Cenário 6: `KeyboardShortcutsDialog` exibe a seção "Reordenar fixados".

**Testes a atualizar:**

- `src/components/layout/__tests__/GlobalSearch.keyboard-reorder.test.tsx`:
  - Cenários "Alt+↑ no primeiro" / "Alt+↓ no último" passam de `expect(announceMock).not.toHaveBeenCalled()` para `expect(announceMock).toHaveBeenCalledWith(/já está na (primeira|última) posição/)`.
  - Reorder ainda **não** é chamado (mantém `expect(reorderMock).not.toHaveBeenCalled()`).

### Critérios de sucesso

- `Alt+↑/↓/Home/End` reordena fixados no Cmd+K com anúncio claro contendo label, nova posição e total.
- No-op (já está no topo/fim) gera anúncio explicativo em vez de silêncio.
- Botões inline (`PinnedReorderControls`) têm `aria-label` informativo e anunciam após click.
- Foco em row pinned anuncia instrução de reordenação via `aria-describedby`.
- `KeyboardShortcutsDialog` documenta os atalhos.
- DnD via mouse, KeyboardSensor (Space+setas) e Alt+setas usam o **mesmo** formato de mensagem.
- Sem regressão em: `GlobalSearch.test`, `GlobalSearch.first-pin-focus`, `pinned-undo`, `pinned-cross-tab-storage-sync`, `dashboard-pinned-keyboard-nav`.
- Novos testes passam.

### Detalhes técnicos

- **Por que centralizar mensagens em um helper**: três caminhos (Alt+seta, botões inline, dnd-kit) precisam falar a mesma língua para SR. Divergência confunde usuários.
- **Por que anunciar no-op em vez de silenciar**: silêncio é interpretado como "tecla não funcionou" pelo SR; anúncio explica o porquê.
- **Por que `aria-describedby` único por seção (não por row)**: instruções são idênticas para todos os itens; duplicar IDs é inválido. Compartilhar via mesmo `id` é padrão WAI-ARIA.
- **Por que não Alt+Shift+setas multi-step**: aumenta superfície de bug; `Home`/`End` cobre o uso de "ir para extremo" que é o caso principal.
- **Por que adicionar botões "ao topo"/"ao fim" só no modo fallback visível**: no modo srOnly, esses controles inflariam a leitura. Para SR avançado, `Alt+Home/End` resolve.
- **Por que ajustar testes existentes em vez de criar novos para os mesmos cenários**: o comportamento muda intencionalmente (silêncio → anúncio); manter os testes atualizados evita falsos positivos.

### Fora de escopo

- Reordenação por teclado fora do Cmd+K (página `/configuracoes/favoritos` e `PinnedShortcuts` no Dashboard) — pode ser próximo plano se houver demanda.
- `Alt+Shift+setas` para multi-step.
- Animação de "deslocamento visual" durante reordenação por teclado — DnD-kit já dá feedback visual via `transform`; replicar para `Alt+seta` seria custoso.
- Configuração de modificador (Alt vs Ctrl) por preferência — Alt já é convenção (Trello, Notion).

