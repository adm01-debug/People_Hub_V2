

## Sincronizar reordenação de "Meus favoritos" intra-aba

A funcionalidade de drag-and-drop em `PinnedShortcuts` (Dashboard) já existe e usa o mesmo `usePinnedSearches` que o `PinnedSection` do Cmd+K. Porém, há um gap: **dentro da mesma aba**, instâncias diferentes do hook não se atualizam mutuamente — só sincronizam via evento `storage` do navegador, que não dispara para a aba que originou a escrita.

Resultado prático: reordenar no Dashboard atualiza o Dashboard, mas o Cmd+K aberto na mesma aba mostra a ordem antiga até remontar.

### Solução: store global leve via event emitter

Refatorar `usePinnedSearches` para compartilhar estado entre todas as instâncias na mesma aba usando um padrão de subscribe/notify (sem adicionar Zustand/Redux).

### Mudanças

| Arquivo | Mudança |
|---|---|
| `src/hooks/usePinnedSearches.ts` | Mover `items` para um módulo-singleton com `subscribers: Set<() => void>`. `pin`/`unpin`/`reorder`/`clear` atualizam o singleton, escrevem no localStorage e notificam todos os subscribers. Hook usa `useSyncExternalStore` (React 18) para se inscrever. Mantém listener `storage` para sincronizar com outras abas. |

### Detalhes técnicos

```ts
// Module-level state
let pinnedState: RecentItem[] = readStorage();
const subscribers = new Set<() => void>();

function setPinnedState(updater: (prev: RecentItem[]) => RecentItem[]) {
  pinnedState = updater(pinnedState);
  writeStorage(pinnedState);
  subscribers.forEach((fn) => fn());
}

function subscribe(fn: () => void) {
  subscribers.add(fn);
  return () => subscribers.delete(fn);
}

export function usePinnedSearches() {
  const items = useSyncExternalStore(
    subscribe,
    () => pinnedState,
    () => pinnedState, // SSR snapshot
  );
  // pin/unpin/reorder/clear chamam setPinnedState
}
```

- Listener `storage` (cross-tab) atualiza `pinnedState` e notifica subscribers.
- API pública (`pin`, `unpin`, `isPinned`, `reorder`, `clear`, `items`) permanece **idêntica** — nenhum consumidor precisa mudar.
- `MAX_PINNED_ITEMS` continua exportado.

### Validação esperada

- Abrir Dashboard, reordenar cards de "Meus favoritos" via drag → ordem muda.
- Sem fechar, abrir Cmd+K (`Meta+K`) → seção "Fixados" reflete a nova ordem imediatamente.
- Reordenar no Cmd+K → fechar → cards do Dashboard refletem nova ordem sem reload.
- Página `/configuracoes/favoritos` (se existir) também sincroniza.
- Testes existentes (`PinnedShortcuts`, `PinnedSection`, `GlobalSearch.test.tsx`) continuam passando.

### Fora de escopo

- Não migrar para Zustand/Jotai (overhead desnecessário para 1 store pequena).
- Não persistir ordem no backend (continua localStorage por usuário/dispositivo).
- Sem mudança visual ou no DnD (já implementado em ambos os lados).
- Sem novo teste unitário do singleton nesta iteração — pode ser próxima.

