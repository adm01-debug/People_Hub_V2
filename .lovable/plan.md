

## Validar visualmente Audit Log (4 registros + modal de diff)

Smoke test manual no preview para confirmar que `AuditLogTab` renderiza corretamente os eventos seedados/recentes e que o modal de detalhes exibe `old_data`/`new_data` lado a lado.

### Passos

1. Logar como admin no preview (se ainda não estiver).
2. Navegar para `/configuracoes` → aba **Auditoria**.
3. No card **Auditoria de segurança** (primeiro card da aba), verificar a tabela.
4. Clicar no ícone de olho (👁) na coluna **Detalhes** de um registro com `old_data`/`new_data` populados (ex.: `profile_updated_by_other` ou `role_granted/revoked`).

### Critérios de PASS

| Item | Esperado |
|---|---|
| Quantidade de linhas | 4 registros visíveis na tabela |
| Coluna "Quando" | timestamps relativos em pt-BR (ex.: "há 2 horas") |
| Coluna "Ator" | email do ator ou "—" |
| Coluna "Ação" | Badge com cor correta:<br>• `role_granted` → **default** (azul/primary)<br>• `role_revoked` → **destructive** (vermelho)<br>• `feedback_deleted` → **destructive**<br>• `profile_updated_by_other` → **secondary** (cinza) |
| Coluna "Alvo" | `target_table · primeiros 8 chars do target_id` em mono |
| Modal aberto | Título "Detalhes do evento" + subtítulo `<label da ação> • <data local pt-BR>` |
| Grid superior do modal | Ator (email/UUID), Usuário-alvo (UUID), Tabela, ID do registro |
| Painel **Antes** | JSON formatado de `old_data` em `<pre>` com scroll, ou "—" se null |
| Painel **Depois** | JSON formatado de `new_data` em `<pre>` com scroll, ou "—" se null |

### FAIL → ações

- **0 registros**: confirmar que há eventos em `security_audit_log` (RPC `get_security_audit_log`) e que o admin tem `has_role(uid, 'admin')`.
- **Badges sem cor**: regredir mapping em `ACTION_META` no `AuditLogTab.tsx`.
- **Modal vazio**: verificar se `selected.old_data`/`new_data` chegam como objeto (não string) no payload da RPC.
- **Ator "—" em todos**: hook não está fazendo join com profiles; investigar `useSecurityAuditLog`.

### Não escopo

- Sem testar filtros (ação/ator/data/target). Apenas visualização base + modal.
- Sem testar o card RateLimitHits (já validado em iteração anterior).
- Sem alterar código — apenas validação visual via browser.

