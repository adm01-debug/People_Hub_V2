

## Reordenação por teclado dos fixados no Cmd+K

### Diagnóstico

Configuração atual (`PinnedSection.tsx` + `SortablePinnedRow.tsx`):
- `KeyboardSensor` com `sortableKeyboardCoordinates` já está ativo.
- Handle `<button aria-label="Reordenar X">` com `{...attributes} {...listeners}` do `useSortable`.
- Anúncios SR via `buildPinnedDndAnnouncements` + instruções em PT-BR.

**Por que não funciona dentro do `CommandDialog`** (cmdk):
1. **Tab não chega ao handle**: cmdk gerencia foco programaticamente no `CommandInput` e usa virtualização de foco (`aria-activedescendant`) nos `CommandItem`s — `<button>` interno fica fora da fila de Tab nativa enquanto o input retém foco.
2. **↑/↓ interceptados**: cmdk usa setas para mover seleção entre items; `@dnd-kit/sortable/sortableKeyboardCoordinates` nunca recebe os eventos quando o handle está "ativo".
3. **Enter dispara `onSelect`** do `CommandItem` (navega para a página) em vez de soltar o item.
4. **Espaço no input**: cmdk trata Espaço como caractere de busca, não como ativador do drag.

### Solução

Fluxo de teclado **sem brigar com o cmdk**, ativado por modificadores que o cmdk não usa:

**Modo "reorder" ativado por Alt+↑ / Alt+↓** quando o item fixado está selecionado no cmdk (via `data-selected="true"`):

1. Usuário abre Cmd+K, digita nada (mostra Fixados).
2. Usa ↑/↓ normalmente para selecionar um fixado (cmdk faz seu trabalho).
3. Pressiona **Alt+↑** ou **Alt+↓** → reordena o item selecionado uma posição para cima/baixo.
4. **Alt+Home / Alt+End** → move para o topo / base.
5. **Esc** → fecha o Cmd+K (comportamento padrão do cmdk preservado).

Essa abordagem:
- Não conflita com cmdk (Alt+seta não é usado por ele).
- Mantém o DnD por mouse via `@dnd-kit` intacto.
- Mantém a reordenação por teclado tradicional na página `/configuracoes/favoritos` (onde Tab/Espaço/setas já funcionam — sem cmdk no caminho).
- Anuncia cada movimento via `useAnnounce` (PT-BR).

### Mudanças

**Modificados:**

1. **`src/components/layout/GlobalSearch.tsx`** — adicionar `useEffect` que escuta `keydown` global enquanto `open === true`:
   - Detectar Alt+↑ / Alt+↓ / Alt+Home / Alt+End.
   - Identificar `[cmdk-item][data-selected="true"]` e extrair o `data-value`.
   - Resolver para `RecentItem` via `pinnedItems` (verificar se o `value` corresponde a um item fixado, não a um resultado de busca ou comando).
   - Calcular novo índice (clamp em `[0, pinnedItems.length-1]`).
   - Chamar `reorder(fromId, fromKind, toId, toKind)` (já existe na API de `usePinnedSearches`).
   - Após reorder, chamar `announce(\`${label} movido para posição ${newIdx+1} de ${total}\`)` via `useAnnounce`.
   - `e.preventDefault()` para não vazar para o cmdk.
   - Reaplica seleção no item movido (cmdk re-renderiza a lista; o item pode mudar de posição visual mas devemos mantê-lo selecionado via `setQuery` truque ou usando `data-value` antes/depois).

2. **`src/components/layout/global-search/PinnedSection.tsx`** — atualizar o `heading` da `CommandGroup` para incluir dica visual:
   - "Fixados · Alt+↑↓ reordenar" (apenas quando `items.length >= 2`).
   - Não substitui a contagem `X / 10`; adiciona como `<span className="text-[10px] opacity-60">`.

