

## Busca e paginação na lista de Buscas Fixadas

### Diagnóstico

`src/pages/PinnedSearches.tsx` já possui:
- Filtro por `kind` via `<PinnedFilters>` (Pessoas/Objetivos/Feedbacks/Treinos/Comandos).
- Input de busca livre (`query` state) com normalização sem acento via `normalize()`.
- `filtered` com `useMemo` aplicando filtro + busca.
- Lista renderizada via `DndContext` + `SortableContext` sobre `filtered`.

**Faltam:**
- Paginação: hoje renderiza todos os `filtered` de uma vez. Com 10 itens (limite atual `MAX_PINNED`) não é crítico, mas o usuário pediu explicitamente para facilitar quando tiver muitos *dentro do limite*. Ajuda agora e fica pronto se `MAX_PINNED` subir.
- Highlight do termo buscado nos resultados.
- Atalho de teclado para focar a busca (`/` ou Cmd+F local).
- Contador "X de Y resultados" quando filtro/busca está ativo.

### Solução

**1. Highlight do termo buscado**
Novo helper `highlightMatch(text, query)` em `src/components/pinned/highlightMatch.tsx` que retorna `ReactNode[]` com `<mark>` envolvendo trechos correspondentes (case/acento-insensitive, sem regex injection).
`PinnedListItem` recebe nova prop opcional `highlightQuery?: string` e aplica o highlight em `label` e `sublabel`. Estilo: `<mark>` com `bg-primary/20 text-foreground rounded-sm px-0.5`.

**2. Paginação client-side**
- Novo state `page` (1-indexed) e constante `PAGE_SIZE = 5` em `PinnedSearches.tsx`.
- `paginated = filtered.slice((page-1)*PAGE_SIZE, page*PAGE_SIZE)`.
- `totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))`.
- `useEffect` reseta `page` para 1 quando `filter` ou `query` muda, e clampa se `page > totalPages` (ex.: deletar item da última página).
- Renderizar paginação só se `filtered.length > PAGE_SIZE`.
- Componente `<Pagination>` (já existe em `src/components/ui/pagination.tsx`) com Previous/Next + números (mostrar até 5 números com ellipsis se necessário).
- DnD continua operando sobre `paginated` (apenas visíveis); `reorder` do hook recebe IDs corretos. Quando arrasta, só reordena dentro da página visível — comportamento aceitável e explicado no `aria-description`.

**3. Contador e UX**
- Abaixo do input de busca, adicionar linha sutil: `Mostrando X–Y de Z favoritos` (quando há filtro/busca ativo ou múltiplas páginas). Usa `aria-live="polite"`.
- Vazio com filtro/busca: já tratado; manter.

**4. Atalho de teclado `/` para focar busca**
- `useEffect` global em `PinnedSearches.tsx` que escuta `keydown`, foca o input se tecla é `/` e target não é input/textarea/contenteditable. `searchInputRef = useRef<HTMLInputElement>(null)`.
- Placeholder do input atualizado: `Buscar em favoritos… (pressione /)`.

**5. Acessibilidade**
- Paginação herda labels do componente `Pagination` existente (em inglês — adaptar via children/aria-label para PT: "Página anterior", "Próxima página", "Ir para página N").
- Contador com `aria-live="polite"` anuncia mudanças de paginação/filtro para SR.
- DnD: `pinnedScreenReaderInstructions` já cobre; opcional adicionar nota de paginação.

### Mudanças

**Modificado: `src/pages/PinnedSearches.tsx`**
- Adicionar `PAGE_SIZE`, state `page`, `searchInputRef`.
- `useEffect` de reset de página quando `filter`/`query` muda.
- `useEffect` de clamp se `filtered.length` cai (após remoção/restauração).
- `useEffect` de listener `/` para focar input.
- `paginated`, `totalPages`, `start`, `end` derivados via `useMemo`.
- Substituir `filtered.map` no DnD por `paginated.map`; ajustar `filteredIds` → `paginatedIds`.
- Adicionar contador `Mostrando X–Y de Z` após input de busca.
- Renderizar `<Pagination>` abaixo da lista quando `totalPages > 1`.
- Atualizar `placeholder` do input.
- Passar `highlightQuery={query}` para `PinnedListItem`.
- `ref={searchInputRef}` no `<Input>`.

