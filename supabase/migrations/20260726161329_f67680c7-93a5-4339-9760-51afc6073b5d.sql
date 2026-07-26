-- =========================================================
-- Etapa 4 — Sucessão e Talent Pool
-- =========================================================

CREATE TABLE public.succession_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  position_title text NOT NULL,
  incumbent_id uuid,
  department text,
  criticality text NOT NULL DEFAULT 'medium'
    CHECK (criticality IN ('low','medium','high','critical')),
  incumbent_risk text NOT NULL DEFAULT 'low'
    CHECK (incumbent_risk IN ('low','medium','high')),
  notes text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.succession_plans TO authenticated;
GRANT ALL ON public.succession_plans TO service_role;

CREATE TABLE public.succession_candidates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL REFERENCES public.succession_plans(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  readiness text NOT NULL DEFAULT 'developing'
    CHECK (readiness IN ('ready_now','ready_1_2','ready_3_5','developing')),
  risk_of_loss text NOT NULL DEFAULT 'low'
    CHECK (risk_of_loss IN ('low','medium','high')),
  impact_of_loss text NOT NULL DEFAULT 'medium'
    CHECK (impact_of_loss IN ('low','medium','high')),
  strengths text,
  gaps text,
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (plan_id, user_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.succession_candidates TO authenticated;
GRANT ALL ON public.succession_candidates TO service_role;

CREATE TABLE public.talent_pools (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  color text NOT NULL DEFAULT 'primary',
  criteria text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.talent_pools TO authenticated;
GRANT ALL ON public.talent_pools TO service_role;

CREATE TABLE public.talent_pool_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pool_id uuid NOT NULL REFERENCES public.talent_pools(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  joined_at timestamptz NOT NULL DEFAULT now(),
  notes text,
  added_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (pool_id, user_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.talent_pool_members TO authenticated;
GRANT ALL ON public.talent_pool_members TO service_role;

CREATE INDEX idx_succ_plans_incumbent ON public.succession_plans(incumbent_id);
CREATE INDEX idx_succ_candidates_plan ON public.succession_candidates(plan_id);
CREATE INDEX idx_succ_candidates_user ON public.succession_candidates(user_id);
CREATE INDEX idx_talent_members_pool ON public.talent_pool_members(pool_id);
CREATE INDEX idx_talent_members_user ON public.talent_pool_members(user_id);

-- ===== RLS =====
ALTER TABLE public.succession_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "succ_plans_select" ON public.succession_plans
FOR SELECT TO authenticated
USING (
  public.has_role(auth.uid(), 'admin'::app_role)
  OR public.has_role(auth.uid(), 'gestor'::app_role)
  OR incumbent_id = auth.uid()
  OR EXISTS (
    SELECT 1 FROM public.succession_candidates c
    WHERE c.plan_id = succession_plans.id AND c.user_id = auth.uid()
  )
);

CREATE POLICY "succ_plans_write" ON public.succession_plans
FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

ALTER TABLE public.succession_candidates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "succ_candidates_select" ON public.succession_candidates
FOR SELECT TO authenticated
USING (
  public.has_role(auth.uid(), 'admin'::app_role)
  OR public.has_role(auth.uid(), 'gestor'::app_role)
  OR user_id = auth.uid()
);

CREATE POLICY "succ_candidates_write" ON public.succession_candidates
FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

ALTER TABLE public.talent_pools ENABLE ROW LEVEL SECURITY;

CREATE POLICY "talent_pools_select" ON public.talent_pools
FOR SELECT TO authenticated
USING (
  public.has_role(auth.uid(), 'admin'::app_role)
  OR public.has_role(auth.uid(), 'gestor'::app_role)
  OR EXISTS (
    SELECT 1 FROM public.talent_pool_members m
    WHERE m.pool_id = talent_pools.id AND m.user_id = auth.uid()
  )
);

CREATE POLICY "talent_pools_write" ON public.talent_pools
FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

ALTER TABLE public.talent_pool_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "talent_members_select" ON public.talent_pool_members
FOR SELECT TO authenticated
USING (
  public.has_role(auth.uid(), 'admin'::app_role)
  OR public.has_role(auth.uid(), 'gestor'::app_role)
  OR user_id = auth.uid()
);

CREATE POLICY "talent_members_write" ON public.talent_pool_members
FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- ===== updated_at triggers =====
CREATE TRIGGER trg_succ_plans_updated_at
BEFORE UPDATE ON public.succession_plans
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_succ_candidates_updated_at
BEFORE UPDATE ON public.succession_candidates
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_talent_pools_updated_at
BEFORE UPDATE ON public.talent_pools
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_talent_members_updated_at
BEFORE UPDATE ON public.talent_pool_members
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
