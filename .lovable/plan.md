
User quer re-validar fluxo Notificações end-to-end agora que ErrorBoundary envolve cada rota. Etapa de QA — não precisa criar features, apenas verificar que tudo continua funcionando e que ErrorBoundary não quebra nada do fluxo de notificações.

Cobertura de notificações no app:
- Hook `useNotifications` (load, realtime, markAsRead, markAllAsRead)
- `createNotification` helper (RPC `notify_user`)
- `NotificationsBell` no header (popover, badge, lista, "Marcar todas", "Ver todas")
- Página `/notificacoes` (filtros: categoria/busca/só não lidas, marcar como lida ao clicar, navegação via `link`)
- Disparos automáticos: feedback enviado, 1:1 agendada, avaliação atribuída, treinamento, objetivo, PDI, clima

# Plano — Etapa 11: Notificações E2E sob ErrorBoundary

## 1. Verificações estáticas (read-only)
- Confirmar que `ProtectedRoute > ErrorBoundary > Page` está aplicado a todas as rotas autenticadas — incluindo `/notificacoes` ✓ (já visto em `App.tsx`)
- Confirmar que `NotificationsBell` está no `AppHeader` em todas as páginas (via `AppLayout`)
- Revisar se algum throw síncrono em render do `Notificacoes.tsx`, `NotificationsBell.tsx` ou `useNotifications.ts` poderia escapar do ErrorBoundary (ex: erros em event handlers async não são pegos — confirmar tratamento)

## 2. Auditoria de robustez (a corrigir se encontrado)
- `useNotifications.load`: já trata `data ?? []`, mas não loga erro se `error` retornar — adicionar `console.warn` para debugging
- `markAsRead` / `markAllAsRead`: hoje ignoram erro silenciosamente — adicionar `console.warn` em falha (não quebra UX, ErrorBoundary não pega async, mas garante observabilidade)
- Subscribe realtime: aplicar mesmo padrão `CHANNEL_ERROR/TIMED_OUT/CLOSED` que padronizamos nos outros hooks — consistência

## 3. Teste E2E manual no preview (browser)
Sequência mínima cobrindo todos os caminhos:

1. **Carregamento inicial**: navegar para `/` → sino renderiza com badge correto (sem erro no console)
2. **Popover do sino**: abrir → lista carrega, contador bate com itens não lidos
3. **Marcar uma como lida**: clicar item → navega + badge decrementa
4. **Marcar todas**: botão "Marcar todas" → badge zera, todos itens ficam neutros
5. **Página /notificacoes via "Ver todas"**: navega corretamente
6. **Filtros**: alternar categoria (Feedback/1:1/Avaliação/Outras), busca por texto, toggle "Apenas não lidas" — lista reage
7. **Empty state**: filtro restritivo → mostra "Nenhuma notificação encontrada"
8. **ErrorBoundary não interfere**: nenhum fallback "Algo deu errado" aparece em fluxo normal
9. **Realtime**: criar feedback em outra aba (ou disparar via mutation) → notificação aparece sem reload
10. **Navegação por `link`**: clicar notificação com link válido → vai para a página correta

## 4. Critérios de aprovação
- Zero erros no console relacionados a notificações
- Badge sempre consistente com `unreadCount`
- Nenhum fallback de ErrorBoundary disparado em fluxo feliz
- Todos os 10 passos do E2E passam

## 5. Entregáveis
- Relatório E2E em chat (✓/✗ por passo + screenshots-chave do popover, página, empty state)
- Se encontrar bug: 1 fix mínimo + re-teste
- Pequena melhoria de observabilidade nos `console.warn` de erros silenciosos do `useNotifications` (opcional, baixo risco)

## Modo necessário
Default mode (browser para E2E + possíveis ~2 edições mínimas em `useNotifications.ts` se faltar logging).
