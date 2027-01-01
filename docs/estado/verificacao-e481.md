# Verificação E481 — autosserviço do colaborador (My Place → People Hub)

Data: 2026-01-01. Branch: `copilot/feat-atestado-anexo-e481-270101-0347`.

## 1. O que a etapa pede

Levar ao People Hub todo o autosserviço que hoje só o My Place (`~/projetos/My_Place_V2`, leitura) oferece ao colaborador,
começando por **atestado enviado pelo celular com anexo**, e recebido pelo DP com o arquivo. A lista fechada de telas/ações
do My Place foi levantada pelo menu do colaborador e por todas as rotas de `src/App.tsx`.

## 2. Lista fechada (item | arquivo e rota no My Place | arquivo e rota no People Hub | teste | situação)

| # | Item | My Place (arquivo e rota) | People Hub (arquivo e rota) | Teste | Situação |
|---|---|---|---|---|---|
| 1 | Atestados & afastamentos (envio pelo celular com foto/PDF; DP valida/recusa) | `src/pages/Atestados.tsx` `/atestados` | `src/pages/Atestados.tsx` + `pages/atestados/MyCertificatesTab.tsx` + `pages/atestados/ReviewQueue.tsx` + `hooks/atestados/*` `/atestados`; `supabase/migrations/20270108090000_medical_certificates.sql` | `src/test/regressions/e481-atestados.test.tsx` (25) + `e481-atestados-ui.test.tsx` (17) + `routes-smoke.test.tsx` | **portado** (nesta PR) |
| 2 | Ponto (bater/bater, espelho) | `src/pages/Ponto.tsx` `/ponto` | `src/pages/Ponto.tsx` `/ponto` | `src/test/regressions/routes-smoke.test.tsx`; `ponto-geo-status-badge`; `ponto-ai-insights-session`; `src/hooks/ponto/__tests__/*` | **já coberto** |
| 3 | Férias / ausências (solicitar, aprovar) | `src/pages/Ferias.tsx` `/ferias` | `src/pages/AusenciasWorkflow.tsx` `/ausencias` | `src/pages/__tests__/AusenciasWorkflow.test.tsx`; `pages-with-app-layout.test.tsx` | **já coberto** (rota própria `/ausencias`) |
| 4 | Meu perfil | `src/pages/Perfil.tsx` `/perfil` | `src/pages/MeuPerfil.tsx` `/meu-perfil` | `profile-avatar-remove.test.tsx`; `lgpd-privacy-tab.test.tsx`; `routes-navigation.test.tsx` | **já coberto** |
| 5 | Metas & OKRs | `src/pages/Metas.tsx` `/metas` | `src/pages/Metas.tsx` `/metas/*` | `routes-smoke.test.tsx`; `protected-route-roles.test.tsx` | **já coberto** |
| 6 | Clima organizacional | `src/pages/Clima.tsx` `/clima` | `src/pages/Clima.tsx` `/clima/*` | `routes-smoke.test.tsx`; `clima-*` (6) | **já coberto** |
| 7 | Feedback 360 / feedback | `src/pages/Feedback360.tsx` `/feedback-360` | `src/pages/Feedback.tsx` `/feedback/*` | `routes-smoke.test.tsx` | **já coberto** |
| 8 | Treinamentos & certificações | `src/pages/Treinamentos.tsx` `/treinamentos` | `src/pages/Treinamentos.tsx` `/treinamentos/*` + `TreinamentosVisaoGeral.tsx` `/treinamentos/visao-geral` | `routes-smoke.test.tsx`; `training-*` | **já coberto** |
| 9 | Notificações | `src/pages/Notificacoes.tsx` `/notificacoes` | `src/pages/Notificacoes.tsx` `/notificacoes` | `routes-smoke.test.tsx`; `notificacoes-*` | **já coberto** |
| 10 | Histórico de notificações | `src/pages/NotificacaoHistorico.tsx` `/notificacoes/historico` | `src/pages/NotificacoesHistorico.tsx` `/notificacoes/historico` | `routes-smoke.test.tsx` | **já coberto** |
| 11 | Configurações (organização/notificações) | `src/pages/AdminConfiguracoes.tsx` `/admin/configuracoes` | `src/pages/Configuracoes.tsx` `/configuracoes/*` (+ `Organizacao.tsx` `/configuracoes/organizacao`) | `routes-smoke.test.tsx`; `organization-settings-tab`; `notifications-tab-disabled` | **já coberto** (parcial — ver item 33) |
| 12 | Dashboard / Início | `src/pages/Home.tsx` `/` | `src/pages/Dashboard.tsx` `/` e `/dashboard` | `routes-smoke.test.tsx`; `dashboard-*` | **já coberto** |
| 13 | Relatórios gerenciais | `src/pages/AdminRelatorios.tsx` `/admin/relatorios` | `src/pages/ReportRunner.tsx` `/admin/relatorios/:code` | `pages-with-app-layout.test.tsx` | **já coberto** (admin) |
| 14 | Integrações externas | `src/pages/AdminIntegracoes.tsx` `/admin/integracoes` | `src/pages/AdminIntegracoes.tsx` `/admin/integracoes` | `src/pages/__tests__/AdminIntegracoes.test.tsx` | **já coberto** (admin) |
| 15 | Holerites (colaborador ver) | `src/pages/Holerites.tsx` `/holerites` | — | — | **em aberto** |
| 16 | Solicitações | `src/pages/Solicitacoes.tsx` `/solicitacoes` | — | — | **em aberto** |
| 17 | Vales | `src/pages/Vales.tsx` `/vales` | — | — | **em aberto** |
| 18 | Documentos | `src/pages/Documentos.tsx` `/documentos` | — | — | **em aberto** |
| 19 | FAQ | `src/pages/FAQ.tsx` `/faq` | — | — | **em aberto** |
| 20 | Calculadoras (férias / 13º) | `src/pages/Calculadoras.tsx` `/calculadoras` | — | — | **em aberto** |
| 21 | Trilhas de aprendizagem | `src/pages/Trilhas.tsx` `/trilhas` | — | — | **em aberto** |
| 22 | Empréstimos | `src/pages/Emprestimos.tsx` `/emprestimos` | — | — | **em aberto** |
| 23 | Justificativas | `src/pages/Justificativas.tsx` `/justificativas` | — | — | **em aberto** |
| 24 | Central de ideias | `src/pages/Ideias.tsx` `/ideias` | — | — | **em aberto** |
| 25 | Reembolsos | `src/pages/Reembolsos.tsx` `/reembolsos` | — | — | **em aberto** |
| 26 | Pesquisa de desligamento | `src/pages/ExitInterview.tsx` `/exit-interview` | — | — | **em aberto** |
| 27 | Onboarding | `src/pages/Onboarding.tsx` `/onboarding` | — | — | **em aberto** |
| 28 | Reservas de salas e recursos | `src/pages/Reservas.tsx` `/reservas` | — | — | **em aberto** |
| 29 | Central de chamados | `src/pages/Chamados.tsx` `/chamados` | — | — | **em aberto** |
| 30 | Políticas corporativas | `src/pages/Politicas.tsx` `/politicas` | — | — | **em aberto** |
| 31 | EPIs | `src/pages/Epis.tsx` `/epis` | — | — | **em aberto** |
| 32 | Patrimônio (meus ativos) | `src/pages/Patrimonio.tsx` `/patrimonio` | — | — | **em aberto** |
| 33 | Viagens corporativas | `src/pages/Viagens.tsx` `/viagens` | — | — | **em aberto** |
| 34 | Assinatura de documentos | `src/pages/Assinaturas.tsx` `/assinaturas` | — | — | **em aberto** |
| 35 | Preferências de notificação | `src/pages/NotificacaoPreferencias.tsx` `/notificacoes/preferencias` | `src/components/configuracoes/NotificationsTab.tsx` (controles desabilitados: "Ainda não é possível alterar estas preferências") | `notifications-tab-disabled.test.tsx` | **em aberto** (tela existe, ação não funciona) |
| 36 | Calendário corporativo | `src/pages/Calendario.tsx` `/calendario` (`fn_calendario_mes`) | `src/pages/Agenda.tsx` `/agenda` | `routes-smoke.test.tsx` | **a confirmar** — a rota existe no PH; conferir se cobre os mesmos eventos do My Place |
| 37 | Business Intelligence | `src/pages/BusinessIntelligence.tsx` `/bi` | `src/pages/PeopleAnalytics.tsx` `/analytics` | (sem teste específico achado) | **a confirmar** |
| 38 | Kudos / reconhecimento | `src/pages/Kudos.tsx` `/kudos` | `src/pages/Reconhecimento.tsx` `/reconhecimento` | (sem teste específico achado) | **a confirmar** |
| 39 | Sucessão (só admin/gestor no My Place? conferir) | — | `src/pages/Sucessao.tsx` `/sucessao` | (sem teste achado) | extra do PH |

