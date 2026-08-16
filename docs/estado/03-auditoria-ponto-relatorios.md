# 03 — Auditoria, Ponto e Relatórios (componentes)

> Auditoria de estado feita **exclusivamente por leitura de código**. Não houve acesso ao banco
> em runtime: nenhuma afirmação abaixo declara que uma tabela/RPC existe, que um cron rodou ou
> que uma métrica é real — apenas o que o código do front-end pede e como o pede.
> Escopo: `src/components/audit/`, `src/components/ponto/`, `src/components/reports/`,
> `src/components/status/`.

## Resumo (contagem por classificação com denominador)

Unidade de contagem = **funcionalidade de negócio** (não arquivo). 73 arquivos lidos foram
agrupados em **48 funcionalidades**.

| Classificação | Auditoria (21) | Ponto (20) | Relatórios/Status (7) | **Total (48)** |
|---|---|---|---|---|
| ✅ IMPLEMENTADO_TOTAL | 18 | 15 | 6 | **39** |
| 🟨 IMPLEMENTADO_PARCIAL | 3 | 5 | 1 | **9** |
| 🟦 SUGERIDO_OU_INICIADO | 0 | 0 | 0 | **0** |
| ⬛ MORTO_OU_ABANDONADO | 0 | 0 | 0 | **0** |

Observações estruturais do escopo:

- **Nenhum componente órfão.** Os 3 padrões de grep (`<Nome`, `import { Nome }`, re-export em
  `index.ts`) acharam consumidor para todos os 73 arquivos — prova na seção
  "Componentes sem consumidor".
- **Nenhum dado aleatório.** `grep -rn "Math.random"` no escopo retornou vazio; `TODO`, `FIXME`,
  `mock` e "em breve" também retornaram vazio.
- **Nenhum botão sem handler nem `disabled` fixo.** Todos os `disabled` encontrados são
  derivados de estado (`loading`, `saving`, `busy`, `!isDirty`, `selected.length !== 2`).
- O grande passivo do escopo não é código morto — é **cálculo no cliente** (percentis, médias,
  agregações mensais, hash do espelho) e **constantes de negócio hardcoded** que divergem da
  configuração persistida.

---

## Auditoria / Observabilidade — tabela de evidência

