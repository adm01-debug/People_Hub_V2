

## Resolver nomes humanos no Audit Log

Hoje a tabela `security_audit_log` mostra apenas `actor_email` (denormalizado no momento do evento) e UUIDs truncados para `target_id`/`target_user_id`. Vou enriquecer via RPC `SECURITY DEFINER` com join em `profiles` (mesmo padrão já aplicado em `get_rate_limit_hits`).

### Migração SQL

Criar RPC `public.get_security_audit_log(_limit, _offset)` com paginação server-side (consistente com Rate Limit Hits):

```sql
CREATE OR REPLACE FUNCTION public.get_security_audit_log(
  _limit int DEFAULT 25,
  _offset int DEFAULT 0
)
RETURNS TABLE (
  id uuid,
  actor_id uuid,
  actor_email text,
  actor_name text,
  action text,
  target_table text,
  target_id uuid,
  target_user_id uuid,
  target_user_name text,
  target_user_email text,
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz,
  total_count bigint
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT
    l.id,
    l.actor_id,
    COALESCE(pa.email, l.actor_email) AS actor_email,
    pa.full_name AS actor_name,
    l.action,
    l.target_table,
    l.target_id,
    l.target_user_id,
    pt.full_name AS target_user_name,
    pt.email AS target_user_email,
    l.old_data,
    l.new_data,
    l.created_at,
    COUNT(*) OVER() AS total_count
  FROM public.security_audit_log l
  LEFT JOIN public.profiles pa ON pa.id = l.actor_id
  LEFT JOIN public.profiles pt ON pt.id = l.target_user_id
  WHERE public.has_role(auth.uid(), 'admin'::app_role)
  ORDER BY l.created_at DESC
  LIMIT GREATEST(_limit, 1)
  OFFSET GREATEST(_offset, 0);
$$;

REVOKE ALL ON FUNCTION public.get_security_audit_log(int, int) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_security_audit_log(int, int) TO authenticated;
```

`COALESCE(pa.email, l.actor_email)` mantém o email histórico se o profile foi deletado.

### Hook `src/hooks/useSecurityAuditLog.ts`

- Trocar `supabase.from("security_audit_log").select("*")` por `supabase.rpc("get_security_audit_log", { _limit, _offset })`.
- Estender `SecurityAuditEntry` com `actor_name: string | null`, `target_user_name: string | null`, `target_user_email: string | null`.
- Adicionar paginação (mesma forma do `useRateLimitHits`): estado `page`, `pageSize` (default 25), `totalCount`, `totalPages`, `setPage(n)`, snap-back se total cair.
- `reload()` preserva página atual.

### Componente `src/components/audit/AuditLogTab.tsx`

- Adicionar helper `PersonCell` (igual ao usado em `RateLimitHitsTab`): nome em destaque + email em `text-xs text-muted-foreground` abaixo. Tooltip no nome mostra UUID completo. Fallback: UUID truncado mono se ambos `null`; "—" se UUID null.
- **Coluna "Ator"**: substituir `{e.actor_email ?? "—"}` por `<PersonCell name={e.actor_name} email={e.actor_email} id={e.actor_id} />`. Largura mínima `min-w-[200px]`.
- **Adicionar coluna "Usuário-alvo"** entre "Ação" e "Alvo": `<PersonCell name={e.target_user_name} email={e.target_user_email} id={e.target_user_id} />`. Renderizar "—" quando `target_user_id` é null (ações sem alvo humano).
- **Coluna "Alvo"** (renomear para "Registro"): mantém `target_table · primeiros 8 chars do target_id` em mono (refere-se ao registro físico, não pessoa).
- **Modal de Detalhes**: no grid superior, trocar:
  - "Ator" → mostrar `actor_name` + `actor_email` empilhados; UUID em linha menor.
  - "Usuário-alvo" → mostrar `target_user_name` + `target_user_email`; UUID em linha menor.
- Adicionar paginação no rodapé do `CardContent` (mesmo padrão do RateLimitHitsTab): "Mostrando X–Y de N" + componente `Pagination`. Esconder quando `totalCount <= pageSize`.

### Comportamento

| Caso | Renderização |
|---|---|
| Ator com profile válido | "João Silva" + "joao@empresa.com" |
| Ator com profile deletado mas `actor_email` preservado | "—" + email histórico (denormalizado) |
| Ator NULL (sistema/cron) | Badge "—" |
| `target_user_id` NULL (ex: feedback_deleted sem destinatário rastreado) | "—" |
| Modal abre | Nome+email do ator e alvo no grid; UUIDs em linha auxiliar |

### Não escopo

- Sem mudar schema de `security_audit_log` ou triggers (`audit_user_roles`, `audit_feedback_delete`, `audit_profile_update_by_other`, `log_security_event`) — apenas leitura enriquecida.
- Sem alterar filtros existentes (ação/ator/data/target) — eles continuam operando sobre os campos já presentes (`actor_email`, `target_user_id`).
- Sem realtime (refresh manual basta).
- Sem testes automatizados.

