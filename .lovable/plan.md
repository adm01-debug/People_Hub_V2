

## Coluna "Usuário-alvo" na tabela do Audit Log

A RPC `get_security_audit_log` já retorna `target_user_name` e `target_user_email` (vindos do `LEFT JOIN profiles pt ON pt.id = l.target_user_id`), e o modal de Detalhes já exibe esses valores. Falta apenas a coluna na **tabela** da aba Auditoria de Segurança — hoje o admin precisa abrir o modal de cada linha para ver quem foi afetado.

### Mudanças

**Único arquivo — `src/components/audit/AuditLogTab.tsx`**

Adicionar uma nova coluna **"Usuário-alvo"** entre as colunas existentes "Tabela" e "Alvo (ID)":

```text
Quando | Ação | Ator | Tabela | Usuário-alvo | Alvo (ID) | Resumo | Ações
                                ▲ nova
```

Conteúdo da célula:

- Quando há `target_user_name` ou `target_user_email`:
  - Linha 1: `target_user_name` em `font-medium` (ou e-mail se nome vazio).
  - Linha 2: `target_user_email` em `text-xs text-muted-foreground` (oculto se igual à linha 1).
- Quando ambos são `null`: `<span className="text-muted-foreground">—</span>`.
- Truncar nome em `max-w-[180px] truncate` para não estourar o layout; tooltip nativo via `title={...}` mostra valor completo no hover.

Atualizar o `<TableHeader>` correspondente e ajustar o `colSpan` do `<TableCell>` do estado vazio ("Nenhum evento de auditoria registrado") para refletir a nova contagem de colunas.

### Critérios de sucesso

- Eventos `role_granted` / `role_revoked` mostram nome + e-mail do usuário que recebeu/perdeu o papel direto na tabela.
- Eventos `profile_updated_by_other` mostram o dono do perfil editado.
- Eventos sem `target_user_id` (ex.: `feedback_deleted` num feedback público sem destinatário) mostram "—".
- Largura da coluna não quebra o layout em telas médias (truncamento + tooltip).
- Estado vazio continua centralizado com `colSpan` correto.
- Sem mudanças em RPC, hook, schema, migração ou testes — apenas renderização.

### Detalhes técnicos

- Os campos `target_user_name` e `target_user_email` já existem em `SecurityAuditEntry` e já vêm preenchidos pela RPC.
- Mudança puramente visual em um único componente, sem impacto em hooks, banco ou outras telas.

### Fora de escopo

- Avatar do usuário-alvo na célula.
- Link clicável levando ao perfil do usuário.
- Filtro por essa coluna (já existe o filtro "Usuário-alvo" acima da tabela).
- Ordenação clicando no cabeçalho.

