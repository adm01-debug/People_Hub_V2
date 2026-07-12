
-- Feedbacks: caixa de entrada e enviados, sempre ordenados por data
CREATE INDEX IF NOT EXISTS idx_feedbacks_to_created ON public.feedbacks (to_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_feedbacks_from_created ON public.feedbacks (from_id, created_at DESC);

-- 1:1s: agenda do gestor / liderado ordenada por scheduled_at
CREATE INDEX IF NOT EXISTS idx_oo_manager_scheduled ON public.one_on_ones (manager_id, scheduled_at DESC);
CREATE INDEX IF NOT EXISTS idx_oo_report_scheduled  ON public.one_on_ones (report_id, scheduled_at DESC);

-- Objetivos: lista por dono e por período (filtros mais usados no OKR)
CREATE INDEX IF NOT EXISTS idx_objectives_owner ON public.objectives (owner_id);
CREATE INDEX IF NOT EXISTS idx_objectives_period_status ON public.objectives (period, status);

-- Avaliações: painéis por ciclo (evaluator/evaluee juntos com cycle)
CREATE INDEX IF NOT EXISTS idx_eval_evaluator_cycle ON public.evaluations (evaluator_id, cycle_id);
CREATE INDEX IF NOT EXISTS idx_eval_evaluee_cycle   ON public.evaluations (evaluee_id, cycle_id);

-- PDI actions: dashboards de pendentes (parcial em completed=false por due_date)
CREATE INDEX IF NOT EXISTS idx_pdi_actions_pending
  ON public.pdi_actions (due_date) WHERE completed = false;
CREATE INDEX IF NOT EXISTS idx_pdi_actions_completed_at
  ON public.pdi_actions (completed_at DESC) WHERE completed = true;

-- Respostas de pesquisa: agregação por pesquisa/pergunta
CREATE INDEX IF NOT EXISTS idx_survey_responses_survey_q
  ON public.survey_responses (survey_id, question_id);
CREATE INDEX IF NOT EXISTS idx_survey_responses_survey_created
  ON public.survey_responses (survey_id, created_at DESC);

-- Training enrollments: histórico do usuário
CREATE INDEX IF NOT EXISTS idx_training_enrollments_user
  ON public.training_enrollments (user_id);

-- Atualiza estatísticas para o planner usar os novos índices imediatamente
ANALYZE public.feedbacks;
ANALYZE public.one_on_ones;
ANALYZE public.objectives;
ANALYZE public.evaluations;
ANALYZE public.pdi_actions;
ANALYZE public.survey_responses;
ANALYZE public.training_enrollments;
