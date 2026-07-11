# Protected Routes — Smoke Test Report

_Gerado em 2026-07-11T15:33:50.540Z_

## Summary

- Total de rotas protegidas declaradas em `src/App.tsx`: **22**
- Cobertas pelo smoke (`routes-smoke.test.tsx`): **18**
- ✅ ok: **18**
- ❌ mount-failed: **0**
- ⚠️ com warnings (console.error/router): **0**
- ⏭️ não cobertas pelo smoke: **4**

## Routes

| Path | Component | Tested | Mount | No console.error | No router warn | Status |
|---|---|:-:|:-:|:-:|:-:|---|
| `/` | `Dashboard` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/dashboard` | `Dashboard` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/avaliacao/*` | `Avaliacao` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/metas/*` | `Metas` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/pdi` | `PDI` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/pdi/employee/:employeeId` | `PDIEmployee` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/one-on-one/*` | `OneOnOne` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/feedback/*` | `Feedback` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/clima/*` | `Clima` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/treinamentos/visao-geral` | `TreinamentosVisaoGeral` | ❌ | — | — | — | ⏭️ not-covered |
| `/treinamentos/*` | `Treinamentos` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/agenda` | `Agenda` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/relatorios/desenvolvimento` | `RelatorioDesenvolvimento` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/configuracoes/*` | `Configuracoes` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/notificacoes` | `Notificacoes` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/notificacoes/historico` | `NotificacoesHistorico` | ❌ | — | — | — | ⏭️ not-covered |
| `/configuracoes/favoritos` | `PinnedSearches` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/plano-carreira` | `PlanoCarreira` | ❌ | — | — | — | ⏭️ not-covered |
| `/realtime-status` | `Status` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/ajuda/realtime` | `AjudaRealtime` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/demo/feedback-announce` | `DemoFeedbackAnnounce` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/ponto` | `Ponto` | ❌ | — | — | — | ⏭️ not-covered |