| Funcionalidade | Componente (arquivo:linha) | Fonte de dados (RPC/tabela + arquivo:linha) | Montado por (arquivo:linha) | Classificação | O que falta |
|---|---|---|---|---|---|
| Log de auditoria de segurança (lista, filtros, paginação, deep-link de burst) | `src/components/audit/AuditLogTab.tsx:24`; UI em `audit-log/AuditFiltersBar.tsx:33`, `audit-log/AuditTable.tsx:19`, `audit-log/AuditPagination.tsx:20`; estado em `audit-log/useAuditLogFilters.ts:18` | RPC `get_security_audit_log` — `src/hooks/useSecurityAuditLog.ts:77` (consumido em `AuditLogTab.tsx:67`) | `src/pages/Configuracoes.tsx:136` (dentro de `{isAdmin && …}`, `Configuracoes.tsx:102`) | ✅ | — (ver risco de loop de efeito na seção de achados: `AuditLogTab.tsx:78-88` depende de `f`, objeto recriado a cada render) |
| Detalhe do evento + diff antes/depois | `audit-log/AuditDetailsDialog.tsx:20`, `audit-log/ChangeSummary.tsx:45` (usa `diffAuditPayload` de `@/lib/auditDiff`) | Payload `old_data`/`new_data` já vindo do RPC acima — `AuditDetailsDialog.tsx:74,80` | `AuditLogTab.tsx:202` | ✅ | — |
| Drill-down "todos os eventos deste ator" | `src/components/audit/SecurityAuditActorDialog.tsx:29` | RPC `get_security_audit_by_actor` — `src/hooks/useSecurityAuditByActor.ts:46` | `AuditLogTab.tsx:207` | ✅ | — |
| Configuração do alerta de burst (limiar/janela/cooldown) | `src/components/audit/SecurityAlertSettingsCard.tsx:60` | Leitura: tabela `security_alert_settings` — `src/hooks/useSecurityAlertSettings.ts:29`; gravação: RPC `update_security_alert_settings` — `useSecurityAlertSettings.ts:68` | `src/pages/Configuracoes.tsx:113` | ✅ | — |
| Painel de jobs agendados (pg_cron) + alerta de falhas recentes | `src/components/audit/CronJobsTab.tsx:40`; alerta em `CronJobsTab.tsx:132-187` | RPC `get_cron_jobs_status` — `src/hooks/useCronJobs.ts:31` (chamado em `CronJobsTab.tsx:41`) | `src/pages/Configuracoes.tsx:138` | ✅ | — |
| Sheet de detalhe do job (resumo N execuções, p95, busca) | `src/components/audit/JobDetailsSheet.tsx:67`; percentil em `JobDetailsSheet.tsx:60-65,88` | RPC `get_cron_job_history` — `src/hooks/useCronJobHistory.ts:32` (chamado em `JobDetailsSheet.tsx:73`) | `CronJobsTab.tsx:314` | ✅ | Percentil/média calculados no cliente sobre as últimas 24h (`JobDetailsSheet.tsx:75,80-99`) — deveriam vir agregados do banco |
| Histórico do job (timeline + delta vs período anterior) | `src/components/audit/JobHistoryView.tsx:123` | RPC `get_cron_job_history` — `useCronJobHistory.ts:32`, invocado com `minutes` em `JobHistoryView.tsx:131` (o hook busca `minutes * 2` e o componente fatia em `JobHistoryView.tsx:141-151`) | `src/pages/Configuracoes.tsx:106` (via `?view=job-history`) | ✅ | Split atual/anterior e p95 no cliente (`JobHistoryView.tsx:141-170`) |
| Execuções de jobs (últimos 60 min) com filtros persistidos | `src/components/audit/CronRunsTab.tsx:38` | RPC `get_cron_run_details` — `src/hooks/useCronRuns.ts:31` (chamado em `CronRunsTab.tsx:39` com `{ minutes: 60 }` fixo) | `src/pages/Configuracoes.tsx:139` | ✅ | Janela de 60 min é literal no componente (`CronRunsTab.tsx:39`), sem seletor — a descrição em `CronRunsTab.tsx:149` também é fixa |
| Card de saúde do `analyze-hot-tables-weekly` | `src/components/audit/AnalyzeHotTablesCard.tsx:28` | Reusa o cache de `useCronJobs` (RPC `get_cron_jobs_status`) filtrando por `jobname` — `AnalyzeHotTablesCard.tsx:29,32` | `CronJobsTab.tsx:131` | ✅ | Nome do job (`:10`), janela de 7 dias (`:11`), limite de stale de 8 dias (`:12`) e o texto de fallback "domingos 03:15 UTC" (`:117`) são literais; o `schedule` real do job vem no payload e não é usado |
| Consultas mais lentas (`pg_stat_statements`) | `src/components/audit/SlowQueriesCard.tsx:20` | RPC `get_slow_queries` — `src/hooks/useSlowQueries.ts:37` (`typedRpc`) | `CronJobsTab.tsx:323` | ✅ | Limiares de destaque `TOTAL_WARN_MS`/`MEAN_WARN_MS` hardcoded (`SlowQueriesCard.tsx:12-13`); somatórios no cliente (`:23-27`) |
| Consumo de armazenamento (top-10 tabelas) | `src/components/audit/DbStorageCard.tsx:16` | RPC `get_db_storage_stats` — `src/hooks/useDbStorageStats.ts` (`typedRpc("get_db_storage_stats")`) | `CronJobsTab.tsx:324` | ✅ | Percentual "top-10" recalculado no cliente (`DbStorageCard.tsx:19-22,67-70`) |
| Conexões ao banco / saturação do pool | `src/components/audit/DbConnectionsCard.tsx:14` | RPC `get_db_connections_stats` — `src/hooks/useDbConnectionsStats.ts` (`typedRpc("get_db_connections_stats")`) | `CronJobsTab.tsx:325` | ✅ | Limiar de alerta de 70% hardcoded (`DbConnectionsCard.tsx:32`) |
| Hits de rate limit (tabela, filtros, ordenação, paginação, deep-link `?since=`) | `src/components/audit/RateLimitHitsTab.tsx:32`; UI em `rate-limit-hits/RateLimitFiltersBar.tsx:30`, `RateLimitTable.tsx:9`, `RateLimitPagination.tsx:28`, `AlertSinceBanner.tsx:5`; estado em `rate-limit-hits/useRateLimitFilters.ts:22` | RPC `get_rate_limit_hits` — `src/hooks/useRateLimitHits.ts:79`; RPC `get_rate_limit_hit_types` — `src/hooks/useRateLimitHitTypes.ts:25` | `src/pages/Configuracoes.tsx:137` | ✅ | Texto "excederam 20 notificações/minuto" é literal (`RateLimitHitsTab.tsx:147`) e não lê nenhuma configuração |
| Resumo 24h de rate limit (top destinatário + histograma horário) | `src/components/audit/RateLimitHitsSummaryCard.tsx:18` | RPC `get_rate_limit_hits_summary` — `src/hooks/useRateLimitHitsSummary.ts:43` | `RateLimitHitsTab.tsx:138` | 🟨 | (a) O recarregamento disparado pelo pai é feito **dentro de um `useMemo`** com `void reload()` — efeito colateral em render (`RateLimitHitsSummaryCard.tsx:28-32`); deveria ser `useEffect`. (b) O bloco "Diagnóstico do join com profiles" (`:238-297`) injeta **dado fictício por opção do usuário**: `simulateMissingProfile` apaga `recipient_name`/`recipient_email` do registro real (`:22-25`) — é ferramenta de teste embutida em tela de produção |
| Diagnóstico de cleanup (orquestrador da view) | `src/components/audit/CleanupDiagnosticsView.tsx:35` | Compõe os cards abaixo; sem query própria | `src/pages/Configuracoes.tsx:108` (via `?view=cleanup-diagnostics`; link em `RateLimitHitsTab.tsx:155`) | ✅ | — |
| Capturar EXPLAIN sob demanda + resumo do plano | `cleanup-diagnostics/ExplainCaptureCard.tsx:20`, `cleanup-diagnostics/PlanSummary.tsx:6` | RPC `explain_cleanup_rate_limits` — `src/hooks/useCleanupDiagnostics.ts:118` (`runExplainNow`), acionado em `CleanupDiagnosticsView.tsx:59` | `CleanupDiagnosticsView.tsx:96` | ✅ | Nomes de índices esperados são literais no texto de diagnóstico (`PlanSummary.tsx:35-36`) |
| Histórico de EXPLAIN + comparação A×B | `cleanup-diagnostics/ExplainHistoryCard.tsx:24`, `cleanup-diagnostics/CompareView.tsx:12` | RPC `get_cleanup_explain_log` — `useCleanupDiagnostics.ts:105` | `CleanupDiagnosticsView.tsx:107` e `:128-136` | ✅ | Botão "Ver" (`ExplainHistoryCard.tsx:103`) não tem `onClick` próprio — funciona só por bubbling do `onClick` da linha (`:79`) |
| Executar cleanup manualmente + lista de execuções | `cleanup-diagnostics/RunCleanupCard.tsx:21` | RPC `run_cleanup_rate_limits_logged` — `useCleanupDiagnostics.ts:140`; listagem por RPC `get_cleanup_run_log` — `useCleanupDiagnostics.ts` (`useCleanupRunLog`), acionado em `CleanupDiagnosticsView.tsx:67-72` | `CleanupDiagnosticsView.tsx:105` | 🟨 | O retorno imediato do "Executar" é **sintetizado no cliente**: `id: ""` e `created_at: new Date().toISOString()` (`useCleanupDiagnostics.ts:150-152`) — a UI só volta a mostrar dados reais depois do `reload()` |
| Saúde dos cleanups automáticos (por tabela) | `src/components/audit/CleanupHealthCard.tsx:19` | RPC `get_cleanup_run_log` — **hook diferente e duplicado**: `src/hooks/useCleanupRunLog.ts:30` (`supabase.rpc`), enquanto o `RunCleanupCard` usa o `useCleanupRunLog` de `src/hooks/useCleanupDiagnostics.ts` | `CleanupDiagnosticsView.tsx:94` | 🟨 | (a) Dois hooks homônimos para a mesma RPC → duas requisições e dois caches na mesma tela (`CleanupDiagnosticsView.tsx:37` + `CleanupHealthCard.tsx:20`). (b) Totais, média e contagem de runs são agregados no cliente sobre as últimas 100 linhas (`CleanupHealthCard.tsx:22-41`) — a "média" é média das 100 últimas, não do histórico |
| Duração por execução do cleanup (janela recente) + EXPLAIN correlacionado | `src/components/audit/CleanupRecentDurationCard.tsx:60` | RPC `get_cleanup_recent_runs` — `src/hooks/useCleanupRecentRuns.ts:28`; RPC `get_cleanup_explain_log` — `useCleanupDiagnostics.ts:105` | `CleanupDiagnosticsView.tsx:93` | ✅ | p95/média calculados no cliente (`CleanupRecentDurationCard.tsx:66-78`); correlação EXPLAIN×run é heurística de ±5 min feita no cliente (`:92-108`); texto "o cron roda a cada 5 min" é literal (`:166`) |
| Impacto do índice `idx_nrl_window_start` (antes×depois) | `src/components/audit/CleanupIndexComparisonCard.tsx:313` | RPC `compare_cleanup_duration_around_index` e RPC `get_cleanup_job_runs` — `src/hooks/useCleanupIndexComparison.ts` (`typedRpc`) | `CleanupDiagnosticsView.tsx:92` | ✅ | Nome do índice está fixo no título (`CleanupIndexComparisonCard.tsx:332`) — o card só serve a esse índice; agregados (média/p95/veredito) vêm do banco, o que é o padrão correto do escopo |
| Diagnóstico de datas das pesquisas de clima (round-trip de fuso) | `src/components/audit/SurveyDateDiagnosticsView.tsx:26` | Tabela `climate_surveys` — `src/hooks/useSurveyDateDiagnostics.ts:36` | `src/pages/Configuracoes.tsx:110` (via `?view=survey-dates`; botão em `Configuracoes.tsx:120-133`) | ✅ | — |

