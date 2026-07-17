
-- Workflow Engine
CREATE TABLE public.workflow_definitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  entity_type TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workflow_definitions TO authenticated;
GRANT ALL ON public.workflow_definitions TO service_role;
ALTER TABLE public.workflow_definitions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "wf_def read auth" ON public.workflow_definitions FOR SELECT TO authenticated USING (true);
CREATE POLICY "wf_def write admin" ON public.workflow_definitions FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_wf_def_updated_at BEFORE UPDATE ON public.workflow_definitions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.workflow_states (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  definition_id UUID NOT NULL REFERENCES public.workflow_definitions(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  state_type TEXT NOT NULL DEFAULT 'intermediate' CHECK (state_type IN ('start','intermediate','end','rejected')),
  color TEXT NOT NULL DEFAULT '#64748b',
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (definition_id, code)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workflow_states TO authenticated;
GRANT ALL ON public.workflow_states TO service_role;
ALTER TABLE public.workflow_states ENABLE ROW LEVEL SECURITY;
CREATE POLICY "wf_st read auth" ON public.workflow_states FOR SELECT TO authenticated USING (true);
CREATE POLICY "wf_st write admin" ON public.workflow_states FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));

CREATE TABLE public.workflow_transitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  definition_id UUID NOT NULL REFERENCES public.workflow_definitions(id) ON DELETE CASCADE,
  from_state_id UUID NOT NULL REFERENCES public.workflow_states(id) ON DELETE CASCADE,
  to_state_id UUID NOT NULL REFERENCES public.workflow_states(id) ON DELETE CASCADE,
  action_code TEXT NOT NULL,
  action_label TEXT NOT NULL,
  required_role TEXT,
  requires_comment BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (definition_id, from_state_id, action_code)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workflow_transitions TO authenticated;
GRANT ALL ON public.workflow_transitions TO service_role;
ALTER TABLE public.workflow_transitions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "wf_tr read auth" ON public.workflow_transitions FOR SELECT TO authenticated USING (true);
CREATE POLICY "wf_tr write admin" ON public.workflow_transitions FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));

CREATE TABLE public.workflow_instances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  definition_id UUID NOT NULL REFERENCES public.workflow_definitions(id),
  entity_type TEXT NOT NULL,
  entity_id UUID NOT NULL,
  current_state_id UUID REFERENCES public.workflow_states(id),
  initiator_id UUID,
  data JSONB NOT NULL DEFAULT '{}'::JSONB,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_wf_inst_entity ON public.workflow_instances(entity_type, entity_id);
CREATE INDEX idx_wf_inst_state ON public.workflow_instances(current_state_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workflow_instances TO authenticated;
GRANT ALL ON public.workflow_instances TO service_role;
ALTER TABLE public.workflow_instances ENABLE ROW LEVEL SECURITY;
CREATE POLICY "wf_inst read initiator/admin" ON public.workflow_instances FOR SELECT TO authenticated
  USING (initiator_id = auth.uid() OR has_role(auth.uid(),'admin'));
CREATE POLICY "wf_inst write admin" ON public.workflow_instances FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_wf_inst_updated_at BEFORE UPDATE ON public.workflow_instances FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.workflow_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  instance_id UUID NOT NULL REFERENCES public.workflow_instances(id) ON DELETE CASCADE,
  from_state_id UUID REFERENCES public.workflow_states(id),
  to_state_id UUID REFERENCES public.workflow_states(id),
  action_code TEXT,
  actor_id UUID,
  comment TEXT,
  data JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_wf_hist_instance ON public.workflow_history(instance_id, created_at DESC);
GRANT SELECT, INSERT ON public.workflow_history TO authenticated;
GRANT ALL ON public.workflow_history TO service_role;
ALTER TABLE public.workflow_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "wf_hist read via instance" ON public.workflow_history FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.workflow_instances i WHERE i.id = instance_id
    AND (i.initiator_id = auth.uid() OR has_role(auth.uid(),'admin'))));
CREATE POLICY "wf_hist insert admin" ON public.workflow_history FOR INSERT TO authenticated
  WITH CHECK (has_role(auth.uid(),'admin'));

-- Report Definitions
CREATE TABLE public.report_definitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL DEFAULT 'geral' CHECK (category IN ('geral','pessoal','ponto','ausencias','avaliacoes','treinamentos','financeiro','recrutamento','onboarding')),
  query_view TEXT NOT NULL,
  parameters JSONB NOT NULL DEFAULT '[]'::JSONB,
  allowed_roles TEXT[] NOT NULL DEFAULT ARRAY['admin'],
  columns_config JSONB NOT NULL DEFAULT '[]'::JSONB,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.report_definitions TO authenticated;
GRANT ALL ON public.report_definitions TO service_role;
ALTER TABLE public.report_definitions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "rep_def read allowed role" ON public.report_definitions FOR SELECT TO authenticated
  USING (is_active AND (
    'admin' = ANY(allowed_roles) AND has_role(auth.uid(),'admin')
    OR 'gestor' = ANY(allowed_roles) AND has_role(auth.uid(),'gestor')
    OR 'colaborador' = ANY(allowed_roles) AND has_role(auth.uid(),'colaborador')
    OR has_role(auth.uid(),'admin')
  ));
CREATE POLICY "rep_def write admin" ON public.report_definitions FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_rep_def_updated_at BEFORE UPDATE ON public.report_definitions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Execuções logadas
CREATE TABLE public.report_executions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  definition_id UUID NOT NULL REFERENCES public.report_definitions(id) ON DELETE CASCADE,
  executed_by UUID NOT NULL,
  parameters JSONB NOT NULL DEFAULT '{}'::JSONB,
  row_count INTEGER,
  duration_ms INTEGER,
  status TEXT NOT NULL DEFAULT 'success' CHECK (status IN ('success','error')),
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.report_executions TO authenticated;
GRANT ALL ON public.report_executions TO service_role;
ALTER TABLE public.report_executions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "rep_exec read self/admin" ON public.report_executions FOR SELECT TO authenticated
  USING (executed_by = auth.uid() OR has_role(auth.uid(),'admin'));
CREATE POLICY "rep_exec insert self" ON public.report_executions FOR INSERT TO authenticated
  WITH CHECK (executed_by = auth.uid());
