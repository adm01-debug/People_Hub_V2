

## Alerta de burst de ações sensíveis (5+ em <10min pelo mesmo ator) + testes automatizados

### Diagnóstico

Não existe hoje nenhum alerta no sistema disparado por volume de ações sensíveis do mesmo ator. O `security_audit_log` já registra os eventos sensíveis (`role_granted`, `role_revoked`, `feedback_deleted`, `profile_updated_by_other`) via triggers `SECURITY DEFINER`, mas ninguém olha esse stream em tempo real.

Esta entrega adiciona o alerta E os testes que validam exatamente o gatilho "5+ ações sensíveis do mesmo ator em <10 minutos".

### Implementação em 3 camadas

#### 1. Migração SQL — função de detecção e disparo

**`get_recent_sensitive_action_bursts(_window_minutes int default 10, _threshold int default 5)`** — SECURITY DEFINER, admin-only. Retorna `actor_id, actor_email, actor_name, action_count, distinct_actions, first_at, last_at` para cada ator que tenha ≥ `_threshold` linhas em `security_audit_log` cuja `action IN ('role_granted','role_revoked','feedback_deleted','profile_updated_by_other')` nos últimos `_window_minutes`. Usado pela edge function E pelos testes.

**`SENSITIVE_ACTIONS` constante** — array fixo dentro da função, documentado em comentário; mudanças passam por migração.

**Índice composto `idx_sec_audit_actor_action_created` em `(actor_id, action, created_at DESC)`** — torna o GROUP BY por ator dentro da janela barato em volumes grandes.

**`notify_sensitive_action_burst(_actor_id uuid, _count int, _window_minutes int)`** — SECURITY DEFINER. Notifica todos os admins via `notify_user(... type='system', title='⚠ Atividade sensível anômala detectada', message=...)`. Dedupe natural pelos 60s da própria `notify_user`.

#### 2. Edge function `notify-sensitive-action-bursts`

Cron-protegida (`x-cron-secret` ou Bearer SERVICE_ROLE_KEY). Roda a cada 5 minutos:
1. Chama `get_recent_sensitive_action_bursts(10, 5)`.
2. Para cada ator retornado, chama `notify_sensitive_action_burst(actor_id, count, 10)`.
3. Retorna `{ bursts_detected, admins_notified, errors }`.

Cron schedule via migração: `*/5 * * * *`.

#### 3. Testes automatizados (a entrega central do pedido)

**`supabase/functions/notify-sensitive-action-bursts/index.test.ts`** (Deno, com `dotenv/load.ts`):

Cada teste cria seu próprio ator-fixture (UUID gerado), insere linhas direto em `security_audit_log` via service role com `created_at` controlado, executa a edge function, e verifica notificações criadas. Cleanup ao final por `actor_id`.

Casos cobertos (cobertura 100% do critério):

| # | Cenário | Setup | Esperado |
|---|---|---|---|
| T1 | Boundary inferior — 4 ações em 5 min | 4 inserts `role_granted` em `now()-5min..now()` | **Não dispara** (count < 5) |
| T2 | Limite exato — 5 ações em 5 min | 5 inserts variados em janela de 5 min | **Dispara** uma notificação por admin |
| T3 | Acima do limite — 7 ações em 8 min | 7 inserts em 8 min | **Dispara** com `count=7` na mensagem |
| T4 | Fora da janela — 5 ações em 15 min | 3 em `now()-12min` + 2 em `now()-2min` | **Não dispara** (só 2 dentro de 10min) |
| T5 | Atores diferentes — 3+3 em 5 min | 3 do ator A + 3 do ator B | **Não dispara** (nenhum atinge 5 isoladamente) |
| T6 | Ações não-sensíveis ignoradas | 5 linhas com `action='something_else'` | **Não dispara** (filtro por whitelist) |
| T7 | Boundary superior da janela — 5 ações em exatamente 10min | 5 em `now()-9min59s..now()` | **Dispara** (inclusivo) |
| T8 | Borda da janela exclui — 5 ações entre `now()-11min..now()-10min1s` | tudo fora | **Não dispara** |
| T9 | Auth — chamada sem secret | sem header | **401** |
| T10 | Idempotência — 2 execuções consecutivas com mesmo burst | rodar 2x em <60s | Apenas 1 notificação criada (dedupe da `notify_user`) |