---

## Ponto — tabela de evidência

Fio do processo (marcar → gravar → listar → ajustar → aprovar) está **fechado**, com a ressalva
de que a gravação em si (`insert` em `time_entries`) vive em `src/hooks/ponto/usePonto.ts:115`,
fora do diretório de componentes auditado. Dentro do escopo, cada elo tem UI + consulta +
persistência e um consumidor real.

| Funcionalidade | Componente (arquivo:linha) | Fonte de dados (RPC/tabela + arquivo:linha) | Montado por (arquivo:linha) | Classificação | O que falta |
|---|---|---|---|---|---|
| Localização/geofencing na tela de bater ponto | `src/components/ponto/LocationCard.tsx:23` | `usePerimeterConfig` → `time_configurations` (`LocationCard.tsx:27`); avaliação pura em `evaluatePerimeter` (`:32-39`) | `src/pages/ponto/PunchCard.tsx:89` (página em `src/App.tsx:122`) | ✅ | Componente só exibe; a persistência do ponto é feita pela página (`src/hooks/ponto/usePonto.ts:115`) |
| Histórico de ponto (agrupado por dia, drill-down, ordenação, paginação, export CSV/PDF) | `src/components/ponto/PontoHistoryTable.tsx:91`; sub-UI em `history/PontoHistoryFilters.tsx:33`, `history/PontoHistoryTotals.tsx:52`, `history/PontoHistoryChart.tsx:8`, `history/PontoHistoryTable.tsx:60`, `history/PontoHistoryRow.tsx:35`, `history/PontoHistoryPagination.tsx:12` | `time_entries` via `usePonto` (`src/hooks/ponto/usePonto.ts:64`) e `time_adjustments` via `useTimeAdjustments` (`src/hooks/ponto/useTimeAdjustments.ts:53`), recebidos por props | `src/pages/ponto/HistoryTab.tsx:33` | ✅ | Toda a agregação (totais, delta vs período anterior, gráfico) é feita no cliente sobre o array já carregado (`PontoHistoryTable.tsx:92-169`) |
| Banco de horas (saldo do período) | `src/components/ponto/HoursBankCard.tsx:40` | `computeHoursBank` no cliente (`:59-62`) sobre entries + `useHolidays` (`:49`) + `useAbsences` (`:51`) | `src/pages/ponto/HistoryTab.tsx:20` | 🟨 | Meta diária fixa em `DAILY_TARGET_MIN = 480` (`HoursBankCard.tsx:12`) e texto "meta diária de 8h" (`:79`), **ignorando** `config.workMinutesPerDay` que a própria aplicação persiste e que o `CompensationRulesCard.tsx:51` respeita — dois cards na mesma página podem divergir |
| Análise de horas (barras diárias + saldo acumulado) | `src/components/ponto/AnalyticsCard.tsx:46` | `computeHoursBank` no cliente (`:66-75`) + `useHolidays`/`useAbsences` (`:57-58`) | `src/pages/ponto/HistoryTab.tsx:22` | 🟨 | Mesmo `DAILY_TARGET_MIN = 480` hardcoded (`AnalyticsCard.tsx:23`) |
| Regras de compensação (tetos, prazo, severidade) | `src/components/ponto/CompensationRulesCard.tsx:26` | `useShiftConfig` → `time_configurations` (`src/hooks/ponto/useShiftConfig.ts:109`), consumido em `CompensationRulesCard.tsx:28,37-42`; avaliação em `evaluateCompensation` | `src/pages/ponto/HistoryTab.tsx:21` | ✅ | Único card do bloco que respeita a configuração persistida; janela `fromISO` de 6 meses é literal (`:31`) |
| Insights de IA sobre o banco de horas | `src/components/ponto/AiInsightsCard.tsx:58` | Edge function `ponto-insights` — `AiInsightsCard.tsx:108` (pasta existe: `supabase/functions/ponto-insights`) | `src/pages/ponto/HistoryTab.tsx:23` | 🟨 | Meta hardcoded `DAILY_TARGET_MIN = 480` e janela `WINDOW_DAYS = 30` (`:16-17`); o payload enviado à IA (`:97-107`) carrega esses números, então a análise herda a divergência com `time_configurations`. Resultado não é persistido — some ao trocar de aba (`:61`) |
| Conformidade CLT (interjornada/intervalo/jornada) | `src/components/ponto/CltComplianceCard.tsx:20` | `analyzeCltCompliance(entries)` — cálculo puro no cliente (`:21`) | `src/pages/ponto/HistoryTab.tsx:24` | ✅ | Limites 11h/1h/10h aparecem como texto fixo na descrição (`:42-43`); lista trunca em 8 violações sem indicar o resto (`:74`) |
| Solicitar ajuste de ponto | `src/components/ponto/NewAdjustmentDialog.tsx:42` | `time_adjustments` insert via `createAdjustment` — `src/hooks/ponto/useTimeAdjustments.ts:90` | `src/pages/ponto/AdjustmentsTab.tsx:27` | ✅ | — |
| Listar minhas solicitações (com diff original→solicitado) | `src/components/ponto/AdjustmentsList.tsx:41` | `time_adjustments` + join manual com `time_entries` — `src/hooks/ponto/useTimeAdjustments.ts:53,66` | `src/pages/ponto/AdjustmentsTab.tsx:36` | ✅ | — |
| Aprovar/rejeitar ajustes (gestor) | `src/components/ponto/ManagerAdjustmentsQueue.tsx:16` | `useManagerAdjustments` → `time_adjustments` (`useTimeAdjustments.ts:134`) e, na aprovação, insert em `time_entries` (`useTimeAdjustments.ts:181`) | `src/pages/ponto/ManagerTab.tsx:9` | ✅ | Fecha o fio: aprovação materializa a marcação |
| Solicitar/cancelar ausência (colaborador) | `src/components/ponto/AbsencesCard.tsx:39` | Tabela `absences` — `src/hooks/ponto/useAbsences.ts:103,143,162` | `src/pages/ponto/AdjustmentsTab.tsx:40` | ✅ | — |
| Aprovar/rejeitar ausência (gestor) | `src/components/ponto/ManagerAbsencesQueue.tsx:30` | `useManagerAbsences` → `absences` (`src/hooks/ponto/useManagerAbsences.ts:64`); decisão via `reviewAbsence` → `absences` update + RPC `notify_user` (`useAbsences.ts:170,200`) | `src/pages/ponto/ManagerTab.tsx:10` | ✅ | — |
| Feriados / calendário (listar, criar, remover) | `src/components/ponto/HolidaysCard.tsx:22` | Tabela `holidays` — `src/hooks/ponto/useHolidays.ts:26,65,76` | `src/pages/ponto/SettingsTab.tsx:17` | 🟨 | **Bug de refetch**: para forçar recarga o componente concatena o contador na data — `useHolidays(fromISO + "#" + reloadKey, toISO)` (`HolidaysCard.tsx:43-46`); esse valor vai direto para `.gte("date", fromISO)` (`useHolidays.ts:27`). Além disso o hook descarta o `error` (`useHolidays.ts:24` desestrutura só `data`), então uma falha vira lista vazia silenciosa. Efeito: após criar/remover, `displayed = fresh` (`HolidaysCard.tsx:47`) pode ficar vazio sem qualquer aviso. Também há **duas** instâncias do hook montadas o tempo todo (`:34` e `:43`) |
| Configuração de turno e regras de compensação | `src/components/ponto/ShiftConfigCard.tsx:18` | `useShiftConfig` → `time_configurations` (leitura `useShiftConfig.ts:109`, gravação via `save` em `ShiftConfigCard.tsx:50`) | `src/pages/ponto/SettingsTab.tsx:13` | ✅ | Campos ficam `disabled` para não-admin (`:105,118,130,146,157,168`) — é regra de negócio, não `disabled` fixo |
| Espelho de ponto assinado (PDF + hash SHA-256) | `src/components/ponto/SignedMirrorCard.tsx:46` | Tabelas `time_entries`, `absences`, `holidays`, `profiles` — `SignedMirrorCard.tsx:65,69,72,74`; meta de `useShiftConfig` (`:93`) | `src/pages/ponto/SettingsTab.tsx:15` | ✅ | Mês inteiro é montado no cliente (`:99-143`) e o hash é calculado no navegador (`:154`) — não há registro do espelho emitido no banco |
| Verificador de integridade do espelho | `src/components/ponto/MirrorVerifierCard.tsx:42` | Tabela `time_entries` — `MirrorVerifierCard.tsx:72` | `src/pages/ponto/SettingsTab.tsx:16` | ✅ | O payload canônico é **duplicado** entre emissor (`SignedMirrorCard.tsx:149-153`) e verificador (`MirrorVerifierCard.tsx:85-89`); os próprios comentários (`MirrorVerifierCard.tsx:80-83`) admitem que a sincronia é manual — divergir uma vez invalida todos os PDFs já emitidos |
| Relatório mensal em CSV | `src/components/ponto/MonthlyReportCard.tsx:34` | Tabelas `time_entries`, `absences`, `holidays` — `MonthlyReportCard.tsx:55,62,69`; meta de `useShiftConfig` (`:92`) | `src/pages/ponto/SettingsTab.tsx:14` | ✅ | Toda a consolidação diária/mensal é recomputada no cliente (`:113-205`), duplicando a lógica de `SignedMirrorCard.tsx:99-143` |
| Heatmap de assiduidade da equipe | `src/components/ponto/TeamAttendanceHeatmap.tsx:48` | `useTeamAttendance` → `profiles` + `time_entries` com agregação no cliente (`src/hooks/ponto/useTeamAttendance.ts:31,45,53`) | `src/pages/ponto/ManagerTab.tsx:8` | 🟨 | `DAILY_TARGET_MIN = 480` hardcoded (`TeamAttendanceHeatmap.tsx:9`) e legenda "Meta diária: 8h" fixa (`:177`); a agregação por colaborador×dia é feita no navegador sobre todas as marcações do período — deveria ser RPC |
| Histórico de alertas de compensação (admin) | `src/components/ponto/CompensationAlertsHistoryCard.tsx:86` | Tabela `compensation_alert_log` (`:124`) + `profiles` em segunda query (`:146`); reenvio via RPC `resend_compensation_alert` (`:163`) | `src/pages/ponto/SettingsTab.tsx:18` | ✅ | Limite fixo de 200 linhas (`:127`) com contadores e tendência calculados sobre esse recorte (`:224-247`) — os números do cabeçalho ("críticos/atenção/ok", `:265`) descrevem só as 200 últimas, não o período |
| Drill-down de alertas por usuário | `src/components/ponto/CompensationAlertsUserDialog.tsx:27` | RPC `get_compensation_alerts_by_user` — `src/hooks/useCompensationAlertsByUser.ts:40` | `CompensationAlertsHistoryCard.tsx:430` | ✅ | — |

