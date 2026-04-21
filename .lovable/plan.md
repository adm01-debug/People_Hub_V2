

## Reorder por teclado com anúncios via screen reader

Adicionar suporte completo a reorder por teclado nas duas listas DnD (Cmd+K "Fixados" e tela `/configuracoes/favoritos`), com anúncios via `LiveAnnouncer` informando posição nova/total.

### Estado atual

- `@dnd-kit/sortable` já está configurado com `KeyboardSensor` + `sortableKeyboardCoordinates` em ambas as listas — reorder por teclado **já funciona mecanicamente** (Tab no handle → Espaço para pegar → ↑↓ para mover → Espaço para soltar → Esc para cancelar).
- O que **falta**: anúncios contextualizados em português via `aria-live` durante o ciclo do drag (pegou, moveu, soltou, cancelou).

### Mudanças

**1. `src/components/layout/global-search/PinnedSection.tsx`**
- Importar `useAnnounce` de `@/hooks/useAnnounce`.
- Passar `accessibility.announcements` ao `DndContext` com 4 callbacks (`onDragStart`, `onDragOver`, `onDragEnd`, `onDragCancel`) que chamam `announce(...)` em PT-BR.
- Passar `accessibility.screenReaderInstructions` com texto inicial em PT-BR substituindo o default em inglês do `@dnd-kit`.

**2. `src/pages/PinnedSearches.tsx`**
- Mesma adição de `accessibility.announcements` + `screenReaderInstructions` no `DndContext`.
- Reaproveitar o `useAnnounce` já importado.

**3. Helper compartilhado** `src/components/pinned/dndA11y.ts` (novo)
- Exporta `buildPinnedDndAnnouncements(items, announce)` que retorna o objeto `{ onDragStart, onDragOver, onDragEnd, onDragCancel }`.
- Exporta `pinnedScreenReaderInstructions` constante com instruções em PT-BR.
- Centraliza lógica para evitar duplicação entre Cmd+K e tela dedicada.

### Mensagens anunciadas (PT-BR)

| Evento | Mensagem | Canal |
|---|---|---|
| `onDragStart` | "Pegou {label}. Posição atual {n} de {total}. Use as setas para mover, espaço para soltar, escape para cancelar." | polite |
| `onDragOver` (mudou de posição) | "{label} movido para posição {n} de {total}." | polite |
| `onDragEnd` (com mudança) | "{label} solto na posição {n} de {total}." | polite |
| `onDragEnd` (sem mudança) | "{label} solto na posição original." | polite |
| `onDragCancel` | "Reordenação cancelada. {label} permanece na posição {n}." | assertive |

### Instruções para screen reader

Texto fixo exposto via `screenReaderInstructions.draggable`:

> "Para reordenar um item, pressione Tab até o controle de arrasto, depois Espaço ou Enter para selecioná-lo. Use as setas para cima e para baixo para movê-lo. Pressione Espaço novamente para confirmar a nova posição, ou Escape para cancelar."

### Detalhes técnicos

- `accessibility.announcements` do `@dnd-kit/core` recebe callbacks que retornam `string | undefined`; quando string é retornada, o `@dnd-kit` injeta automaticamente em região `aria-live` interna. **Adicionalmente** chamamos `announce(...)` do `LiveAnnouncer` global do projeto para garantir que o canal já validado em testes (`live-announcer.test.tsx`) seja usado, evitando dupla camada conflitante.
- Para evitar anúncio duplicado, o `screenReaderInstructions` continua usando o sistema interno do `@dnd-kit` (apenas instrução estática), enquanto `announcements` aproveita nosso `LiveAnnouncer`.
- Cálculo de posição: usar índice (`activeIndex + 1`) sobre o array `items` passado ao `DndContext`. Como `PinnedSection` recebe `items` direto e `PinnedSearches` usa `filtered`, cada chamada passa o array correspondente para refletir o que o usuário vê.

### Acessibilidade

- Handle `GripVertical` em ambas as telas já tem `aria-label="Reordenar {label}"` e é focável via `<button>` — sem mudanças.
- `KeyboardSensor` já está ativo nos dois `useSensors` — sem mudanças.
- Anúncios fluem pelo `LiveAnnouncer` global → portal em `<body>` → não competem com `status` regions locais (skeletons, etc).

### Validação manual sugerida

1. Cmd+K com 3+ fixados → Tab até o grip → Espaço → ↑/↓ → ouvir anúncio "movido para posição N de M" → Espaço → ouvir "solto na posição N de M".
2. Mesmo fluxo em `/configuracoes/favoritos`.
3. Esc no meio do drag → ouvir "Reordenação cancelada".
4. Verificar com screen reader real (NVDA/VoiceOver) ou inspecionando `role="status"` no DOM.

### Fora de escopo

- Não alterar o sistema interno de anúncios do `@dnd-kit` além de PT-BR para `screenReaderInstructions`.
- Sem novos atalhos além dos já fornecidos pelo `sortableKeyboardCoordinates` (Espaço/setas/Esc).
- Sem testes automatizados nesta iteração (anúncios DnD são difíceis de testar de forma estável; manual + revisão de tipos).
- Sem mudar visual do handle ou do item durante drag por teclado.

