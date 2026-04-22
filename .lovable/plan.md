

## Histórico / Undo de reordenação e remoção dentro do Cmd+K

### Objetivo

Permitir que o usuário desfaça rapidamente a última ação de reordenação ou remoção de fixados, sem sair do Cmd+K. Janela de undo curta + atalho de teclado + toast com botão "Desfazer".

### Estado atual

- `usePinnedSearches` expõe `pin`, `unpin`, `reorder`, `clear`, `restoreOne` (este último já existe via `useRemovalHistory` para remoções, mas só é exposto em `RemovalHistoryPanel.tsx` na página `/configuracoes/favoritos`).
- Não há histórico de **reordenação**.
- Cmd+K (`GlobalSearch.tsx`) não tem nenhuma UI de undo.
- Toast já é usado no projeto via `useToast` (sonner está disponível também).

### Solução

#### 1. Stack de undo unificada `usePinnedUndoStack.ts` (novo hook)

Estado em memória (não persistido — undo é efêmero por design, evita confusão após reload):

```ts
type PinnedUndoEntry =
  | { kind: "reorder"; snapshot: RecentItem[]; timestamp: number; label: string }
  | { kind: "remove"; items: RecentItem[]; positions: number[]; timestamp: number; label: string }
  | { kind: "clear"; snapshot: RecentItem[]; timestamp: number };
```

API:
```ts
const { lastEntry, push, undo, clear, canUndo } = usePinnedUndoStack();
```

- Capacidade: **5 entradas** (LIFO). Mais antigas descartadas.
- TTL: entradas expiram após **30 segundos** (timer interno faz prune; `lastEntry` retorna `null` quando expirada).
- `undo()` reaplica o snapshot anterior chamando `setPinnedState` direto via API exposta de `usePinnedSearches` — não passa por `pin/unpin/reorder` individuais (evita disparar múltiplos `schedulePush`).

#### 2. Captura automática nas mutações

Modificar `usePinnedSearches.ts` para receber um `onMutation` opcional ou expor um evento que o hook de undo escuta. Mais simples: adicionar parâmetro opcional ao próprio singleton (já é um singleton) — emitir antes de cada mutação:

- Antes de `reorder(...)`: snapshot do array atual + label `"Reordenação de {labelDoItemMovido}"`.
- Antes de `unpin(id, kind)`: registrar `{ items: [removed], positions: [oldIdx] }` com label `"Remoção de {label}"`.
- Antes de `clear()`: snapshot completo com label `"Limpeza de {N} fixados"`.
- `pin(item)` **não** entra na pilha — desfazer um pin é trivialmente um clique no mesmo botão (já é o gesto natural).

Implementação: módulo singleton de undo escuta via `subscribe` ao state changes e detecta o tipo de mudança comparando snapshots prev/next. Mais limpo do que mexer na assinatura pública. **Decisão:** usar `subscribe` do singleton + diff inline no hook de undo.

#### 3. UI dentro do Cmd+K

**Toast efêmero após cada mutação** (via `useToast`):
- "Item removido — [Desfazer]"
- "Reordenação aplicada — [Desfazer]"
- "5 fixados removidos — [Desfazer]"
- Duração: 6s. Botão "Desfazer" chama `undo()` do hook.
- `aria-live="polite"` para anúncio.

**Banner inline** no topo da seção "Fixados" no Cmd+K, mostrado apenas se `canUndo === true`:
- Texto pequeno: "Última: {label} · há {N}s"
- Botão "Desfazer" (`<button>` com ícone `Undo2`).
- Some quando a entrada expira (re-render via tick de 1s).

**Atalho de teclado**:
- `Cmd/Ctrl + Z` dentro do Cmd+K → undo da última ação.
- `e.preventDefault()` para não conflitar com undo do input de busca quando o usuário acabou de digitar (verificar se o `CommandInput` está com texto não-vazio: se sim, deixa o browser tratar; se vazio, dispara nosso undo).

#### 4. Anúncio SR

Após `undo()`:
- Reorder: "Reordenação desfeita, {N} itens restaurados à ordem anterior"
- Remove: "{label} restaurado na posição {N}"
- Clear: "{N} fixados restaurados"

Usa `useAnnounce` (PT-BR).

#### 5. Persistência server-side

`undo()` chama `setPinnedState` diretamente, que dispara `schedulePush` (debounce 500ms) → RPC `replace_user_pinned`. Sem mudança no pipeline.

### Mudanças