---

## Relatórios e Status — tabela de evidência

| Funcionalidade | Componente (arquivo:linha) | Fonte de dados (RPC/tabela + arquivo:linha) | Montado por (arquivo:linha) | Classificação | O que falta |
|---|---|---|---|---|---|
| Filtros do dashboard de desenvolvimento (período/depto/responsável + sync URL) | `src/components/reports/DevDashboardFilters.tsx:76` | Não consulta: emite `DevReportFilters` via `onChange` (`:120-125`) para `useDevelopmentReport` | `src/pages/RelatorioDesenvolvimento.tsx:93` (re-export em `src/components/reports/index.ts:1`; rota em `src/App.tsx:112`) | ✅ | — |
| KPIs de desenvolvimento | `src/components/reports/DevDashboardKPIs.tsx:10` | `kpis` calculado no cliente — `src/hooks/useDevelopmentReport.ts:157` sobre `training_enrollments` (`:87`) e `pdi_actions` (`:94`) | `src/pages/RelatorioDesenvolvimento.tsx:110` | ✅ | Componente é puramente apresentacional; a agregação (taxa média, atrasadas) roda no navegador |
| Gráfico de conclusões por mês | `src/components/reports/CompletionsTrendChart.tsx:10` | `completionsByMonth` — `useDevelopmentReport.ts:190` | `src/pages/RelatorioDesenvolvimento.tsx:112` | ✅ | Tem tabela `sr-only` equivalente (`:59-69`) — acessibilidade ok |
| Gráfico top-5 responsáveis | `src/components/reports/TopOwnersChart.tsx:10` | `topOwners` — `useDevelopmentReport.ts:217` | `src/pages/RelatorioDesenvolvimento.tsx:113` | ✅ | — |
| Gráfico por departamento | `src/components/reports/DepartmentBreakdownChart.tsx:10` | `byDepartment` — `useDevelopmentReport.ts:243` | `src/pages/RelatorioDesenvolvimento.tsx:114` | ✅ | — |
| Pizza de status das ações PDI | `src/components/reports/PdiActionStatusPieChart.tsx:16` | `pdiStatus` — `useDevelopmentReport.ts:268` | `src/pages/RelatorioDesenvolvimento.tsx:115` | ✅ | — |
| Checklist de teste manual de realtime | `src/components/status/RealtimeTestChecklist.tsx:121` | Nenhuma: os 8 passos são um array literal (`:18-85`); progresso em `localStorage` sob a chave `hr:realtime-test-checklist` (`:8,102-119`) | `src/pages/Status.tsx:33` (rota admin em `src/App.tsx:117`) | 🟨 | Nenhum passo é verificado automaticamente — é roteiro estático marcado à mão. O progresso não é persistido no banco (some ao trocar de navegador) e não há vínculo com o monitor real (`src/pages/status/useRealtimeMonitor.ts`), que já expõe os estados dos canais que o checklist pede para conferir a olho |

