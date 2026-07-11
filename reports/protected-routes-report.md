# Protected Routes — Smoke Test Report

_Gerado em 2026-07-11T15:34:11.877Z_

## Summary

- Total de rotas protegidas declaradas em `src/App.tsx`: **22**
- Cobertas pelo smoke (`routes-smoke.test.tsx`): **22**
- ✅ ok: **22**
- ❌ mount-failed: **0**
- ⚠️ com warnings (console.error/router): **0**
- ⏭️ não cobertas pelo smoke: **0**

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
| `/treinamentos/visao-geral` | `TreinamentosVisaoGeral` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/treinamentos/*` | `Treinamentos` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/agenda` | `Agenda` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/relatorios/desenvolvimento` | `RelatorioDesenvolvimento` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/configuracoes/*` | `Configuracoes` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/notificacoes` | `Notificacoes` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/notificacoes/historico` | `NotificacoesHistorico` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/configuracoes/favoritos` | `PinnedSearches` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/plano-carreira` | `PlanoCarreira` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/realtime-status` | `Status` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/ajuda/realtime` | `AjudaRealtime` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/demo/feedback-announce` | `DemoFeedbackAnnounce` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/ponto` | `Ponto` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
