

## Padronizar chave e versão do localStorage dos Fixados

### Diagnóstico

Hoje a chave do localStorage dos Fixados está hard-coded em `src/hooks/usePinnedSearches.ts`:

```ts
const STORAGE_KEY = "hr:pinned-searches:v1";
export const MAX_PINNED_ITEMS = 10;
```

Problemas:
1. **Sem padrão documentado**: outras chaves do app usam convenções diferentes — `notificacoes:filters:v1` (sem prefixo `hr:`), `audit-log:filters:v1` (kebab + `:`), `hr:recent-searches:v1` (com prefixo `hr:`). Sem um padrão único, futuras chaves vão divergir mais.
2. **Versão e schema não validados**: `readStorage()` valida shape dos itens, mas não checa versão. Se um dia mudarmos o schema (ex.: adicionar `pinnedAt`), dados antigos podem coexistir e causar bugs sutis.
3. **Sem confirmação de persistência ao escrever**: `writeStorage` é silencioso. Se quota estourar ou modo privado bloquear, não há sinal nem nas dev tools nem para o desenvolvedor.
4. **Constantes espalhadas**: `STORAGE_KEY` em `usePinnedSearches.ts` e `STORAGE_KEY` em `useRecentSearches.ts` são chaves correlatas mas não compartilham namespace nem helpers.

### Padrão proposto

**Convenção única** (documentada e aplicada):
- Prefixo: `hr:` (já usado em `hr:pinned-searches`, `hr:recent-searches`).
- Domínio: kebab-case (`pinned-searches`, `recent-searches`).
- Versão: `:vN` no final (`v1`, `v2`...).
- Forma final: `hr:<dominio>:vN`.

Chaves atuais que **já seguem**: `hr:pinned-searches:v1`, `hr:recent-searches:v1`. ✅
Chaves que **divergem** (fora de escopo desta iteração — só documentar): `notificacoes:filters:v1`, `audit-log:filters:v1`. Migração delas fica para outra task.

### Mudanças

**Novo arquivo: `src/lib/storage-keys.ts`**

Centraliza chaves, versões e helpers tipados:

```ts
export const STORAGE_NAMESPACE = "hr";

export const STORAGE_KEYS = {
  pinnedSearches: { domain: "pinned-searches", version: 1 },
  recentSearches: { domain: "recent-searches", version: 1 },
} as const;

export type StorageKeyName = keyof typeof STORAGE_KEYS;

export function buildStorageKey(name: StorageKeyName): string {
  const { domain, version } = STORAGE_KEYS[name];
  return `${STORAGE_NAMESPACE}:${domain}:v${version}`;
}

// Envelope versionado para escrita futura-proof.
export interface StorageEnvelope<T> {
  v: number;       // version
  ts: number;      // last write timestamp
  data: T;
}

export function wrapEnvelope<T>(name: StorageKeyName, data: T): StorageEnvelope<T> {
  return { v: STORAGE_KEYS[name].version, ts: Date.now(), data };
}

// Aceita formato legado (array cru) OU envelope; retorna data + flag de migração.
export function unwrapEnvelope<T>(
  name: StorageKeyName,
  raw: unknown,
  validate: (data: unknown) => T | null,
): { data: T; migrated: boolean } | null {
  // Envelope novo
  if (raw && typeof raw === "object" && "v" in raw && "data" in raw) {
    const env = raw as Partial<StorageEnvelope<unknown>>;
    if (env.v !== STORAGE_KEYS[name].version) return null; // versão incompatível → reset
    const valid = validate(env.data);
    return valid !== null ? { data: valid, migrated: false } : null;
  }
  // Legado: array cru (formato v1 atual)
  const valid = validate(raw);
  return valid !== null ? { data: valid, migrated: true } : null;
}
```

**Modificado: `src/hooks/usePinnedSearches.ts`**