3. **`src/components/layout/GlobalSearch.tsx`** — atualizar a barra inferior de dicas:
   - Adicionar "Alt+↑↓ reordenar fixados" quando `showPinned && pinnedItems.length >= 2`.

4. **`src/components/layout/KeyboardShortcutsDialog.tsx`** — adicionar entrada na seção de busca:
   - "Alt+↑/↓ — Reordenar item fixado selecionado"
   - "Alt+Home/End — Mover fixado para topo/base"

**Novos:**

5. **`src/components/layout/__tests__/GlobalSearch.keyboard-reorder.test.tsx`** — testes Vitest:
   - Renderiza `<GlobalSearch />` com 3 fixados mockados.
   - Abre via `Ctrl+K`, simula seleção do segundo item (`fireEvent.keyDown` ↓).
   - Dispara `Alt+↓` → verifica que `reorder` foi chamado com índices corretos.
   - Dispara `Alt+Home` no último → verifica que vai para posição 0.
   - Verifica que `announce` é chamado com mensagem PT-BR.
   - Verifica que `e.preventDefault` impede ação default do cmdk (sem navegação).

### Detalhes técnicos

- **Por que Alt e não Cmd/Ctrl**: Cmd/Ctrl+↑/↓ pode conflitar com atalhos de SO (workspace switch no macOS). Alt+seta é seguro cross-platform.
- **Identificação de item fixado vs. resultado**: o `value` do `CommandItem` em `SortablePinnedRow` começa com `"fixado "` — usar esse prefixo como discriminador. Se o selected não começar com `"fixado "`, ignorar Alt+seta (deixa cmdk tratar normalmente, embora ele não use Alt+seta).
- **Manter seleção pós-reorder**: cmdk re-renderiza por mudança no array de `items`. Após `reorder`, fazer `requestAnimationFrame(() => { document.querySelector('[cmdk-item][data-value="fixado <novoLabel>"]')?.scrollIntoView() })` e disparar evento sintético para cmdk re-selecionar — ou mais simples, manipular `data-selected` via `setAttribute` temporariamente; o cmdk reconcilia no próximo input.
- **Sem mudança em `usePinnedSearches.ts`** — `reorder(fromId, fromKind, toId, toKind)` já cobre a operação. O `schedulePush` server-side dispara automaticamente.
- **Sem mudança em `dndA11y.ts`** — anúncios via `useAnnounce` direto, fora do ciclo do `@dnd-kit` (já que não estamos usando o `KeyboardSensor` nesse caminho).
- **Acessibilidade**: o handle `<button>` na `SortablePinnedRow` continua útil para usuários de mouse e para dar contexto visual de "arrastável"; o `aria-label` "Reordenar X" permanece.

### Critérios de sucesso

- Abrir Cmd+K com ≥2 fixados → seta ↓ seleciona o segundo → Alt+↓ move para posição 3 → anúncio SR "X movido para posição 3 de N".
- Alt+Home no último → vai para posição 1 (índice 0).
- Alt+↑ no primeiro item é no-op silencioso (sem anúncio, sem mutação).
- Nenhum conflito com navegação normal (↑/↓), busca por texto, ou Enter (abre o item).
- Página `/configuracoes/favoritos` continua usando o DnD por teclado nativo do `@dnd-kit` (Tab → Espaço → ↑↓ → Espaço) — sem regressão.
- Sync server-side dispara após cada Alt+seta (badge "Sincronizando" → "Sincronizado · via servidor").
- Testes novos passam; suíte global sem regressão.

### Fora de escopo

- Habilitar Tab/Espaço dentro do cmdk (lutar contra o gerenciador de foco do cmdk traz mais bugs do que valor).
- Drag-by-keyboard com indicador visual de "carregando" (ghost) — over-engineering para 10 itens.
- Mover entre seções (ex.: promover um Recente a Fixado via teclado) — não pedido.
- Atalho global fora do Cmd+K para reordenar — fora de escopo.