---

## Dado fictício / hardcoded encontrado (lista com arquivo:linha)

**Nada aleatório e nada falsificado como se fosse do banco.** `Math.random`, `TODO`, `FIXME`,
`mock` e "em breve" não ocorrem no escopo. O que existe é: (a) uma simulação explícita de dado
ausente, (b) uma linha sintetizada no cliente e (c) constantes de negócio literais.

**Dado sintetizado / simulado**

1. `src/components/audit/RateLimitHitsSummaryCard.tsx:20-25` — `simulateMissingProfile` reescreve
   o registro real removendo `recipient_name` e `recipient_email` para exercitar o fallback de
   UUID; botão em `:284-293`. Ferramenta de teste dentro de uma tela de auditoria de produção.
2. `src/hooks/useCleanupDiagnostics.ts:150-152` (renderizado por
   `cleanup-diagnostics/RunCleanupCard.tsx:74-87`) — após "Executar", as linhas exibidas têm
   `id: ""` e `created_at: new Date().toISOString()` gerados no navegador, não vindos do log.

**Constantes de negócio literais (divergem ou podem divergir do que está configurado)**

3. `src/components/ponto/HoursBankCard.tsx:12` — `DAILY_TARGET_MIN = 480`.
4. `src/components/ponto/AnalyticsCard.tsx:23` — `DAILY_TARGET_MIN = 480`.
5. `src/components/ponto/AiInsightsCard.tsx:16-17` — `DAILY_TARGET_MIN = 480`, `WINDOW_DAYS = 30`.
6. `src/components/ponto/TeamAttendanceHeatmap.tsx:9` — `DAILY_TARGET_MIN = 480` e legenda fixa em `:177`.
   → Nos quatro casos existe `config.workMinutesPerDay` persistido e usado por
   `src/components/ponto/CompensationRulesCard.tsx:51`, `MonthlyReportCard.tsx:92` e
   `SignedMirrorCard.tsx:93`. A mesma página (`HistoryTab`) mostra cards que podem discordar.
