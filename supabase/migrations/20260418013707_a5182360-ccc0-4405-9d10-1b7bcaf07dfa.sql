
-- =========================
-- HELPER: is manager of
-- =========================
CREATE OR REPLACE FUNCTION public.is_manager_of(_manager uuid, _employee uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = _employee AND manager_id = _manager)
$$;

-- =========================
-- AVALIAÇÕES
-- =========================
CREATE TYPE public.cycle_status AS ENUM ('draft','active','closed');
CREATE TYPE public.evaluation_type AS ENUM ('self','peer','manager','subordinate');
CREATE TYPE public.evaluation_status AS ENUM ('pending','in_progress','submitted');

CREATE TABLE public.evaluation_cycles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  start_date date NOT NULL,
  end_date date NOT NULL,
  status cycle_status NOT NULL DEFAULT 'draft',
  created_by uuid REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.competencies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  category text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.evaluations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cycle_id uuid NOT NULL REFERENCES public.evaluation_cycles(id) ON DELETE CASCADE,
  evaluator_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  evaluee_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type evaluation_type NOT NULL,
  status evaluation_status NOT NULL DEFAULT 'pending',
  overall_score numeric(4,2),
  general_comment text,
  submitted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(cycle_id, evaluator_id, evaluee_id, type)
);

CREATE TABLE public.evaluation_ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  evaluation_id uuid NOT NULL REFERENCES public.evaluations(id) ON DELETE CASCADE,
  competency_id uuid NOT NULL REFERENCES public.competencies(id) ON DELETE CASCADE,
  rating int NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(evaluation_id, competency_id)
);

-- =========================
-- METAS / OKRs
-- =========================
CREATE TYPE public.objective_status AS ENUM ('not_started','in_progress','at_risk','completed','cancelled');
CREATE TYPE public.objective_scope AS ENUM ('individual','team','company');

