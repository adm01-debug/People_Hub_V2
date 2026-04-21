

## "+ Fixar" abre Cmd+K com query pré-preenchida e foco no input

Refinar o fluxo do botão "+ Fixar" no widget "Meus favoritos" para aceitar uma query inicial opcional e abrir o Cmd+K já com o texto digitado, reduzindo passos para o usuário.

### Estado atual

- `PinnedShortcuts` tem botão `+ Fixar` que dispara `CustomEvent("hr:open-global-search")` sem payload.
- `GlobalSearch` escuta o evento e chama `setOpen(true)`, abrindo o dialog vazio.

### Mudança principal

Estender o evento para aceitar `detail.query?: string`. Quando presente, `GlobalSearch` pré-popula o input e o `CommandDialog` foca automaticamente, então o usuário já vê resultados filtrados sem digitar.

### Onde adicionar o gatilho com query

A solicitação pede "pré-selecionar o item que clico em Fixar", mas o widget atual só mostra itens **já fixados** (não há lista de itens fixáveis no Dashboard). Para entregar valor real, adicionar um **segundo ponto de entrada**: cards de entidades ao longo do app que abram o Cmd+K com o nome da entidade pré-preenchido.

**Decisão pragmática nesta iteração**: focar no que existe hoje. O botão "+ Fixar" do widget continua abrindo Cmd+K vazio (não há contexto de item específico ali). A infra de `query` no evento fica pronta para ser reutilizada por qualquer card futuro (cards de colaborador, treinamento, etc.) que queira oferecer "Fixar este item" com um clique.

**Adicionar agora um exemplo concreto de uso**: nos cards de **resultado da busca** dentro do próprio Cmd+K, o botão de pin já existe (`ResultsSection`). Esse fluxo já é 1-clique. O ganho real da query pré-preenchida é em cards **fora** do Cmd+K. Como nenhum card de página atual tem esse botão hoje, a iteração entrega:

1. **Infra**: evento aceita `query` opcional.
2. **Aplicação imediata**: nos cards do widget "Meus favoritos", **adicionar um botão alternativo "Fixar similar"** (ícone `Search` pequeno, hover) que abre o Cmd+K pré-preenchido com o `label` do item já fixado, facilitando achar e fixar itens parecidos (ex: outros colaboradores do mesmo time).

### Arquivos editados

| Arquivo | Mudança |
|---|---|
| `src/components/layout/GlobalSearch.tsx` | Listener do evento lê `e.detail?.query`; se presente, chama `setQuery(detail.query)` antes de `setOpen(true)`. Tipar como `CustomEvent<{ query?: string }>`. |
| `src/components/dashboard/PinnedShortcuts.tsx` | (a) Botão `+ Fixar` do header continua sem query. (b) Em cada `SortableShortcutCard`, adicionar terceiro botão flutuante (`Search` icon) ao lado do `X`, `aria-label="Buscar itens similares a {label}"`, que dispara `new CustomEvent("hr:open-global-search", { detail: { query: item.label } })`. Visível apenas em `group-hover`/`focus-within` como os outros. |

### Detalhes técnicos

- Tipagem: declarar `interface OpenGlobalSearchDetail { query?: string }` e usar `CustomEvent<OpenGlobalSearchDetail>` no listener com `as unknown as` cast onde necessário.
- `setQuery` já existe em `GlobalSearch` e o `CommandInput` é controlado por ele — pré-preencher antes de `setOpen(true)` garante que o cmdk filtre na primeira renderização.
- Foco: `CommandDialog` foca o input automaticamente ao abrir (comportamento padrão `cmdk`). Não precisa de ref.
- Evento sem `detail` continua funcionando (botão `+ Fixar` original) — `e.detail?.query` é `undefined` e `setQuery` não é chamado, mantendo string vazia.
- `stopPropagation` + `preventDefault` no novo botão (mesma técnica do `X` e do handle de drag) para não ativar o `Link` pai nem iniciar drag.

### Layout do card resultante

```
┌─────────────────────────┐
│ ⋮⋮          🔍  ✕       │  ← handle, "buscar similar", desafixar (todos hover)
│ ┌──┐                    │
│ │🎯│                    │
│ └──┘                    │
│ Nome do item            │
│ contexto…               │
└─────────────────────────┘
```

### Acessibilidade

- Botão "buscar similar" com `aria-label` descritivo incluindo o nome do item.
- Foco visível padrão (`focus-visible:ring-2`).
- Tab order: handle → buscar-similar → desafixar (esquerda → direita).
- Ao abrir Cmd+K com query, leitor de tela anuncia o dialog e o input já contém texto (cmdk lê resultados filtrados normalmente).

### Sincronização

- Sem mudança no contrato de `usePinnedSearches`. Limitação intra-aba conhecida persiste (fora de escopo).

### Fora de escopo

- Não fixar automaticamente o primeiro resultado (usuário ainda confirma com clique no pin do resultado).
- Não adicionar botão "Fixar este item" em cards de outras páginas (Feedback, Treinamentos, Metas) — pode ser próxima iteração reutilizando a mesma infra de evento.
- Não persistir histórico de "buscas similares".
- Sem mudança visual no botão `+ Fixar` do header.

