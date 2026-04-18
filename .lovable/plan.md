
The user wants me to execute all improvements to reach 10/10 perfection, one at a time, without stopping. Based on context: HR system inspired by Qulture.Rocks, Cloud just activated, no tables yet, no auth yet. The natural next steps are backend integration and feature completion.

Let me lay out a concrete sequential plan covering everything needed to reach a polished, production-ready state.

# Plano: Rumo ao 10/10 — Execução sequencial completa

Vou executar cada etapa abaixo em ordem, sem pausas, sempre com excelência. Cada item entrega uma melhoria visível e funcional.

## Etapa 1 — Autenticação completa
- Página `/auth` com login, cadastro e recuperação de senha
- Tabela `profiles` (id, full_name, role, department, avatar_url)
- Tabela `user_roles` + enum `app_role` (admin, gestor, colaborador)
- Função `has_role()` security definer
- Trigger auto-criação de profile no signup
- `ProtectedRoute` + hook `useAuth`
- Logout no header, avatar real do usuário no sidebar

## Etapa 2 — Schema completo do banco (migrations + RLS)
- `employees` (vinculado a profile)
- `evaluation_cycles`, `evaluations`, `evaluation_ratings`, `competencies`, `questions`
- `objectives`, `key_results`, `key_result_updates`
- `pdi_plans`, `pdi_actions`
- `one_on_ones`, `one_on_one_topics`, `one_on_one_actions`
- `feedbacks` (tipos, público/privado, reactions)
- `climate_surveys`, `survey_questions`, `survey_responses`
- `trainings`, `training_enrollments`, `training_progress`
- RLS adequado em todas (own data + role-based)

## Etapa 3 — Conectar módulo Feedback ao banco real
- Enviar feedback persistido
- Listar feedbacks do feed em tempo real (Realtime)
- Reactions funcionais
- Filtros recebidos/enviados funcionais

## Etapa 4 — Conectar Avaliações ao banco
- Salvar respostas do `EvaluationForm` no banco
- Listar ciclos e avaliações pendentes reais
- Salvar rascunho funcional
- Cálculo de scores agregados

## Etapa 5 — Conectar Metas/OKRs ao banco
- CRUD de objetivos e key results
- Atualização de progresso com histórico
- Gráfico de evolução temporal real

## Etapa 6 — Conectar PDI ao banco
- CRUD de planos e ações
- Marcar ações como concluídas
- Cálculo automático de progresso

## Etapa 7 — Conectar 1:1 ao banco
- Agendamento real
- Pautas colaborativas (gestor + liderado)
- Anotações e ações pós-reunião

## Etapa 8 — Conectar Pesquisa de Clima
- Criação de pesquisas com perguntas customizadas
- Respostas anônimas
- Cálculo real de eNPS, satisfação, engajamento

## Etapa 9 — Conectar Treinamentos
- Catálogo persistido
- Inscrições e progresso por usuário
- Certificados ao concluir

## Etapa 10 — Dashboard com dados reais
- Substituir mocks por queries agregadas
- Widgets dinâmicos por role (admin vê tudo, gestor vê equipe, colaborador vê seus dados)
- Realtime updates

## Etapa 11 — Notificações reais
- Tabela `notifications` + RLS
- Trigger ao criar feedback, agendar 1:1, abrir avaliação
- Badge de contagem real no header
- Realtime no sino de notificações

## Etapa 12 — Polish final
- Estados de loading (Skeletons) em todas listagens
- Estados vazios bonitos (empty states)
- Tratamento de erros com toasts
- Dark mode funcional (toggle real)
- Responsividade mobile revisada (sidebar drawer no mobile)
- Animações de transição entre rotas

## Etapa 13 — Segurança
- Habilitar HIBP (proteção contra senhas vazadas)
- Auditoria de RLS via linter
- Roles aplicados corretamente em todas queries

## Notas técnicas
- Ordem importa: Auth (1) e Schema (2) primeiro, pois tudo depende deles
- Cada conexão de módulo (3–9) inclui: queries, mutations, loading, empty, error
- Realtime apenas onde agrega valor (feedback, notificações, dashboard)
- Sem mocks ao final — tudo vindo do banco

Ao aprovar, começo pela **Etapa 1 (Autenticação)** imediatamente e sigo até o fim sem pausas.
