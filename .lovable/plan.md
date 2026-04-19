
Etapa 11 já foi executada anteriormente nesta sessão (ver histórico: bug de colisão de canal realtime corrigido com `useId()` em `useNotifications.ts`). Mas o usuário pediu "re-rodar" — interpreto como nova passada E2E para confirmar que segue verde após as etapas subsequentes (Etapa 10 smoke, refator de useClimate auditado).

Contexto pendente da Etapa 10: bug crítico em `/feedback` (removeChild durante commit phase) **ainda não foi corrigido**. Isso pode afetar notificações se o disparo automático ao enviar feedback estiver no caminho do crash. Preciso considerar isso.

# Plano — Etapa 11 (re-run): Notificações E2E sob ErrorBoundary

## Objetivo
Reconfirmar que o fluxo completo de notificações segue 100% funcional após Etapa 10, sem regressões, e que o ErrorBoundary não interfere em nenhum caminho feliz.

## Escopo do re-teste (10 passos)

1. Carregar `/` — sino renderiza, badge consistente, zero erros no console
2. Abrir popover do sino — lista carrega, contador bate
3. Marcar uma notificação como lida — badge decrementa, navega via `link`
4. "Marcar todas como lidas" — badge zera
5. "Ver todas" → `/notificacoes` — navega sem ErrorBoundary
6. Filtros da página: categoria (Todas/Feedback/1:1/Avaliação/Outras), busca, "apenas não lidas"
7. Empty state com filtro restritivo
8. Realtime: disparar notificação de outro módulo (1:1 ou objetivo, **evitando /feedback** pelo bug pendente) e ver chegando ao vivo no sino
9. Navegação por `link` da notificação (rota válida)
10. Confirmar que abrir simultaneamente sino + página `/notificacoes` não dispara colisão de canal (regressão do fix da Etapa 11 original com `useId()`)

## Sobre o bug pendente em /feedback
- **Não** vou disparar notificação via envio de feedback nesta etapa — risco de cair no crash conhecido
- Uso 1:1 ou objetivo para validar realtime end-to-end
- Reporto ao final que a cobertura de "notificação por feedback" ficou pendente até o fix da Etapa 10

## Critérios de aprovação
- 10/10 passos verdes
- Zero fallback de ErrorBoundary
- Zero erro no console (warns de observabilidade são OK)
- Badge sempre coerente com `unreadCount`

## Execução
- `browser--navigate_to_sandbox` → sequência act/observe
- 3 screenshots-chave: sino aberto, página filtrada, empty state
- `browser--read_console_logs` para varredura final
- `browser--list_network_requests` para confirmar RPC `notify_user` e SELECT em `notifications`

## Entregáveis
- Relatório passo-a-passo (✓/✗) em chat
- Se zero bugs: declarar Etapa 11 verde novamente
- Se regressão: 1 fix mínimo + re-teste do passo afetado

## Modo
Default mode (browser E2E + possíveis edições mínimas se aparecer regressão).
