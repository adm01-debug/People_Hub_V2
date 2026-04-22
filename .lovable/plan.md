

## Limpar filtros: toast detalhado, persistência na conta, undo e confirmação

### Objetivo

Tornar a ação "Limpar filtros" reversível, transparente e sincronizada entre dispositivos em todos os 4 locais que a oferecem hoje (Auditoria, Rate Limit, Cron Runs, Notificações). Adicionar:

1. **Toast detalhando** o que foi limpo (lista os filtros que estavam ativos).
2. **Persistência na conta** (cloud) além do localStorage — preferências viajam entre navegadores.
3. **Undo** por 8s no próprio toast, restaurando exatamente o snapshot anterior.
4. **Modal de confirmação** antes de limpar, para evitar perda acidental.

### Estado atual

- `AuditLogTab` — 7 filtros persistidos em `localStorage["audit-log:filters:v1"]`.
- `RateLimitHitsTab` — 4 filtros (search, period, type, sinceOverride) sem persistência.
- `CronRunsTab` — 2 filtros (jobFilter, statusFilter) sem persistência.
- `Notificacoes` — 5 filtros persistidos em `localStorage["notificacoes:filters:v1"]`. Botão "Limpar filtros" global ainda não existe (só existe "Limpar" para o range custom).

Nenhum dos 4 tem: toast com diff, undo, confirmação, ou cloud sync.

### Solução — arquitetura

#### 1. Backend: nova tabela `user_view_preferences`

Genérica, key/value por escopo de view, escopada a cada usuário. Permite expansão futura (ordenação, colunas visíveis, paginação).

```sql
CREATE TABLE public.user_view_preferences (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  view_key text NOT NULL,           -- 'audit-log:filters', 'notificacoes:filters', etc.
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, view_key)
);
ALTER TABLE public.user_view_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own view prefs" ON public.user_view_preferences
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users insert own view prefs" ON public.user_view_preferences
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users update own view prefs" ON public.user_view_preferences
  FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users delete own view prefs" ON public.user_view_preferences
  FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE TRIGGER trg_uvp_updated_at BEFORE UPDATE ON public.user_view_preferences
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
```

`view_key` enumerados: `audit-log:filters`, `rate-limit-hits:filters`, `cron-runs:filters`, `notificacoes:filters`.

Validação leve por trigger: `data` deve ser objeto JSON e `view_key` deve estar numa whitelist (defesa em profundidade contra escrita arbitrária).

#### 2. Hook compartilhado: `useViewPreferences<T>(viewKey, defaults, validate)`

`src/hooks/useViewPreferences.ts` — fonte única para os 4 casos.

Comportamento:
- **Hidratação inicial**: lê localStorage primeiro (instantâneo, sem flash) → dispara fetch da nuvem → se cloud é mais recente (compara `updated_at`), reaplica e sobrescreve local.
- **Persistência**: debounce 500ms para escrever em ambos (local + cloud upsert via `supabase.from("user_view_preferences").upsert(...)`).
- **Sync cross-device**: assina `postgres_changes` em `user_view_preferences` filtrando por `user_id`. Atualizações em outro dispositivo entram instantaneamente.
- **Sync cross-tab**: ouve `storage` event para sincronizar abas no mesmo navegador.
- **Fallback offline**: se cloud falhar, mantém local; tenta reenviar no próximo `online` event.
- **Validação**: cada caller passa um `validate(unknown) => T | null` para sanitizar payloads vindos de versões antigas / outro dispositivo.

API:
```ts
const { values, setValues, clear, restore } = useViewPreferences<AuditFilters>(
  "audit-log:filters",
  DEFAULT_AUDIT_FILTERS,
  validateAuditFilters,
);
// `restore(snapshot)` reaplica integralmente sem disparar diff de toast (usado pelo undo).
```

#### 3. Componente compartilhado: `ClearFiltersAction`

`src/components/filters/ClearFiltersAction.tsx`. Reúne os 4 comportamentos novos num único trigger.

Props:
```ts
interface ClearFiltersActionProps<T> {
  current: T;
  defaults: T;
  describe: (values: T) => Array<{ label: string; value: string }>; // diff legível
  onClear: () => void;       // limpa state + persistência
  onRestore: (snapshot: T) => void; // restaura snapshot
  hasActiveFilters: boolean;
  triggerLabel?: string;     // default "Limpar filtros"
  triggerVariant?: "ghost" | "outline";
}
```

Fluxo:
1. Clique no trigger → abre `AlertDialog` de confirmação ("Limpar todos os filtros?" + lista do que será limpo).
2. Confirmação → snapshot do `current` → executa `onClear()` → mostra toast detalhado com botão **Desfazer** (8s).
3. **Toast**: `sonner` com `description` listando filtros limpos (ex.: "Ação: Papel concedido · Período: últimos 7 dias · Email: ana@..."). Limita a 5 itens com "+N mais".
4. **Undo**: clique em "Desfazer" → `onRestore(snapshot)` → toast confirmando "Filtros restaurados".
5. **Skip confirm via Shift+Click**: power-users que seguram Shift pulam o modal (anunciado via tooltip do trigger).
6. **Anúncio LiveAnnouncer**: cada etapa anuncia via `useAnnounce` para SR.

#### 4. Integrações

**`AuditLogTab`** (caso completo):
- Substituir `clearFilters` direto pelo `ClearFiltersAction`.
- Migrar `loadPersistedFilters`/`useEffect` de persistência para `useViewPreferences("audit-log:filters", DEFAULT_FILTERS, validateAuditFilters)`.
- `describe()` mapeia: `actionFilter` (label do ACTION_META), `actorEmail`, `targetUserId`, `targetTable`, `targetIdSearch`, `dateFrom`/`dateTo` formatados em pt-BR.
- Migração one-shot: na primeira leitura, se cloud está vazia mas localStorage tem dados, faz upsert para subir.

