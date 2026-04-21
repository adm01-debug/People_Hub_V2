

## Paginação na aba Auditoria — já implementada

A paginação solicitada (25 por página, anterior/próximo) já está ativa na aba `/configuracoes` → Auditoria, implementada nas iterações anteriores deste plano.

### Estado atual

**RPC** `public.get_security_audit_log(_limit int DEFAULT 25, _offset int DEFAULT 0)` — confirmada em `<db-functions>`. Retorna `total_count` via `COUNT(*) OVER()`.

**Hook** `src/hooks/useSecurityAuditLog.ts` — expõe:
- `page`, `pageSize` (default 25), `totalCount`, `totalPages`
- `setPage(n)` com clamp 1..totalPages
- snap-back automático quando `targetPage > newTotalPages`

**Componente** `src/components/audit/AuditLogTab.tsx` — rodapé do `CardContent` renderiza:
- Texto "Mostrando X–Y de N"
- Componente `Pagination` (shadcn) com `PaginationPrevious`, números com ellipsis (±2 da página atual), `PaginationNext`
- Esconde quando `totalCount <= pageSize`

### Validação no preview

- Hoje há 4 registros no log → contador "1–4 de 4" aparece, controles de paginação ficam ocultos (esperado, < 25).
- Para ver os controles ativos, é preciso gerar 26+ eventos (ex.: conceder/revogar roles em loop).

### Conclusão

Nada a implementar — funcionalidade entregue. Se quiser ajustar o `pageSize` (ex.: 10 ou 50) ou tornar configurável pela UI, abra uma nova iteração explicitando o desejado.

