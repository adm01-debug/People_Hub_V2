

## Refatorar GlobalSearch.tsx em componentes menores

Quebra o `GlobalSearch.tsx` (525 linhas) em subcomponentes coesos sob `src/components/layout/global-search/`, mantendo 100% do comportamento atual: DnD nos fixados, atalho Cmd+D, modo comando (`>`), sincronização entre abas, recentes e índice de busca.

### Nova estrutura de arquivos

```text
src/components/layout/
├── GlobalSearch.tsx                        (orquestrador, ~150 linhas)
└── global-search/
    ├── types.ts                            (PinnableItem type compartilhado)
    ├── PinToggleButton.tsx                 (botão Pin/PinOff usado em várias seções)
    ├── PinnedSection.tsx                   (CommandGroup "Fixados" + DndContext + SortablePinnedRow)
    ├── SortablePinnedRow.tsx               (linha sortable individual com GripVertical)
    ├── RecentsSection.tsx                  (CommandGroup "Recentes" + botão "Limpar")
    ├── QuickCommandsList.tsx               (CommandGroup de ações rápidas em modo `>`)
    └── ResultsSection.tsx                  (4 CommandGroups: profiles, objectives, feedbacks, trainings)
```

### Responsabilidades

**`types.ts`** — `export type PinnableItem = Omit<RecentItem, "ts">`. Tipo central reutilizado pelos subcomponentes para evitar imports cruzados.

**`PinToggleButton.tsx`** — botão isolado que renderiza `Pin`/`PinOff` conforme `isPinned`. Recebe `item: PinnableItem`, `pinned: boolean`, `onToggle: (item) => void`. Stop propagation para não disparar seleção do `CommandItem` pai. Hoje é JSX inline duplicado em ~4 lugares.

**`SortablePinnedRow.tsx`** — extrai o componente `SortablePinnedRow` já existente dentro do GlobalSearch. Recebe `item`, `onSelect`, `onUnpin`. Encapsula `useSortable`, `GripVertical`, ícone por kind e `CommandItem`.

**`PinnedSection.tsx`** — renderiza `CommandGroup heading="Fixados"` envolvendo `DndContext` + `SortableContext` + lista de `SortablePinnedRow`. Recebe `items`, `onReorder`, `onSelect`, `onUnpin`. Retorna `null` se vazio. Mantém os sensores `PointerSensor` (4px) e `KeyboardSensor` configurados no escopo.

**`RecentsSection.tsx`** — `CommandGroup heading="Recentes"` com lista de itens recentes mapeados para ícone por kind. Inclui o `CommandItem` "Limpar recentes" no rodapé do grupo. Recebe `items`, `onSelect`, `onClear`. Retorna `null` se vazio.

**`QuickCommandsList.tsx`** — `CommandGroup heading="Ações rápidas"` com a lista hardcoded de comandos (`new-feedback`, `new-objective`, `new-training`, etc.). A lista de comandos vira constante exportada `QUICK_COMMANDS` para o orquestrador conseguir resolver pelo `id` quando o usuário seleciona. Props: `onSelect: (command) => void`.

**`ResultsSection.tsx`** — recebe `data: SearchIndex | null`, `pinnedItems`, `onSelect`, `onTogglePin`, `isPinned`. Renderiza os 4 grupos (Pessoas, Objetivos, Feedbacks, Treinamentos) com seus respectivos `CommandItem` + `PinToggleButton`. Cada grupo só renderiza se houver itens. Mantém o mesmo `value` normalizado (importante para o lookup do atalho Cmd+D).

### O que fica no `GlobalSearch.tsx` orquestrador

- Estado: `open`, `query`.
- Hooks: `useGlobalSearchIndex`, `useRecentSearches`, `usePinnedSearches`, `useNavigate`.
- Atalho global Ctrl/Cmd+K para abrir.
- Atalho Cmd+D dentro do dialog (continua aqui — precisa do `pinnableMap` que conhece todas as seções).
- Construção do `pinnableMap` (delegado para um helper `buildPinnableMap(data, pinnedItems)` em `global-search/pinnable-map.ts` se ficar grande, ou inline).
- Handlers `handleSelect`, `togglePinItem`, `handleReorder`.
- Lógica de modo comando (`isCommandMode = query.startsWith(">")`).
- Botão trigger no header + `CommandDialog` shell + `CommandInput` + footer com dicas de atalho.
- Composição: `<PinnedSection />`, `<RecentsSection />`, `<QuickCommandsList />` ou `<ResultsSection />` conforme estado.

### Garantias de não-regressão

- **Test suite intacto**: `src/components/layout/__tests__/GlobalSearch.test.tsx` continua passando sem mudanças (testa o componente público pelo seletor de UI, não internals).
- **Mesmos `value`s** nos `CommandItem` para o atalho Cmd+D continuar resolvendo via `data-value`.
- **Mesmo storage key** (`hr:pinned-searches:v1`, `hr:recent-searches:v1`) — refatoração não toca em hooks.
- **DnD**: sensores e `closestCenter` preservados em `PinnedSection`.
- **Acessibilidade**: `aria-label`s mantidos idênticos em todos os botões.

### Notas técnicas

- Subcomponentes recebem callbacks puros (não importam hooks de storage) — orquestrador centraliza efeitos.
- Sem mudança em `usePinnedSearches`, `useRecentSearches`, `useGlobalSearchIndex`, `cmdk` ou `@dnd-kit`.
- Sem novas dependências.
- Imports nos subcomponentes vão para `@/components/ui/command`, `@/components/ui/button`, `lucide-react` — mesmos do arquivo atual.

### Validação após refatoração

1. Cmd+K abre, busca filtra, resultados navegam.
2. Pin/unpin via botão e via Cmd+D continuam funcionando.
3. DnD reordena fixados e persiste após reload.
4. Modo `>` lista comandos rápidos e executa.
5. Recentes aparecem e "Limpar" funciona.
6. Sincronização entre abas (storage event) intacta.
7. `npm run test` passa em `GlobalSearch.test.tsx`.

