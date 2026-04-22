

## Validar persistência cross-tab da ordem de fixados (e cobrir o gap server-side)

### Diagnóstico

A ordem dos favoritos é persistida em `localStorage` na chave `hr:pinned-searches:v1` via envelope versionado (`src/lib/storage-keys.ts` + `src/hooks/usePinnedSearches.ts`).

Mecanismos de sincronização **já implementados** no módulo singleton de `usePinnedSearches.ts`:
- `window.addEventListener("storage", …)` — propaga reorder/pin/unpin entre abas do **mesmo navegador/perfil** em tempo real.
- `document.addEventListener("visibilitychange", …)` — refresh imediato ao trazer a aba para foreground.
- Polling de 2s (`POLL_INTERVAL_MS`) como fallback caso eventos `storage` sejam suprimidos por extensão/modo privado.
- Refresh defensivo na primeira subscrição.
- Status visual via `usePinnedSearchesSyncStatus` (badge "Sincronizando" → "Sincronizado", source = `storage-event` / `visibility` / `poll`).

**O que isso garante hoje:**
- ✅ Aba A reordena → Aba B (mesmo navegador, mesmo usuário logado) vê a nova ordem ao abrir Cmd+K, em até 2s.
- ✅ Reload da mesma aba → ordem preservada (vem do `localStorage`).
- ✅ Login do mesmo usuário em outra aba do mesmo navegador → mesma ordem (compartilham `localStorage`).

**O que NÃO funciona hoje (gap real):**
- ❌ Mesmo usuário em **outro navegador** (Chrome ↔ Firefox), **outro dispositivo** (desktop ↔ mobile), ou **modo anônimo** → cada `localStorage` é isolado, ordem não viaja com o usuário.
- ❌ Limpar dados do navegador apaga os favoritos.
- ❌ A "ordem" não está vinculada ao `auth.uid()` — qualquer usuário que logar no mesmo browser herda os favoritos do anterior.

### Validação manual (do que já existe)

Você precisa rodar (não consigo simular múltiplas abas/sessões com browser tool de forma confiável):

1. Aba A: `/configuracoes/favoritos` → arraste 2 itens para reordenar → veja toast "Favoritos reordenados".
2. Aba B (mesmo navegador, mesma sessão): abra Cmd+K → seção "Fixados" deve refletir a nova ordem em ≤ 2s, badge "Sincronizando" → "Sincronizado (storage-event)".
3. Reload da Aba A (F5) → ordem persiste.
4. Logout + login do mesmo usuário, mesmo navegador → ordem persiste (porque `localStorage` é por origem, não por sessão).
5. Abra em outro navegador logado no mesmo usuário → **vai estar vazio/diferente** (limitação atual).

### Decisão necessária

O pedido fala em "outra aba/logado no mesmo usuário". Na **mesma máquina/navegador** isso já funciona — basta validar manualmente acima. Para cobrir **outro dispositivo/navegador**, precisamos persistir server-side. Como sua memória diz "Architecture must be fully designed upfront. Sequential, module-by-module, high quality", vou propor o caminho completo para fechar o gap real.

### Solução: sincronização server-side de favoritos por usuário

**1. Schema novo (Lovable Cloud / Supabase)**

Tabela `user_pinned_searches`:
```text
id           uuid pk default gen_random_uuid()
user_id      uuid not null references auth.users(id) on delete cascade
kind         text not null check (kind in ('profile','objective','feedback','training','command'))
item_id      text not null            -- id do recurso (string para suportar 'command')
label        text not null
sublabel     text
path         text not null
position     integer not null         -- ordem 0..N-1
pinned_at    timestamptz not null default now()
updated_at   timestamptz not null default now()

unique (user_id, kind, item_id)
index on (user_id, position)
```

RLS (sempre por `auth.uid()`):
- SELECT/INSERT/UPDATE/DELETE: `user_id = auth.uid()`.

Trigger `set_updated_at` (padrão do projeto).

Função RPC `replace_user_pinned(items jsonb)` security definer que:
- valida `auth.uid()`,
- valida `jsonb_array_length(items) <= 10` (espelha `MAX_PINNED_ITEMS`),
- transação: `delete from user_pinned_searches where user_id = auth.uid()` + insert dos novos com `position` derivado da ordem do array.
- Retorna o array final.

Isso evita ter que fazer N upserts + recomputar position no client.

**2. Camada de hook (refator de `usePinnedSearches.ts`)**

Manter o singleton e a API pública (`pin`, `unpin`, `reorder`, `clear`, `isPinned`, `items`) — sem quebrar `PinnedSection`, `PinnedListItem`, `PinnedSearches.tsx`.

