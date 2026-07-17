
CREATE TABLE public.onboarding_checklists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  process_type TEXT NOT NULL DEFAULT 'onboarding' CHECK (process_type IN ('onboarding','offboarding')),
  department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.onboarding_checklists TO authenticated;
GRANT ALL ON public.onboarding_checklists TO service_role;
ALTER TABLE public.onboarding_checklists ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ob_ck read auth" ON public.onboarding_checklists FOR SELECT TO authenticated USING (true);
CREATE POLICY "ob_ck write admin" ON public.onboarding_checklists FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_ob_ck_updated_at BEFORE UPDATE ON public.onboarding_checklists FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.onboarding_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  checklist_id UUID NOT NULL REFERENCES public.onboarding_checklists(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL DEFAULT 'geral' CHECK (category IN ('geral','documentos','equipamentos','acessos','treinamentos','integracao','beneficios')),
  responsible_role TEXT NOT NULL DEFAULT 'rh' CHECK (responsible_role IN ('rh','ti','gestor','financeiro','colaborador','buddy')),
  due_days_after_start INTEGER NOT NULL DEFAULT 7,
  is_mandatory BOOLEAN NOT NULL DEFAULT TRUE,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_ob_tasks_checklist ON public.onboarding_tasks(checklist_id, order_index);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.onboarding_tasks TO authenticated;
GRANT ALL ON public.onboarding_tasks TO service_role;
ALTER TABLE public.onboarding_tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ob_tasks read auth" ON public.onboarding_tasks FOR SELECT TO authenticated USING (true);
CREATE POLICY "ob_tasks write admin" ON public.onboarding_tasks FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_ob_tasks_updated_at BEFORE UPDATE ON public.onboarding_tasks FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.employee_onboarding (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  checklist_id UUID NOT NULL REFERENCES public.onboarding_checklists(id) ON DELETE RESTRICT,
  process_type TEXT NOT NULL DEFAULT 'onboarding' CHECK (process_type IN ('onboarding','offboarding')),
  start_date DATE NOT NULL,
  target_end_date DATE,
  completed_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress','completed','cancelled')),
  buddy_id UUID,
  assigned_by UUID,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_eo_user ON public.employee_onboarding(user_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.employee_onboarding TO authenticated;
GRANT ALL ON public.employee_onboarding TO service_role;
ALTER TABLE public.employee_onboarding ENABLE ROW LEVEL SECURITY;
CREATE POLICY "eo read self admin buddy" ON public.employee_onboarding FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR buddy_id = auth.uid() OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), user_id));
CREATE POLICY "eo write admin" ON public.employee_onboarding FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_eo_updated_at BEFORE UPDATE ON public.employee_onboarding FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.employee_onboarding_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_onboarding_id UUID NOT NULL REFERENCES public.employee_onboarding(id) ON DELETE CASCADE,
  task_id UUID NOT NULL REFERENCES public.onboarding_tasks(id) ON DELETE RESTRICT,
  assigned_to UUID,
  due_date DATE,
  completed_at TIMESTAMPTZ,
  completed_by UUID,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','in_progress','completed','skipped')),
  notes TEXT,
  attachments JSONB NOT NULL DEFAULT '[]'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (employee_onboarding_id, task_id)
);
CREATE INDEX idx_eot_onboarding ON public.employee_onboarding_tasks(employee_onboarding_id, status);
CREATE INDEX idx_eot_assigned ON public.employee_onboarding_tasks(assigned_to, status);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.employee_onboarding_tasks TO authenticated;
GRANT ALL ON public.employee_onboarding_tasks TO service_role;
ALTER TABLE public.employee_onboarding_tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "eot read stakeholders" ON public.employee_onboarding_tasks FOR SELECT TO authenticated
  USING (assigned_to = auth.uid() OR has_role(auth.uid(),'admin')
    OR EXISTS (SELECT 1 FROM public.employee_onboarding eo WHERE eo.id = employee_onboarding_id
      AND (eo.user_id = auth.uid() OR eo.buddy_id = auth.uid() OR is_manager_of(auth.uid(), eo.user_id))));
