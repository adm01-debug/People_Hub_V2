

## Resolver ator humano no card de Rate Limit Hits

Hoje a tabela mostra apenas UUIDs truncados de `actor_id` e `user_id`. Vou enriquecer com email do ator e nome do destinatário via RPC `SECURITY DEFINER` (necessária porque admin pode não ter visibilidade RLS de todos os profiles relacionados aos hits).

### Migração SQL

Criar RPC `public.get_rate_limit_hits(_limit int)`:

```sql
CREATE OR REPLACE FUNCTION public.get_rate_limit_hits(_limit int DEFAULT 100)
RETURNS TABLE (
  id uuid,
  user_id uuid,
  actor_id uuid,
  type text,
  title text,
  window_start timestamptz,
  hit_count int,
  created_at timestamptz,
  actor_email text,
  actor_name text,
  recipient_name text,
  recipient_email text
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT
    h.id, h.user_id, h.actor_id, h.type, h.title,
    h.window_start, h.hit_count, h.created_at,
    pa.email AS actor_email,
    pa.full_name AS actor_name,
    pr.full_name AS recipient_name,
    pr.email AS recipient_email
  FROM public.notification_rate_limit_hits h
  LEFT JOIN public.profiles pa ON pa.id = h.actor_id
  LEFT JOIN public.profiles pr ON pr.id = h.user_id
  WHERE public.has_role(auth.uid(), 'admin'::app_role)
  ORDER BY h.created_at DESC
  LIMIT GREATEST(_limit, 1);
$$;

REVOKE ALL ON FUNCTION public.get_rate_limit_hits(int) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_rate_limit_hits(int) TO authenticated;
```

### Hook `src/hooks/useRateLimitHits.ts`

Trocar `supabase.from("notification_rate_limit_hits").select("*")` por `supabase.rpc("get_rate_limit_hits", { _limit: limit })`. Estender `RateLimitHitEntry` com `actor_email`, `actor_name`, `recipient_name`, `recipient_email` (todos `string | null`).

### Componente `src/components/audit/RateLimitHitsTab.tsx`

Substituir as células mono de UUID por:

- **Ator**: `actor_name` em uma linha + `actor_email` em `text-xs text-muted-foreground` abaixo. Fallback: UUID truncado em mono se ambos `null` (ator deletado/sistema). Badge "—" se `actor_id` null.
- **Destinatário**: `recipient_name` + `recipient_email` no mesmo padrão. Fallback: UUID truncado.

Tooltip no nome mostra o UUID completo (útil para debug). Layout: aumentar largura mínima dessas colunas (`min-w-[180px]`) para acomodar nome+email empilhados.

### Não escopo

- Sem mudança no schema de `notification_rate_limit_hits` (apenas leitura enriquecida).
- Sem mudança em RLS — admin já tem `SELECT *` em profiles via policy "Admins can view all profiles".
- Sem alteração no card de Cron Jobs/Runs.
- Sem testes automatizados (depende de seed de profiles).

