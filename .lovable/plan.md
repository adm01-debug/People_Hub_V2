
Nova página dedicada. Hook `useNotifications` já existe mas limita a 30 — preciso de versão sem limite ou paginada. Tipos conhecidos pelo seed/uso: `feedback`, `oneonone`, `evaluation`, `pdi`, `objective`, `survey`, `training` (vou inferir os existentes). Filtragem client-side é suficiente dado volume.

# Plano — Página /notificacoes

## Escopo
Tela completa de notificações com filtros e busca, complementando o sino do header.

## Arquivos
- **novo** `src/pages/Notificacoes.tsx` — página com:
  - Header "Notificações" + botão "Marcar todas como lidas" + contador de não lidas
  - Toolbar: `Input` de busca (título/mensagem) + `Tabs` de filtro por tipo: Todas | Feedback | 1:1 | Avaliação | Outras
  - Filtro extra "Apenas não lidas" (Switch)
  - Lista: cada item com ícone por tipo, título, mensagem, timestamp relativo (`date-fns/formatDistanceToNow` pt-BR), bolinha azul se não lida, hover destacado
  - Clique: marca como lida + navega para `link` (se houver)
  - `EmptyState` quando nenhuma corresponde aos filtros
  - `Skeleton` no loading
- **edit** `src/hooks/useNotifications.ts` — adicionar parâmetro opcional `{ limit?: number }`; default permanece 30 (sino), página passa `limit: 200`
- **edit** `src/App.tsx` — registrar rota `/notificacoes` protegida
- **edit** `src/components/notifications/NotificationsBell.tsx` — adicionar link "Ver todas" no rodapé do popover apontando para `/notificacoes`

## Detalhes técnicos
- Filtro por tipo: mapear tipos brutos → categorias UI:
  - `feedback*` → Feedback
  - `oneonone*`, `1:1*` → 1:1
  - `evaluation*` → Avaliação
  - resto → Outras
- Busca: case-insensitive em `title` + `message`
- Realtime do hook já cobre updates da página

## Validação
- `/notificacoes` carrega lista completa
- Tabs filtram corretamente; busca reduz em tempo real
- Switch "não lidas" oculta lidas
- Clicar marca como lida (badge global atualiza) e navega
- Empty state aparece quando filtros zeram resultados
- Link do sino "Ver todas" leva para a página

## Próximas etapas
- Etapa 13: Segurança final
