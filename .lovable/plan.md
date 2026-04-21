

## Notificação de prazo: lembrete 3 dias antes do `due_date` do treinamento

Criar uma rotina diária que dispara, para cada matrícula ativa, uma notificação ao aluno quando faltarem **exatamente 3 dias** para o `due_date` do treinamento.

### Componentes

1. **Edge Function** `notify-training-due-soon` (`supabase/functions/notify-training-due-soon/index.ts`)
   - Sem JWT do usuário; usa `SUPABASE_SERVICE_ROLE_KEY` para ler/notificar.
   - Protegida por header `x-cron-secret` (segredo `CRON_SECRET`) — rejeita chamadas externas.
   - Calcula janela: matrículas com `status IN ('not_started','in_progress')` cujo treinamento tem `due_date = current_date + 3` (comparação por **data local UTC do servidor**, alinhada à coluna `date` do Postgres — sem shift, pois `date` é puro).
   - Para cada match, chama `supabase.rpc('notify_user', { ... })` com:
     - `_type: 'training'`
     - `_title: "Seu treinamento vence em 3 dias"`
     - `_message: 'O curso "<title>" tem prazo em DD/MM/AAAA. Continue de onde parou.'`
     - `_link: '/treinamentos'`
   - Idempotência: o próprio `notify_user` já bloqueia duplicatas em janela de 60s e tem rate-limit por minuto. Para evitar reenvios entre execuções no mesmo dia, a função roda **uma vez por dia** (cron diário), e a checagem `due_date = today + 3` só é verdadeira em um único dia por matrícula.
   - Retorna JSON `{ processed, notified, skipped, errors }`.

2. **Ajuste no `notify_user` RPC** (migration)
   - O RPC atual exige `auth.uid()` e valida autorização (admin / manager / self). Como a edge function chamará via service role, `auth.uid()` é `NULL` e o RPC falha.
   - **Mudança mínima**: adicionar branch que permite quando o chamador é `service_role` (detectado via `current_setting('request.jwt.claim.role', true) = 'service_role'` ou `auth.role() = 'service_role'`). Comportamento existente para usuários autenticados é preservado 100%.

3. **Segredo `CRON_SECRET`**
   - Solicitado via `add_secret` antes de deploy. A função compara o header `x-cron-secret` com este valor.

4. **Cron job** (insert direto, **não** migration — contém URL/anon key)
   ```sql
   select cron.schedule(
     'notify-training-due-soon-daily',
     '0 12 * * *', -- 12:00 UTC = 09:00 BRT
     $$ select net.http_post(
       url := 'https://ylwiaaelvwkdaocpojke.supabase.co/functions/v1/notify-training-due-soon',
       headers := '{"Content-Type":"application/json","x-cron-secret":"<CRON_SECRET>"}'::jsonb,
       body := '{}'::jsonb
     ); $$
   );
   ```
   - Pré-requisito: `pg_cron` e `pg_net` (já em uso pelos outros jobs do projeto — confirmado pela presença de `get_cron_jobs_status`).

### Fluxo

```text
cron 09:00 BRT diário
   └─► POST /notify-training-due-soon (x-cron-secret)
         └─► SELECT enrollments + trainings WHERE due_date = today+3 AND status != completed
               └─► para cada → rpc notify_user(user_id, 'training', título, msg, /treinamentos)
                     └─► INSERT em notifications (com dedupe e rate-limit existentes)
                           └─► Realtime → useNotifications → toast/badge no app
```

### Critério de sucesso

- Curso com `due_date = today + 3` e matrícula `in_progress` gera **1** notificação por aluno.
- Curso com `due_date != today + 3` ou matrícula `completed` é ignorado.
- Chamada sem `x-cron-secret` válido retorna `401`.
- Reexecutar o endpoint manualmente no mesmo dia não cria duplicatas (proteção do `notify_user` por título+mensagem em 60s; entre dias diferentes a janela de match também muda).

### Detalhes técnicos

- **Arquivos novos**:
  - `supabase/functions/notify-training-due-soon/index.ts`
  - Migration: `ALTER FUNCTION public.notify_user` para aceitar service_role.
- **Sem mudança de schema** em `trainings`/`training_enrollments`/`notifications`.
- **Não** adicionar bloco em `supabase/config.toml` — default `verify_jwt = false` da plataforma já cobre.
- **QA pós-deploy** (em modo default, após aprovação):
  1. `add_secret` do `CRON_SECRET`.
  2. Deploy da função + migration do `notify_user`.
  3. `curl_edge_functions` com header de cron para validar 200 e payload.
  4. Inserir um treinamento de teste com `due_date = today+3` + matrícula, chamar a função, verificar via `read_query` em `notifications` que a linha foi criada, depois cleanup.
  5. Insert do cron job via tool de insert (não migration).

### Pontos de atenção

- **Fuso do cron**: `pg_cron` agenda em UTC. `0 12 * * *` = 09:00 BRT. Se o usuário preferir outro horário, ajustar antes do insert.
- **`notify_user` & service role**: se preferir não tocar no RPC, alternativa é fazer `INSERT` direto em `notifications` na edge (válido pois service role bypassa RLS) — mas isso viola a regra de memória "Notifications: always use createNotification/notify_user RPC, never INSERT directly". Por isso o plano escolhe estender o RPC para aceitar service_role, mantendo a regra intacta.
- **Idempotência entre dias**: garantida pela condição `due_date = today + 3` (única data por matrícula em todo o ciclo de vida do curso).

