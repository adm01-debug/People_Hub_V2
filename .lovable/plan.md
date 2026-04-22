

## Sincronização cross-tab de favoritos via `storage` event

### Objetivo

Quando o usuário reordena, fixa ou desafixa um item em uma aba (ex.: Dashboard), as outras abas abertas (ex.: Cmd+K em outra aba) refletem a mudança imediatamente, sem reload e sem depender do Realtime do servidor.

### Estado atual

- `usePinnedSearches` usa singleton `pinnedState` + `useSyncExternalStore` — sincroniza componentes **na mesma aba** instantaneamente.
- Persistência local via `localStorage` na chave `hr:pinned-searches:v1` (ver `src/lib/storage-keys.ts`).
- `serverSync.ts` cobre cross-device via Realtime do Supabase quando o usuário está logado — mas:
  - Tem `ECHO_WINDOW_MS = 1500` que **ignora eventos próprios**, então mudanças entre abas do mesmo usuário podem ser engolidas pelo echo guard.
  - Usuários sem sessão (ou com Realtime offline) ficam sem sincronização cross-tab.
- O `storage` event do navegador dispara em **todas as outras abas** da mesma origem quando `localStorage` muda em uma aba — não dispara na aba que escreveu. Solução nativa, gratuita, instantânea.
- Comentário em `serverSync.ts` (`onSignedOut`) já remove a chave do localStorage, sugerindo que a infra de storage está consolidada.

### Solução

**1. Listener global de `storage` no singleton de `usePinnedSearches`**

No módulo do hook (`src/hooks/usePinnedSearches.ts`), ao inicializar o singleton, registrar **uma única vez** um listener:

```ts
window.addEventListener("storage", (e) => {
  if (e.key !== buildStorageKey("pinnedSearches")) return;
  if (e.newValue === null) {
    // Outra aba limpou os favoritos
    applyExternalChange([]);
    return;
  }
  const parsed = safeParseEnvelope(e.newValue);
  if (!parsed) return;
  applyExternalChange(parsed);
});
```

- `applyExternalChange(items)` atualiza o `pinnedState` em memória **sem** chamar `persist()` (evita loop), e dispara os listeners do `useSyncExternalStore` para re-renderizar componentes.
- Validação reusa o mesmo `unwrapEnvelope` + schema já usado no boot do hook — payload inválido é ignorado.

**2. Guard contra loop e self-echo**

- O `storage` event nativo **não dispara na aba que escreveu**, então não há loop direto.
- Para defesa extra: comparar shallow do payload recebido com o `pinnedState` atual (mesma length + mesmos `{id, kind, ts}` na mesma ordem) e fazer no-op se idêntico — evita re-render desnecessário quando duas abas convergem ao mesmo estado via Realtime + storage simultaneamente.

**3. Coexistência com `serverSync` (Realtime)**

- Quando há sessão: ambos os caminhos podem disparar updates. O guard de igualdade do passo 2 cobre dupla aplicação. O `ECHO_WINDOW_MS` do `serverSync` continua válido para ignorar próprios pushes do servidor — não interfere com `storage` events locais.
- Quando não há sessão: o `storage` event é o único caminho cross-tab — exatamente o gap que essa mudança resolve.

**4. Limpeza correta**

- Listener é registrado no escopo do módulo (uma vez por aba), não em `useEffect` por componente. Não precisa de cleanup — vive durante a sessão da aba.
- SSR-safe: envolver em `if (typeof window !== "undefined")` (padrão já usado no arquivo).

### Mudanças

**Modificados:**
- `src/hooks/usePinnedSearches.ts`:
  - Extrair (ou expor internamente) função `applyExternalChange(items)` que substitui `pinnedState` e notifica listeners do `useSyncExternalStore`, **sem** re-persistir no `localStorage`.
  - Registrar listener global de `storage` no boot do módulo, filtrando pela chave `buildStorageKey("pinnedSearches")`, parseando com `unwrapEnvelope` + schema, aplicando via `applyExternalChange` e fazendo guard de igualdade contra estado atual.

**Sem mudança em:** `usePinnedUndoStack`, `useRemovalHistory`, `serverSync.ts`, componentes consumidores (`PinnedShortcuts`, `GlobalSearch`, `PinnedSearches`, etc.), `storage-keys.ts`.

**Novos:**
- `src/test/regressions/pinned-cross-tab-storage-sync.test.ts`:
  - Simular duas "abas" no mesmo JSDOM disparando `new StorageEvent("storage", { key, newValue, oldValue, storageArea: window.localStorage })`.
  - Aba A escreve novo array de fixados (reorder); aba B (que apenas escuta) recebe o evento e seu `usePinnedSearches().items` reflete a nova ordem sem chamada extra de `persist`.
  - Aba A desafixa item; aba B vê o item sumir.
  - Aba A limpa (`newValue === null`); aba B fica com lista vazia.
  - Payload inválido (JSON malformado / schema errado) é ignorado, estado não muda.
  - Guard de igualdade: aplicar o mesmo array duas vezes não dispara re-render extra (verificado via spy no `subscribe` do `useSyncExternalStore`).

### Critérios de sucesso

- Reorder/pin/unpin/clear em uma aba reflete em outras abas abertas em < 100 ms (latência do `storage` event nativo).
- Funciona sem sessão de servidor (modo local-first).
- Funciona junto com `serverSync` sem loop nem dupla aplicação visual.
- Payloads inválidos não corrompem estado.
- Sem regressão na suíte (Dashboard, Cmd+K, página de favoritos, undo, removal history).
- Novo teste passa.

### Detalhes técnicos

- **`storage` event não dispara na aba origem**: por especificação HTML — elimina necessidade de marcar "origem" no payload.
- **Por que não usar `BroadcastChannel`**: `storage` event já cobre o caso, é universal, não requer canal nomeado, e a infra de persistência já existe. `BroadcastChannel` seria adicional sem benefício claro aqui.
- **Por que não chamar `persist()` no apply remoto**: a outra aba já persistiu — re-persistir causaria escrita redundante (sem loop, mas desperdício).
- **Schema validation reusa `unwrapEnvelope`**: já testado e usado no boot. Garante que payloads de versão antiga ou maliciosos não corrompam o singleton.

### Fora de escopo

- `BroadcastChannel` API — `storage` event é suficiente.
- Sincronização de `recentSearches`, `pinnedDndFallback` — pedido é específico para favoritos; aplicar mesmo padrão a outras chaves é trabalho separado.
- Conflict resolution sofisticada (CRDT, merge) — last-write-wins via timestamp do envelope é suficiente para reorder de poucos itens.
- Sincronização cross-device sem servidor — fora do escopo do navegador.

