
The user wants E2E validation of Notifications. This is testing — needs browser + DB + maybe SQL inserts via RPC. I'm in plan mode, must present plan.

# Plano — Etapa 11: validar Notificações E2E

## Escopo
1. Sino atualiza em tempo real ao chegar nova notificação.
2. Badge de não-lidas reflete contagem correta.
3. Click marca como lida (badge decrementa) e navega ao `link`.
4. "Marcar todas como lidas" funciona.
5. Página `/notificacoes` lista, filtra (categoria, busca, só não-lidas) corretamente.
6. RLS: usuário só vê suas próprias notificações.

## Pré-requisito
Login ativo no preview (já confirmado nas etapas anteriores).

## Passos

### Parte 1 — Baseline
1. `supabase--read_query`: pegar `auth.uid()` do usuário logado via inspeção da sessão no preview (ou via DB pegando o profile mais recente). Listar notificações atuais e contagem não-lidas.
2. `browser--navigate_to_sandbox` `/`. Screenshot do header com sino + badge.
3. `browser--extract` o número do badge.

### Parte 2 — Gerar eventos via UI (caminho real do app)
Dispara via fluxos reais para validar `createNotification` → `notify_user` RPC end-to-end:

- **Feedback**: navegar `/feedback`, abrir form, enviar para um colega demo (ana.demo ou carlos.demo). Confirmar toast de sucesso.
- **1:1 agendada**: navegar `/one-on-one`, abrir form, agendar com um liderado (se o user logado for manager) — caso não seja, pular este caso e registrar limitação.
- **Avaliação atribuída**: requer admin. Se o user for admin, criar evaluation via `/avaliacao`. Senão, pular e registrar.

Para cada evento gerado, anotar `to_id`/`evaluee_id`/`report_id` e o título esperado da notificação.

### Parte 3 — Validar realtime no sino
4. Como as notificações geradas vão para OUTROS usuários (destinatários), o user logado **não** verá no próprio sino. Para testar realtime no sino do user logado, preciso de uma notificação **direcionada a ele**.
   - **Solução**: criar uma notificação self via `supabase--read_query`? Não, é read-only. 
   - **Alternativa**: chamar `notify_user` RPC. Mas `read_query` só permite SELECT.
   - **Solução real**: usar a ação "auto-notificação": muitos fluxos do app já notificam o próprio ator (ex.: completar treinamento → notifica o user; KR atualizado → notifica o owner). Vou usar **completar uma ação de PDI** ou **atualizar progresso de KR** do próprio usuário, que dispara `notify_user` para o próprio user.
   - Verificar primeiro nos hooks (`usePDIMutations`, `useObjectiveMutations`) quais ações disparam notificação ao próprio ator. Se nenhuma, usar **enviar feedback para si mesmo** (se o form permitir) ou pedir ao usuário que faça login com um segundo perfil em outra aba.

5. Com Dashboard aberto numa aba, executar a ação geradora em outra aba (ou via UI no mesmo navegador navegando e voltando). Voltar ao Dashboard, observar o sino — badge deve incrementar **sem reload** (subscription `notif-rt-${user.id}`).
6. Screenshot do sino antes/depois.

### Parte 4 — Interações do sino
7. `act` clicar no sino → popover abre.
8. `extract` lista de notificações; verificar a nova no topo com bolinha de não-lida.
9. `act` clicar em uma notificação → deve navegar ao `link` e marcar como lida.
10. `get_url` confirmar destino correto (ex.: `/feedback`).
11. Voltar ao `/`, abrir sino, clicar "Marcar todas como lidas". Badge desaparece. Validar via `read_query` que `read=true` para todas do user.

### Parte 5 — Página `/notificacoes`
12. Navegar `/notificacoes`. Screenshot.
13. Testar busca: digitar trecho do título; lista filtra.
14. Testar tabs: clicar "Feedback", confirmar só feedbacks aparecem.
15. Testar switch "Apenas não lidas".
16. Click em notificação → navega ao link.

### Parte 6 — RLS / segurança
17. `supabase--read_query`:
    - `SELECT count(*) FROM notifications WHERE user_id != '<uid>';` — confirmar que retorna 0 sob a sessão (RLS bloqueia). Como `read_query` provavelmente roda como service_role, esse teste real só funciona via UI. Alternativa: validar no client que `useNotifications.load` filtra por `user_id`.

### Parte 7 — Console e rede
18. `browser--read_console_logs` filtrando `error` e `notif`.
19. `browser--list_network_requests` filtrando `notifications` e `notify_user` — confirmar 1 canal realtime, sem duplicatas.

## Entregável
Tabela:
- Cenário | Disparado? | Notificação criada? | Realtime atualizou sino? | Click navegou? | Marcou lida?
- Erros de console
- Bugs encontrados + propostas de fix

## Limitações conhecidas
- Cenários que exigem segundo usuário (ver notificação de feedback recebido em tempo real) precisam de duas sessões. Vou simular usando ações self-notify (treinamento concluído, KR atualizado) para validar o canal realtime.
- Cenário "evaluation atribuída" só rodará se o user logado for admin.

## Próximas etapas
- Etapa 10: smoke test E2E cross-módulo final.
