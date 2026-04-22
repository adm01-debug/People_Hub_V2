

## Configuração do alerta burst (limiar, janela, cooldown) via painel admin

### Visão geral

Hoje os parâmetros do alerta de burst (`threshold=5`, `window_minutes=10`, dedupe interno de 60s na `notify_user`) estão hardcoded em 3 lugares: edge function `notify-sensitive-action-bursts`, RPC `get_recent_sensitive_action_bursts`, e RPC `notify_sensitive_action_burst`. Esta entrega substitui os valores fixos por uma configuração persistida e editável por admin, incluindo um **cooldown explícito** (intervalo mínimo entre dois alertas para o mesmo ator).

### Arquitetura

1. **Tabela `security_alert_settings`** (singleton: 1 linha por `alert_type`) com `threshold`, `window_minutes`, `cooldown_minutes`.
2. **RPCs leem da tabela** se parâmetros não forem passados (mantém compat com testes que passam valores explícitos).
3. **Edge function lê os settings** antes de chamar a detecção, em vez de constantes hardcoded.
4. **UI nova** em `/configuracoes?tab=audit` permite admin editar os 3 valores.

### 1. Migração SQL

**Tabela `public.security_alert_settings`**:
- `alert_type text primary key` (default `'sensitive_action_burst'`)
- `threshold int not null check (threshold >= 2 and threshold <= 100)`
- `window_minutes int not null check (window_minutes >= 1 and window_minutes <= 1440)`
- `cooldown_minutes int not null default 30 check (cooldown_minutes >= 0 and cooldown_minutes <= 1440)`
- `updated_at timestamptz not null default now()`
- `updated_by uuid` (snapshot do admin que mudou)
- Trigger `set_updated_at` para refrescar `updated_at`.
- Seed: `INSERT (alert_type, threshold, window_minutes, cooldown_minutes) VALUES ('sensitive_action_burst', 5, 10, 30)`.

**RLS**:
- SELECT: `has_role(auth.uid(), 'admin')`.
- UPDATE: `has_role(auth.uid(), 'admin')` com `with check` igual.
- Sem INSERT/DELETE direto (linha vem do seed; novos tipos via migração).

**Atualiza RPCs existentes**:

- `get_recent_sensitive_action_bursts(_window_minutes int default null, _threshold int default null)`:
  - Se `_window_minutes IS NULL` → lê de `security_alert_settings WHERE alert_type='sensitive_action_burst'`.
  - Mesmo para `_threshold`.
  - Mantém assinatura compatível com testes Deno (que passam 10/5 explícitos).

- `notify_sensitive_action_burst(_actor_id uuid, _count int, _window_minutes int)`:
  - Lê `cooldown_minutes` da tabela.
  - **Antes** de inserir em `security_alerts` e notificar admins, verifica: existe `security_alerts` para `(actor_id=_actor_id, alert_type='sensitive_action_burst')` com `created_at >= now() - interval '<cooldown> minutes'`?
  - Se sim → retorna `0` (sem inserir, sem notificar). Se não → procede normalmente.
  - Substitui o dedupe implícito de 60s da `notify_user` por um cooldown explícito e configurável.

**RPC nova `update_security_alert_settings(_alert_type, _threshold, _window_minutes, _cooldown_minutes)`** SECURITY DEFINER admin-only:
- Validações redundantes às `CHECK` constraints (mensagens amigáveis em PT-BR).
- `UPDATE … SET updated_by = auth.uid(), updated_at = now() …`.
- Registra em `security_audit_log` (`action='alert_settings_updated'`, `old_data`, `new_data`) — útil para a aba Auditoria.
- Retorna a linha atualizada.

### 2. Edge function `notify-sensitive-action-bursts`

Mudança mínima: chama `get_recent_sensitive_action_bursts()` **sem argumentos** para usar os settings. Para o `_window_minutes` passado a `notify_sensitive_action_burst`, lê a tabela uma vez no início da execução e propaga o valor (consistente para todos os atores no mesmo run).

Logs incluem `{ threshold, window_minutes, cooldown_minutes }` para diagnóstico.

Os 10 testes Deno continuam passando porque ainda passam `_window_minutes`/`_threshold` explícitos via `seedAuditEvents`. Adicionamos T11 verificando: alterar settings para `threshold=3` faz a função disparar com 3 ações; T12 verifica que cooldown=30min bloqueia segunda execução em <30min.

### 3. Front-end

**Hook novo `src/hooks/useSecurityAlertSettings.ts`**:
- `settings`, `loading`, `error`, `save({threshold, windowMinutes, cooldownMinutes})`, `reload`.
- `save` chama `update_security_alert_settings` RPC + announce de sucesso/erro via `useAnnounce`.

