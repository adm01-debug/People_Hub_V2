
User pediu Etapa 8 (Clima). Lendo o `useClimate.ts` já presente: o hook **já está implementado** completamente (CRUD de surveys/questions/responses, eNPS real, histórico, anonimato com guard via localStorage, realtime com canal estável `climate-rt-${user.id}`). A página `Clima.tsx` também já existe com tabs Visão Geral / Pesquisas / Dimensões, gráficos `ENPSTrendChart` e `EngagementPieChart`, e os componentes `SurveyForm`, `QuestionEditor`, `SurveyResponseDialog`, `SurveyCard` estão criados.

As tabelas (`climate_surveys`, `survey_questions`, `survey_responses`) existem com RLS correto e estão na publicação realtime (corrigido na migration anterior). Funções e enums (`survey_status`, `question_type`) também existem.

**Conclusão:** Etapa 8 já está implementada. O que falta é apenas:
1. Confirmar que rota `/clima` existe em `App.tsx` e link no `AppSidebar`.
2. Validar visualmente em browser (E2E rápido).
3. Opcional: seedar 1 survey demo na `seed_first_user_data` para novos usuários terem conteúdo.

Vou propor um plano enxuto que: (a) verifica/adiciona a rota e o link de navegação se faltarem, (b) opcionalmente expande o seed com 1 pesquisa ativa demo, (c) faz um E2E rápido após.

# Plano — Etapa 8: Clima (finalização)

## Estado atual
- `useClimate.ts`, `Clima.tsx`, `SurveyForm`, `QuestionEditor`, `SurveyResponseDialog`, `SurveyCard`, `ENPSTrendChart`, `EngagementPieChart` ✅
- Tabelas + RLS + realtime ✅
- eNPS real, taxa de resposta, satisfação, histórico mensal, anonimato ✅

## O que falta
1. **Rota e navegação** — verificar `App.tsx` (rota `/clima`) e `AppSidebar.tsx` (item de menu). Se faltarem, adicionar.
2. **Seed demo** — atualizar `seed_first_user_data` para criar 1 pesquisa ativa com 5 perguntas (1 eNPS + 3 escala + 1 texto) e algumas respostas anônimas, para o módulo já ter dados ao primeiro acesso.
3. **E2E rápido** — login → `/clima` → criar pesquisa nova → adicionar perguntas → ativar → responder em outra aba → ver KPIs e gráficos atualizando em realtime.

## Arquivos
- editar (se necessário): `src/App.tsx`, `src/components/layout/AppSidebar.tsx`
- migration: atualizar função `seed_first_user_data` para incluir bloco de seed de Clima (idempotente, só roda no 1º usuário)

## Validação
- `/clima` carrega com tabs e KPIs
- Admin cria pesquisa → adiciona perguntas → ativa → vê SurveyCard com status `Ativa`
- Colaborador (em outra sessão) abre o dialog e responde → KPIs (eNPS, satisfação, taxa, respondentes) atualizam **sem reload**
- Gráfico de Evolução do eNPS ganha ponto quando uma pesquisa for encerrada
- Pesquisa anônima: `user_id` salvo como `null`; reabertura mostra "Você já respondeu" via `localStorage`

## Próximas etapas
- Etapa 9: Treinamentos (já parcialmente implementada, precisa auditoria)
- Etapa 12: Polish geral
- Etapa 13: Segurança final (revisar RLS de `survey_responses` e `notifications`)
