

## Fallback por polling para sync de Fixados entre abas

### Diagnóstico

O sync atual depende 100% do `storage` event do browser (`src/hooks/usePinnedSearches.ts`). Em cenários raros o evento não dispara:
- Extensões de browser que interceptam/quebram eventos.
- Modo privado/strict em alguns Safari/Firefox.
- Bugs específicos de versão antiga.
- Service workers que interferem no scope de storage.

Hoje, se o `storage` event falhar, a aba B só vê a mudança ao remontar um componente (que chama `getSnapshot` → estado em memória desatualizado pois não tem refresh). O `refreshFromStorage()` no primeiro `subscribe` já cobre **mount inicial**, mas não cobre **subscribers já ativos** (Cmd+K aberto continuamente).

### Solução

Adicionar um **polling leve** como rede de segurança, ativo apenas enquanto há subscribers (Cmd+K aberto OU página `/buscas-fixadas` montada). Quando todos desmontarem, o intervalo para — zero custo em idle.

### Mudanças

**`src/hooks/usePinnedSearches.ts`**:

1. Constante `POLL_INTERVAL_MS = 2000` no topo do módulo.
2. Variável de módulo `pollHandle: ReturnType<typeof setInterval> | null = null`.
3. Função `startPolling()`:
   - Se `pollHandle` já existe, retorna.
   - `pollHandle = setInterval(refreshFromStorage, POLL_INTERVAL_MS)`.
4. Função `stopPolling()`:
   - Se `pollHandle` existe, `clearInterval` e set `null`.
5. Em `subscribe(fn)`:
   - Quando `subscribers.size === 0` antes de adicionar (primeiro sub): chamar `refreshFromStorage()` (já feito) **e** `startPolling()`.
   - Adicionar `fn` ao set.
   - Cleanup: `subscribers.delete(fn)`. Se `subscribers.size === 0` após remoção: `stopPolling()`.
6. **Otimização — pular polling quando aba está em background**: usar `document.visibilityState`. No `setInterval` callback, se `document.visibilityState === "hidden"`, pular `refreshFromStorage` (a aba não precisa atualizar UI invisível; ao voltar a `visible`, chamar refresh imediato via `visibilitychange` listener).
7. **Listener `visibilitychange` no escopo do módulo** (mesmo padrão do `storage` listener atual): quando aba volta a `visible`, chamar `refreshFromStorage()` para garantir estado atual ao retornar.
8. Log dev-only: `console.debug("[pinned] polling started/stopped")` em `import.meta.env.DEV`.

### Critérios de sucesso

- Polling roda a cada 2s **apenas** enquanto há subscribers (Cmd+K aberto ou página Fixados montada).
- Polling para automaticamente quando todos desmontam (sem leak de timer).
- Aba em background **não** consome CPU com polling (visibility check).
- Ao voltar para a aba (visibilitychange → visible), refresh imediato — usuário não espera 2s.
- Mesmo se `storage` event for engolido pelo browser, a mudança aparece em ≤2s.
- `refreshFromStorage` já é idempotente e usa `itemsEqual` → polling sem mudanças não dispara re-render.
- `storage` event continua sendo o caminho primário (rápido, instantâneo); polling é só fallback.
- Sem mudança de API pública do hook.
- Testes existentes continuam passando — mudanças puramente internas.

### Detalhes técnicos

- 2s é equilíbrio: rápido o suficiente para parecer "imediato", lento o suficiente para custo desprezível (uma leitura de `localStorage` + comparação de array curto, < 1ms).
- `localStorage.getItem` é síncrono mas barato para payloads pequenos (Fixados ≤ 10 itens).
- `visibilitychange` listener é compartilhado por toda a app — único e leve.
- `pollHandle` em escopo de módulo garante singleton (mesmo padrão de `pinnedState`).
- Sem `useEffect` adicional no hook — toda lógica fica no `subscribe` callback do `useSyncExternalStore`.

### Mudanças de arquivos

**Modificados:**
- `src/hooks/usePinnedSearches.ts` — adicionar `startPolling`/`stopPolling`, integrar com `subscribe`, listener `visibilitychange`, gating por `document.visibilityState`.

**Sem mudanças em:** `useRecentSearches.ts` (Recents não tem caso de uso cross-tab crítico — escopo desta task é Fixados), `GlobalSearch.tsx`, `PinnedSection.tsx`, RPC, migrações, testes.

### Fora de escopo

- Aplicar polling a `useRecentSearches` (escopo desta task é Fixados).
- `BroadcastChannel` API como terceiro fallback (overkill; storage + polling cobre 99.9%).
- Polling adaptativo (intervalo dinâmico baseado em atividade) — complexidade desnecessária.
- Métrica/telemetria de quantas vezes o polling pegou mudança que o storage event perdeu — adiciona ruído.
- Testes E2E multi-tab para validar o fallback (Playwright multi-context) — outra iteração.