CREATE TABLE public.objectives (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  scope objective_scope NOT NULL DEFAULT 'individual',
  team text,
  period text NOT NULL,
  status objective_status NOT NULL DEFAULT 'not_started',
  progress numeric(5,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.key_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  objective_id uuid NOT NULL REFERENCES public.objectives(id) ON DELETE CASCADE,
  title text NOT NULL,
  metric text,
  start_value numeric NOT NULL DEFAULT 0,
  current_value numeric NOT NULL DEFAULT 0,
  target_value numeric NOT NULL,
  progress numeric(5,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.key_result_updates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key_result_id uuid NOT NULL REFERENCES public.key_results(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id),
  previous_value numeric NOT NULL,
  new_value numeric NOT NULL,
  comment text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Trigger: recompute KR progress on update
CREATE OR REPLACE FUNCTION public.recalc_kr_progress()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.progress := CASE
    WHEN NEW.target_value = NEW.start_value THEN 0
    ELSE LEAST(100, GREATEST(0, ((NEW.current_value - NEW.start_value) / NULLIF(NEW.target_value - NEW.start_value,0)) * 100))
  END;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER kr_progress_calc BEFORE INSERT OR UPDATE OF current_value, target_value, start_value ON public.key_results
FOR EACH ROW EXECUTE FUNCTION public.recalc_kr_progress();

-- Trigger: recompute objective progress when KR changes
CREATE OR REPLACE FUNCTION public.recalc_objective_progress()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE _obj uuid; _avg numeric;
BEGIN
  _obj := COALESCE(NEW.objective_id, OLD.objective_id);
  SELECT COALESCE(AVG(progress),0) INTO _avg FROM public.key_results WHERE objective_id = _obj;
  UPDATE public.objectives SET progress = _avg, updated_at = now() WHERE id = _obj;
  RETURN NULL;
END;
$$;

CREATE TRIGGER kr_objective_recalc AFTER INSERT OR UPDATE OR DELETE ON public.key_results
FOR EACH ROW EXECUTE FUNCTION public.recalc_objective_progress();

-- =========================
-- PDI
-- =========================
CREATE TYPE public.pdi_status AS ENUM ('draft','active','completed','cancelled');

CREATE TABLE public.pdi_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  focus_area text,
  start_date date NOT NULL,
  end_date date NOT NULL,
  status pdi_status NOT NULL DEFAULT 'draft',
  progress numeric(5,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.pdi_actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL REFERENCES public.pdi_plans(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  due_date date,
  completed boolean NOT NULL DEFAULT false,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.recalc_pdi_progress()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE _plan uuid; _total int; _done int;
BEGIN
  _plan := COALESCE(NEW.plan_id, OLD.plan_id);
  SELECT COUNT(*), COUNT(*) FILTER (WHERE completed) INTO _total, _done FROM public.pdi_actions WHERE plan_id = _plan;
  UPDATE public.pdi_plans SET progress = CASE WHEN _total = 0 THEN 0 ELSE (_done::numeric/_total)*100 END, updated_at = now() WHERE id = _plan;
  RETURN NULL;
END;
$$;

CREATE TRIGGER pdi_action_recalc AFTER INSERT OR UPDATE OR DELETE ON public.pdi_actions
FOR EACH ROW EXECUTE FUNCTION public.recalc_pdi_progress();

-- =========================
-- 1:1
-- =========================
CREATE TYPE public.meeting_status AS ENUM ('scheduled','completed','cancelled');

CREATE TABLE public.one_on_ones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  manager_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  report_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  scheduled_at timestamptz NOT NULL,
  duration_minutes int NOT NULL DEFAULT 30,
  status meeting_status NOT NULL DEFAULT 'scheduled',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.one_on_one_topics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id uuid NOT NULL REFERENCES public.one_on_ones(id) ON DELETE CASCADE,
  title text NOT NULL,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  discussed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.one_on_one_actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id uuid NOT NULL REFERENCES public.one_on_ones(id) ON DELETE CASCADE,
  title text NOT NULL,
  assignee_id uuid REFERENCES public.profiles(id),
  due_date date,
  completed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- =========================
-- FEEDBACK
-- =========================
CREATE TYPE public.feedback_type AS ENUM ('praise','constructive','suggestion','request');

CREATE TABLE public.feedbacks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  from_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  to_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type feedback_type NOT NULL,
  message text NOT NULL,
  is_public boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.feedback_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  feedback_id uuid NOT NULL REFERENCES public.feedbacks(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  emoji text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(feedback_id, user_id, emoji)
);

-- =========================
-- CLIMA
-- =========================
CREATE TYPE public.survey_status AS ENUM ('draft','active','closed');
CREATE TYPE public.question_type AS ENUM ('scale','enps','text','multiple_choice');

CREATE TABLE public.climate_surveys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  start_date date NOT NULL,
  end_date date NOT NULL,
  status survey_status NOT NULL DEFAULT 'draft',
  is_anonymous boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.survey_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  survey_id uuid NOT NULL REFERENCES public.climate_surveys(id) ON DELETE CASCADE,
  text text NOT NULL,
  type question_type NOT NULL,
  options jsonb,
  position int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.survey_responses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  survey_id uuid NOT NULL REFERENCES public.climate_surveys(id) ON DELETE CASCADE,
  question_id uuid NOT NULL REFERENCES public.survey_questions(id) ON DELETE CASCADE,
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  numeric_value numeric,
  text_value text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- =========================
-- TREINAMENTOS
-- =========================
CREATE TYPE public.training_type AS ENUM ('course','trail','workshop','reading');
CREATE TYPE public.enrollment_status AS ENUM ('not_started','in_progress','completed');

CREATE TABLE public.trainings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  type training_type NOT NULL DEFAULT 'course',
  duration_minutes int,
  cover_url text,
  rating numeric(3,2),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.training_enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  training_id uuid NOT NULL REFERENCES public.trainings(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status enrollment_status NOT NULL DEFAULT 'not_started',
  progress numeric(5,2) NOT NULL DEFAULT 0,
  certificate_url text,
  enrolled_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  UNIQUE(training_id, user_id)
);

-- =========================
-- NOTIFICAÇÕES
-- =========================
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type text NOT NULL,
  title text NOT NULL,
  message text,
  link text,
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- =========================
-- updated_at triggers
-- =========================
CREATE TRIGGER trg_cycles_updated BEFORE UPDATE ON public.evaluation_cycles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_evals_updated BEFORE UPDATE ON public.evaluations FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_obj_updated BEFORE UPDATE ON public.objectives FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_pdi_updated BEFORE UPDATE ON public.pdi_plans FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_oo_updated BEFORE UPDATE ON public.one_on_ones FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_surveys_updated BEFORE UPDATE ON public.climate_surveys FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_trainings_updated BEFORE UPDATE ON public.trainings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- =========================
-- ENABLE RLS
-- =========================
ALTER TABLE public.evaluation_cycles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.competencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evaluation_ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.objectives ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.key_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.key_result_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pdi_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pdi_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.one_on_ones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.one_on_one_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.one_on_one_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedbacks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedback_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.climate_surveys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.survey_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.survey_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trainings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.training_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- =========================
-- POLICIES
-- =========================

-- evaluation_cycles
CREATE POLICY "View cycles" ON public.evaluation_cycles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage cycles" ON public.evaluation_cycles FOR ALL TO authenticated USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));

-- competencies
CREATE POLICY "View competencies" ON public.competencies FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage competencies" ON public.competencies FOR ALL TO authenticated USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));

-- evaluations
CREATE POLICY "View own/related evaluations" ON public.evaluations FOR SELECT TO authenticated
  USING (evaluator_id = auth.uid() OR evaluee_id = auth.uid() OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), evaluee_id));
CREATE POLICY "Evaluator updates own" ON public.evaluations FOR UPDATE TO authenticated
  USING (evaluator_id = auth.uid()) WITH CHECK (evaluator_id = auth.uid());
CREATE POLICY "Admins insert evaluations" ON public.evaluations FOR INSERT TO authenticated
  WITH CHECK (has_role(auth.uid(),'admin'));
CREATE POLICY "Admins delete evaluations" ON public.evaluations FOR DELETE TO authenticated
  USING (has_role(auth.uid(),'admin'));

-- evaluation_ratings
CREATE POLICY "View ratings of viewable evals" ON public.evaluation_ratings FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.evaluations e WHERE e.id = evaluation_id
    AND (e.evaluator_id = auth.uid() OR e.evaluee_id = auth.uid() OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), e.evaluee_id))));
