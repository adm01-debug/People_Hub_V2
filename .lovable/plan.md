

## Persistência confiável de favoritos (pin/unpin/reorder) entre reloads

### Objetivo

Garantir que toda mutação de favoritos — pin, unpin e reorder via drag-and-drop ou botões de teclado — seja persistida de forma resiliente em **localStorage** (offline-first) e **backend** (`user_pinned_searches` via RPC `replace_user_pinned`), sem perda em reload, sem condições de corrida entre tabs/devices, e com diagnóstico claro quando algo falhar.

### Estado atual (auditoria)

Já existe boa parte da infraestrutura — este plano endurece pontos frágeis identificados:

**O que já funciona:**
- `usePinnedSearches.ts`: singleton em memória + escrita em `localStorage[hr:pinned-searches:v1]` com envelope versionado (`wrapEnvelope`/`unwrapEnvelope`).
- `serverSync.ts`: push debounced (500ms) via RPC `replace_user_pinned`, fetch inicial ao login, canal Realtime por user para cross-device, echo guard de 1500ms.
- Sync cross-tab via `storage` event (testado em `pinned-cross-tab-storage-sync.test.ts`).
- Migração inicial localStorage → server (one-shot por user com flag).
- Dedup defensivo (idempotência do `pin()`).

**Pontos frágeis a endurecer:**

1. **Reorder via DnD não chama `schedulePush` explicitamente em todos os caminhos**. `setPinnedState` (usado por `reorder`) escreve no localStorage mas o push ao servidor depende do effect que observa o singleton. Verificar: se a aba fechar/recarregar dentro dos 500ms de debounce, o push é perdido — reload mostra ordem antiga via fetch inicial do servidor.

2. **Sem flush no `beforeunload`/`pagehide`**. Mutação rápida + reload imediato → push pendente é descartado.

3. **Sem retry em falha de RPC**. Se `replace_user_pinned` falha (rede, 5xx), o status vai para `error` e fica lá. Próxima mutação tenta de novo, mas se o usuário sair antes, a mutação é perdida no servidor (local fica correto, mas próxima sessão em outro device não vê).

4. **Sem indicador visual claro de "salvando"/"salvo"/"erro"**. `SyncStatusBadge` existe mas pode não estar visível em todos os contextos (Cmd+K, Dashboard `PinnedShortcuts`, página `/configuracoes/favoritos`).

5. **Reload durante DnD ativo**: se o usuário recarrega no meio de um drag (raro mas possível), o `onDragEnd` nunca dispara — sem perda de dados (estado original mantido), mas vale documentar.

6. **Server fetch inicial sobrescreve mutações locais não-pushed**. Cenário: aba A mutou e fechou antes do debounce; aba B abre e faz fetch — vê estado antigo do servidor — sobrescreve localStorage de A. Este é o **bug crítico** a corrigir.

### Solução

**1. Flush imediato no `beforeunload`/`pagehide`**

Em `src/hooks/pinned/serverSync.ts`, adicionar listener global registrado em `startServerSync`:

```ts
window.addEventListener("pagehide", () => {
  if (pushTimer && pendingItems) {
    // Cancela debounce e usa sendBeacon para push síncrono
    clearTimeout(pushTimer);
    flushPushSync(pendingItems);
  }
});
```

`flushPushSync`: usa `navigator.sendBeacon` para POST ao endpoint REST do PostgREST do RPC (`/rest/v1/rpc/replace_user_pinned`) com `apikey` + `Authorization: Bearer ${token}` headers. Beacon é fire-and-forget e sobrevive ao unload.

Fallback para browsers sem `sendBeacon`: `fetch` com `keepalive: true`.

**2. Detectar mutações pendentes vs. servidor no fetch inicial**

Adicionar marcador `pendingMutationAt` em localStorage ao agendar push:
- Chave: `hr:pinned-searches:pending:v1` (timestamp).
- Limpa ao receber `synced` do servidor.

No `fetchAndApply("server")` inicial:
- Se `pendingMutationAt` existe e é mais novo que o `updated_at` máximo do servidor: **NÃO** aplicar dados do servidor; em vez disso, fazer push imediato dos dados locais.
- Caso contrário: aplicar normal.

