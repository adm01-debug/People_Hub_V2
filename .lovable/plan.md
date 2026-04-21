

## Validar reorder via DnD dos itens fixados no Cmd+K

Smoke test manual no preview com `browser--*` para confirmar três comportamentos já implementados:

1. Drag-and-drop reordena itens fixados na seção "Fixados" do Cmd+K.
2. A nova ordem persiste após reload (via `localStorage` em `hr:pinned-searches:v1`).
3. Não há regressão: clicar no handle não dispara seleção do `CommandItem`.

### Passos do teste

| # | Ação | Resultado esperado |
|---|---|---|
| 1 | `navigate_to_sandbox /dashboard` + login se necessário | Dashboard carrega |
| 2 | Abrir Cmd+K via clique no botão "Buscar..." do header | `CommandDialog` abre |
| 3 | Digitar query (ex.: "a") → fixar 3 resultados clicando no ícone de pin | Toasts/UI confirmam, "Fixados" passa a ter 3 itens |
| 4 | Limpar query → confirmar seção "Fixados" com ordem A→B→C | Lista visível com `GripVertical` |
| 5 | `browser--act` mode `structured` method `dragAndDrop` no handle do 1º item soltando no 3º | Itens reordenam para B→C→A |
| 6 | Fechar Cmd+K (Esc) | Dialog fecha |
| 7 | `navigate_to_sandbox /dashboard` (reload) | App recarrega |
| 8 | Abrir Cmd+K novamente | Seção "Fixados" mantém ordem B→C→A |
| 9 | `browser--read_console_logs` filtrando "error" | Sem erros relacionados |

### Limitações conhecidas

- DnD via `dragAndDrop` do browser tool depende do `PointerSensor` reagir corretamente; se falhar, fallback é teclado: focar handle via Tab → Espaço → ↑↓ → Espaço.
- `localStorage` é por origin/perfil de browser; o reload no mesmo sandbox preserva o storage.

### Critérios de sucesso

- Item arrastado muda de posição visivelmente durante o drag (`opacity: 0.5`).
- Após soltar, ordem reflete no DOM imediatamente.
- Após reload, ordem persistida é a mesma do passo 5.
- Console sem `Warning`/`Error` do `@dnd-kit` ou do `cmdk`.

### Se algum passo falhar

- **DnD não move**: provável regressão em `PinnedSection.handleDragEnd` ou em `usePinnedSearches.reorder` — abrir nova iteração para corrigir.
- **Ordem não persiste**: `writeStorage` quebrado ou chave mudada — investigar `STORAGE_KEY`.
- **Clique no handle abre o item**: faltando `stopPropagation` em `SortablePinnedRow` — reaplicar.

### Não escopo

- Sem testar sync cross-tab (já validado em iteração anterior).
- Sem alterar código nesta iteração — apenas validação.
- Sem testar reorder por teclado (cobertura adicional, fora de pedido).

