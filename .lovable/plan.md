

## Pinned items no Cmd+K

Adicionar suporte a fixar resultados favoritos no `GlobalSearch`, exibidos em uma seção "Fixados" acima de "Recentes", persistidos em `localStorage`.

### 1. Novo hook `src/hooks/usePinnedSearches.ts`

Espelha a API de `useRecentSearches` (mesma shape `RecentItem`, renomeado conceitualmente como "pinned"):

- Chave: `hr:pinned-searches:v1`
- Limite: 10 itens
- API: `{ items, pin(item), unpin(id, kind), isPinned(id, kind), clear() }`
- `pin` adiciona se ausente (idempotente); `unpin` remove por `id+kind`
- Sync entre abas via evento `storage` (mesma estratégia de `useRecentSearches`)
- Reaproveita o tipo `RecentItem`/`RecentKind` exportado por `useRecentSearches.ts`

### 2. Atualizar `src/components/layout/GlobalSearch.tsx`

**Imports e estado**:
- Adicionar `usePinnedSearches` e ícones `Pin`, `PinOff`, `Star` (lucide-react).

**Nova seção "Fixados"** (renderizada antes de "Recentes" quando query vazia, fora do modo comando):
- Heading "Fixados" com ícone `Star`.
- Cada item usa o mesmo `Icon` por kind (`recentIconFor`) e dispara `recordAndGo(item)` no select (mantém comportamento de também adicionar a recentes — útil para reordenar relevância).
- `Pin` indicator à direita (substitui o `Clock` dos recentes).

**Toggle pin em cada resultado de busca** (Colaboradores, Objetivos, Feedbacks, Treinamentos):
- Adicionar um botão pequeno à direita do `CommandItem` (ícone `Pin`/`PinOff` conforme `isPinned`).
- Botão usa `onClick` com `e.stopPropagation()` + `e.preventDefault()` para não disparar o `onSelect` do item (que navegaria).
- `aria-label` dinâmico: "Fixar no Cmd+K" / "Desafixar do Cmd+K".

**Filtro de duplicatas em "Recentes"**: itens já fixados não aparecem em "Recentes" (evita redundância visual). Filtrar `recentItems` por `!isPinned(it.id, it.kind)`.

**Condição de exibição**:
- `showPinned = !isCommandMode && isEmptyQuery && pinnedItems.length > 0`
- `showRecents = !isCommandMode && isEmptyQuery && filteredRecents.length > 0`
- `CommandSeparator` entre Fixados e Recentes quando ambos visíveis.

**Empty state**: ajustar mensagem do `CommandEmpty` para mencionar fixados quando relevante (sem mudança grande — o texto atual "Comece a digitar..." continua válido).

### 3. Atualizar testes existentes

`src/components/layout/__tests__/GlobalSearch.test.tsx`:
- Adicionar mock de `@/hooks/usePinnedSearches` retornando `{ items: [], pin: vi.fn(), unpin: vi.fn(), isPinned: () => false, clear: vi.fn() }` para não quebrar os 3 testes existentes.

### 4. Novos testes

Adicionar 2 casos em `GlobalSearch.test.tsx`:

- **"pins a result via the pin button"**: abrir, buscar "Ana", clicar no botão pin do item → `pinMock` chamado com payload do colaborador; navegação **não** disparada (`navigateMock` não chamado).
- **"shows pinned section before recents when query is empty"**: re-mock `usePinnedSearches` retornando 1 item fixado; abrir → seção "Fixados" visível com o item; ordem no DOM: Fixados antes de Recentes (verificar via `findAllByRole("option")` ou ordem dos headings).

### Notas técnicas

- `cmdk` filtra por `value`; itens fixados/recentes na seção dedicada usam `value` prefixado (`fixado ...` / `recente ...`) que só casam quando query está vazia — aceitável já que essas seções só renderizam com `isEmptyQuery`.
- Botão de pin dentro de `CommandItem`: `cmdk` não intercepta cliques em filhos interativos desde que `stopPropagation` seja chamado. Usar `<button type="button">` simples (não `Button` do shadcn) para evitar estilos pesados; classes utilitárias para hover/focus.
- Persistência: chave separada (`v1`) — não migra de "recentes". Se o usuário já tem recentes, eles continuam intactos.
- Sem mudança de schema, sem migração, sem mudança em `useRecentSearches`.
- `RecentItem`/`RecentKind` reaproveitados do hook existente para garantir compatibilidade de tipos entre as duas listas.

### Validação

- Fixar um colaborador via botão pin → aparece em "Fixados" ao reabrir Cmd+K.
- Recarregar página → fixados persistem.
- Item fixado **não** duplica em "Recentes".
- Desafixar via botão remove da seção.
- Abrir em outra aba → fixados sincronizam (evento `storage`).
- Os 5 testes (3 antigos + 2 novos) passam.

