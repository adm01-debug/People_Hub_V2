
Etapa 10 já foi parcialmente executada: 5/8 módulos verdes (Dashboard, Avaliação, Metas, PDI, 1:1), bug crítico em /feedback (`removeChild` durante commit) bloqueando a rota, Clima e Treinamentos não cobertos.

Re-rodar agora cobre o que falta + revalida sob estado atual (pós-Etapa 11 re-run).

# Plano — Etapa 10 (re-run): Smoke cross-módulo + realtime

## Estratégia
Priorizar o que está **não testado ou bloqueado**, não re-testar tudo do zero.

## Sequência

1. **Clima** (não testado) — listar surveys → abrir Pulse Q1 2026 → validar gráficos (eNPS, satisfação) → testar tab de comentários (paginação) → submeter resposta como user atual se possível
2. **Treinamentos** (não testado) — listar → abrir um treinamento → inscrever-se → atualizar progresso → ver analytics
3. **Feedback** (bloqueado) — isolar o crash:
   - Carregar `/feedback` e capturar stack do ErrorBoundary
   - Se confirmado Radix Select dentro de FeedbackForm: aplicar fix mínimo (provavelmente fechar dialog antes de toast/navigate, ou wrap em `requestAnimationFrame`)
   - Re-testar fluxo: enviar feedback → ver na lista → notificação chegando no sino (cobre passo 8 de realtime que ficou pendente na Etapa 11)
4. **Realtime cross-tab** — com /feedback funcionando, abrir sino + enviar feedback → ver notificação chegando ao vivo (fecha passo pendente da Etapa 11)
5. **Shell cross-cutting** — em cada módulo visitado: confirmar GlobalSearch (Cmd+K), theme toggle, NotificationsBell rendering

## Critérios de aprovação
- 8/8 módulos verdes
- /feedback fix aplicado (se necessário) + re-teste
- Realtime de notificação confirmado ao vivo (não apenas estático)
- Zero ErrorBoundary em fluxo feliz
- Zero erro novo no console

## Entregáveis
- Relatório matricial final 8 módulos × ✓/✗
- Se /feedback exigir fix: descrição da causa + 1 commit mínimo
- Declaração de "suite verde" se tudo passar, fechando a sequência de etapas

## Modo
Default mode (browser E2E + 1 fix mínimo provável em FeedbackForm).
