

## Histórico de fixações com desfazer/restaurar

### Diagnóstico

Hoje em `usePinnedSearches.ts`, ao chamar `unpin()` ou `clear()`, o item desaparece sem trace. Não há undo. Se o usuário remove um favorito por engano (ou clica "Limpar tudo" sem querer), precisa abrir Cmd+K, encontrar o recurso e re-fixar — fricção alta.

Já temos:
- `usePinnedSearchesSyncStatus` para feedback de sync.
- Toasts via `sonner` integrados em `PinnedSearches.tsx`.
- `useAnnounce` para SR.
- Singleton de estado no module-level com `useSyncExternalStore`.

Falta: buffer de remoções recentes + UI para revisar e restaurar.

### Solução

**Camada 1 — buffer in-memory de remoções (TTL 5 min):**

Adicionar ao singleton de `usePinnedSearches.ts` um `removalHistory: RemovedEntry[]` onde cada entrada tem:
```
{ item: RecentItem, removedAt: number, originalIndex: number, batchId: string }
```

- `unpin(id, kind)` → empurra 1 entrada com `batchId` único.
- `clear()` → empurra N entradas com mesmo `batchId` (permite "restaurar tudo" como uma operação).
- TTL: entradas com `removedAt` > 5min são purgadas via filtro lazy (cada leitura) + timer leve de 60s.
- Limite de tamanho: máximo 50 entradas (FIFO descarta as mais antigas).
- Não persiste em localStorage — buffer é session-scoped (intencional: recovery rápido, não histórico permanente).

**Camada 2 — API pública nova:**

```
restore(batchId: string) → re-insere todos os itens daquele batch nas posições originais (clamp a [0, MAX_PINNED]); remove batch do histórico.
restoreOne(id, kind) → re-insere 1 item na posição original; remove a entrada do histórico.
clearHistory() → esvazia o buffer.
useRemovalHistory() → hook separado (useSyncExternalStore) que retorna { entries, restore, restoreOne, clearHistory }.
```

Hook separado de `usePinnedSearches` para evitar re-render da lista quando só o histórico muda.

**Camada 3 — UX em `PinnedSearches.tsx`:**

1. **Toast com undo imediato** ao remover:
   - `unpin` → `toast("Favorito removido", { action: { label: "Desfazer", onClick: () => restoreOne(...) }, duration: 5000 })`.
   - `clear` → `toast("N favoritos removidos", { action: { label: "Desfazer tudo", onClick: () => restore(batchId) }, duration: 8000 })`.

2. **Painel "Removidos recentemente"** (collapsible card abaixo da lista principal):
   - Aparece só se `entries.length > 0`.
   - Lista compacta: ícone + label + "removido há Xm" + botão "Restaurar".
   - Botão no header do painel: "Limpar histórico".
   - Auto-oculta quando TTL expira tudo.
   - Limite visual: mostra até 10, com "ver mais" se houver mais.

3. **Acessibilidade:**
   - `useAnnounce` em cada restauração: `"Favorito X restaurado"` ou `"N favoritos restaurados"`.
   - Painel com `role="region"` e `aria-label="Favoritos removidos recentemente"`.
   - Tempo relativo via `Intl.RelativeTimeFormat` com refresh a cada 30s.

### Mudanças

**Modificado: `src/hooks/usePinnedSearches.ts`**
- Novo singleton `removalHistory: RemovedEntry[]` + `historySubscribers: Set<() => void>`.
- Tipos `RemovedEntry`, exportar `MAX_HISTORY_ENTRIES = 50`, `HISTORY_TTL_MS = 5 * 60_000`.
- Helper `purgeExpired()` chamado em todo getter/mutator do histórico.
- Modificar `unpin`: capturar item + index antes de filtrar; empurrar entrada no histórico com `batchId = crypto.randomUUID()`.
- Modificar `clear`: capturar todos itens + indexes; empurrar N entradas com mesmo `batchId`; **mudança importante:** retornar o `batchId` do clear para `PinnedSearches.tsx` poder usar no toast undo.
- Novas funções `restore(batchId)`, `restoreOne(id, kind)`, `clearHistory()`.
- Novo hook `useRemovalHistory()` exportado.
- `unpin` também muda assinatura: retorna `batchId` (string) para o caller poder vincular ao toast.