**Modificado: `src/components/pinned/PinnedListItem.tsx`**
- Nova prop opcional `highlightQuery?: string`.
- Substituir render direto de `item.label` e `item.sublabel` por `highlightMatch(text, highlightQuery)` quando prop existe.

**Novo: `src/components/pinned/highlightMatch.tsx`**
- Função pura que recebe `(text: string, query?: string): ReactNode`.
- Normaliza ambos sem acento/case, encontra todos os ranges no texto original (preservando capitalização original), retorna spans/marks intercalados.
- Edge cases: query vazia → retorna `text`; query > text → retorna `text`; múltiplas ocorrências → todas marcadas.

### Critérios de sucesso

- Com 6+ favoritos, paginação aparece (5/página); navegação Previous/Next funciona.
- Buscar "obj" (com 8 favoritos contendo "objetivo") → só matches; highlight visível em label/sublabel; contador "Mostrando 1–5 de 6".
- Trocar filtro reseta para página 1.
- Remover último item da página 2 → volta automaticamente para página 1.
- Restaurar item via undo → aparece na lista; paginação atualiza.
- Pressionar `/` fora de inputs → foca o campo de busca.
- Pressionar `/` dentro do próprio input → digita "/" normalmente.
- DnD continua funcionando dentro da página visível; SR ainda anuncia reorder.
- Sem regressão em sync toasts, removal history, filtros existentes.
- Lighthouse a11y mantém score; `<mark>` tem contraste OK (`bg-primary/20`).

### Detalhes técnicos

- `PAGE_SIZE = 5` é razoável para o limite atual de 10; revisitar se `MAX_PINNED` subir.
- Highlight evita `dangerouslySetInnerHTML`: usa array de `ReactNode` com `key` por índice de range.
- Normalização do highlight reaproveita lógica `normalize()` (NFD + lowercase) já em `PinnedSearches.tsx` — extrair para `src/components/pinned/normalize.ts` e importar em ambos lugares (DRY).
- Listener de `/`: usar `e.key === "/"`, checar `e.target instanceof HTMLElement` e tag não-editável; `e.preventDefault()` antes de `focus()` para evitar inserir "/".
- `Pagination` do shadcn renderiza `<a>` — usar `onClick` com `preventDefault` + `href="#"` (ou `as="button"` via composable wrapper). Vou converter para `<button>` via `asChild`-pattern simples: passar `href="#"` + `onClick={(e) => { e.preventDefault(); setPage(n); }}`.
- Reorder via DnD afetando só itens da página visível: aceito; `reorder` no hook usa IDs reais, então reposicionamento é correto na lista global.

### Arquivos

**Modificados:**
- `src/pages/PinnedSearches.tsx` — paginação, highlight, atalho `/`, contador.
- `src/components/pinned/PinnedListItem.tsx` — prop `highlightQuery`, render via `highlightMatch`.

**Novos:**
- `src/components/pinned/highlightMatch.tsx` — helper de highlight de matches.
- `src/components/pinned/normalize.ts` — extrair `normalize()` reutilizável.

**Sem mudanças em:** `usePinnedSearches`, `SyncStatusBadge`, `RemovalHistoryPanel`, `PinnedFilters`, `dndA11y`, testes existentes.

### Fora de escopo

- Persistir página atual em URL/localStorage — paginação é efêmera; manter simples.
- Page size configurável via UI — não pedido; 5 é razoável.
- Busca fuzzy (Levenshtein) — `includes` normalizado já cobre 90% dos casos.
- Virtualização (react-window) — desnecessário com `MAX_PINNED = 10`.
- Sincronizar página entre abas — sem valor; cada aba tem contexto próprio.
- Atalhos PageUp/PageDown para paginação — adicionar se virar pedido.