7. `src/components/ponto/HoursBankCard.tsx:79` — texto "meta diária de 8h".
8. `src/components/ponto/CltComplianceCard.tsx:42-43` — "11h / 1h / 10h" como texto fixo.
9. `src/components/ponto/CompensationRulesCard.tsx:31` — janela de 6 meses literal para o `fromISO`.

**Rótulos/limiares de observabilidade literais**

10. `src/components/audit/AnalyzeHotTablesCard.tsx:10-12` — nome do job, janela de 7 dias e stale de 8 dias.
11. `src/components/audit/AnalyzeHotTablesCard.tsx:117` — "domingos 03:15 UTC" como fallback de agenda,
    mesmo com `job.schedule` disponível no payload.
12. `src/components/audit/CleanupIndexComparisonCard.tsx:332` — nome do índice `idx_nrl_window_start` no título.
13. `src/components/audit/cleanup-diagnostics/PlanSummary.tsx:35-36` — lista de índices esperados no texto.
14. `src/components/audit/CleanupRecentDurationCard.tsx:166` — "O cron roda a cada 5 min".
15. `src/components/audit/RateLimitHitsTab.tsx:147` — "excederam 20 notificações/minuto".
16. `src/components/audit/SlowQueriesCard.tsx:12-13` — `TOTAL_WARN_MS = 1000`, `MEAN_WARN_MS = 100`.
17. `src/components/audit/DbConnectionsCard.tsx:32` — saturação alerta em 70%.
18. `src/components/audit/CronRunsTab.tsx:39,149` — janela de 60 min fixa no hook e no texto.
19. `src/components/audit/SecurityAlertSettingsCard.tsx:11-17` — `DEFAULTS` e `RANGES` do formulário
    (aceitável: são defaults de UI, o valor efetivo vem de `security_alert_settings`).
20. `src/components/status/RealtimeTestChecklist.tsx:18-85` — os 8 passos do roteiro são conteúdo estático.

**Cálculo no cliente que deveria vir do banco (resumo)**

21. `src/components/audit/JobDetailsSheet.tsx:60-65,80-99` — p95 e taxa de sucesso.
22. `src/components/audit/JobHistoryView.tsx:41-45,141-170` — p95 e delta período atual×anterior.
23. `src/components/audit/CronRunsTab.tsx:95-102` — % succeeded e duração média.
24. `src/components/audit/CleanupRecentDurationCard.tsx:66-78` — média/p95/máximo.
25. `src/components/audit/CleanupHealthCard.tsx:22-41` — totais e média por tabela sobre 100 linhas.
26. `src/components/audit/SlowQueriesCard.tsx:23-27` e `DbStorageCard.tsx:19-22` — somatórios e proporções.
27. `src/components/ponto/MonthlyReportCard.tsx:113-205` e `SignedMirrorCard.tsx:99-143` — consolidação
    mensal duplicada em dois componentes.
28. `src/components/ponto/CompensationAlertsHistoryCard.tsx:127,224-247` — contadores e tendência
    sobre as 200 últimas linhas; join com `profiles` feito em segunda query no cliente (`:145-150`).

**Riscos de correção observados (não são hardcode, mas afetam o comportamento)**

29. `src/components/audit/AuditLogTab.tsx:78-88` — `useEffect` com dependência `f`, que é o objeto
    retornado por `useAuditLogFilters()` e recriado a cada render (`useAuditLogFilters.ts:143-164`):
    o efeito chama `setSearchParams` a cada render. Risco de laço de atualização.
30. `src/components/audit/RateLimitHitsSummaryCard.tsx:28-32` — `void reload()` dentro de `useMemo`.
31. `src/components/ponto/HolidaysCard.tsx:43-47` — chave de refetch concatenada na data enviada ao
    filtro `.gte("date", …)` (`src/hooks/ponto/useHolidays.ts:27`), com o `error` da query descartado
    (`useHolidays.ts:24`).

---

## Componentes sem consumidor — com prova do grep

**Nenhum.** Todos os 73 arquivos do escopo têm pelo menos um consumidor de produção
(página, componente pai ou re-export usado por página). Os comandos abaixo foram executados na
raiz do repositório; a saída completa cobriu os 73 arquivos e está resumida a seguir.

```bash
# padrão 1 — uso em JSX + import nomeado + qualquer menção
for n in <cada símbolo exportado do escopo>; do
  grep -rn "\b$n\b" src --include=*.tsx --include=*.ts | grep -v "<o próprio arquivo>"
done

# padrão 2 — re-export por barrel
grep -rn "components/reports\"" src
```