1. Remover `STORAGE_KEY = "hr:pinned-searches:v1"` literal.
2. Importar `buildStorageKey`, `wrapEnvelope`, `unwrapEnvelope` de `@/lib/storage-keys`.
3. Definir `const STORAGE_KEY = buildStorageKey("pinnedSearches");` (valor idêntico ao atual — zero migração de dados).
4. `readStorage()`: parsear → chamar `unwrapEnvelope("pinnedSearches", parsed, validatePinnedArray)`. Se `migrated: true`, re-escrever no formato envelope (upgrade silencioso na próxima escrita já cobre isso, mas fazer explicitamente garante migração imediata na primeira leitura).
5. `writeStorage()`: serializar `wrapEnvelope("pinnedSearches", items)`.
6. Adicionar log dev-only opcional: em `import.meta.env.DEV`, logar `console.debug("[pinned] persisted", items.length)` para confirmar persistência durante QA.

**Modificado: `src/hooks/useRecentSearches.ts`**

Mesma migração: usar `buildStorageKey("recentSearches")`, envelope no read/write, validador isolado. Mantém compatibilidade com dados legados (array cru) na leitura.

**Compatibilidade backward**:
- Chave física continua `hr:pinned-searches:v1` e `hr:recent-searches:v1` (idênticas).
- Dados antigos (array cru) são lidos via `unwrapEnvelope` → caminho legado → `migrated: true` → re-escritos como envelope na próxima ação (pin/unpin/etc.). Nenhuma perda de dados.
- API pública dos hooks inalterada.

### Critérios de sucesso

- Chave do localStorage continua `hr:pinned-searches:v1` (sem quebrar usuários existentes).
- Novo formato gravado: `{ v: 1, ts: 1234567890, data: [ ...itens ] }`.
- Dados antigos (array cru no storage) são lidos sem erro e migrados para envelope na primeira escrita.
- Versão incompatível (ex.: `v: 2` em código `v: 1`) → reset gracioso (volta a `[]`, sem crash).
- Em `import.meta.env.DEV`, console mostra `[pinned] persisted N` confirmando escrita.
- Cross-tab sync (já corrigido na iteração anterior) continua funcionando — listener segue ativo, `refreshFromStorage` continua usando `readStorage`.
- Testes existentes (`buildPinnableMap.test`, `GlobalSearch.test`) passam — nenhuma mudança de API.
- TypeScript: chaves e versões são `as const`, autocompletam em `buildStorageKey("...")`.

### Detalhes técnicos

- Helper `validatePinnedArray(unknown): RecentItem[] | null` movido de `readStorage` para função nomeada (reutilizado pelo `unwrapEnvelope`).
- Mesma estratégia para `useRecentSearches` (validador local, envelope wrap/unwrap).
- Sem mudança em `Notificacoes.tsx` (`notificacoes:filters:v1`) e `AuditLogTab.tsx` (`audit-log:filters:v1`) nesta iteração — escopo específico para Fixados + Recents (que compartilham hook próximo).
- Log dev-only não polui produção (`import.meta.env.DEV` é tree-shaken em build).

### Mudanças de arquivos

**Novos:**
- `src/lib/storage-keys.ts` — convenção, builder, envelope helpers.

**Modificados:**
- `src/hooks/usePinnedSearches.ts` — usar `buildStorageKey` + envelope read/write + log dev.
- `src/hooks/useRecentSearches.ts` — mesma migração (mantém Recents alinhado com Fixados).

**Sem mudanças em:** `GlobalSearch.tsx`, `PinnedSection.tsx`, `PinnedSearches.tsx`, RPC, migrações, testes.

### Fora de escopo

- Migrar `notificacoes:filters:v1` e `audit-log:filters:v1` para o novo padrão (próxima iteração; muda mais arquivos).
- Mover `STORAGE_KEY` do `AuditLogTab` para `storage-keys.ts` — fica para a iteração de unificação geral.
- Implementar uma camada de abstração `useVersionedLocalStorage` genérica — overkill agora; envelope helpers bastam.
- Sincronização entre browsers/dispositivos (exigiria backend).
- Compressão / criptografia do payload (nada sensível armazenado).

