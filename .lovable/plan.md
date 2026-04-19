
Teste end-to-end de segurança em duas frentes: bloqueio de INSERT direto em `notifications` e fluxo legítimo via RPC `notify_user` ao enviar feedback.

## O que será testado

### 1. INSERT direto bloqueado (esperado: falha)
- Login no preview como colaborador.
- No console do browser, executar:
  ```js
  const { data, error } = await window.supabase
    .from('notifications')
    .insert({ user_id: '<próprio uid>', type: 'system', title: 'hack' });
  console.log({ data, error });
  ```
- **Esperado**: erro RLS ("new row violates row-level security policy") por causa da policy `No direct insert; use notify_user RPC` (`WITH CHECK false`).
- Se `window.supabase` não existir, importar via `await import('/src/integrations/supabase/client.ts')`.

### 2. Fluxo legítimo via RPC (esperado: sucesso)
- Como colaborador, abrir `/feedback`, enviar feedback público para outro usuário (ex.: Ana ou Carlos demo).
- O `useFeedbacks` chama `createNotification` → RPC `notify_user` (permitida via branch "Feedback author → recipient").
- Verificar Network: chamada `POST /rest/v1/rpc/notify_user` com 200/204.
- Como o destinatário é demo (sem sessão), validar via SQL direto que a notificação foi criada na tabela `notifications` para o `to_id`.

## Validações
- Console mostra erro RLS no INSERT direto, sem linha criada.
- RPC `notify_user` retorna sucesso após envio de feedback.
- Query `SELECT id, user_id, type, title, created_at FROM notifications ORDER BY created_at DESC LIMIT 5` mostra a nova notificação tipo `feedback`.
- Bell badge no header do remetente não muda (notificação é do destinatário); para validar UI de recebimento, repetir teste invertendo papéis (ou inspecionar via SQL).

## Ferramentas usadas
- `browser--navigate_to_sandbox`, `observe`, `act` (login + feedback + console).
- `browser--read_console_logs` para capturar o erro RLS.
- `browser--list_network_requests` + `get_network_request_details` para confirmar a chamada RPC.
- `supabase--read_query` para confirmar a notificação inserida.

## Observação
Se já estiver logado como admin, fazer logout primeiro. Se não houver usuário colaborador disponível, criar um pelo fluxo de signup do `/auth` antes do teste.