CREATE POLICY "Evaluator manages ratings" ON public.evaluation_ratings FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.evaluations e WHERE e.id = evaluation_id AND e.evaluator_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.evaluations e WHERE e.id = evaluation_id AND e.evaluator_id = auth.uid()));

-- objectives
CREATE POLICY "View objectives" ON public.objectives FOR SELECT TO authenticated
  USING (owner_id = auth.uid() OR scope IN ('team','company') OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), owner_id));
CREATE POLICY "Owner manages objective" ON public.objectives FOR ALL TO authenticated
  USING (owner_id = auth.uid() OR has_role(auth.uid(),'admin'))
  WITH CHECK (owner_id = auth.uid() OR has_role(auth.uid(),'admin'));

-- key_results
CREATE POLICY "View KRs" ON public.key_results FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.objectives o WHERE o.id = objective_id
    AND (o.owner_id = auth.uid() OR o.scope IN ('team','company') OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), o.owner_id))));
CREATE POLICY "Owner manages KRs" ON public.key_results FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.objectives o WHERE o.id = objective_id AND (o.owner_id = auth.uid() OR has_role(auth.uid(),'admin'))))
  WITH CHECK (EXISTS (SELECT 1 FROM public.objectives o WHERE o.id = objective_id AND (o.owner_id = auth.uid() OR has_role(auth.uid(),'admin'))));

