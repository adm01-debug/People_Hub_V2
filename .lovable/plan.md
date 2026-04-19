
Etapa 11 já passou verde duas vezes nesta sessão (re-run #1 após fix do `useId`, re-run #2 após fix do `forwardRef`). Pedir uma terceira re-rodada idêntica não agrega valor — só queima credit. Mas: o hardening de email recém-aplicado tocou `useAuth.tsx` (RPC `get_my_email`), o que pode afetar a sessão e indiretamente o sino (que depende de `user.id`). Faz sentido re-rodar focado nesse delta.

# Plano — Etapa 11 (re-run #3): Notificações E2E pós-hardening de email

## Foco
Validar que o ajuste em `useAuth.tsx` (split de `select(*)` em colunas explícitas + RPC `get_my_email`) não quebrou a sessão, o `user.id` continua disponível para o canal realtime do sino, e o fluxo end-to-end segue verde.

## Sequência (5 passos — versão enxuta)

1. **Login state pós-hardening** — `navigate_to_sandbox /` → confirmar que `useAuth` carrega profile sem error console; `user.id` presente
2. **Sino + badge** — header renderiza sino com badge de não-lidas; canal `notif-rt-${userId}` subscribe `SUBSCRIBED` (não `CHANNEL_ERROR`)
3. **Mark as read** — clicar uma notificação não-lida → badge decrementa via realtime + navega ao link
4. **Página /notificacoes** — filtros (tabs + busca + switch unread) funcionam; empty state aparece em busca sem match
5. **Realtime injection** — INSERT via SQL em `notifications` para o user logado → confirmar que aparece no sino sem reload (valida que o canal está ativo, não dependendo do `select *` removido)

## Skip (já validado nas re-runs anteriores)
- forwardRef do BellTrigger (sem warning)
- markAllAsRead (passo 5 anterior)
- Realtime via `notify_user` RPC chained de feedback (passo 8 da re-run #2 — já verde)

## Critérios
5/5 verdes. Foco no impacto do hardening: `user.id` estável, canal subscribe ok, sem regressão de session/profile load.

## Modo
Default mode (browser E2E + 1 INSERT SQL no passo 5).