Cada teste usa `assertEquals` + `assertExists`, consome o body com `await response.text()` (regra Deno), e roda em paralelo seguro porque cada um tem `actor_id` único.

**Helper `seedAuditEvents(actorId, events: Array<{action, minutesAgo}>)`** — função utilitária no topo do test file que insere via PostgREST com `service_role` setando `created_at` explicitamente (a tabela permite porque o INSERT vem do service role, contornando RLS).

### Mudanças de arquivos

**Novos:**
- `supabase/functions/notify-sensitive-action-bursts/index.ts`
- `supabase/functions/notify-sensitive-action-bursts/index.test.ts`

**Migração SQL única:**
- Cria `get_recent_sensitive_action_bursts(int, int)` e `notify_sensitive_action_burst(uuid, int, int)`.
- Cria índice `idx_sec_audit_actor_action_created`.
- Agenda cron `notify-sensitive-action-bursts-5min` (`*/5 * * * *`).
- Permite INSERT em `security_audit_log` com `created_at` explícito por service_role (já permitido — RLS só bloqueia authenticated).

**Sem mudanças em:** front-end, hooks existentes, types gerados (RPCs novas aparecerão automaticamente).

### Critérios de sucesso

- Os 10 testes Deno passam ao rodar `supabase--test_edge_functions` na função `notify-sensitive-action-bursts`.
- T1, T4, T5, T6, T8 confirmam que **não há falso-positivo**: sem 5+ ações sensíveis do mesmo ator em <10min → zero notificações.
- T2, T3, T7 confirmam que **o gatilho dispara** exatamente nas condições corretas (count e janela).
- T10 confirma que duas execuções consecutivas não criam notificação duplicada (dedupe).
- Cleanup em `afterAll` remove todos os `security_audit_log` e `notifications` criados pelos fixtures (filtro por `actor_id IN (...)` dos UUIDs gerados).
- Edge function logs (`supabase--edge_function_logs`) mostram execução limpa sem erros.

### Detalhes técnicos

- Janela é **inclusiva nos dois lados** (`created_at >= now() - interval '10 minutes' AND created_at <= now()`) — coerente com T7/T8.
- `SENSITIVE_ACTIONS` whitelist hardcoded na função SQL: `('role_granted','role_revoked','feedback_deleted','profile_updated_by_other')`. Adicionar nova ação sensível = nova migração.
- Mensagem da notificação: `"O usuário {actor_name} executou {count} ações sensíveis nos últimos {window} minutos. Revise a Auditoria."` com `link='/configuracoes?tab=audit'`.
- Testes usam `crypto.randomUUID()` para `actor_id` fictício — não precisa existir em `auth.users` porque o INSERT em `security_audit_log` é feito por service role e a coluna `actor_id` não tem FK forte (verificar — se tiver, seedar profile mínimo no setup).
- Tempo de execução estimado dos 10 testes: < 8s (cada teste = 1 INSERT batch + 1 fetch HTTP + 1 SELECT em `notifications`).

### Fora de escopo

- UI dedicada para visualizar bursts (a info já fica visível via Auditoria + notificações dos admins).
- Configuração por admin do threshold (5) ou janela (10min) — fica hardcoded nesta iteração.
- Email/SMS além do in-app — só `notify_user`.
- Backfill histórico — alerta só vale daqui pra frente.
- Whitelist de IPs/atores confiáveis (ex.: jobs automáticos) — todos os atores são tratados igual.
- Severidade variável por tipo de ação (ex.: `role_granted` peso 2x).

