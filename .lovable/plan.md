

## Validar dedupe/cooldown de notificações ao enviar 2 feedbacks idênticos

Verificação no preview, sem mudanças de código.

### Contexto técnico

Existem **três camadas** de proteção contra duplicatas que vamos exercitar de uma vez:

1. **Cliente** — `useNotifications.createNotification` aplica cooldown in-memory de **5s** por chave `userId|type|title` (`recentCalls` Map).
2. **RPC `notify_user`** — rate limit por minuto (≤20/usuário) **e** dedupe de `(user_id, type, title)` em janela de **60s**.
3. **Origem** — `FeedbackForm` chama `sendFeedback` em `useFeedbacks`, que após o INSERT dispara `createNotification({ type: "feedback", title: "Novo feedback recebido" })` (mesmo `title` nas duas tentativas → cai no dedupe).

### Passos

1. `navigate_to_sandbox` em `/feedback`.
2. Abrir o card "Enviar Feedback":
   - **Para quem?**: selecionar o primeiro colega disponível (ex.: "Ana Silva (demo)").
   - **Tipo**: Elogio.
   - **Mensagem**: "Teste de dedupe de notificação — envio 1/2".
   - **Público**: ligado.
   - Submeter.
3. Sem recarregar, **imediatamente** preencher de novo:
   - Mesmo destinatário, mesmo tipo.
   - Mensagem: "Teste de dedupe de notificação — envio 2/2".
   - Submeter.
4. Trocar de usuário **não** é viável no preview, então a verificação será indireta:
   - **Network**: `browser--list_network_requests` filtrando por `notify_user` → deve haver **2 chamadas RPC** (uma pode ter sido bloqueada pelo cooldown client-side; aceitável **1 ou 2**). Olhar o response: o dedupe do servidor retorna `null` na 2ª.
   - **Banco**: consultar via `supabase--read_query`:
     ```sql
     select id, type, title, created_at
     from public.notifications
     where user_id = '<id-do-destinatario>'
       and type = 'feedback'
       and created_at > now() - interval '5 minutes'
     order by created_at desc;
     ```
     Esperado: **exatamente 1 linha** com `title = 'Novo feedback recebido'`, apesar dos 2 INSERTs em `feedbacks`.
5. Confirmar também que os **2 feedbacks** existem:
   ```sql
   select id, message, created_at
   from public.feedbacks
   where from_id = '<id-do-remetente>' and to_id = '<id-do-destinatario>'
   order by created_at desc limit 5;
   ```
   Esperado: 2 linhas recentes (a feature de dedupe é só de notificação, não de feedback).
6. Screenshot do feed de feedback após os envios.

### Critérios de sucesso

- 2 INSERTs em `public.feedbacks` (envio funciona normalmente nas duas tentativas).
- **1 única** notificação em `public.notifications` para o destinatário, comprovando que `notify_user` deduplicou ou que o cooldown client-side bloqueou a 2ª chamada.
- Sem erros vermelhos no console.

### Pré-requisitos

- Sessão logada no preview com pelo menos 1 colega cadastrado em `profiles` para selecionar como destinatário.
- Acesso de leitura ao banco via `supabase--read_query` (já habilitado).

### Sem alterações de código

Apenas verificação de comportamento. Se o teste mostrar **2 notificações** criadas (dedupe falhou), abro plano dedicado para investigar `notify_user` e o cooldown do cliente.