-- key_result_updates
CREATE POLICY "View KR updates" ON public.key_result_updates FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.key_results kr JOIN public.objectives o ON o.id = kr.objective_id
    WHERE kr.id = key_result_id
    AND (o.owner_id = auth.uid() OR o.scope IN ('team','company') OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), o.owner_id))));
CREATE POLICY "Insert KR updates" ON public.key_result_updates FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.key_results kr JOIN public.objectives o ON o.id = kr.objective_id
    WHERE kr.id = key_result_id AND (o.owner_id = auth.uid() OR has_role(auth.uid(),'admin'))));

-- pdi_plans
CREATE POLICY "View PDI" ON public.pdi_plans FOR SELECT TO authenticated
  USING (employee_id = auth.uid() OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), employee_id));
CREATE POLICY "Manage own PDI" ON public.pdi_plans FOR ALL TO authenticated
  USING (employee_id = auth.uid() OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), employee_id))
  WITH CHECK (employee_id = auth.uid() OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), employee_id));

-- pdi_actions
CREATE POLICY "View PDI actions" ON public.pdi_actions FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.pdi_plans p WHERE p.id = plan_id
    AND (p.employee_id = auth.uid() OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), p.employee_id))));
CREATE POLICY "Manage PDI actions" ON public.pdi_actions FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.pdi_plans p WHERE p.id = plan_id
    AND (p.employee_id = auth.uid() OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), p.employee_id))))
  WITH CHECK (EXISTS (SELECT 1 FROM public.pdi_plans p WHERE p.id = plan_id
    AND (p.employee_id = auth.uid() OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), p.employee_id))));

-- one_on_ones
CREATE POLICY "View 1:1" ON public.one_on_ones FOR SELECT TO authenticated
  USING (manager_id = auth.uid() OR report_id = auth.uid() OR has_role(auth.uid(),'admin'));
CREATE POLICY "Manage 1:1" ON public.one_on_ones FOR ALL TO authenticated
  USING (manager_id = auth.uid() OR report_id = auth.uid() OR has_role(auth.uid(),'admin'))
  WITH CHECK (manager_id = auth.uid() OR report_id = auth.uid() OR has_role(auth.uid(),'admin'));

-- one_on_one_topics
CREATE POLICY "View 1:1 topics" ON public.one_on_one_topics FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.one_on_ones m WHERE m.id = meeting_id
    AND (m.manager_id = auth.uid() OR m.report_id = auth.uid() OR has_role(auth.uid(),'admin'))));
CREATE POLICY "Manage 1:1 topics" ON public.one_on_one_topics FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.one_on_ones m WHERE m.id = meeting_id
    AND (m.manager_id = auth.uid() OR m.report_id = auth.uid() OR has_role(auth.uid(),'admin'))))
  WITH CHECK (EXISTS (SELECT 1 FROM public.one_on_ones m WHERE m.id = meeting_id
    AND (m.manager_id = auth.uid() OR m.report_id = auth.uid() OR has_role(auth.uid(),'admin'))));

-- one_on_one_actions
CREATE POLICY "View 1:1 actions" ON public.one_on_one_actions FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.one_on_ones m WHERE m.id = meeting_id
    AND (m.manager_id = auth.uid() OR m.report_id = auth.uid() OR has_role(auth.uid(),'admin'))));
CREATE POLICY "Manage 1:1 actions" ON public.one_on_one_actions FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.one_on_ones m WHERE m.id = meeting_id
    AND (m.manager_id = auth.uid() OR m.report_id = auth.uid() OR has_role(auth.uid(),'admin'))))
  WITH CHECK (EXISTS (SELECT 1 FROM public.one_on_ones m WHERE m.id = meeting_id
    AND (m.manager_id = auth.uid() OR m.report_id = auth.uid() OR has_role(auth.uid(),'admin'))));