Resultado (consumidor mais externo de cada raiz do escopo):

| Componente raiz | Prova do consumidor |
|---|---|
| `AuditLogTab` | `src/pages/Configuracoes.tsx:21` (import lazy) e `:136` (`<AuditLogTab />`) |
| `RateLimitHitsTab` | `src/pages/Configuracoes.tsx:23,137` |
| `CronRunsTab` | `src/pages/Configuracoes.tsx:24,139` |
| `CronJobsTab` | `src/pages/Configuracoes.tsx:25,138` |
| `JobHistoryView` | `src/pages/Configuracoes.tsx:26,106` |
| `CleanupDiagnosticsView` | `src/pages/Configuracoes.tsx:27,108` |
| `SurveyDateDiagnosticsView` | `src/pages/Configuracoes.tsx:28,110` |
| `SecurityAlertSettingsCard` | `src/pages/Configuracoes.tsx:22,113` |
| `AnalyzeHotTablesCard`, `SlowQueriesCard`, `DbStorageCard`, `DbConnectionsCard`, `JobDetailsSheet` | `src/components/audit/CronJobsTab.tsx:131,323,324,325,314` |
| `SecurityAuditActorDialog`, `AuditDetailsDialog`, `AuditFiltersBar`, `AuditTable`, `AuditPagination`, `useAuditLogFilters`, `useDebounced` | `src/components/audit/AuditLogTab.tsx:207,202,139,184,191,25,29` |
| `ChangeSummary`, `PersonBlock` | `src/components/audit/audit-log/AuditDetailsDialog.tsx:68,37` |
| `PersonCell`, `actionBadge` | `src/components/audit/audit-log/AuditTable.tsx:70,72` **e** `src/components/audit/rate-limit-hits/RateLimitTable.tsx:31` |
| `constants.ts` (audit-log) | `AuditFiltersBar.tsx:8`, `AuditPagination.tsx:10`, `PersonCells.tsx:3`, `useAuditLogFilters.ts:4` |
| `CleanupIndexComparisonCard`, `CleanupRecentDurationCard`, `CleanupHealthCard`, `ExplainCaptureCard`, `RunCleanupCard`, `ExplainHistoryCard`, `PlanSummary`, `CompareView` | `src/components/audit/CleanupDiagnosticsView.tsx:92,93,94,96,105,107,124,134` |
| `format.ts` (cleanup-diagnostics) | `CompareView.tsx:3`, `ExplainCaptureCard.tsx:9`, `ExplainHistoryCard.tsx:12`, `PlanSummary.tsx:4`, `RunCleanupCard.tsx:11`, `CleanupDiagnosticsView.tsx:22` |
| `RateLimitHitsSummaryCard`, `RateLimitFiltersBar`, `RateLimitTable`, `RateLimitPagination`, `AlertSinceBanner`, `useRateLimitFilters` | `src/components/audit/RateLimitHitsTab.tsx:138,180,223,224,177,33` |
| `constants.ts` (rate-limit-hits) | `RateLimitHitsTab.tsx:12-20`, `RateLimitFiltersBar.tsx:6`, `RateLimitPagination.tsx:11`, `useRateLimitFilters.ts:5` |
| `HoursBankCard`, `CompensationRulesCard`, `AnalyticsCard`, `AiInsightsCard`, `CltComplianceCard`, `PontoHistoryTable` | `src/pages/ponto/HistoryTab.tsx:20,21,22,23,24,33` |
| `NewAdjustmentDialog`, `AdjustmentsList`, `AbsencesCard` | `src/pages/ponto/AdjustmentsTab.tsx:27,36,40` |
| `TeamAttendanceHeatmap`, `ManagerAdjustmentsQueue`, `ManagerAbsencesQueue` | `src/pages/ponto/ManagerTab.tsx:8,9,10` |
| `ShiftConfigCard`, `MonthlyReportCard`, `SignedMirrorCard`, `MirrorVerifierCard`, `HolidaysCard`, `CompensationAlertsHistoryCard` | `src/pages/ponto/SettingsTab.tsx:13,14,15,16,17,18` |
| `CompensationAlertsUserDialog` | `src/components/ponto/CompensationAlertsHistoryCard.tsx:430` |
| `LocationCard` | `src/pages/ponto/PunchCard.tsx:89` |
| `PontoHistoryFilters`, `PontoHistoryTotals`, `PontoHistoryChart`, `PontoHistoryTableView`, `PontoHistoryPagination` | `src/components/ponto/PontoHistoryTable.tsx:254,272,275,284,299` |
| `PontoHistoryRow` | `src/components/ponto/history/PontoHistoryTable.tsx:95` |
| `DevDashboardFilters`, `DevDashboardKPIs`, `CompletionsTrendChart`, `TopOwnersChart`, `DepartmentBreakdownChart`, `PdiActionStatusPieChart` | re-export em `src/components/reports/index.ts:1-6` → import em `src/pages/RelatorioDesenvolvimento.tsx:11-17`, uso em `:93,110,112,113,114,115` |
| `RealtimeTestChecklist` | `src/pages/Status.tsx:3,33` |

Todas as páginas citadas estão roteadas: `src/App.tsx:112` (`/relatorios/desenvolvimento`),
`:113` (`/configuracoes/*`), `:117` e `:119` (`/status`, `/realtime-status`), `:122` (`/ponto`).

Nota de cobertura de testes (só como sinal de vida adicional, não como prova de montagem):
`src/test/regressions/analyze-hot-tables-card.test.tsx`, `audit-log-reload-and-reset.test.tsx`,
`db-storage-card.test.tsx`, `slow-queries-card.test.tsx`, `job-history-view.test.tsx`.

---

## RPCs referenciadas neste escopo (lista simples de nomes)

