# Protected Routes — Smoke Test Report

_Gerado em 2026-04-23T11:59:08.684Z_

## Summary

- Total de rotas protegidas declaradas em `src/App.tsx`: **19**
- Cobertas pelo smoke (`routes-smoke.test.tsx`): **13**
- ✅ ok: **13**
- ❌ mount-failed: **0**
- ⚠️ com warnings (console.error/router): **0**
- ⏭️ não cobertas pelo smoke: **6**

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
| `/agenda` | `Agenda` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/relatorios/desenvolvimento` | `RelatorioDesenvolvimento` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/configuracoes/*` | `Configuracoes` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/notificacoes` | `Notificacoes` | ✅ | ✅ | ✅ | ✅ | ✅ ok |
| `/configuracoes/favoritos` | `PinnedSearches` | ❌ | — | — | — | ⏭️ not-covered |
| `/status` | `Status` | ❌ | — | — | — | ⏭️ not-covered |
| `/realtime-status` | `Status` | ❌ | — | — | — | ⏭️ not-covered |
| `/ajuda/realtime` | `AjudaRealtime` | ❌ | — | — | — | ⏭️ not-covered |
| `/demo/feedback-announce` | `DemoFeedbackAnnounce` | ❌ | — | — | — | ⏭️ not-covered |
