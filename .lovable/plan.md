
A Etapa 9 (Treinamentos) já foi implementada em mensagens anteriores — `useTrainings.ts`, componentes em `src/components/trainings/` e a página `Treinamentos.tsx` já estão conectados ao banco com realtime, matrícula, progresso e certificados funcionando.

A Etapa 10 (Dashboard real) também já foi concluída na mensagem anterior.

A próxima etapa pendente conforme o plano-mestre é a **Etapa 11: Notificações**.

# Plano — Etapa 11: Notificações in-app

A tabela `notifications` já existe no banco com RLS correta (usuário vê e atualiza apenas as próprias). Falta criar a camada client + UI + criação automática de notificações nos eventos relevantes.

## 1. Hook `useNotifications` (novo)
`src/hooks/useNotifications.ts`:
- Lista notificações do usuário ordenadas por data
- Conta não lidas (badge)
- `markAsRead(id)`, `markAllAsRead()`
- Realtime subscription em `notifications` filtrada por `user_id`
- Helper exportado `createNotification({ userId, type, title, message, link })` para outros hooks dispararem

## 2. Disparo automático de notificações
Editar hooks existentes para criar notificações nos eventos-chave:
- `useFeedbacks`: ao enviar feedback → notifica destinatário ("Você recebeu um novo feedback")
- `useOneOnOnes`: ao agendar/atualizar → notifica a outra pessoa
- `useEvaluations`: ao criar avaliação → notifica o avaliador ("Nova avaliação para responder"); ao submeter → notifica o avaliado
- `useTrainings`: ao concluir curso → notifica o próprio usuário (parabéns + certificado)
- `useObjectives` (KR update): opcional, notifica gestor sobre progresso

## 3. UI no header
- Editar `AppHeader.tsx`: substituir o ícone de sino mockado por `NotificationsBell` real
- Criar `src/components/notifications/NotificationsBell.tsx`: ícone com badge de contagem + Popover com lista das últimas 10
- Cada item: ícone por tipo, título, descrição, "há X tempo", clicável (marca lida + navega ao `link`)
- Ações: "Marcar todas como lidas"

## 4. Página opcional `/notificacoes`
Por enquanto pular — popover já cobre o caso de uso. Adicionar link "Ver todas" só se necessário em iteração futura.

## 5. Empty state
Popover sem notificações mostra ilustração simples + texto "Tudo em dia ✨".

## Arquivos
- criar: `src/hooks/useNotifications.ts`
- criar: `src/components/notifications/NotificationsBell.tsx`, `index.ts`
- editar: `src/components/layout/AppHeader.tsx`
- editar: `src/hooks/useFeedbacks.ts`, `useOneOnOnes.ts`, `useEvaluations.ts`, `useTrainings.ts`

## Validação
- Em duas abas/contas: enviar feedback de A → B faz aparecer badge no sino de B em tempo real
- Clicar na notificação navega para `/feedback` e marca como lida
- "Marcar todas como lidas" zera o badge
- Concluir curso dispara notificação de parabéns para o próprio usuário

## Próximas etapas
12 Polish (loading states, toasts, responsividade) → 13 Segurança final.