CREATE POLICY "eot update assignee or admin" ON public.employee_onboarding_tasks FOR UPDATE TO authenticated
  USING (assigned_to = auth.uid() OR has_role(auth.uid(),'admin'))
  WITH CHECK (assigned_to = auth.uid() OR has_role(auth.uid(),'admin'));
CREATE POLICY "eot insert admin" ON public.employee_onboarding_tasks FOR INSERT TO authenticated
  WITH CHECK (has_role(auth.uid(),'admin'));
CREATE POLICY "eot delete admin" ON public.employee_onboarding_tasks FOR DELETE TO authenticated
  USING (has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_eot_updated_at BEFORE UPDATE ON public.employee_onboarding_tasks FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- RPC: iniciar onboarding e materializar tarefas
CREATE OR REPLACE FUNCTION public.start_employee_onboarding(
  _user_id UUID, _checklist_id UUID, _start_date DATE, _buddy_id UUID DEFAULT NULL
) RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _eo_id UUID; _t RECORD; _ck RECORD;
BEGIN
  IF NOT has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Somente admin'; END IF;
  SELECT * INTO _ck FROM public.onboarding_checklists WHERE id = _checklist_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Checklist inválido'; END IF;
  INSERT INTO public.employee_onboarding(user_id, checklist_id, process_type, start_date, buddy_id, assigned_by)
  VALUES (_user_id, _checklist_id, _ck.process_type, _start_date, _buddy_id, auth.uid())
  RETURNING id INTO _eo_id;
  FOR _t IN SELECT * FROM public.onboarding_tasks WHERE checklist_id = _checklist_id ORDER BY order_index LOOP
    INSERT INTO public.employee_onboarding_tasks(employee_onboarding_id, task_id, due_date)
    VALUES (_eo_id, _t.id, _start_date + _t.due_days_after_start);
  END LOOP;
  RETURN _eo_id;
END; $$;
GRANT EXECUTE ON FUNCTION public.start_employee_onboarding TO authenticated;

-- Seeds: checklist padrão de onboarding
INSERT INTO public.onboarding_checklists(name, description, process_type, is_default)
VALUES ('Onboarding Padrão', 'Checklist inicial para novos colaboradores', 'onboarding', TRUE);

INSERT INTO public.onboarding_tasks(checklist_id, title, category, responsible_role, due_days_after_start, order_index)
SELECT id, t.title, t.category, t.role, t.days, t.ord FROM public.onboarding_checklists,
  (VALUES
    ('Enviar contrato de trabalho','documentos','rh',3,1),
    ('Coletar RG, CPF e comprovante','documentos','colaborador',5,2),
    ('Criar e-mail corporativo','acessos','ti',1,3),
    ('Preparar notebook e periféricos','equipamentos','ti',2,4),
    ('Cadastrar em benefícios','beneficios','rh',7,5),
    ('Apresentação da equipe','integracao','gestor',1,6),
    ('Treinamento de segurança da informação','treinamentos','ti',14,7),
    ('Reunião 1:1 de boas-vindas','integracao','gestor',3,8)
  ) AS t(title, category, role, days, ord)
WHERE is_default AND process_type='onboarding';

INSERT INTO public.onboarding_checklists(name, description, process_type, is_default)
VALUES ('Offboarding Padrão', 'Checklist de desligamento', 'offboarding', TRUE);

INSERT INTO public.onboarding_tasks(checklist_id, title, category, responsible_role, due_days_after_start, order_index)
SELECT id, t.title, t.category, t.role, t.days, t.ord FROM public.onboarding_checklists,
  (VALUES
    ('Devolução de equipamentos','equipamentos','colaborador',5,1),
    ('Revogar acessos e senhas','acessos','ti',1,2),
    ('Entrevista de desligamento','integracao','rh',3,3),
    ('Encerrar benefícios','beneficios','rh',5,4),
    ('Documentação final e rescisão','documentos','rh',10,5)
  ) AS t(title, category, role, days, ord)
WHERE is_default AND process_type='offboarding';
