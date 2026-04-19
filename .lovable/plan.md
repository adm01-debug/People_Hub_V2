
Etapa 10 = QA final cross-módulo. Read-only mode → planejar; execução E2E rola na aprovação.

# Plano — Etapa 10: Smoke test cross-módulo final

## Objetivo
Validar que todos os 8 módulos + shell funcionam ponta a ponta após todas as etapas (ErrorBoundary, a11y, GlobalSearch, notificações, fix de canal único).

## 1. Matriz de smoke (8 módulos × fluxo mínimo)

| Módulo | Fluxo crítico |
|---|---|
| Dashboard | Carrega KPIs, gráficos renderizam, sem ErrorBoundary |
| Metas | Listar → criar objetivo → criar KR → atualizar progresso |
| Feedback | Listar → enviar feedback → aparece para destinatário |
| 1:1 | Listar → agendar → adicionar tópico/ação → marcar realizada |
| Avaliação | Listar → abrir formulário → salvar rascunho |
| PDI | Listar → criar plano → adicionar ação → concluir ação |
| Clima | Listar surveys → abrir → submeter resposta |
| Treinamentos | Listar → inscrever → progresso → concluir |

## 2. Shell cross-cutting (em todas as páginas)
- Sidebar: navegação entre todos os módulos sem reload
- Header: GlobalSearch (Cmd+K) abre, busca por colaborador/objetivo/feedback/treino, navega ao resultado
- NotificationsBell: sino renderiza, popover funciona, badge consistente
- Theme toggle: claro/escuro alterna sem quebrar
- Skip-to-content: aparece no primeiro Tab
- ErrorBoundary: nunca dispara em fluxo feliz

## 3. Critérios de aprovação
- Zero erros no console (warns OK se forem dos `console.warn` de observabilidade)
- Zero fallbacks de ErrorBoundary
- Notificações disparadas pelos fluxos (feedback, 1:1, etc) aparecem no sino em tempo real
- GlobalSearch retorna resultados das 4 entidades
- Navegação por teclado funciona em toda a app

## 4. Execução
- `browser--navigate_to_sandbox` + sequência de `act/observe` cobrindo a matriz acima
- Screenshot-chave em cada módulo (8) + shell (sino aberto, GlobalSearch aberto)
- Console logs por módulo via `browser--read_console_logs`

## 5. Entregáveis
- Relatório matricial em chat: módulo × ✓/✗ × observação
- Lista de bugs encontrados (se houver) com severidade
- Se bugs críticos: 1 fix mínimo por bug + re-teste do fluxo afetado
- Se zero bugs: declarar suite verde e fechar a sequência de etapas

## 6. Fora de escopo
- Mutations destrutivas em dados reais (delete em massa) — pulo e reporto
- Performance profiling — etapa separada se necessário
- Cobertura de edge cases obscuros — foco em happy path

## Modo necessário
Default mode (browser E2E + possíveis fixes pontuais se aparecer regressão).
