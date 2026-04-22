

## Compatibilidade do localStorage para favoritos (vazio + formato legado)

### Objetivo

Garantir que o singleton de favoritos (`usePinnedSearches`) carregue e restaure a ordem corretamente quando o `localStorage` está vazio, com payload legado (sem envelope), com chave de versão antiga, ou corrompido — sem perder dados recuperáveis e sem travar a UI.

### Estado atual

`src/hooks/usePinnedSearches.ts` + `src/lib/storage-keys.ts` já cobrem parte do problema:

- `unwrapEnvelope` aceita **dois formatos**: novo (`{ v, ts, data }`) e legado (array cru). Ao detectar legado válido, marca `migrated: true`.
- `readStorage()` chama `writeStorage(result.data)` quando `migrated` é true — auto-upgrade para envelope na primeira leitura. ✓
- `validatePinnedArray` filtra entradas malformadas mas mantém as válidas (não descarta o array inteiro). ✓
- Mismatch de versão (`env.v !== STORAGE_KEYS[name].version`) → retorna `null` → estado vazio. ✗ **Perde dados sem tentar migrar.**
- Chaves antigas (pré-namespace `hr:`, ex.: `pinned-searches`, `pinnedSearches`) **não são lidas** — usuários migrando de versão muito antiga aparecem com lista vazia silenciosamente.
- JSON inválido (`JSON.parse` lança) → catch silencioso → estado vazio, **sem log nem telemetria**, dificultando QA.
- `storage` event com `newValue` parseável mas inválido também resulta em silêncio total.

### Solução

**1. Migração tolerante de versão**

Em `unwrapEnvelope`, quando `env.v < currentVersion`, **não retornar `null` imediatamente**. Em vez disso, tentar validar `env.data` com o mesmo schema; se passar, devolver `{ data, migrated: true }` para que `readStorage` regrave no formato atual. Apenas versões **maiores** que a atual (downgrade impossível) ou dados que falham a validação retornam `null`.

**2. Leitura de chaves legadas conhecidas**

Adicionar lista explícita de chaves legadas em `storage-keys.ts`:
```ts
export const LEGACY_KEYS = {
  pinnedSearches: ["pinned-searches", "pinnedSearches", "hr:pinned-searches"],
} as const;
```

Em `readStorage()`, se a chave atual estiver vazia, varrer `LEGACY_KEYS.pinnedSearches` na ordem, validar com `validatePinnedArray`, e se encontrar dados:
- Persistir no formato envelope na chave atual.
- Remover a chave legada (`localStorage.removeItem`) para evitar drift.
- Logar em DEV (`console.debug("[pinned] migrated from legacy key", key)`).

**3. Recovery de JSON corrompido**

Em `readStorage()` e no listener `storage`:
- Catch do `JSON.parse` agora loga warning em DEV com a chave e snippet do payload (truncado a 80 chars).
- Em vez de só retornar `[]`, **remover a chave corrompida** para impedir loop de leitura/falha em ticks de polling.
- Notificar via `setSyncState({ status: "error", lastSyncSource: "local" })` para que `SyncStatusBadge` exponha o estado degradado.

**4. Resiliência de entradas individuais**

`validatePinnedArray` já filtra inválidos e mantém válidos — **manter**, mas adicionar log em DEV se `data.length !== filtered.length` indicando quantos foram descartados (ajuda QA a detectar payloads parcialmente quebrados).

**5. Ordem preservada**

Toda a cadeia (envelope, legacy, filtragem) preserva a ordem do array original via `Array.prototype.filter`. Garantir nos testes que a sequência sai exatamente igual à entrada (sem reordenação por timestamp, kind, etc.).

### Mudanças

**Modificados:**
- `src/lib/storage-keys.ts`:
  - Exportar `LEGACY_KEYS` (mapa nome → string[]).
  - `unwrapEnvelope`: aceitar `env.v < currentVersion` revalidando `env.data`; rejeitar apenas `env.v > currentVersion` ou dado inválido.
  - JSDoc atualizado refletindo política de compatibilidade.

