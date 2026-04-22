

## Filtros server-side na Auditoria de Segurança

A aba **Configurações → Auditoria → Auditoria de Segurança** já tem 5 filtros UI (ação, ator-email, usuário-alvo, data de/até), mas eles operam **apenas sobre a página atual de 25 registros** — o que dá a falsa impressão de "vazio" quando o que você procura está em outra página. Falta também filtro por **tabela-alvo** (`target_table`) e **ID do registro** (`target_id`).

Esta iteração move todos os filtros para o servidor (RPC) e adiciona os dois que faltam.

### Como funciona

A RPC `get_security_audit_log` passa a aceitar 7 parâmetros opcionais. A UI envia os valores atuais a cada mudança (com debounce de 300ms para os inputs de texto), e o `total_count` retornado já reflete o conjunto filtrado — então a paginação fica coerente.

```text
UI filtros  →  useSecurityAuditLog (debounce + reset page=1)
              →  RPC get_security_audit_log(action, actor, target_table, target_id, target_user, date_from, date_to)
                  →  WHERE l.action = ... AND l.target_table ILIKE ... AND l.created_at BETWEEN ...
```

### Mudanças

**1. Migração SQL — `get_security_audit_log`**

Adicionar parâmetros opcionais (defaults `null`/vazio mantêm comportamento atual):

- `_action text default null` — match exato (ou `null` = todas).
- `_actor_search text default null` — `ILIKE '%term%'` em `pa.email` OR `pa.full_name` OR `l.actor_email`.
- `_target_table text default null` — match exato.
- `_target_id_search text default null` — `l.target_id::text ILIKE 'term%'` (UUID parcial).
- `_target_user_search text default null` — `ILIKE '%term%'` em `pt.email` OR `pt.full_name` OR `l.target_user_id::text`.
- `_date_from timestamptz default null` — `l.created_at >= _date_from`.
- `_date_to timestamptz default null` — `l.created_at <= _date_to`.

Filtros combinam com `AND`. `total_count` continua via `COUNT(*) OVER()` sobre o conjunto filtrado. Sem mudança de retorno, RLS ou `SECURITY DEFINER`.

**2. Hook — `src/hooks/useSecurityAuditLog.ts`**

- Nova interface `UseSecurityAuditLogOptions` com `pageSize`, `action`, `actorSearch`, `targetTable`, `targetIdSearch`, `targetUserSearch`, `dateFrom`, `dateTo` (ISO strings).
- Repassar todos como `_action`, `_actor_search`, etc. para a RPC.
- `useEffect` que reseta `page` para 1 quando qualquer filtro muda (mesmo padrão de `useRateLimitHits`).

**3. UI — `src/components/audit/AuditLogTab.tsx`**

- Remover `useMemo`/`filtered` (filtragem agora é server-side; usa `entries` direto).
- Adicionar estados novos: `targetTable` (NativeSelect) e `targetIdSearch` (Input).
- Adicionar debounce de 300ms para os 3 inputs de texto (ator, usuário-alvo, target-id) antes de mandar pro hook — evita uma RPC por tecla.
- Lista de tabelas no select é estática (whitelist das tabelas que aparecem em audit hoje):
  - Todas as tabelas
  - `user_roles` — Papéis
  - `feedbacks` — Feedbacks
  - `profiles` — Perfis
- Layout: ampliar o grid para acomodar o novo select (linha 1: Ação, Ator, Tabela-alvo, ID do registro; linha 2: Usuário-alvo, De, Até).
- Converter `dateFrom`/`dateTo` para ISO via `startOfDay`/`endOfDay` antes de enviar (mantém semântica atual).
- O contador hoje diz "X de Y nesta página" — substituir por "X resultados filtrados" usando `totalCount` direto, já que o filtro agora é global.

### Critérios de sucesso

- Filtrar por ação `feedback_deleted` mostra **todos** os feedbacks excluídos do banco, não só os que estavam na página atual.
- Filtrar por `target_table = user_roles` mostra apenas eventos de papel concedido/revogado.
- Colar UUID parcial (`a1b2c3d4`) em **ID do registro** filtra pelo `target_id` correspondente.
- Combinar "Ação = Papel concedido" + "De = ontem" funciona no servidor; paginação reflete o total filtrado.
- "Limpar filtros" volta tudo ao estado inicial e mostra o conjunto completo.
- Inputs de texto não disparam RPC a cada tecla (debounce 300ms).
- Valores ausentes/`null` mantêm comportamento atual (sem regressão).

### Detalhes técnicos

- Sem novos índices: `security_audit_log` é pequeno (eventos sensíveis raros) e `created_at DESC` já tem índice implícito por padrão. Se o volume crescer, adicionar `idx_sal_action`, `idx_sal_target_table` numa iteração futura.
- `target_id` filtra por prefixo (`ILIKE 'term%'`) em vez de match exato, para aceitar UUID parcial igual aos outros campos.
- Whitelist de tabelas é hard-coded na UI (3 tabelas conhecidas hoje). Se uma nova tabela passar a gerar audit, basta adicionar uma entrada — a RPC aceita qualquer string.

### Fora de escopo

- Persistir filtros na URL (próxima iteração, se útil para compartilhar links).
- Filtro multi-seleção de ações.
- Exportar CSV do conjunto filtrado.
- Mostrar contagem de eventos por tipo (ex.: "12 papéis concedidos no período").

