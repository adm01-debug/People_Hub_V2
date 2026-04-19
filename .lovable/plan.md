
User wants Etapa 10 — final cross-module E2E smoke test of all 8 modules. Browser automation needed → default mode required.

Strategy: stay logged in as adm01 (admin). Visit each route, validate render + 1 happy-path interaction per module + check network/console. Keep destructive actions minimal (no deletes on real data). Reuse existing seed data where possible.

# Plano — Etapa 10: Smoke E2E Cross-Módulo

## Roteiro (1 viewport desktop, sessão admin já ativa)

| # | Módulo | Rota | Validações | Interação |
|---|---|---|---|---|
| 1 | Dashboard | `/` | KPIs carregam (objetivos, feedbacks, 1:1, treinamentos, eNPS), gráficos renderizam, atividades recentes/upcoming preenchidos | nenhuma (read-only) |
| 2 | Metas/OKRs | `/metas` | lista de objetivos, progresso, cards | abrir 1 objetivo + ver KRs |
| 3 | PDI | `/pdi` | timeline + cards de planos | abrir 1 plano |
| 4 | 1:1 | `/one-on-one` | lista de meetings, frequência | abrir 1 meeting (ver tópicos/ações) |
| 5 | Avaliação | `/avaliacao` | ciclos + lista de avaliações | abrir 1 avaliação submitted |
| 6 | Feedback | `/feedback` | lista de feedbacks recebidos/enviados | abrir form (sem submeter) |
| 7 | Clima | `/clima` | KPIs + lista de pesquisas | já validado em loops anteriores — só smoke |
| 8 | Treinamentos | `/treinamentos` | catálogo + matrículas + analytics | abrir 1 training |

## Validações transversais por módulo
- 🟢 Render sem erro (screenshot)
- 🟢 `read_console_logs` sem novos erros 4xx/5xx
- 🟢 `list_network_requests` sem 401/403/500
- 🟢 Tempo de carga razoável (sem requests pendurados)

## Etapa final
- Sumário consolidado: 8 módulos × {render, interação, console, network} = matriz 8×4.
- Lista de bugs/warnings encontrados (se houver) com sugestão de fix.
- Confirmação final de que o sistema está em estado estável end-to-end.

## Modo necessário
Default mode (browser automation, ~16-20 chamadas de browser tool).

## Pós-teste
Pergunto sobre os 3 fixes pendentes (`is_profile_related`, `notifications INSERT`, `survey_participants`) e cleanup da pesquisa "E2E Admin Test".