Nomes extraídos do código chamado pelos componentes auditados (via `supabase.rpc("…")` ou
`typedRpc("…")` nos hooks consumidos, e uma chamada direta em componente).
**Não foi verificado se existem nas migrations** — isso cabe a outro agente.

- `get_security_audit_log` — `src/hooks/useSecurityAuditLog.ts:77` (usado por `AuditLogTab.tsx:67`)
- `get_security_audit_by_actor` — `src/hooks/useSecurityAuditByActor.ts:46` (usado por `SecurityAuditActorDialog.tsx:32`)
- `update_security_alert_settings` — `src/hooks/useSecurityAlertSettings.ts:68` (usado por `SecurityAlertSettingsCard.tsx:84`)
- `get_cron_jobs_status` — `src/hooks/useCronJobs.ts:31` (usado por `CronJobsTab.tsx:41`, `JobHistoryView.tsx:130`, `AnalyzeHotTablesCard.tsx:29`)
- `get_cron_run_details` — `src/hooks/useCronRuns.ts:31` (usado por `CronRunsTab.tsx:39`)
- `get_cron_job_history` — `src/hooks/useCronJobHistory.ts:32` (usado por `JobDetailsSheet.tsx:73`, `JobHistoryView.tsx:131`)
- `get_slow_queries` — `src/hooks/useSlowQueries.ts:37` (usado por `SlowQueriesCard.tsx:21`)
- `get_db_storage_stats` — `src/hooks/useDbStorageStats.ts` (usado por `DbStorageCard.tsx:17`)
- `get_db_connections_stats` — `src/hooks/useDbConnectionsStats.ts` (usado por `DbConnectionsCard.tsx:15`)
- `get_rate_limit_hits` — `src/hooks/useRateLimitHits.ts:79` (usado por `RateLimitHitsTab.tsx:41`)
- `get_rate_limit_hit_types` — `src/hooks/useRateLimitHitTypes.ts:25` (usado por `RateLimitHitsTab.tsx:50`)
- `get_rate_limit_hits_summary` — `src/hooks/useRateLimitHitsSummary.ts:43` (usado por `RateLimitHitsSummaryCard.tsx:19`)
- `get_cleanup_run_log` — `src/hooks/useCleanupRunLog.ts:30` **e** `src/hooks/useCleanupDiagnostics.ts` (usados por `CleanupHealthCard.tsx:20` e `CleanupDiagnosticsView.tsx:37`)
- `get_cleanup_recent_runs` — `src/hooks/useCleanupRecentRuns.ts:28` (usado por `CleanupRecentDurationCard.tsx:63`)
- `get_cleanup_explain_log` — `src/hooks/useCleanupDiagnostics.ts:105` (usado por `CleanupDiagnosticsView.tsx:38`, `CleanupRecentDurationCard.tsx:64`)
- `explain_cleanup_rate_limits` — `src/hooks/useCleanupDiagnostics.ts:118` (acionado por `CleanupDiagnosticsView.tsx:59` ← `ExplainCaptureCard.tsx:57`)
- `run_cleanup_rate_limits_logged` — `src/hooks/useCleanupDiagnostics.ts:140` (acionado por `CleanupDiagnosticsView.tsx:69` ← `RunCleanupCard.tsx:36`)
- `compare_cleanup_duration_around_index` — `src/hooks/useCleanupIndexComparison.ts` (usado por `CleanupIndexComparisonCard.tsx:316`)
- `get_cleanup_job_runs` — `src/hooks/useCleanupIndexComparison.ts` (usado por `CleanupIndexComparisonCard.tsx:316`)
- `resend_compensation_alert` — chamada direta em `src/components/ponto/CompensationAlertsHistoryCard.tsx:163`
- `get_compensation_alerts_by_user` — `src/hooks/useCompensationAlertsByUser.ts:40` (usado por `CompensationAlertsUserDialog.tsx:30`)
- `notify_user` — `src/hooks/ponto/useAbsences.ts:200`, disparada pela aprovação em `ManagerAbsencesQueue.tsx:38`

Edge function (não é RPC, mas é dependência de backend do escopo):

- `ponto-insights` — `supabase.functions.invoke("ponto-insights")` em `src/components/ponto/AiInsightsCard.tsx:108` (diretório `supabase/functions/ponto-insights` existe no repositório)

Tabelas consultadas **diretamente por componentes do escopo** (sem passar por hook):

- `compensation_alert_log` e `profiles` — `CompensationAlertsHistoryCard.tsx:124,146`
- `time_entries` — `MirrorVerifierCard.tsx:72`, `MonthlyReportCard.tsx:55`, `SignedMirrorCard.tsx:65`
- `absences` — `MonthlyReportCard.tsx:62`, `SignedMirrorCard.tsx:69`
- `holidays` — `MonthlyReportCard.tsx:69`, `SignedMirrorCard.tsx:72`
- `profiles` — `SignedMirrorCard.tsx:74`
- `climate_surveys` — via `src/hooks/useSurveyDateDiagnostics.ts:36` (`SurveyDateDiagnosticsView.tsx:28`)

---

## Cobertura declarada

**Li 73 de 73 arquivos do escopo** (100%), na íntegra:

- `src/components/audit/` — **39/39**: 18 na raiz + `audit-log/` (9) + `cleanup-diagnostics/` (6) + `rate-limit-hits/` (6).
- `src/components/ponto/` — **26/26**: 20 na raiz + `history/` (6).
- `src/components/reports/` — **7/7** (6 componentes + `index.ts`).
- `src/components/status/` — **1/1**.

Arquivos fora do escopo foram abertos **apenas como evidência de consumo ou de fonte de dados**
(`src/pages/Configuracoes.tsx`, `src/pages/Status.tsx`, `src/pages/RelatorioDesenvolvimento.tsx`,
`src/pages/Ponto.tsx`, `src/pages/ponto/*`, `src/App.tsx` e os hooks citados) — não foram
auditados nem classificados.
