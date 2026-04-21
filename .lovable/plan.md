

## Validar widget "Meus favoritos" no Dashboard

Smoke test no preview confirmando 3 comportamentos do componente `PinnedShortcuts` já renderizado no topo do `/dashboard`:

1. Itens fixados via Cmd+K aparecem como cards no grid responsivo.
2. Clicar no card navega para o `path` do item.
3. Botão `X` (visível em hover/focus) desafixa o item, removendo-o do widget.

### Passos

| # | Ação | Resultado esperado |
|---|---|---|
| 1 | `navigate_to_sandbox /dashboard` | Dashboard carrega; se houver fixados do teste anterior, widget "Meus favoritos" aparece logo após o header |
| 2 | `screenshot` da área superior | Confirma cards visíveis com ícone tonal, label e sublabel |
| 3 | `observe` no primeiro card de favorito | Identifica link `aria-label="Abrir {label}"` |
| 4 | `act` clique no primeiro card | Navegação para `item.path` (ex: `/feedback?...`) |
| 5 | `navigate_to_sandbox /dashboard` (voltar) | Widget continua presente |
| 6 | `act` hover sobre o segundo card → clicar no `X` (`aria-label="Desafixar {label}"`) | Item some do widget; contagem cai em 1 |
| 7 | `screenshot` final | Confirma remoção visual |
| 8 | `read_console_logs` filtrando "error" | Sem erros |

### Pré-condição

Itens precisam estar fixados. Se o `localStorage` do sandbox foi limpo, primeiro abrir Cmd+K, fixar 2-3 itens, fechar dialog e recarregar. Se já houver fixados da iteração anterior, pular esse passo.

### Critérios de sucesso

- Widget renderiza apenas quando `items.length > 0` (componente retorna `null` caso contrário — comportamento esperado se vazio).
- Click em card dispara navegação React Router (sem reload completo).
- Click no `X` chama `unpin(id, kind)` e UI atualiza imediatamente (estado em `usePinnedSearches`).
- `e.stopPropagation()` no botão `X` impede que o `Link` pai seja ativado.

### Se falhar

- **Widget não aparece com fixados existentes**: bug em `PinnedShortcuts` ou `usePinnedSearches.items` — investigar storage key.
- **Click no `X` também navega**: `stopPropagation` quebrado — corrigir handler.
- **Navegação não acontece**: `Link to={item.path}` com path inválido — investigar `recentItem.path` na fonte.

### Fora de escopo

- Sem mudanças de código nesta iteração — apenas validação.
- Sem testar reorder no widget (widget é só leitura/desafixar; reorder é via Cmd+K e tela dedicada).
- Sem testar responsividade em viewports diferentes.

