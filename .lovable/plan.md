

## Já implementado — sem mudanças necessárias

Reordenação via drag-and-drop dos fixados no Cmd+K **já existe e persiste em localStorage**. Foi entregue em iteração anterior desta conversa.

### O que já está em produção

**`src/components/layout/global-search/PinnedSection.tsx`**
- `DndContext` do `@dnd-kit/core` com `PointerSensor` (ativação a 4px) e `KeyboardSensor` (acessível via teclado).
- `SortableContext` com `verticalListSortingStrategy` e estratégia de colisão `closestCenter`.
- Handler `onDragEnd` decodifica IDs no formato `${kind}:${id}` e chama `onReorder(fromId, fromKind, toId, toKind)`.

**`src/components/layout/global-search/SortablePinnedRow.tsx`**
- Cada linha usa `useSortable` com `id = ${kind}:${id}`.
- Handle de arrasto visível (`GripVertical`) com `cursor-grab` / `active:cursor-grabbing`.
- `aria-label="Reordenar {label}"` para leitores de tela.
- `stopPropagation` no handle para não disparar `onSelect` do `CommandItem`.

**`src/hooks/usePinnedSearches.ts`** — função `reorder(fromId, fromKind, toId, toKind)`:
- Encontra índices, faz `splice` imutável, persiste via `writeStorage` no key `hr:pinned-searches:v1`.
- Sincroniza entre abas via `storage` event listener.

**`src/components/layout/GlobalSearch.tsx`** — passa `reorder` do hook como prop `onReorder` para `<PinnedSection />`.

### Como validar

1. Abrir Cmd+K com 2+ itens fixados.
2. Arrastar pelo handle (`⋮⋮` à esquerda) para nova posição → ordem atualiza imediatamente.
3. Fechar e reabrir Cmd+K → ordem nova persiste.
4. Recarregar a página (F5) → ordem persiste (vem do localStorage).
5. Abrir em segunda aba → ordem sincroniza via `storage` event.
6. Navegar pelo handle com Tab + Espaço/Setas → reordenação acessível por teclado funciona.

### Conclusão

Nenhuma alteração de código é necessária. Se você está observando algum comportamento diferente (handle não aparece, drag não persiste, etc.), me diga o sintoma exato que eu investigo como bug.

