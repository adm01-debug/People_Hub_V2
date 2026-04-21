

## Filtros + paginação na aba Auditoria — já implementados

A aba `AuditLogTab` em `src/components/audit/AuditLogTab.tsx` já possui tudo o que você pediu, implementado em iterações anteriores deste plano:

### Filtros existentes (linhas 105-119, 158-217)

| Filtro | Controle | Comportamento |
|---|---|---|
| **Ação** | `NativeSelect` com 4 opções + "Todas" | Filtra por `e.action === actionFilter` |
| **Ator (email)** | `Input` com busca substring case-insensitive | `actor_email.includes(actorEmail)` |
| **De** | `DatePicker` | `created_at >= startOfDay(dateFrom)` |
| **Até** | `DatePicker` | `created_at <= endOfDay(dateTo)` |
| **Usuário-alvo (UUID parcial)** | `Input` mono | `target_user_id.includes(targetUserId)` |

Botão **Limpar filtros** + contador "X de Y registros nesta página" aparecem quando há filtro ativo.

### Paginação existente (linhas 271-323)

- Server-side via RPC `get_security_audit_log(_limit, _offset)` com `total_count` (window function).
- Hook `useSecurityAuditLog` expõe `page`, `pageSize=25`, `totalCount`, `totalPages`, `setPage`.
- Rodapé mostra `Mostrando X–Y de N` + componente `Pagination` (Previous, números com ellipsis ±2 da página atual, Next).
- Esconde paginação quando `totalCount <= pageSize`.
- Snap-back: se total cair abaixo da página atual, hook ajusta automaticamente.

### Limitação conhecida (escopo de melhoria futura, se desejar)

Os filtros operam **client-side sobre a página atual** (25 registros). Se você quiser que filtros busquem em **todo o histórico** (não só a página visível), seria necessário uma nova iteração movendo os filtros para parâmetros da RPC. Isso não estava no escopo das aprovações anteriores.

### Próxima ação sugerida

Se quiser **filtros server-side** (buscar em todo o log, não só na página atual), aprove uma nova iteração para estender a RPC `get_security_audit_log` com parâmetros `_action`, `_actor_email`, `_target_user_id`, `_date_from`, `_date_to`. Caso contrário, nada precisa ser feito — a funcionalidade já está disponível em `/configuracoes` → aba Auditoria.

