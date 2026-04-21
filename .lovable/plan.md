

## Ordenação no Rate Limit Hits

Adicionar controle de ordenação na tabela com 4 opções: **Mais recente / Mais antigo** (por `created_at`) e **Mais hits / Menos hits** (por `hit_count`). Padrão atual (`created_at desc`) preservado.

### Arquitetura

```text
RateLimitHitsTab
   ├─ NativeSelect novo: "Ordenar por…" (4 opções)
   └─ passa { sortBy, sortDir } para o hook

useRateLimitHits
   └─ envia _order_by e _order_dir para a RPC

RPC get_rate_limit_hits (migração)
   └─ aceita _order_by ('created_at'|'hit_count') e _order_dir ('asc'|'desc')
       valida com CASE; default = ('created_at','desc')
```

### Mudanças

**1. Migração SQL — `get_rate_limit_hits`**

Adicionar dois parâmetros opcionais ao final da assinatura (mantém compatibilidade):

- `_order_by text default 'created_at'` — aceita `'created_at'` ou `'hit_count'`; outro valor cai no default.
- `_order_dir text default 'desc'` — aceita `'asc'` ou `'desc'`; outro valor cai no default.

Implementar via `ORDER BY` com `CASE WHEN`:

```sql
ORDER BY
  CASE WHEN _order_by = 'hit_count' AND _order_dir = 'asc'  THEN nrlh.hit_count END ASC NULLS LAST,
  CASE WHEN _order_by = 'hit_count' AND _order_dir = 'desc' THEN nrlh.hit_count END DESC NULLS LAST,
  CASE WHEN _order_by = 'created_at' AND _order_dir = 'asc' THEN nrlh.created_at END ASC,
  CASE WHEN _order_by = 'created_at' AND _order_dir = 'desc' THEN nrlh.created_at END DESC,
  nrlh.created_at DESC  -- tiebreaker estável
```

Sem mudança no retorno nem em `total_count`. RLS/`SECURITY DEFINER` mantidos.

**2. Frontend — `src/hooks/useRateLimitHits.ts`**

- Novos tipos: `RateLimitHitsSortBy = 'created_at' | 'hit_count'`, `RateLimitHitsSortDir = 'asc' | 'desc'`.
- Adicionar `sortBy` e `sortDir` em `UseRateLimitHitsOptions` (defaults `'created_at'` / `'desc'`).
- Repassar como `_order_by`/`_order_dir` na RPC.
- Resetar para página 1 quando `sortBy`/`sortDir` mudam (mesmo padrão dos demais filtros).

**3. Frontend — `src/components/audit/RateLimitHitsTab.tsx`**

- Estado único `sort: 'recent' | 'oldest' | 'most_hits' | 'least_hits'` (default `'recent'`), mapeado para `{sortBy, sortDir}` via helper local.
- Adicionar `NativeSelect` na toolbar de filtros, à direita do filtro de tipo, com `aria-label="Ordenar por"`:
  - "Mais recentes" (created_at desc) — default
  - "Mais antigos" (created_at asc)
  - "Mais hits" (hit_count desc)
  - "Menos hits" (hit_count asc)
- Não considerar a ordenação na variável `hasFilters` (não é filtro; não conta para o badge "Limpar filtros" nem para o anúncio de "X resultados encontrados"). `clearFilters` **não** reseta a ordenação — preferência de visualização persiste.
- Largura `sm:w-44`, mantendo o padrão visual da toolbar.

### Critérios de sucesso

- Selecionar "Mais hits" reordena a tabela do maior para o menor `hit_count`; "Menos hits" inverte.
- "Mais antigos" mostra os registros mais antigos primeiro.
- Trocar de ordenação volta para a página 1; paginação continua refletindo `totalCount`.
- Filtros (busca, período, tipo, `since`) combinam com qualquer ordenação.
- "Limpar filtros" não muda a ordenação escolhida.
- Tiebreaker por `created_at desc` garante ordem estável quando há empates em `hit_count`.

### Detalhes técnicos

- Validação dos parâmetros é feita no `CASE WHEN` (valor inválido → cai no default), evitando SQL dinâmico/injection.
- Sem novos índices: o conjunto após filtros costuma ser pequeno (≤ últimos 30d, paginado em 25). Se virar gargalo, criar `idx_nrlh_hit_count_desc` numa iteração futura.
- Sem mudança de schema, sem nova RPC, sem dependências novas.

### Fora de escopo

- Ordenação clicando no cabeçalho da coluna (toggleable header) — pode vir depois; o select cobre os 4 casos com menos cliques.
- Ordenação por outros campos (ator, destinatário, tipo).
- Persistir a ordenação na URL ou em `localStorage`.
- Multi-coluna (ex.: `hit_count desc, created_at desc` como opção explícita).

