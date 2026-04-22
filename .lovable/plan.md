

## Persistência dos filtros da Auditoria no localStorage

### Diagnóstico

Hoje os filtros da Auditoria (`actionFilter`, `actorSearch`, `targetTable`, `targetIdSearch`, `targetUserSearch`, `dateFrom`, `dateTo`) vivem só em estado local de `AuditLogTab.tsx`. Ao recarregar a página (F5), tudo zera. Já existe precedente desse padrão em `Notificacoes.tsx` (`STORAGE_KEY = "notificacoes:filters:v1"` com `loadFilters()` + `useEffect` para salvar). Vou replicar a mesma estratégia.

A página `?tab=audit&actor=...&from=...&to=...&highlight=...` (deep link de burst) **deve ter prioridade** sobre o localStorage — senão o link da notificação é sobrescrito pelos filtros antigos do usuário.

### Mudanças

**`src/components/audit/AuditLogTab.tsx`**:

1. **Constantes no topo do arquivo**:
   ```ts
   const STORAGE_KEY = "audit-log:filters:v1";
   type PersistedFilters = {
     actionFilter: string;
     actorSearch: string;
     targetTable: string;
     targetIdSearch: string;
     targetUserSearch: string;
     dateFrom: string | null;
     dateTo: string | null;
   };
   const DEFAULT_FILTERS: PersistedFilters = {
     actionFilter: "",
     actorSearch: "",
     targetTable: "",
     targetIdSearch: "",
     targetUserSearch: "",
     dateFrom: null,
     dateTo: null,
   };
   ```

2. **`loadFilters()`**: lê `localStorage`, valida tipos (string/null), retorna `DEFAULT_FILTERS` em erro/quota/SSR.

3. **Inicialização do estado** com prioridade URL > localStorage > default:
   - Se há params de deep link (`actor`, `from`, `to`, `highlight`) na URL → usa URL e **não** carrega do storage.
   - Senão → `loadFilters()`.

4. **`useEffect` para persistir**: salva em `localStorage` sempre que qualquer filtro muda (com `try/catch` para quota/private mode). Não persiste enquanto há params de deep link ativos (para não "congelar" o estado do burst como filtro padrão).

5. **Botão "Limpar filtros"**: já existe — adicionar `localStorage.removeItem(STORAGE_KEY)` para também limpar o storage.

### Critérios de sucesso

- Aplicar filtros (ex.: `action=role_granted` + `dateFrom=2026-01-01`) → recarregar página → filtros voltam exatamente como estavam.
- Abrir deep link de burst (`?tab=audit&actor=X&from=...&to=...&highlight=...`) → filtros da URL têm prioridade, ignoram localStorage.
- Clicar "Limpar filtros" → estado e localStorage zerados; recarregar mostra tela limpa.
- Modo privado/quota cheia → não quebra (try/catch silencioso).
- Sem regressão em `audit-log-reload-and-reset.test.tsx` (testa reset de página, não persistência).

### Detalhes técnicos

- Versionamento da chave (`v1`) permite migrar schema no futuro sem quebrar usuários antigos.
- Validação defensiva no `loadFilters` (tipos errados → default).
- Persistência cobre os 7 filtros; não persiste paginação (`page` continua vindo só de URL via `auditPage` — comportamento atual mantido).
- Sem persistir o estado do modal `selected` nem do `highlightIds` (são contextuais a uma sessão de investigação).

### Mudanças de arquivos

**Modificados:**
- `src/components/audit/AuditLogTab.tsx` — `STORAGE_KEY`, `loadFilters()`, init com prioridade URL, `useEffect` para salvar, "Limpar filtros" também limpa storage.

**Sem mudanças em:** hook `useSecurityAuditLog`, RPC, migrações, testes existentes.

### Fora de escopo

- Persistir paginação (já vem de URL via `auditPage`).
- Sincronizar filtros entre abas via `storage` event.
- Migrar de `localStorage` para `IndexedDB` (overkill).
- Persistir filtros de outras abas (Cron Jobs, Rate Limits) — fica para outra iteração.

