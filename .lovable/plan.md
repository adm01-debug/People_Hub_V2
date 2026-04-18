
Test E2E browser. User has approved testing. Plan to use browser tools.

# Plano — E2E Notificações em tempo real

## Passos
1. `navigate_to_sandbox` em `/feedback` (assume logado).
2. Enviar feedback do Joaquim → Ana (ou outro user disponível): selecionar destinatário, escolher tipo "Elogio", preencher mensagem ≥10 chars, submeter.
3. Validar toast "Feedback enviado!" e card aparecendo no Feed.
4. Como o sino está no header do próprio usuário logado, o feedback enviado **não** gera notificação para ele mesmo (a notificação vai para Ana). Para validar fluxo completo de **recebimento**, preciso simular: um segundo user enviar feedback PARA Joaquim.
5. Como não há sessão dupla, vou **inserir uma notificação direta via SQL** simulando feedback recebido por Joaquim (RLS permite INSERT com `WITH CHECK true`), aguardar realtime, e validar que:
   - Badge aparece com contagem.
   - Popover lista a notificação nova com bolinha azul.
   - Clicar marca como lida (badge some) e navega para `/feedback`.
6. Tirar screenshot do sino antes/depois.

## Validação
- Badge sobe de 0 para 1 sem reload (canal `notif-rt-${user.id}` ativo).
- Notificação tem ícone de MessageSquare, título correto, timestamp "há poucos segundos".
- Clique navega + `markAsRead` zera o badge.

## Riscos
- Se inserir notificação via SQL com `user_id` ≠ logado, RLS de SELECT bloqueia → invisível. Precisa usar UUID exato do Joaquim (`b26445db-68ec-42ff-a6d0-8a534efbeaa2`).
- Se realtime não estiver aplicado em `notifications`, badge só aparece após reload — reportar.
