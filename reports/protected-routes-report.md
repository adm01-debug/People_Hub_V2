# Protected Routes — Smoke Test Report

_Gerado em 2026-04-23T11:56:37.870Z_

## Summary

- Total de rotas protegidas declaradas em `src/App.tsx`: **19**
- Cobertas pelo smoke (`routes-smoke.test.tsx`): **11**
- ✅ ok: **11**
- ❌ mount-failed: **0**
- ⚠️ com warnings (console.error/router): **0**
- ⏭️ não cobertas pelo smoke: **8**

## Routes

| Path | Component | Tested | Mount | No console.error | No router warn | Status |
|---|---|:-:|:-:|:-:|:-:|---|
| `/` | `Dashboard` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/dashboard` | `Dashboard` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/avaliacao/*` | `Avaliacao` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/metas/*` | `Metas` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/pdi` | `PDI` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/pdi/employee/:employeeId` | `PDIEmployee` | ❌ | — | — | — | ⏭️ not-covered |
| `/one-on-one/*` | `OneOnOne` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/feedback/*` | `Feedback` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/clima/*` | `Clima` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/treinamentos/*` | `Treinamentos` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/agenda` | `Agenda` | ❌ | — | — | — | ⏭️ not-covered |
| `/relatorios/desenvolvimento` | `RelatorioDesenvolvimento` | ❌ | — | — | — | ⏭️ not-covered |
| `/configuracoes/*` | `Configuracoes` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/notificacoes` | `Notificacoes` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/configuracoes/favoritos` | `PinnedSearches` | ❌ | — | — | — | ⏭️ not-covered |
| `/status` | `Status` | ❌ | — | — | — | ⏭️ not-covered |
| `/realtime-status` | `Status` | ❌ | — | — | — | ⏭️ not-covered |
| `/ajuda/realtime` | `AjudaRealtime` | ❌ | — | — | — | ⏭️ not-covered |
| `/demo/feedback-announce` | `DemoFeedbackAnnounce` | ❌ | — | — | — | ⏭️ not-covered |
