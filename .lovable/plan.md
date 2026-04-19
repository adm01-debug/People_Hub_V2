
Etapa 11 já foi re-executada nesta sessão (passou verde após fix do `useId()` no canal realtime). Mais uma re-rodada agora valida que segue verde após:
- Fix do /feedback (Radix Select → native)
- E2E completo do PDI
- Auditoria de useClimate

Foco: confirmar que o ErrorBoundary global continua cobrindo e que a notificação realtime do feedback (passo 8 que ficou pendente da rodada anterior) agora pode ser fechada com /feedback funcional.

# Plano — Etapa 11 (re-run #2): Notificações E2E

## Sequência (8 passos)

1. **Login state** — `navigate_to_sandbox /` confirmar sessão ativa
2. **Sino fechado** — observar header: badge de não-lidas renderiza, sem erro console
3. **Abrir popover** — clicar sino → lista renderiza, scroll funciona, ícones por tipo corretos
4. **Marcar uma como lida** — clicar item não-lido → confirma navegação ao link + badge decrementa via realtime
5. **Marcar todas** — clicar "Marcar todas" → badge zera, lista atualiza
6. **Página /notificacoes** — clicar "Ver todas" → render completo, filtros (tabs + busca + switch unread) funcionam
7. **Empty state filtrado** — busca por string inexistente → EmptyState aparece sem crash
8. **Realtime ao vivo (NOVO — destravado pelo fix do /feedback)** — abrir sino em uma aba mental → enviar feedback de outro user via SQL (insert direto em `feedbacks` + `notify_user` RPC) → confirmar notificação chega no sino sem reload

## Validações cross-cutting
- ErrorBoundary: zero fallback em fluxo feliz (ele cobre cada rota via `<Protected>`)
- Console: zero error novo, warns de realtime status aceitáveis
- Network: SELECT em `notifications`, UPDATE no markAsRead, WebSocket subscription ativa

## Critérios de aprovação
8/8 passos verdes, realtime confirmado ao vivo, ErrorBoundary não dispara.

## Modo
Default mode (browser E2E + 1 INSERT SQL no passo 8 para simular evento externo).