Estratégia **local-first com sync no servidor**:
- Source of truth visual continua o singleton em memória (latência zero para reorder via DnD).
- `localStorage` continua como cache offline + bridge cross-tab (mantém todo o código atual de `storage` event, polling, visibility).
- Camada nova de sync:
  - Ao montar a primeira subscrição (sessão autenticada): `select … order by position` → mescla com cache local; servidor vence em conflito (vence o mais novo `updated_at`); atualiza `localStorage` + estado.
  - Após qualquer mutação local (`pin`/`unpin`/`reorder`/`clear`): debounce 500ms → chama RPC `replace_user_pinned` com o snapshot completo. Atualiza `syncState` para `syncing` → `synced` (source `server`) ou `error`.
  - Subscription Realtime em `user_pinned_searches` filtrada por `user_id=eq.{uid}` para propagação push entre dispositivos. Ao receber mudança de outro device → atualiza estado + `localStorage`, source `realtime`.

`PinnedSyncSource` ganha 2 valores: `"server"` e `"realtime"`. `SyncStatusBadge` já exibe genericamente, só precisa de label PT-BR para os novos sources no tooltip.

**3. Migração de dados local → servidor**

No primeiro mount com sessão autenticada e `user_pinned_searches` vazio para o user, e `localStorage` não-vazio: chamar `replace_user_pinned` com o snapshot local. Marcar flag `hr:pinned-migrated:v1` no `localStorage` para não repetir.

**4. Logout**

Ao detectar `auth` signOut: limpar singleton e `localStorage` da chave `hr:pinned-searches:v1` (atualmente o user A logando após user B veria os favoritos de B — bug latente).

**5. Testes de regressão (Vitest)**

Novo arquivo `src/test/regressions/pinned-cross-device-sync.test.ts`:
- Mock do supabase client; verifica que `reorder` dispara `replace_user_pinned` debounced com array na ordem correta.
- Verifica que evento Realtime de outro client atualiza `pinnedState` e dispara notify aos subscribers.
- Verifica migração: localStorage com 3 itens + servidor vazio → chama `replace_user_pinned` uma vez e seta flag.
- Verifica logout: chama signOut → singleton e localStorage limpos.

Atualiza `src/test/regressions/pinned-list-realtime.test.tsx` (ou cria) para cobrir o caminho cross-tab existente como antes (sem regressão).

### Mudanças

**Novos:**
- Migration SQL: tabela `user_pinned_searches`, índices, RLS, trigger `set_updated_at`, RPC `replace_user_pinned`.
- `src/test/regressions/pinned-cross-device-sync.test.ts`.

**Modificados:**
- `src/hooks/usePinnedSearches.ts` — adicionar camada de sync server-side, debounce, Realtime subscription, migração inicial, logout cleanup. Manter API pública.
- `src/components/pinned/SyncStatusBadge.tsx` — labels PT-BR para sources `server` e `realtime` no tooltip.
- `src/hooks/useAuth.tsx` — emitir evento (ou usar `onAuthStateChange` direto no módulo de pinned) para limpar storage no signOut.

**Sem mudança em:** `PinnedSearches.tsx`, `PinnedSection.tsx`, `PinnedListItem.tsx`, `useRecentSearches.ts` (recents continuam local-only — não pedido).

### Critérios de sucesso

- Reorder em Chrome desktop → após ≤ 2s aparece em Firefox mobile logado no mesmo usuário, com badge mostrando source "Realtime" ou "Servidor".
- Reload em qualquer dispositivo carrega ordem do servidor (não do `localStorage` se houver conflito).
- Offline: reorder funciona local; ao voltar online sincroniza; badge mostra "Local apenas" → "Sincronizando" → "Sincronizado".
- User B logando após User A no mesmo navegador vê os SEUS próprios favoritos, não os de A.
- `MAX_PINNED_ITEMS = 10` validado tanto client quanto server (RPC).
- Cross-tab no mesmo navegador continua funcionando via `storage` event (sem regressão).
- Testes Vitest novos passam; suíte existente sem regressão.

### Detalhes técnicos

- Debounce de 500ms evita N RPCs durante uma sessão de drag-and-drop com várias trocas; `clear()` cancela debounce e envia imediatamente.
- `replace_user_pinned` é idempotente e atômico (delete+insert em transação) — simplifica resolução de conflito vs. upsert por position.
- Realtime subscription só é criada quando há ≥1 subscriber; cleanup ao perder último (espelha padrão de polling atual).
- Conflict resolution: ao receber payload do servidor, comparar `updated_at` máximo do servidor com `lastSyncedAt` local; servidor vence se for mais recente, evitando loop de eco quando o próprio device persiste.
- Para evitar eco do próprio replace, marcar `lastWriteFromThisTabAt` e ignorar payloads Realtime cujo `updated_at` ≈ esse timestamp (±1s).

### Fora de escopo

- Sincronizar `useRecentSearches` server-side — não pedido; recents são efêmeros por design.
- Sincronizar removal history — efêmero, não persistido nem cross-device.
- Página de "Dispositivos sincronizando" — over-engineering para o caso atual.
- Resolução manual de conflito — last-write-wins é suficiente para essa volumetria (10 itens).