Isso resolve o cenário "aba A mutou e fechou, aba B abre e sobrescreveria".

**3. Retry com backoff exponencial em falhas de push**

Em `pushNow`: ao receber `error`:
- Agendar retry com backoff: 1s, 2s, 4s, 8s, 16s (max 5 tentativas).
- Status vira `syncing` durante tentativas, `error` apenas após esgotar.
- Manter `pendingItems` até sucesso.
- Limpar retry agendado se uma nova mutação chegar (debounce reinicia o ciclo).

**4. Indicador de status visível**

- Garantir `SyncStatusBadge` renderizado no header do `CommandDialog` (Cmd+K) quando há pin context — já existe componente, conferir se está montado.
- Adicionar mesmo badge no `PinnedShortcuts.tsx` (Dashboard) próximo ao título "Meus favoritos".
- Estados: `idle` (sem badge), `syncing` (spinner + "Salvando…"), `synced` (check verde por 1.5s, depois some), `error` (alerta vermelho + tooltip "Falha ao sincronizar. Suas mudanças estão salvas localmente; tentaremos de novo em breve.").

**5. Garantir push em todos os caminhos de mutação**

Auditar `usePinnedSearches.ts` e confirmar que `schedulePush(snapshot)` é chamado após:
- `pin(item)`
- `unpin(id, kind)`
- `reorder(fromIndex, toIndex)` (DnD)
- `clear()` (já chama `flushPush()`)
- `restore(snapshot)` (do undo stack)

Centralizar via wrapper `setPinnedState(updater, options?: { skipPush?: boolean })` que:
1. Aplica updater.
2. Persiste em localStorage (envelope).
3. Atualiza `pendingMutationAt`.
4. Chama `schedulePush(newState)` (a menos que `skipPush`, usado por `applyRemote` para evitar eco).

**6. Recuperação após falha persistente**

Se após 5 retries o push continua falhando:
- Status `error` permanece.
- Toast informativo: `"Não foi possível sincronizar seus favoritos com o servidor. Tentaremos novamente quando você fizer outra ação ou reabrir a página."`
- Próxima mutação OU próximo `onAuthStateChange`/foco da janela tenta de novo.
- Adicionar listener `window.addEventListener("focus", ...)` que chama `flushPush()` se houver `pendingItems`.

**7. DnD: garantir snapshot final no `onDragEnd`**

Em componentes que usam DnD (`PinnedSection.tsx`, `PinnedShortcuts.tsx` se aplicável):
- `onDragEnd` chama `reorder(...)` que via `setPinnedState` agenda push.
- Já está correto via fluxo atual; teste de regressão garante.

### Mudanças

**Modificados:**

- `src/hooks/pinned/serverSync.ts`:
  - Adicionar `pendingMutationAt` em localStorage ao `schedulePush`; limpar ao `synced`.
  - `fetchAndApply("server")` inicial: comparar `pendingMutationAt` com `updated_at` máximo do servidor; se local é mais novo, push em vez de pull.
  - Retry com backoff exponencial em `pushNow` (max 5 tentativas).
  - Listener `pagehide` que dispara `flushPushSync` via `navigator.sendBeacon`.
  - Listener `focus` na window para retomar push pendente.
  - Nova função `flushPushSync(items)` usando sendBeacon/keepalive.

- `src/hooks/usePinnedSearches.ts`:
  - Centralizar mutações via `setPinnedState` wrapper que sempre persiste + agenda push.
  - Escrever marker `pendingMutationAt` em localStorage junto com a lista.
  - Garantir `schedulePush` chamado em `pin`, `unpin`, `reorder`, `restore`.

- `src/components/pinned/SyncStatusBadge.tsx`:
  - Adicionar variante para erro persistente (após retries esgotarem) com tooltip explicativo.
  - Estados `syncing` / `synced` / `error` claramente diferenciados.

- `src/components/dashboard/PinnedShortcuts.tsx`:
  - Renderizar `SyncStatusBadge` no header da seção "Meus favoritos".

- `src/components/layout/global-search/PinnedSection.tsx`:
  - Renderizar `SyncStatusBadge` no header da seção pinned no Cmd+K (se ainda não estiver).

**Novos:**