**Componente novo `src/components/audit/SecurityAlertSettingsCard.tsx`**:
- Card `shadow-card` com título "Configuração do alerta de burst" e descrição curta explicando o que cada parâmetro faz.
- 3 inputs numéricos (`<Input type="number">` com `min`/`max`):
  - **Limiar de ações** (2–100, default 5): "Número mínimo de ações sensíveis para disparar o alerta."
  - **Janela de tempo (minutos)** (1–1440, default 10): "Período em que as ações são contadas."
  - **Cooldown entre alertas (minutos)** (0–1440, default 30): "Tempo mínimo antes de disparar um novo alerta para o mesmo ator."
- Footer com `updated_at` formatado (`dd/MM/yyyy HH:mm`) + email do admin (`updated_by` resolvido via `profiles`).
- Botões "Salvar" (disabled se inválido ou sem mudanças) + "Restaurar padrões" (preenche 5/10/30 sem salvar).
- Validação client-side mostra mensagem inline se valor fora de range.
- `loading` skeleton enquanto carrega; `error` em `<Alert variant="destructive">`.

**Integração em `src/pages/Configuracoes.tsx`**:
- Renderiza `<SecurityAlertSettingsCard />` na aba `audit`, **acima** de `<AuditLogTab />` e da futura `<SecurityAlertsTab />` (mas independente — esta entrega não depende daquela).

### Mudanças de arquivos

**Novos:**
- `src/hooks/useSecurityAlertSettings.ts`
- `src/components/audit/SecurityAlertSettingsCard.tsx`

**Modificados:**
- `src/pages/Configuracoes.tsx` — render do novo card no bloco `audit`.
- `supabase/functions/notify-sensitive-action-bursts/index.ts` — lê settings antes de chamar RPCs.
- `supabase/functions/notify-sensitive-action-bursts/index.test.ts` — adiciona T11 (threshold custom) e T12 (cooldown).

**Migração SQL única:**
- Cria tabela `security_alert_settings` + RLS + seed.
- `CREATE OR REPLACE` em `get_recent_sensitive_action_bursts` (parâmetros nullable + fallback).
- `CREATE OR REPLACE` em `notify_sensitive_action_burst` (cooldown check).
- Cria `update_security_alert_settings` RPC.

### Critérios de sucesso

- Admin acessa `/configuracoes?tab=audit` e vê o card "Configuração do alerta de burst" com valores 5/10/30.
- Editar para `threshold=3` + Salvar → dispara o alerta com 3 ações (validado por curl na edge function).
- Editar `cooldown_minutes=30` → segunda execução em <30min com mesmo ator não cria nova linha em `security_alerts` nem notificação.
- Valores fora de range são rejeitados client-side e server-side (CHECK + RPC valida).
- Mudança aparece em `security_audit_log` como `action='alert_settings_updated'`.
- Testes Deno passam (10 antigos + 2 novos = 12 totais).
- Não-admins não veem o card (ou veem 403 se forçarem a request).
- Sem regressão na detecção de bursts com valores default.

### Detalhes técnicos

- **Por que cooldown explícito em vez do dedupe de 60s?** O dedupe da `notify_user` é de 60s e dependente do título exato. Cooldown explícito é por `(actor_id, alert_type)`, configurável, sobrevive a re-execuções da edge function a cada 5min, e se torna a fonte única de verdade.
- **Por que tabela em vez de `app_settings` genérica?** Deixa pronto para múltiplos `alert_type` futuros (login_burst, failed_auth, etc.) com schemas próprios; tabela genérica `key/value` perderia tipagem/validação.
- **Compat de testes**: a assinatura das RPCs com defaults `null` mantém testes existentes que passam valores explícitos. T11/T12 cobrem o novo caminho.
- **Auditoria**: a mudança de settings é uma ação sensível em si — registrada em `security_audit_log`, mas **não** está na whitelist de ações que disparam o alerta de burst (evita loop).
- **Snapshot de `updated_by`**: não é FK porque admin pode ser deletado; UI faz join client-side em `profiles` para mostrar email.

### Fora de escopo

- Configuração por tipo de ação sensível (ex.: `role_granted` peso 2x) — todos contam igual.
- Whitelist de atores confiáveis (jobs automáticos) — fica para outra iteração.
- Histórico versionado de mudanças de settings (audit log já cobre o essencial).
- Escalation tiers (ex.: 5 ações → in-app, 10 ações → email) — só in-app e um único nível.
- Email/SMS além de notificações in-app.
- Configuração de quais ações entram na whitelist via UI — continua em migração.

