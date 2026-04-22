

## Toasts e indicadores de sincronização para Buscas Fixadas

### Diagnóstico

- `usePinnedSearches.ts` é puramente `localStorage` + storage events + polling de 2s. **Não existe backend de sincronização.**
- `SyncStatusBadge` já suporta 4 estados (`synced`, `syncing`, `local_only`, `error`), mas em `PinnedSearches.tsx` está hardcoded como `status="local_only"`.
- Hoje, a única "sincronização" é cross-tab via `storage` event + polling. Quando isso acontece, o usuário vê a lista mudar sem feedback nenhum.

Como não há backend real, vou tratar **"sincronização" como o canal cross-tab/cross-context existente** — que é a única forma real de "atualizado de fora" hoje. Quando backend de sync chegar, a infraestrutura de toasts/badge fica pronta para reusar.

### Solução

Introduzir um **gerenciador de status de sync** dentro de `usePinnedSearches`, expondo:

- `syncStatus: 'synced' | 'syncing' | 'local_only' | 'error'`
- `lastSyncedAt: number | null`
- `lastSyncSource: 'local' | 'storage-event' | 'visibility' | 'poll' | null`

Eventos que disparam transições:

1. **Mudança detectada via `storage` event** (outra aba) → `syncing` por 400ms → `synced` + `lastSyncedAt = Date.now()` + toast `"Favoritos atualizados em outra aba"`.
2. **Mudança detectada via `visibilitychange`** (volta de aba oculta com diff) → mesma flow, toast `"Favoritos atualizados"`.
3. **Mudança detectada via polling** (extensão/private mode) → mesma flow, toast `"Favoritos sincronizados"`.
4. **Falha em `writeStorage`** (quota, privacy mode) → `error` + toast destrutivo `"Erro ao salvar favoritos"` com ação "Tentar novamente".
5. **Mutação local própria** (`pin`/`unpin`/`reorder`/`clear`) → não dispara toast (o usuário já viu a ação) mas atualiza `lastSyncedAt`.

### Mudanças

**Modificado: `src/hooks/usePinnedSearches.ts`**

1. Adicionar estado de sync no module-singleton: `syncState = { status, lastSyncedAt, lastSyncSource }`.
2. Adicionar `syncSubscribers` set + `getSyncSnapshot` + `subscribeSync` (separado da lista de items para evitar re-renders cascata).
3. Em `refreshFromStorage(source)`: receber argumento de origem; se houve diff, marcar `syncing` → após próximo tick, marcar `synced` com timestamp e source.
4. Em `writeStorage`: try/catch já existe; no catch, setar `syncState.status = 'error'` e notificar.
5. Em mutações locais bem-sucedidas: atualizar `lastSyncedAt` mas **não** mexer em status (continua `local_only` por padrão até backend existir).
6. Exportar novo hook `usePinnedSearchesSyncStatus()` que usa `useSyncExternalStore` no `syncSubscribers` — retorna `{ status, lastSyncedAt, lastSyncSource, retry }`.
7. `retry()`: re-tenta `writeStorage(pinnedState)` e, se ok, volta status para `synced`/`local_only`.

**Modificado: `src/pages/PinnedSearches.tsx`**

1. Substituir `<SyncStatusBadge status="local_only" />` por consumo real de `usePinnedSearchesSyncStatus()`.
2. Adicionar `useEffect` que escuta mudanças de `lastSyncSource` para disparar `toast()` (sonner) com mensagem contextual:
   - `storage-event` → `toast("Favoritos atualizados em outra aba")` (info, ícone Cloud).
   - `visibility` → `toast("Favoritos atualizados")` (info).
   - `poll` → `toast("Favoritos sincronizados")` (info, sutil — só se diff real).
   - `error` → `toast.error("Erro ao salvar favoritos", { action: { label: "Tentar novamente", onClick: retry } })`.
3. Guard: pular toast no primeiro mount (evitar toast no F5) — usar ref `hasMountedRef`.
4. Throttle/debounce: ignorar toasts se último toast foi <1s atrás (evitar spam em polling).
5. Indicador inline "Atualizado há Xs" abaixo do badge — já suportado pelo `SyncStatusBadge` via `lastSyncedAt` prop.
6. Anunciar via `useAnnounce` para SR ("Favoritos atualizados em outra aba").

**Modificado: `src/components/pinned/SyncStatusBadge.tsx`**

- Sem mudança de API; apenas garantir que `lastSyncedAt` é exibido no tooltip (já faz).
- Pequeno ajuste: para status `synced` recém-disparado, mostrar label `"Atualizado agora"` se `Date.now() - lastSyncedAt < 5000`, senão `"Sincronizado"`. Atualizar a cada 30s via timer interno.

### Critérios de sucesso

- Abrir 2 abas no `/buscas-fixadas`, fixar item na aba A → aba B mostra toast `"Favoritos atualizados em outra aba"` + badge muda para `syncing` → `synced` + label `"Atualizado agora"`.
- Tooltip do badge mostra "há Xs" e atualiza com o tempo.
- Forçar quota error (mock dev) → toast destrutivo com ação "Tentar novamente"; clicar resolve.
- Refresh (F5) → nenhum toast disparado.
- Polling detectando diff (extension scenario) → toast disparado uma vez, não em loop.
- Mutações locais (pin/unpin/reorder) → sem toast, mas `lastSyncedAt` atualiza.
- Anúncios SR via `useAnnounce` para cada transição.
- Sem novo deps; sonner já usado no projeto.
- Sem regressão em `useNotifications` ou outros hooks.

### Detalhes técnicos

- Separar `syncSubscribers` de `subscribers` (lista) evita re-render do componente toda vez que badge muda timestamp.
- Throttle de 1s: ref `lastToastAtRef.current`; comparar antes de chamar `toast()`.
- `lastSyncSource` é setado dentro de `refreshFromStorage(source)` — propaga para o hook consumer via `useSyncExternalStore`.
- `useEffect` do toast deve depender de `[lastSyncedAt, lastSyncSource, status]` — mas só dispara se `lastSyncSource !== null && lastSyncSource !== 'local'`.
- `setTimeout` de 400ms para transição `syncing → synced` dá feedback visual sem ser invasivo.
- Timer de 30s no `SyncStatusBadge` para refrescar label "Atualizado agora" → "há Xs" usa `useEffect` + `setInterval`, cleanup no unmount.

### Arquivos

**Modificados:**
- `src/hooks/usePinnedSearches.ts` — adicionar sync state singleton, `usePinnedSearchesSyncStatus` hook, propagar `source` em `refreshFromStorage`, capturar erros de write como `error` status.
- `src/pages/PinnedSearches.tsx` — consumir status real, disparar toasts (sonner) + announce via `useAnnounce`, guard de primeiro mount, throttle de 1s.
- `src/components/pinned/SyncStatusBadge.tsx` — label dinâmica `"Atualizado agora"` para sync recente, timer interno para refresh.

**Sem mudanças em:** `useRecentSearches`, `storage-keys`, `GlobalSearch`, testes existentes (que continuam válidos pois API pública do hook só ganha export adicional).

### Fora de escopo

- Implementar backend real de sync (Supabase table + realtime) — requer decisão de produto sobre multi-device e conflito; quando vier, basta plugar em `setPinnedState` para chamar API e usar status `syncing/synced/error` reais.
- Toasts para mutações locais (pin/unpin) — UI já reflete a mudança imediatamente.
- Histórico de sync / log persistente — overkill.
- Configuração de toggle "ativar/desativar toasts de sync" — adicionar se virar ruído.
- Notificação push quando outra sessão alterar — dependeria do backend real.