- `src/lib/pendingMutationMarker.ts`:
  - Helpers `setPendingMarker()`, `clearPendingMarker()`, `getPendingMarker()`.
  - Chave: `hr:pinned-searches:pending:v1`.
  - Adicionar entrada no `STORAGE_KEYS` em `src/lib/storage-keys.ts`.

- `src/test/regressions/pinned-persistence-survives-reload.test.tsx`:
  - Cenário 1: mutação local + simular `pagehide` antes do debounce → `sendBeacon` chamado com payload correto.
  - Cenário 2: mutação local pendente + outra aba faz fetch inicial → fetch detecta `pendingMutationAt` mais novo, push local prevalece.
  - Cenário 3: push falha 3x → 3 retries com backoff (1s, 2s, 4s) — verificar via `vi.useFakeTimers`.
  - Cenário 4: push falha 5x → status `error`, toast disparado, `pendingItems` mantido.
  - Cenário 5: window `focus` event → se `pendingItems` existe, dispara push.
  - Cenário 6: reorder via API simulada (`reorder(0, 2)`) → localStorage atualizado E `schedulePush` chamado.
  - Cenário 7: reload (re-import do módulo) com localStorage populado e flag `pendingMutationAt` recente → singleton inicializa com dados locais, NÃO sobrescreve com fetch.

- `src/test/regressions/pinned-dnd-reorder-persists.test.tsx`:
  - Simular `onDragEnd` em `PinnedSection` → estado atualizado, localStorage refletido, `schedulePush` chamado.
  - Re-importar módulo (simulando reload) → ordem nova preservada.

### Critérios de sucesso

- Pin/unpin/reorder sempre persistem em localStorage **e** agendam push ao servidor.
- Reload imediato após mutação rápida não perde a mutação (graças ao `pagehide` + sendBeacon).
- Aba A muta e fecha; aba B abre — vê o estado correto (push imediato no `pagehide` OU detecção de `pendingMutationAt` na aba B).
- Falhas transientes de rede são retryadas automaticamente com backoff.
- Usuário tem feedback visual do estado da sincronização.
- Falha persistente é comunicada sem perder dados locais.
- Sem regressão em: `pinned-cross-tab-storage-sync`, `pinned-cross-device-sync`, `pinned-undo`, `dashboard-pinned-order-sync`, `dashboard-pinned-keyboard-nav`, `pinned-no-duplicate`.

### Detalhes técnicos

- **Por que `sendBeacon` no `pagehide`**: único mecanismo confiável durante unload; `fetch` síncrono está descontinuado e `fetch keepalive` tem suporte parcial.
- **Por que `pagehide` em vez de `beforeunload`**: `pagehide` cobre BFCache (back/forward) e funciona em mobile (iOS Safari não dispara `beforeunload` confiavelmente).
- **Por que `pendingMutationAt` separado do envelope**: evita reescrever a lista inteira só para marcar pendente; também sobrevive a `unwrapEnvelope` falhar (defesa em profundidade).
- **Por que comparar com `updated_at` máximo do servidor**: se servidor foi mais novo (outro device pushed depois), é o autoritativo. Se local é mais novo, local ganha. Política "last-write-wins por timestamp" — apropriada para preferências pessoais.
- **Por que backoff exponencial 1-2-4-8-16s**: padrão de indústria; equilibra recuperação rápida (1s) com não-saturar servidor em outage (16s no fim).
- **Por que limitar a 5 retries**: 1+2+4+8+16 = 31s. Após isso, problema provavelmente persistente; melhor dar feedback ao usuário e esperar próxima ação.
- **Por que listener de `focus`**: usuário voltando à aba é boa hora pra retomar push (provavelmente rede voltou se estava offline).

### Fora de escopo

- Migrar para CRDT/OT para merge real entre devices simultâneos — overkill para favoritos pessoais; LWW é suficiente.
- Histórico de versões dos favoritos no servidor — não pedido.
- Sync de outras preferências (`pinnedLimit`, ordem de colunas etc.) — escopo deste pedido é favoritos.
- Constraint UNIQUE em `(user_id, kind, item_id)` no banco — útil mas independente; já há dedup no cliente.
- Indicador de "última sincronização há X minutos" — over-design para o caso comum.

