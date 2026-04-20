

## Comandos rápidos no histórico de Recentes

Permitir que comandos executados via modo `>` (ex: "Criar feedback", "Agendar 1:1") apareçam em "Recentes" no Cmd+K, com ícone próprio para distingui-los de itens navegáveis (colaboradores, objetivos, etc.).

### 1. Estender tipo em `src/hooks/useRecentSearches.ts`

- Adicionar `"command"` ao union `RecentKind`:
  ```ts
  export type RecentKind = "profile" | "objective" | "feedback" | "training" | "command";
  ```
- Sem mudança na shape de `RecentItem`, sem migração de storage (itens antigos continuam válidos; chave `hr:recent-searches:v1` mantida).

### 2. Atualizar `usePinnedSearches.ts`

- Reaproveita `RecentKind` importado de `useRecentSearches`. Como o hook já usa o tipo compartilhado, comandos automaticamente também poderão ser fixados — comportamento desejado e consistente.

### 3. Atualizar `src/components/layout/GlobalSearch.tsx`

**Registrar comando ao executar** (modo `>`):
- Substituir `onSelect={() => go(cmd.path)}` dos `QUICK_COMMANDS` por `onSelect={() => recordAndGo({ id: cmd.id, kind: "command", label: cmd.label, sublabel: cmd.description, path: cmd.path })}`.
- Isso adiciona o comando ao histórico de recentes ao ser executado.

**Ícone dedicado em "Recentes"/"Fixados"**:
- Estender `recentIconFor` para retornar `Zap` (lucide-react) quando `kind === "command"`. Importar `Zap`.
- Sub-rótulo (`sublabel`) já carrega o `description` do comando — renderizado pelo bloco existente.

**Permitir pin de comandos**:
- A `PinToggleButton` já funciona porque opera sobre `RecentItem` genérico — ao adicionar `"command"` ao union, comandos exibidos em "Recentes" automaticamente ganham o botão de fixar e podem ser fixados normalmente.

**Sem duplicação visual**:
- Filtro existente `filteredRecents = recentItems.filter((it) => !isPinned(it.id, it.kind))` já cuida disso para comandos também.

### 4. Atualizar testes existentes

`src/components/layout/__tests__/GlobalSearch.test.tsx`:
- Nenhuma quebra esperada — mocks de `useRecentSearches` e `usePinnedSearches` continuam compatíveis.
- Adicionar 1 caso novo: **"executing a quick command records it in recents"**:
  - Abrir Cmd+K, digitar `">"` para entrar no modo comando.
  - Selecionar item "Criar feedback".
  - Esperar `addRecent` chamado com `{ id: "new-feedback", kind: "command", label: "Criar feedback", sublabel: "Envie um novo feedback", path: "/feedback?action=new" }`.
  - Esperar `navigateMock` chamado com `/feedback?action=new`.

### Notas técnicas

- `cmdk` já filtra a seção "Recentes" apenas quando query está vazia — comandos no histórico só aparecem nessa condição, sem conflito com o modo `>`.
- O ícone `Zap` (raio) comunica visualmente "ação rápida" e diferencia de ícones de entidade (`User`, `Target`, `MessageSquare`, `GraduationCap`).
- Comandos fixados aparecerão na seção "Fixados" com o mesmo ícone `Zap` — comportamento consistente.
- Sem mudança de schema, sem migração de localStorage, sem mudança em `useGlobalSearchIndex`.

### Validação

- Executar um comando via `>` → reabrir Cmd+K → comando aparece em "Recentes" com ícone `Zap`.
- Clicar no comando em "Recentes" → navega corretamente (mesmo `path`).
- Fixar um comando → aparece em "Fixados" com ícone `Zap`.
- Recarregar página → comando persiste em "Recentes"/"Fixados".
- 6 testes (5 antigos + 1 novo) passam.

