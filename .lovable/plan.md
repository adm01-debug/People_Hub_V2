

## Reordenar itens fixados via drag-and-drop — já implementado

A funcionalidade pedida já está ativa em `src/components/layout/global-search/PinnedSection.tsx` + `SortablePinnedRow.tsx` (vide arquivos no contexto).

### Estado atual

| Camada | Implementação |
|---|---|
| **Lib** | `@dnd-kit/core` + `@dnd-kit/sortable` |
| **Container** | `PinnedSection` envolve a lista em `DndContext` (sensores Pointer + Keyboard) e `SortableContext` com `verticalListSortingStrategy` |
| **Linha** | `SortablePinnedRow` usa `useSortable`; handle visual = ícone `GripVertical` à esquerda com `aria-label="Reordenar {label}"` |
| **Acessibilidade** | `KeyboardSensor` com `sortableKeyboardCoordinates` → reordenação por teclado (Tab no handle, Espaço para pegar, ↑↓ para mover, Espaço para soltar) |
| **Persistência** | `onDragEnd` chama `reorder(fromId, fromKind, toId, toKind)` em `usePinnedSearches`, que atualiza estado e grava em `localStorage` (`hr:pinned-searches:v1`) |
| **Cross-tab sync** | Listener `storage` no hook propaga nova ordem para outras abas (verificado em iteração anterior) |
| **UX clique vs drag** | `PointerSensor` com `activationConstraint: { distance: 4 }` → clique no handle não dispara seleção do `CommandItem`; `onMouseDown`/`onClick` no botão fazem `stopPropagation` |
| **Feedback visual** | `opacity: 0.5` no item arrastado via `isDragging` |

### Conclusão

Nada a implementar. Para validar manualmente:

1. Abra Cmd+K → fixe 2+ itens (clique no ícone de pin de qualquer resultado).
2. Passe o mouse sobre um item fixado → ícone `GripVertical` aparece à esquerda.
3. Arraste pelo grip para reordenar; ou foque o grip via Tab e use Espaço + ↑↓ + Espaço.
4. Feche e reabra Cmd+K → nova ordem persiste.
5. Abra outra aba → ordem reflete sem reload.

Se quiser **algo adicional** (ex.: animação de spring mais elaborada, drag overlay com preview, suporte a touch gestures dedicado para mobile, ou indicador visual de drop zone), abra uma nova iteração descrevendo o comportamento desejado.