**Novos:**
- `src/hooks/usePinnedUndoStack.ts` — hook + singleton com stack LIFO, TTL, captura via `subscribe`.
- `src/components/layout/global-search/UndoBanner.tsx` — banner inline com botão "Desfazer" e contador de tempo.
- `src/test/regressions/pinned-undo.test.tsx` — testes:
  - Reorder → undo restaura ordem original.
  - Unpin → undo restaura item na posição original.
  - Clear → undo restaura todos os fixados.
  - Stack respeita capacidade 5.
  - TTL de 30s expira entrada.
  - Cmd+Z dentro do Cmd+K com input vazio dispara undo.
  - Cmd+Z com input não-vazio NÃO dispara undo (deixa browser).
  - Toast aparece e botão funciona.
  - Anúncio SR PT-BR correto para cada tipo.

**Modificados:**
- `src/hooks/usePinnedSearches.ts` — expor método `setStateDirectly(items)` (ou nome equivalente) que aplica snapshot sem disparar lógica de mutação individual, mas dispara `schedulePush`. Garantir que `subscribe` notifica com snapshot antigo + novo (já notifica com novo; adicionar prev se necessário, ou o consumidor compara com seu cache local).
- `src/components/layout/GlobalSearch.tsx`:
  - Instanciar `usePinnedUndoStack`.
  - Adicionar `useEffect` para Cmd/Ctrl+Z (prevenir quando input vazio).
  - Renderizar `<UndoBanner>` no topo do `CommandList` quando `canUndo`.
  - Disparar toast com ação "Desfazer" após cada mutação detectada.
- `src/components/layout/KeyboardShortcutsDialog.tsx` — documentar `Cmd/Ctrl+Z` como "Desfazer última alteração nos fixados (no Cmd+K)".

**Sem mudança em:** schema do banco, `serverSync.ts`, página `/configuracoes/favoritos` (undo é proposital apenas no Cmd+K — pedido específico do usuário). `RemovalHistoryPanel` continua sendo o histórico persistente de longa duração lá.

### Critérios de sucesso

- Reordenar item via Alt+↓ no Cmd+K → toast aparece com "Desfazer" → clicar restaura ordem original em <1s.
- Cmd+Z no Cmd+K (com input vazio) desfaz última ação; com input cheio, não interfere.
- Banner inline mostra "Última: {label} · há Ns" e atualiza o contador a cada segundo.
- Stack guarda até 5 ações; 6ª descarta a mais antiga.
- Após 30s sem novas ações, undo expira silenciosamente.
- Undo de remoção restaura o item na **mesma posição** original (não no fim).
- Undo de clear restaura todos os fixados na ordem original.
- Sync server-side dispara após undo (badge "Sincronizando" → "Sincronizado · via servidor").
- Anúncio SR PT-BR correto.
- Sem regressão na suíte existente; novos testes passam.

### Detalhes técnicos

- **Por que stack em memória, não localStorage**: undo cross-tab/cross-reload causa confusão ("desfazer o quê?" depois de 1h fechado). Janela curta (30s) + memória é o padrão de UX (Gmail, Notion, VSCode toast undo).
- **Diff de snapshots**: `subscribe` callback recebe novo state; consumidor mantém ref do anterior, compara por id+ordem para classificar (reorder vs unpin vs clear). Simples e suficiente para 10 itens.
- **`setStateDirectly`**: nome interno do método que aplica snapshot; público para o hook de undo. Documentado como "uso restrito ao undo stack".
- **Conflito com Realtime**: se outro device modificar enquanto undo está pendente, o undo aplica o snapshot local — pode "sobrescrever" mudança remota. Aceitável: undo é gesto explícito do usuário, sobrepõe-se a sync passivo. `lastWriteFromThisTabAt` já cuida do echo-guard.
- **Toast no Cmd+K**: usar o sonner global (já montado em `App.tsx`); aparece sobre o dialog naturalmente.
- **`canUndo` reativo**: hook força re-render via `useState` tick a cada mudança no singleton.

### Fora de escopo

- Histórico visível com múltiplos passos (timeline de undo) — over-engineering para 5 entradas.
- Redo (Cmd+Shift+Z) — pode ser pedido em iteração futura.
- Persistência cross-reload do undo — confusão de UX.
- Undo na página `/configuracoes/favoritos` — pedido foi explicitamente "dentro do Cmd+K". `RemovalHistoryPanel` já cobre o caso de longo prazo lá.

