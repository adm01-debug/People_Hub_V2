

## Validar trilha de auditoria de segurança em 4 cenários

Verificação no preview, sem mudanças de código. Exercita os 4 triggers de auditoria já existentes (`audit_user_roles` INSERT/DELETE, `audit_feedback_delete`, `audit_profile_update_by_other`) e confirma que auto-edição não gera ruído.

### Pré-requisitos

- Logado como **admin** no preview.
- Existir pelo menos **1 outro usuário** em `profiles` (alvo das ações). Se não houver, criar via signup em aba anônima antes do teste.
- Existir pelo menos **1 feedback** que o admin possa excluir (qualquer feedback serve — RLS de DELETE permite admin).

### Baseline

`supabase--read_query`:
```sql
SELECT count(*) AS total FROM public.security_audit_log;
SELECT id, full_name, email FROM public.profiles WHERE id <> auth.uid() LIMIT 5;
SELECT id, from_id, to_id, type, message FROM public.feedbacks ORDER BY created_at DESC LIMIT 5;
```

(Como `supabase--read_query` não roda no contexto do admin logado, `auth.uid()` retorna NULL — então o segundo SELECT lista qualquer perfil. Eu identifico o user-alvo manualmente pelo nome.)

### Cenários

#### 1. Conceder papel `gestor` a outro usuário → ação `role_granted`

Em **Configurações → Auditoria** (ou onde `user_roles` é gerenciado pelo admin — confirmar caminho na UI; se não houver UI dedicada, executar via console do preview):

```js
// Console DevTools, logado como admin:
const TARGET_USER_ID = "<uuid-do-colaborador>";
const { data, error } = await supabase
  .from("user_roles")
  .insert({ user_id: TARGET_USER_ID, role: "gestor" });
console.log({ data, error });
```

Esperado: 1 nova linha em `security_audit_log` com `action='role_granted'`, `target_user_id=<TARGET>`, `new_data={"role":"gestor"}`, `old_data=NULL`.

#### 2. Revogar o mesmo papel → ação `role_revoked`

```js
await supabase
  .from("user_roles")
  .delete()
  .eq("user_id", TARGET_USER_ID)
  .eq("role", "gestor");
```

Esperado: linha com `action='role_revoked'`, `old_data={"role":"gestor"}`, `new_data=NULL`.

#### 3. Excluir um feedback alheio → ação `feedback_deleted`

```js
const FEEDBACK_ID = "<uuid-do-feedback>";
await supabase.from("feedbacks").delete().eq("id", FEEDBACK_ID);
```

Esperado: linha com `action='feedback_deleted'`, `old_data` contendo o feedback completo (from_id, to_id, type, message, etc.), `new_data=NULL`.

#### 4. Editar perfil de outro usuário → ação `profile_updated_by_other`

```js
await supabase
  .from("profiles")
  .update({ job_title: "Auditoria QA — " + Date.now() })
  .eq("id", TARGET_USER_ID);
```

Esperado: linha com `action='profile_updated_by_other'`, `old_data={"job_title":"<antigo>"}`, `new_data={"job_title":"Auditoria QA — ..."}` (apenas o diff, graças ao loop `_old_diff`/`_new_diff` no trigger).

#### 5. Controle negativo — auto-edição **não** registra

```js
const { data: { user } } = await supabase.auth.getUser();
await supabase
  .from("profiles")
  .update({ job_title: "Self-edit " + Date.now() })
  .eq("id", user.id);
```

Esperado: **nenhuma nova linha** em `security_audit_log` (early-return `IF _actor IS NULL OR _actor = OLD.id` em `audit_profile_update_by_other`).

### Verificação final

`supabase--read_query`:
```sql
SELECT created_at, action, target_table, target_user_id, old_data, new_data
FROM public.security_audit_log
ORDER BY created_at DESC
LIMIT 10;
```

E confirmar visualmente em **Configurações → Auditoria** (admin only) que as 4 entradas aparecem com badges corretos:
- "Papel concedido" (azul/default)
- "Papel revogado" (vermelho)
- "Feedback excluído" (vermelho)
- "Perfil editado por outro" (cinza/secondary)

E que clicando em "Detalhes" (ícone olho) o diff `Antes`/`Depois` mostra exatamente os campos alterados.

### Critérios de sucesso

- 4 novas linhas em `security_audit_log` (uma por cenário 1–4).
- Cenário 5 não gera linha → diff `total_after - total_before = 4`.
- UI da aba Auditoria reflete tudo após clicar **Atualizar**.
- Em "Perfil editado por outro", o JSON `new_data` contém **apenas** `job_title` (não o perfil inteiro).

### Sem alterações de código

Apenas verificação. Se algum cenário falhar, abro plano dedicado:
- Falha 1/2 → revisar trigger `audit_user_roles` e RLS de `user_roles`.
- Falha 3 → revisar `audit_feedback_delete` e RLS de `feedbacks`.
- Falha 4 → revisar `audit_profile_update_by_other` (loop de diff).
- Falha 5 (gerou linha indevida) → bug crítico no early-return do trigger.