-- feedbacks
CREATE POLICY "View feedbacks" ON public.feedbacks FOR SELECT TO authenticated
  USING (is_public = true OR from_id = auth.uid() OR to_id = auth.uid() OR has_role(auth.uid(),'admin'));
CREATE POLICY "Send feedback" ON public.feedbacks FOR INSERT TO authenticated
  WITH CHECK (from_id = auth.uid());
CREATE POLICY "Delete own feedback" ON public.feedbacks FOR DELETE TO authenticated
  USING (from_id = auth.uid() OR has_role(auth.uid(),'admin'));

-- feedback_reactions
CREATE POLICY "View reactions" ON public.feedback_reactions FOR SELECT TO authenticated USING (true);
CREATE POLICY "Manage own reactions" ON public.feedback_reactions FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- climate_surveys
CREATE POLICY "View active surveys" ON public.climate_surveys FOR SELECT TO authenticated
  USING (status = 'active' OR has_role(auth.uid(),'admin'));
CREATE POLICY "Admins manage surveys" ON public.climate_surveys FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));

-- survey_questions
CREATE POLICY "View questions" ON public.survey_questions FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.climate_surveys s WHERE s.id = survey_id AND (s.status = 'active' OR has_role(auth.uid(),'admin'))));
CREATE POLICY "Admins manage questions" ON public.survey_questions FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));

-- survey_responses (anonymous: only admin sees aggregated; users insert)
CREATE POLICY "Insert own response" ON public.survey_responses FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.climate_surveys s WHERE s.id = survey_id AND s.status = 'active')
    AND (
      (EXISTS (SELECT 1 FROM public.climate_surveys s WHERE s.id = survey_id AND s.is_anonymous = true) AND user_id IS NULL)
      OR (EXISTS (SELECT 1 FROM public.climate_surveys s WHERE s.id = survey_id AND s.is_anonymous = false) AND user_id = auth.uid())
    )
  );
CREATE POLICY "Admins view responses" ON public.survey_responses FOR SELECT TO authenticated
  USING (has_role(auth.uid(),'admin'));
CREATE POLICY "Users view own non-anon responses" ON public.survey_responses FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- trainings
CREATE POLICY "View trainings" ON public.trainings FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage trainings" ON public.trainings FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));

-- training_enrollments
CREATE POLICY "View own enrollments" ON public.training_enrollments FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), user_id));
CREATE POLICY "Manage own enrollments" ON public.training_enrollments FOR ALL TO authenticated
  USING (user_id = auth.uid() OR has_role(auth.uid(),'admin'))
  WITH CHECK (user_id = auth.uid() OR has_role(auth.uid(),'admin'));

-- notifications
CREATE POLICY "View own notifications" ON public.notifications FOR SELECT TO authenticated
  USING (user_id = auth.uid());
CREATE POLICY "Update own notifications" ON public.notifications FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "System inserts notifications" ON public.notifications FOR INSERT TO authenticated
  WITH CHECK (true);

-- =========================
-- INDEXES
-- =========================
CREATE INDEX idx_eval_cycle ON public.evaluations(cycle_id);
CREATE INDEX idx_eval_evaluator ON public.evaluations(evaluator_id);
CREATE INDEX idx_eval_evaluee ON public.evaluations(evaluee_id);
CREATE INDEX idx_kr_obj ON public.key_results(objective_id);
CREATE INDEX idx_pdi_actions_plan ON public.pdi_actions(plan_id);
CREATE INDEX idx_oo_manager ON public.one_on_ones(manager_id);
CREATE INDEX idx_oo_report ON public.one_on_ones(report_id);
CREATE INDEX idx_feedbacks_to ON public.feedbacks(to_id);
CREATE INDEX idx_feedbacks_from ON public.feedbacks(from_id);
CREATE INDEX idx_notif_user ON public.notifications(user_id, read);