Itens do bloco admin do My Place (`/admin`, `/admin/locais`, `/admin/aproximacoes`, `/admin/usuarios`, `/admin/holerites`,
`/admin/auditoria`, `/admin/rate-limits`, `/admin/notif-templates`) não fazem parte do autosserviço do colaborador e ficam
para as etapas próprias do DP/admin. Também existem no PH itinerários extras que o My Place não tem: One-on-one
`/one-on-one/*`, PDI `/pdi`, Plano de carreira `/plano-carreira`, Avaliação `/avaliacao/*`, Status `/status`.

## 3. Situação (resumo)

- **Portado nesta PR:** 1 item (Atestados & afastamentos).
- **Já coberto no People Hub:** 13 itens (com arquivo, rota e teste automático que passa).
- **Em aberto:** 21 itens (sem equivalente no PH, ou equivalente com ação desabilitada).
- **A confirmar:** 3 itens (rota equivalente existe no PH, falta confirmar cobertura funcional e teste).

A etapa E481 só fecha com **0 itens em aberto** (§7). A PR desta etapa entrega o atestado funcional ponta a ponta
(colaborador pelo celular → banco → fila do DP → validação/recusa → aviso ao colaborador) e **não publica PROVA**
enquanto o restante da lista estiver em aberto. O restante seguirá em PRs menores na mesma ordem do coordenador (§9:
"Muitos itens a portar: comece pelo atestado e entregue em PRs menores. Não publique PROVA enquanto houver item em aberto.").

