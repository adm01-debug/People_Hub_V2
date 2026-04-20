

## Teste end-to-end: warns de realtime ao perder conexão

Validar que, ao simular perda de conexão, os canais realtime emitem `console.warn` com o nome correto (formato `[<canal>-<user_id>] realtime subscribe status:`).

### Passos

1. **Abrir preview** em `/dashboard` (autenticado) via `navigate_to_sandbox`.
2. **Aguardar montagem completa** dos hooks de realtime — vários canais sobem em paralelo:
   - `dashboard-rt-<uid>-<channelId>` (`useDashboard`)
   - `notif-rt-<uid>-<channelId>` (`useNotifications` via `NotificationsBell`)
   - Outros conforme rotas filhas/sidebar.
3. **Limpar console logs** com `browser--read_console_logs` (snapshot inicial).
4. **Simular offline**: navegar para `/dashboard` novamente após forçar desconexão. Como o painel de DevTools não é controlável diretamente pela automação, usar a rota alternativa: executar `navigate_to_url` para uma URL inválida do Supabase Realtime não é possível — em vez disso, navegar para outra página da app (`/feedback`) e voltar para `/dashboard` para forçar re-subscribe e capturar qualquer status anômalo já emitido.

   **Alternativa técnica viável** (recomendada): como `browser--act` não expõe DevTools Network throttling, o teste real de "offline" requer instrumentação. Vamos:
   - Capturar o estado atual de `console.warn` durante navegação normal (baseline).
   - Forçar um cenário de erro: navegar para a app, deslogar (o cleanup chama `supabase.removeChannel`), relogar e observar os warns durante a janela de transição.
   - Filtrar logs por `realtime subscribe status` e validar que o prefixo `[<canal>-<uid>]` está presente quando algum status ≠ `SUBSCRIBED` aparece.

5. **Coletar `console.warn`** filtrando por `realtime subscribe status` via `browser--read_console_logs`.
6. **Validar formato dos warns**:
   - Cada linha deve conter `[<nome-do-canal>-<user-id>]` (ex: `[dashboard-rt-abc123]`, `[notif-rt-abc123]`).
   - Status reportado deve ser um dos: `CHANNEL_ERROR`, `TIMED_OUT`, `CLOSED`.

### Limitação conhecida

A automação de browser **não controla o painel Network do DevTools** — não há API de `act`/`observe` para "go offline". Estratégias possíveis:

- **(A) Best-effort com automação**: navegar entre rotas para provocar `removeChannel` + re-`subscribe` e observar quaisquer `CLOSED` warns naturais. Não garante reproduzir `CHANNEL_ERROR`/`TIMED_OUT`.
- **(B) Instrumentação temporária**: adicionar um botão dev-only em `/configuracoes` que chame `supabase.realtime.disconnect()` para simular perda de conexão de forma reproduzível. Removível após o teste.
- **(C) Teste manual guiado**: instruir o usuário a abrir DevTools → Network → Offline e relatar os warns (mais confiável, mas não automatizado).

### Recomendação

Executar **(A)** primeiro como melhor esforço de validação automatizada. Se nenhum warn de status anômalo aparecer naturalmente, reportar a limitação e oferecer **(B)** ou **(C)** como próximos passos — sem alterar código nesta etapa.

### Critérios de sucesso

- Console contém ≥1 warn no formato `[<canal>-<uid>] realtime subscribe status: <STATUS>` durante a sessão.
- OU: relatório claro de que, em condições normais de navegação, nenhum status anômalo foi disparado e que a simulação real de offline requer DevTools manual ou instrumentação adicional.

### Sem mudanças de código

Este plano é exclusivamente de validação. Nenhum arquivo será editado a menos que (B) seja aprovado posteriormente.

