

## Validar cooldown client-side de 5s em rajada de notificações

Verificação no preview, sem mudanças de código.

### Contexto

`useNotifications.createNotification` mantém um `Map` in-memory `recentCalls` com cooldown de **5s** por chave `userId|type|title|message`. Em rajada rápida (mesmo conteúdo), apenas a 1ª chamada deve disparar `supabase.rpc("notify_user", ...)`; as demais retornam cedo, sem hit de rede.

Como `createNotification` não está exposta na UI, o teste mais limpo é executá-la direto no console do preview (já tem `supabase` importado pelos hooks, mas a função em si não é global). Solução: usar o fluxo real de envio de feedback como gatilho — porém o `FeedbackForm` reseta após submit, exigindo re-preenchimento manual a cada envio. Para uma rajada genuína (≥3 envios em <5s) usaremos execução via console.

### Passos

1. `browser--navigate_to_sandbox` em `/feedback`. Confirmar sessão logada.
2. `browser--read_console_logs` (baseline) — limpar contexto.
3. Via `browser--act` em modo natural language no console DevTools **não é viável** (browser tool não acessa DevTools). Alternativa: injetar a chamada usando `browser--act` do tipo "evaluate" não existe. Então usaremos o caminho real:
   - Pegar `to_id` de um colega no select.
   - Submeter feedback idêntico (mesma mensagem) **3 vezes em sequência**, o mais rápido possível (re-preencher e clicar Enviar). O `react-hook-form` reseta após sucesso, mas re-preencher leva <2s; cabe na janela de 5s do cooldown se feito em ≤5s entre o 1º e o 3º submit.
4. `browser--list_network_requests` filtrando por `notify_user` (procurar em `resource_types=xhr,fetch`) — esperado:
   - **3 chamadas** a `POST .../rest/v1/feedbacks` (INSERT do feedback ocorre sempre).
   - **1 única chamada** a `POST .../rest/v1/rpc/notify_user` (cooldown bloqueia as outras 2 no cliente — não saem da rede).
5. `supabase--read_query`:
   ```sql
   select count(*) as feedbacks_count
   from public.feedbacks
   where from_id = auth.uid_substitute  -- usar id real do user logado
     and created_at > now() - interval '2 minutes';

   select count(*) as notif_count
   from public.notifications
   where created_at > now() - interval '2 minutes'
     and type = 'feedback'
     and title = 'Novo feedback recebido';
   ```
   Esperado: `feedbacks_count = 3`, `notif_count = 1`.
6. `browser--read_console_logs` — confirmar zero erros/warns relacionados a `createNotification` ou `notify_user`.

### Critérios de sucesso

- **1 única** request `POST /rpc/notify_user` na aba Network apesar de 3 submits.
- 3 INSERTs em `feedbacks` (envio do feedback nunca é bloqueado).
- 1 linha em `notifications` para o destinatário (cooldown client-side absorveu as outras antes mesmo de chegar no servidor).
- Sem erros no console.

### Plano B (se a rajada manual exceder 5s)

Se entre o 1º e o 3º submit passar mais de 5s, o cooldown expira e o teste fica inconclusivo. Nesse caso:
- Reduzir a 2 envios consecutivos.
- Ou registrar o resultado real (ex.: "2 RPCs em 6s — cooldown funcionou apenas para o 2º") e abrir plano para tornar a janela configurável.

### Pré-requisitos

- Sessão logada com pelo menos 1 colega cadastrado em `profiles`.
- Acesso `supabase--read_query` (já habilitado).

### Sem alterações de código

Apenas verificação. Se o teste mostrar **>1 RPC** dentro da janela de 5s, abro plano para investigar o `recentCalls` Map (possível remontagem do hook quebrando a referência in-memory).