**Modificado: `src/pages/PinnedSearches.tsx`**
- Substituir `handleRemove` para capturar `batchId` retornado e mostrar toast com ação "Desfazer".
- Substituir `handleClearAll` análogo: toast "Desfazer tudo".
- Importar e renderizar novo componente `<RemovalHistoryPanel />` abaixo do card principal.
- Anúncios SR para restaurações.

**Novo: `src/components/pinned/RemovalHistoryPanel.tsx`**
- Card collapsible que consome `useRemovalHistory()`.
- Lista de entradas agrupada visualmente: cada item com ícone (via `getIconForKind` reutilizado de `global-search/icons.ts`), label, tempo relativo, botão "Restaurar".
- Header: título "Removidos recentemente (N)" + botão "Limpar histórico".
- Vazio: não renderiza nada (retorna `null`).
- Timer interno de 30s para refrescar tempos relativos.

**Modificado: `src/components/pinned/index.ts`** (se existir, ou criar export inline) — exportar `RemovalHistoryPanel`.

### Critérios de sucesso

- Remover 1 favorito → toast com "Desfazer" → clicar restaura na posição original; painel "Removidos recentemente" mostrava o item e some após restauração.
- Clicar "Limpar tudo" com 5 itens → toast "5 favoritos removidos" + ação "Desfazer tudo" → restaura todos nas posições originais.
- Esperar 5min sem ação → entradas desaparecem do painel automaticamente; restore() de batchId expirado é no-op silencioso.
- Refresh (F5) → histórico zera (intencional: in-memory).
- Cross-tab: remoção em aba A não popula histórico em aba B (intencional: undo é local à sessão que removeu).
- SR anuncia "Favorito X restaurado".
- Sem regressão em sync status / toasts de cross-tab.
- API antiga de `unpin/clear` continua funcional (retorno é aditivo, callers que ignoram batchId continuam ok — TS opcional via `string | undefined`).

### Detalhes técnicos

- `crypto.randomUUID()` disponível em todos browsers alvo do projeto (mesmo pattern em outros lugares).
- `originalIndex` é capturado antes do filter; ao restaurar, fazer `splice(Math.min(originalIndex, prev.length), 0, item)` para tolerar lista que mudou.
- Se restauração faria `length > MAX_PINNED_ITEMS`, descartar silenciosamente o overflow (último a entrar perde) e anunciar parcial.
- `purgeExpired` roda em cada `getHistorySnapshot()` — barato (filtro O(n) com n<=50).
- Timer de 60s para purge ativo só quando há subscribers (mesmo padrão do polling).
- Toast `sonner` com `duration: 5000` cobre o caso comum; depois disso o painel é o fallback.

### Arquivos

**Modificados:**
- `src/hooks/usePinnedSearches.ts` — singleton de histórico, `unpin/clear` empurram entradas, novos `restore/restoreOne/clearHistory`, hook `useRemovalHistory`.
- `src/pages/PinnedSearches.tsx` — toasts com ação Desfazer, render de `<RemovalHistoryPanel />`, anúncios SR de restauração.

**Novos:**
- `src/components/pinned/RemovalHistoryPanel.tsx` — UI do painel de removidos recentemente.

**Sem mudanças em:** `SyncStatusBadge`, `PinnedListItem`, `PinnedFilters`, `useRecentSearches`, `storage-keys`, `GlobalSearch`, testes existentes.

### Fora de escopo

- Persistir histórico em localStorage — intencionalmente in-memory (escopo: recovery imediato; histórico longo polui storage).
- Sincronizar histórico cross-tab — undo é responsabilidade da sessão que removeu.
- Configurar TTL/limite via UI — 5min/50 entradas são razoáveis; expor se virar pedido.
- Histórico de reorder — undo de drag-and-drop é outra feature; reorder não é destrutivo.
- Telemetria de uso de undo — adicionar quando houver pipeline de analytics.
- Atalho de teclado global Ctrl+Z para desfazer última remoção — risco de conflito com inputs; toast já é o canal.