## 4. Decisões de negócio (§4) para o atestado

| Pergunta | Decisão | Motivo |
|---|---|---|
| Tamanho máximo do arquivo | 5 MB | Cabe uma foto de celular ou PDF reduzido; o validador recusa com mensagem clara acima disso |
| Formatos aceitos | JPG, PNG, WEBP, PDF | Foto de câmera ou documento digitalizado |
| Quem valida | Papel `admin` ou `gestor` (fila "Fila do DP") | O People Hub não tem papel DP/RH separado em `app_role`; admin e gestor já operam o RH |
| Efeito no ponto/folha | Nenhum automático | Validação manual pelo DP; ajuste de ponto é manual (DOMINIO `03-PESSOAS-E-ACESSOS.md` L1715, L1804) |
| Envio repetido | Bloqueado por `idempotency_key` | Dois toques = um único registro |
| Quem vê o atestado | O próprio autor, o validador (admin/gestor) e o gestor direto do autor | RLS da tabela e do bucket privado `atestados` |
| Tipos de afastamento | Os mesmos 8 do My Place (`medico`, `odontologico`, `acompanhamento`, `maternidade`, `paternidade`, `luto`, `casamento`, `outros`) | Não perder funcionalidade |
| Apagar antes de validar | Colaborador pode cancelar o próprio envio pendente | Evita lixo na fila do DP |
| Aviso ao DP | Notificação in-app para admin/gestor com link `/atestados` | Substitui o aviso que o My Place fazia em `/admin/aproximacoes` |
| Resposta ao colaborador | Notificação in-app ao autor quando o DP valida/recusa, com motivo | A tela do colaborador mostra "Resposta do DP" |

## 5. Limitações honestas

- Supabase de produção estão **pausados por contenção de gastos**: não foi possível subir a aplicação real para capturar
  o celular em 375 px. A tela foi construída para celular (`capture="environment"`, `accept` JPG/PNG/WEBP/PDF, botões
  em largura total) e validada em teste de interface (envio, erro, vazio, fila do DP, validação, recusa com motivo).
- A captura visual em 375 px e o envio real por câmera ficam pendentes da reativação do Supabase/Vercel.
- A migration `20270108090000_medical_certificates.sql` está testada em banco descartável (aplicar → desfazer → reaplicar)
  e **aguarda a marcação de liberação** (`MARCA?`) antes de ir à produção pelo caminho do repo.

## 6. Testes desta PR

- Banco descartável `pgd-psychic-pancake-dcef14a6-3601`: aplicação da migration, suite SQL (idempotência, limites, RLS,
  permissão, notificações, dupla decisão) e rollback (aplicar → desfazer → reaplicar) — ver `~/projetos/_tmp/copilot-e481/`.
- `npx vitest run src/test/regressions/e481-atestados.test.tsx` — 25/25.
- `npx vitest run src/test/regressions/e481-atestados-ui.test.tsx` — 17/17.
- `npx vitest run src/test/regressions/routes-smoke.test.tsx` — verde.
- Typecheck, lint (arquivos tocados) e build — ver saída no commit/PR.

