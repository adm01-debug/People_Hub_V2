

## Sincronizar ordem dos cards "Meus favoritos" do Dashboard com Cmd+K

### Objetivo

Garantir que o widget `PinnedShortcuts` no Dashboard renderize os cards na mesma ordem do `pinnedState` (singleton compartilhado) do Cmd+K, e reaja imediatamente a `unpin`/`reorder` sem reload.

### Estado atual

- `usePinnedSearches` usa `useSyncExternalStore` com singleton `pinnedState` no módulo, então qualquer consumidor (Dashboard ou Cmd+K) recebe a mesma referência atualizada.
- O widget `src/components/dashboard/PinnedShortcuts.tsx` consome `items` do hook — em teoria já compartilha a ordem.
- **Risco/possível causa**: o widget pode estar:
  1. Aplicando `sort` próprio (por `ts` desc, ou alfabético) em cima de `items`, quebrando a ordem manual de reorder.
  2. Memoizando `items` com dependências erradas que prendem snapshot antigo.
  3. Não re-renderizando após `unpin` por usar `items.length` como key ou similar.
- O reorder do Cmd+K usa `splice` em `pinnedState` e notifica subscribers — o Dashboard deveria receber via `useSyncExternalStore`.

### Solução

**1. Auditar e corrigir `PinnedShortcuts.tsx`**

- Remover qualquer `sort`/reordenação local que diverja de `items`.
- Renderizar diretamente `items` na ordem retornada pelo hook.
- Garantir `key={`${it.kind}:${it.id}`}` (estável, não depende do índice) para permitir reconciliação correta após `unpin`.
- Não memoizar `items` com `useMemo([...items])` — usar a referência do hook diretamente. Filtros (caso já tenham sido adicionados em iteração anterior de busca) preservam a ordem com `filter()`.

**2. Garantir reatividade ao `unpin`**

- `unpin` no hook já chama `setPinnedState` → `notify()` → `useSyncExternalStore` re-renderiza todos os subscribers.
- Verificar que o widget não está condicionalmente desmontado (ex: `if (!items.length) return null` é OK; condições mais agressivas seriam problema).
- Confirmar que não há cache `useMemo`/`useState` local de `items` que precisaria de `useEffect` de sincronização.

**3. Teste cross-component**

- Cenário: pin A, B, C → reorder para C, A, B no Cmd+K → Dashboard mostra C, A, B na mesma ordem.
- Cenário: unpin B no Dashboard → Cmd+K e Dashboard removem B simultaneamente, ordem restante preservada.
- Cenário: pin novo D via Cmd+K → Dashboard mostra D no topo (comportamento atual do `pin()` que faz prepend).

### Mudanças

**Modificados:**
- `src/components/dashboard/PinnedShortcuts.tsx` — remover sort local se houver; usar `items` direto do hook; key estável `${kind}:${id}`; remover memoizações que prendam snapshot.

**Sem mudança em:** `usePinnedSearches.ts` (já correto), `PinnedSection.tsx` (já correto).

**Novos:**
- `src/test/regressions/dashboard-pinned-order-sync.test.tsx`:
  - Renderiza Dashboard + Cmd+K no mesmo árvore; pin A, B, C; reorder para C, A, B via API do hook; assert que os cards do Dashboard aparecem em C, A, B.
  - Unpin via Dashboard reflete imediatamente em Cmd+K (e vice-versa).
  - Pin novo no Cmd+K com Dashboard montado: novo card aparece no topo do widget sem reload.
  - Reorder no Cmd+K (drag) reflete no widget na próxima render.

### Critérios de sucesso

- Ordem dos cards do widget = ordem do `items` do hook = ordem visível no Cmd+K, sempre.
- `unpin` em qualquer superfície atualiza o widget no mesmo tick (sem polling/timeout).
- `reorder` no Cmd+K reflete no widget imediatamente.
- Nenhum sort local (alfabético, por `ts`, etc) sobrescreve a ordem manual.
- Sem regressão na suíte existente; novos testes passam.

### Detalhes técnicos

- **Por que pode estar fora de ordem hoje**: `pinnedState` é singleton, mas o widget pode ter herdado de versão antiga lógica que ordenava por `ts desc` (recência) — natural para "recentes", errado para "fixados manualmente". Auditoria do componente confirmará e removerá.
- **Key estável**: `${it.kind}:${it.id}` evita que React reuse DOM nodes errados quando a ordem muda (sem isso, animações/foco podem pular).
- **Sem useEffect de sincronização**: `useSyncExternalStore` já garante consistência. Adicionar `useEffect` para "copiar items para state local" introduziria latência e bugs de stale closure.

### Fora de escopo

- Adicionar drag-to-reorder no widget do Dashboard (escopo é apenas espelhar a ordem; reorder vive no Cmd+K e na página `/configuracoes/favoritos`).
- Animação de transição entre posições (nice-to-have, não pedido).
- Sincronização cross-tab (já coberta pelo `storage event` + polling do hook singleton).