- `src/hooks/usePinnedSearches.ts`:
  - `readStorage()`: 
    - Após miss na chave atual, varrer `LEGACY_KEYS.pinnedSearches`, migrar e limpar.
    - No catch do `JSON.parse`, remover chave corrompida + setar `syncState` para `"error"` + log DEV.
    - Log DEV quando `validatePinnedArray` descarta entradas.
  - Listener `storage`: aplicar mesma robustez (parse defensivo, fallback para `[]` apenas em payload irrecuperável).

**Sem mudança em:** `serverSync.ts`, componentes consumidores, hooks de undo/history.

**Novos:**
- `src/lib/__tests__/storage-keys.compat.test.ts`:
  - `unwrapEnvelope` com versão menor + dado válido → retorna `migrated: true`.
  - Versão maior → `null`.
  - Dado inválido em qualquer versão → `null`.
  - Payload legado (array cru) → `migrated: true`.

- `src/test/regressions/pinned-storage-compat.test.ts`:
  - localStorage vazio → `items === []`, sem erro.
  - Chave atual com formato legado (array cru) → carrega, migra para envelope, ordem preservada.
  - Chave legada (`pinned-searches` sem namespace) com 3 itens → migrados para chave atual, chave legada removida.
  - Envelope com `v: 0` (versão antiga hipotética) + dado válido → migrado e regravado com `v: 1`.
  - Envelope com `v: 99` (futuro) → ignorado, estado vazio, chave **não** removida (não corromper dados que versão futura entende).
  - JSON corrompido (`"{not json"`) → estado vazio, chave **removida**, `syncState.status === "error"`.
  - Array misturado (válidos + inválidos) → mantém apenas válidos, ordem preservada entre os válidos.
  - Storage event com payload corrompido vindo de outra aba → estado atual preservado, sem crash.

### Critérios de sucesso

- `localStorage` vazio: hook inicializa com `[]`, sem warning em produção.
- Payload legado (array cru, chave atual): carrega na ordem original, regrava como envelope na próxima escrita.
- Chave legada sem namespace: dados migrados, chave antiga removida.
- Envelope com versão menor + dado válido: migrado em vez de descartado.
- Envelope com versão maior: ignorado preservando dados (forward-compat de leitura).
- JSON corrompido: chave removida, `syncState` reflete erro, UI mostra badge degradado.
- Entradas inválidas dentro de array válido: filtradas individualmente, válidas preservadas em ordem.
- Storage event com payload ruim: não derruba o singleton.
- Sem regressão nos testes existentes (`pinned-cross-tab-storage-sync`, `GlobalSearch.keyboard-reorder`, `pinned-cross-device-sync`, etc.).

### Detalhes técnicos

- **Por que migrar versão menor em vez de descartar**: política de "best-effort recovery" — usuário não deve perder favoritos por bump de versão se o schema continua compatível. Se uma futura versão quebrar o schema, mudamos para `null` na função de validação específica daquela transição.
- **Por que remover chave legada após migrar**: evita ler duas vezes em boot subsequente e elimina drift se outra aba escrever no formato novo.
- **Por que **não** remover chave de versão futura**: outra aba em build mais recente pode estar escrevendo; preservar mantém a integridade do dado quando o usuário voltar para a aba mais nova.
- **Por que remover chave em JSON corrompido**: o polling (2s) lê várias vezes; sem remoção, geramos warning loop e nunca recuperamos. Remoção força fallback limpo.
- **Por que `syncState: "error"` em corrupção**: `SyncStatusBadge` já consome esse estado e dá feedback ao usuário; reusar canal existente.

### Fora de escopo

- Backup automático antes de remover chave corrompida — overkill; corrupção é raríssima e usuário sempre pode re-fixar.
- Migração de `recentSearches` ou `pinnedDndFallback` — pedido é específico para favoritos; estender o padrão fica para tarefa separada.
- Telemetria remota de migrações — projeto não tem canal próprio; logs DEV são suficientes para QA.
- UI explícita de "dados restaurados de versão antiga" — silencioso é o comportamento esperado para migração transparente.

