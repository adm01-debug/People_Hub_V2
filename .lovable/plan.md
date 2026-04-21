

## Reorder por DnD no widget "Meus favoritos" do Dashboard

Adicionar drag-and-drop ao `PinnedShortcuts` no Dashboard, reaproveitando a infraestrutura já consolidada (`@dnd-kit` + `usePinnedSearches.reorder` + helpers de a11y). A ordem é compartilhada via `localStorage` `hr:pinned-searches:v1`, então qualquer mudança aqui aparece no Cmd+K e na tela `/configuracoes/favoritos` (após reload, dada a limitação intra-aba já documentada).

### Mudanças

**1. `src/components/dashboard/PinnedShortcuts.tsx`** (refatorar)
- Envolver o grid em `DndContext` + `SortableContext` (estratégia `rectSortingStrategy` para grid 2D).
- Sensores: `PointerSensor` (8px ativação) + `KeyboardSensor` com `sortableKeyboardCoordinates`.
- Handler `onDragEnd` calcula novo array via `arrayMove(items, oldIndex, newIndex)` e chama `reorder(newOrder)` do `usePinnedSearches`.
- Reaproveitar `buildPinnedDndAnnouncements` + `pinnedScreenReaderInstructions` de `src/components/pinned/dndA11y.ts` para anúncios PT-BR.
- Reaproveitar `useAnnounce` do `LiveAnnouncer`.
- Extrair o card atual em sub-componente `SortableShortcutCard` que usa `useSortable({ id: ${kind}:${id} })`.

**2. `SortableShortcutCard`** (novo, mesmo arquivo)
- Recebe `item` + `onUnpin`.
- Aplica `transform`/`transition` do `@dnd-kit/utilities` `CSS.Transform.toString`.
- `opacity: 0.5` durante `isDragging` + `ring-2 ring-primary` para feedback visual.
- **Layout**: adicionar handle de arrasto (`GripVertical`) no canto superior esquerdo do card, visível em hover/focus (mesma técnica do `X`). Botão `<button>` com `{...attributes} {...listeners}` e `aria-label="Reordenar {label}"`.
- O `Link` continua envolvendo apenas o conteúdo (ícone + texto), **não** o handle nem o `X`, para evitar interferência do DnD com a navegação.

### Estrutura do card (resultado visual)

```
┌─────────────────────────┐
│ ⋮⋮              ✕       │ ← handle (esq, hover) + unpin (dir, hover)
│ ┌──┐                    │
│ │🎯│                    │
│ └──┘                    │
│ Nome do item            │
│ contexto…               │
└─────────────────────────┘
```

- Handle e X só aparecem em `group-hover` / `focus-within`.
- Card inteiro continua clicável via `Link` absoluto sobreposto OU mantendo `Link` como container com `stopPropagation` no handle e no X.
- **Decisão**: manter `Link` como container atual; adicionar `e.preventDefault()` + `e.stopPropagation()` nos handlers do handle (mesma técnica já usada no `X`). O `pointer-events` durante o drag impede ativação do `Link`.

### Acessibilidade

- `KeyboardSensor` ativa: Tab → handle → Espaço → setas → Espaço.
- Anúncios via `LiveAnnouncer` global (já validado): "Pegou X. Posição N de M…", "X movido para posição N de M", "X solto na posição N de M", "Reordenação cancelada".
- `screenReaderInstructions` PT-BR injetadas no `DndContext`.
- Handle tem `aria-label="Reordenar {label}"` e é focável.

### Sincronização com Cmd+K e tela dedicada

- `usePinnedSearches.reorder(newOrder)` grava em `localStorage` (`hr:pinned-searches:v1`) e atualiza o estado local da instância.
- **Limitação conhecida** (mesma da iteração anterior): outras instâncias do hook na **mesma aba** não recebem o update sem reload — só entre abas via `storage` event. Isso afeta Dashboard ↔ Cmd+K abertos simultaneamente.
- **Esta iteração não resolve essa limitação** (fora de escopo; já registrada como recomendação anterior). A ordem persiste corretamente e aparece sincronizada após reload ou ao abrir Cmd+K em nova aba.

### Arquivos editados

| Arquivo | Mudança |
|---|---|
| `src/components/dashboard/PinnedShortcuts.tsx` | Adiciona DnD: `DndContext`, `SortableContext`, sub-componente `SortableShortcutCard` com handle, anúncios via helper compartilhado |

Nenhum outro arquivo é tocado: `usePinnedSearches.reorder` já existe; `dndA11y.ts` já existe; `useAnnounce` já existe.

### Validação manual sugerida (próxima iteração)

1. Dashboard com 3+ fixados → arrastar card 1 para posição 3 → reload → confirma nova ordem.
2. Tab até handle → Espaço → ↓↓ → Espaço → ouvir anúncios → reload → confirma.
3. Abrir Cmd+K → confirma mesma ordem.
4. Click no card durante drag não deve navegar; click normal continua navegando.

### Fora de escopo

- Sincronização intra-aba entre instâncias do hook (recomendação aberta da iteração anterior).
- Mudar visual base do card (apenas adicionar handle).
- Drag entre o widget do Dashboard e o Cmd+K (são contextos separados; ordem é compartilhada via storage, não via drag cross-context).
- Animação custom de drop (usar default do `@dnd-kit`).

