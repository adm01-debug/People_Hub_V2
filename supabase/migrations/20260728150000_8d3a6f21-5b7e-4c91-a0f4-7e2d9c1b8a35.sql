-- =========================================================
-- Etapa E — Planos de ação de clima/engajamento
-- action_plans + action_plan_tasks com progresso derivado
-- =========================================================

CREATE TYPE public.action_plan_status AS ENUM ('draft','active','paused','completed','cancelled');
CREATE TYPE public.action_plan_priority AS ENUM ('low','medium','high','critical');

CREATE TABLE public.action_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  -- vínculo: pesquisa de clima, fator de engajamento e/ou departamento (todos opcionais)
  survey_id uuid REFERENCES public.climate_surveys(id) ON DELETE SET NULL,
  factor_id uuid REFERENCES public.engagement_factors(id) ON DELETE SET NULL,
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  owner_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  status public.action_plan_status NOT NULL DEFAULT 'draft',
  priority public.action_plan_priority NOT NULL DEFAULT 'medium',
  start_date date,
  due_date date,
  -- progresso derivado das tarefas (percentual 0..100)
  progress numeric(5,2) NOT NULL DEFAULT 0,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT action_plans_due_after_start CHECK (due_date IS NULL OR start_date IS NULL OR due_date >= start_date),
  CONSTRAINT action_plans_progress_range CHECK (progress >= 0 AND progress <= 100)
);

CREATE TABLE public.action_plan_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL REFERENCES public.action_plans(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  assignee_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  status public.action_plan_status NOT NULL DEFAULT 'draft',
  priority public.action_plan_priority NOT NULL DEFAULT 'medium',
  due_date date,
  completed boolean NOT NULL DEFAULT false,
  completed_at timestamptz,
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_action_plans_survey ON public.action_plans(survey_id);
CREATE INDEX idx_action_plans_factor ON public.action_plans(factor_id);
CREATE INDEX idx_action_plans_department ON public.action_plans(department_id);
CREATE INDEX idx_action_plans_owner ON public.action_plans(owner_id);
CREATE INDEX idx_action_plan_tasks_plan ON public.action_plan_tasks(plan_id);
CREATE INDEX idx_action_plan_tasks_assignee ON public.action_plan_tasks(assignee_id);

-- progresso do plano = tarefas concluídas / total
CREATE OR REPLACE FUNCTION public.recalc_action_plan_progress()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _plan uuid; _total int; _done int;
BEGIN
  _plan := COALESCE(NEW.plan_id, OLD.plan_id);
  SELECT COUNT(*), COUNT(*) FILTER (WHERE completed) INTO _total, _done
    FROM public.action_plan_tasks WHERE plan_id = _plan;
  UPDATE public.action_plans
     SET progress = CASE WHEN _total = 0 THEN 0 ELSE (_done::numeric / _total) * 100 END,
         updated_at = now()
   WHERE id = _plan;
  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_action_plan_progress
AFTER INSERT OR UPDATE OR DELETE ON public.action_plan_tasks
FOR EACH ROW EXECUTE FUNCTION public.recalc_action_plan_progress();

-- conclusão de tarefa sincroniza completed_at
CREATE OR REPLACE FUNCTION public.sync_action_plan_task_completion()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.completed AND (TG_OP = 'INSERT' OR NOT OLD.completed) THEN
    NEW.completed_at := COALESCE(NEW.completed_at, now());
    IF NEW.status NOT IN ('completed','cancelled') THEN
      NEW.status := 'completed';
    END IF;
  ELSIF NOT NEW.completed AND TG_OP = 'UPDATE' AND OLD.completed THEN
    NEW.completed_at := NULL;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_action_plan_task_completion
BEFORE INSERT OR UPDATE ON public.action_plan_tasks
FOR EACH ROW EXECUTE FUNCTION public.sync_action_plan_task_completion();

CREATE TRIGGER trg_action_plans_updated
BEFORE UPDATE ON public.action_plans
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- =========================
-- GRANTS
-- =========================
GRANT SELECT, INSERT, UPDATE, DELETE ON public.action_plans TO authenticated;
GRANT ALL ON public.action_plans TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.action_plan_tasks TO authenticated;
GRANT ALL ON public.action_plan_tasks TO service_role;

-- =========================
-- RLS
-- =========================
ALTER TABLE public.action_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.action_plan_tasks ENABLE ROW LEVEL SECURITY;

-- admin enxerga e gerencia tudo
CREATE POLICY "Admins manage action plans" ON public.action_plans
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- responsável e criador enxergam o plano
CREATE POLICY "Owners and creators view action plans" ON public.action_plans
  FOR SELECT TO authenticated
  USING (owner_id = auth.uid() OR created_by = auth.uid());

-- responsável e criador atualizam o plano (não trocam created_by)
CREATE POLICY "Owners and creators update action plans" ON public.action_plans
  FOR UPDATE TO authenticated
  USING (owner_id = auth.uid() OR created_by = auth.uid())
  WITH CHECK (owner_id = auth.uid() OR created_by = auth.uid());

-- gestor do responsável enxerga o plano
CREATE POLICY "Managers view team action plans" ON public.action_plans
  FOR SELECT TO authenticated
  USING (owner_id IS NOT NULL AND public.is_manager_of(auth.uid(), owner_id));

-- tarefas: mesma visibilidade do plano (via EXISTS para evitar recursão de policy)
CREATE POLICY "View action plan tasks" ON public.action_plan_tasks
  FOR SELECT TO authenticated
  USING (
    assignee_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.action_plans p
       WHERE p.id = plan_id
         AND (p.owner_id = auth.uid()
              OR p.created_by = auth.uid()
              OR public.has_role(auth.uid(), 'admin')
              OR (p.owner_id IS NOT NULL AND public.is_manager_of(auth.uid(), p.owner_id)))
    )
  );

CREATE POLICY "Manage action plan tasks" ON public.action_plan_tasks
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.action_plans p
       WHERE p.id = plan_id
         AND (p.owner_id = auth.uid()
              OR p.created_by = auth.uid()
              OR public.has_role(auth.uid(), 'admin'))
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.action_plans p
       WHERE p.id = plan_id
         AND (p.owner_id = auth.uid()
              OR p.created_by = auth.uid()
              OR public.has_role(auth.uid(), 'admin'))
    )
  );