**`RateLimitHitsTab`**:
- Adicionar persistência via `useViewPreferences("rate-limit-hits:filters", { search, period, type, sinceOverride })`.
- `describe()` mapeia para labels do `PERIOD_OPTIONS`/`typeOptions`.
- `ClearFiltersAction` substitui o botão atual.

**`CronRunsTab`**:
- Adicionar persistência via `useViewPreferences("cron-runs:filters", { jobFilter, statusFilter })`.
- `describe()` simples (Job + Status). Botão `cta="Limpar filtros"` do EmptyState passa a abrir o mesmo modal.

**`Notificacoes`**:
- Migrar `loadFilters`/`useEffect` para `useViewPreferences("notificacoes:filters", DEFAULT_FILTERS, validateNotifFilters)`. URL params continuam tendo precedência sobre cloud (regra existente preservada).
- Adicionar botão "Limpar filtros" global (próximo ao Switch "Apenas não lidas") que usa `ClearFiltersAction`.
- `describe()` lista categoria, status (lidas/não lidas), range, e datas custom.

#### 5. Coexistência localStorage ↔ cloud

- LocalStorage continua sendo escrito (fonte rápida pré-fetch).
- Cloud é fonte de verdade quando disponível e mais recente.
- Logout limpa apenas localStorage; cloud permanece para o próximo login.
- Tests verificam que: (a) cloud vence local em conflito, (b) hidratação não causa flash, (c) sync cross-device funciona, (d) limpar local não afeta cloud sem reconfirmar.

### Mudanças

**Migração SQL:**
- Criar tabela `user_view_preferences` + RLS + trigger updated_at + trigger de validação de `view_key` (whitelist).

**Novos arquivos:**
- `src/hooks/useViewPreferences.ts` — hook genérico cloud+local+realtime.
- `src/components/filters/ClearFiltersAction.tsx` — trigger + AlertDialog + toast com undo.
- `src/components/filters/__tests__/ClearFiltersAction.test.tsx` — render, confirma, cancela, undo, skip via Shift.
- `src/hooks/__tests__/useViewPreferences.test.ts` — hidratação local→cloud, conflito, realtime, fallback offline.
- `src/test/regressions/clear-filters-flow.test.tsx` — fluxo end-to-end nos 4 locais.

**Modificados:**
- `src/components/audit/AuditLogTab.tsx` — substitui `loadPersistedFilters` + `clearFilters` pelo hook + componente.
- `src/components/audit/RateLimitHitsTab.tsx` — adiciona persistência + ClearFiltersAction.
- `src/components/audit/CronRunsTab.tsx` — adiciona persistência + ClearFiltersAction.
- `src/pages/Notificacoes.tsx` — migra para hook + adiciona botão global "Limpar filtros".
- `src/integrations/supabase/types.ts` — auto-regenerado.

### Critérios de sucesso

- Tabela `user_view_preferences` criada com RLS por usuário e validação de `view_key`.
- Os 4 locais usam `ClearFiltersAction`: toast detalhado, modal de confirmação, undo de 8s funcionando.
- Filtros persistem em cloud e sincronizam entre navegadores (mesmo usuário).
- Sync cross-tab e cross-device via `postgres_changes` sem flash visual.
- Migração one-shot de localStorage → cloud na primeira leitura por usuário.
- Logout não apaga preferências cloud; novo login restaura.
- Testes regressão: nenhum dos testes existentes (`notificacoes-url-precedence`, `notificacoes-date-range-autoswap`, `audit-log-reload-and-reset`) quebra.
- Anúncios pt-BR via LiveAnnouncer em cada etapa (abrir confirmação, limpar, desfazer).
- Tempo total de execução dos novos testes < 6s.

### Detalhes técnicos

- **Por que tabela genérica `user_view_preferences` e não 4 colunas em `user_preferences`**: extensibilidade (ordenação de colunas, page size, sort futuros) sem migrações novas; um único hook serve para todos.
- **Por que `AlertDialog` e não `Dialog`**: ações destrutivas devem usar `AlertDialog` (semântica + foco automático no Cancel).
- **Por que undo de 8s**: equilíbrio entre tempo suficiente para reagir e não poluir UI; mesmo padrão do toast de unpin existente.
- **Por que Shift+Click bypass**: power-users no fluxo Auditoria limpam filtros frequentemente; modal vira fricção. Sem prejudicar acessibilidade (operação principal segue confirmando).
- **Por que descrição compacta com cap "+N mais"**: toast tem espaço limitado; resumo legível > listagem completa truncada brutalmente.
- **Por que realtime via `postgres_changes`**: mesmo padrão já usado no projeto (`useNotifications`, `usePinnedSearches`), zero infra extra.
- **Por que validação no trigger SQL**: defesa em profundidade — cliente pode ser comprometido, banco protege whitelist de `view_key`.

### Fora de escopo

- Reordenação/colunas customizadas via mesma tabela — possível, fica para próximo plano se houver demanda.
- "Salvar conjunto de filtros nomeado" (presets tipo Linear views) — feature adjacente mas distinta.
- Sync para usuários anônimos — sem login, fica em localStorage apenas (esperado).
- Histórico de N undos — apenas o último snapshot; mais que isso vira UX confuso e overhead.
- Aplicar `ClearFiltersAction` em outros lugares com filtros (ex.: `JobDetailsSheet`) — esse "Limpar filtros" interno é local ao sheet e não persiste; pode ser próxima iteração.

