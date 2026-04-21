

## Paginação no Rate Limit Hits

Hoje o card carrega só os últimos 100 hits via `get_rate_limit_hits(_limit)`. Vou adicionar paginação server-side com `_limit` + `_offset` e contagem total, para navegar páginas de 25 entradas.

### Migração SQL

Estender a RPC `get_rate_limit_hits` aceitando `_offset` e devolvendo `total_count` via window function:

```sql
CREATE OR REPLACE FUNCTION public.get_rate_limit_hits(
  _limit int DEFAULT 25,
  _offset int DEFAULT 0
)
RETURNS TABLE (
  id uuid, user_id uuid, actor_id uuid,
  type text, title text, window_start timestamptz,
  hit_count int, created_at timestamptz,
  actor_email text, actor_name text,
  recipient_name text, recipient_email text,
  total_count bigint
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT
    h.id, h.user_id, h.actor_id, h.type, h.title,
    h.window_start, h.hit_count, h.created_at,
    pa.email, pa.full_name,
    pr.full_name, pr.email,
    COUNT(*) OVER() AS total_count
  FROM public.notification_rate_limit_hits h
  LEFT JOIN public.profiles pa ON pa.id = h.actor_id
  LEFT JOIN public.profiles pr ON pr.id = h.user_id
  WHERE public.has_role(auth.uid(), 'admin'::app_role)
  ORDER BY h.created_at DESC
  LIMIT GREATEST(_limit, 1)
  OFFSET GREATEST(_offset, 0);
$$;

REVOKE ALL ON FUNCTION public.get_rate_limit_hits(int, int) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_rate_limit_hits(int, int) TO authenticated;
-- assinatura antiga (apenas _limit) é substituída pela nova; default cobre chamadas legadas
DROP FUNCTION IF EXISTS public.get_rate_limit_hits(int);
```

`COUNT(*) OVER()` retorna o total da query (mesmo critério de admin) em cada linha — ignora `LIMIT/OFFSET`, então a UI sabe quantas páginas existem sem segunda chamada.

### Hook `src/hooks/useRateLimitHits.ts`

- Aceitar `pageSize` (default 25) e expor estado `page` (1-indexed), `totalCount`, `totalPages`, `setPage(n)`.
- Calcular `_offset = (page - 1) * pageSize` e passar ambos na RPC.
- Ler `total_count` da primeira linha (ou 0 se vazio); strip do campo antes de devolver `entries`.
- `reload()` mantém a página atual; mudar `pageSize` ou voltar para `page=1` em caso de página inválida (ex: total caiu).

### Componente `src/components/audit/RateLimitHitsTab.tsx`

- Consumir `page`, `totalCount`, `totalPages`, `setPage` do hook.
- Adicionar rodapé do `CardContent` com:
  - Texto: `Mostrando X–Y de N` (ex: "Mostrando 1–25 de 137").
  - Componente `Pagination` (já existe em `src/components/ui/pagination.tsx`) com Previous, números (current ± 2 + ellipsis quando >7 páginas), Next.
  - `disabled` no Previous quando `page === 1`, no Next quando `page === totalPages`.
- Esconder paginação quando `totalCount <= pageSize`.
- Botão **Atualizar** continua funcional e preserva a página atual.

### Comportamento

| Caso | Resultado |
|---|---|
| 0 hits | EmptyState (sem rodapé) |
| 1–25 hits | Tabela sem rodapé de paginação |
| 26+ hits | Rodapé com "X–Y de N" + controles |
| Admin clica Atualizar na página 3 | Recarrega página 3; se total caiu abaixo, hook ajusta para última página válida |

### Não escopo

- Sem filtros (por ator, tipo, intervalo). Paginação é só navegação cronológica.
- Sem mudar `pageSize` pela UI (fixo em 25; ajustável editando o hook).
- Sem cache de páginas anteriores — toda navegação refaz a RPC (ok, dataset pequeno).
- Sem realtime (cron-driven, refresh manual basta).

