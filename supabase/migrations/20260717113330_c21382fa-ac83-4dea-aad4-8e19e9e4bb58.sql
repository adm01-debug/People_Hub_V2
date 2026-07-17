
-- ============================================================
-- ETAPA 1 — ESTRUTURA ORGANIZACIONAL
-- ============================================================

-- 1) LOCATIONS ------------------------------------------------
CREATE TABLE public.locations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  city TEXT,
  state TEXT,
  country TEXT NOT NULL DEFAULT 'BR',
  address TEXT,
  phone TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.locations TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.locations TO authenticated;
GRANT ALL ON public.locations TO service_role;
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "locations_select_auth" ON public.locations FOR SELECT TO authenticated USING (true);
CREATE POLICY "locations_admin_write" ON public.locations FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
CREATE TRIGGER trg_locations_updated_at BEFORE UPDATE ON public.locations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2) DEPARTMENTS (hierárquico) --------------------------------
CREATE TABLE public.departments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  parent_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
  manager_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_departments_parent ON public.departments(parent_id);
CREATE INDEX idx_departments_manager ON public.departments(manager_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.departments TO authenticated;
GRANT ALL ON public.departments TO service_role;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "departments_select_auth" ON public.departments FOR SELECT TO authenticated USING (true);
CREATE POLICY "departments_admin_write" ON public.departments FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
CREATE TRIGGER trg_departments_updated_at BEFORE UPDATE ON public.departments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3) JOB TITLES -----------------------------------------------
CREATE TABLE public.job_titles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  seniority_level INT CHECK (seniority_level BETWEEN 1 AND 10),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.job_titles TO authenticated;
GRANT ALL ON public.job_titles TO service_role;
ALTER TABLE public.job_titles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "job_titles_select_auth" ON public.job_titles FOR SELECT TO authenticated USING (true);
CREATE POLICY "job_titles_admin_write" ON public.job_titles FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
CREATE TRIGGER trg_job_titles_updated_at BEFORE UPDATE ON public.job_titles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4) PAY GRADES -----------------------------------------------
CREATE TABLE public.pay_grades (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  min_salary NUMERIC(12,2) NOT NULL CHECK (min_salary >= 0),
  max_salary NUMERIC(12,2) NOT NULL CHECK (max_salary >= min_salary),
  currency TEXT NOT NULL DEFAULT 'BRL',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.pay_grades TO authenticated;
GRANT ALL ON public.pay_grades TO service_role;
ALTER TABLE public.pay_grades ENABLE ROW LEVEL SECURITY;
-- Faixa salarial é sensível: só admin lê/escreve
CREATE POLICY "pay_grades_admin_all" ON public.pay_grades FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
CREATE TRIGGER trg_pay_grades_updated_at BEFORE UPDATE ON public.pay_grades
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5) EMPLOYMENT STATUSES --------------------------------------
CREATE TABLE public.employment_statuses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.employment_statuses TO authenticated;
GRANT ALL ON public.employment_statuses TO service_role;
ALTER TABLE public.employment_statuses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "employment_statuses_select_auth" ON public.employment_statuses FOR SELECT TO authenticated USING (true);
CREATE POLICY "employment_statuses_admin_write" ON public.employment_statuses FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
CREATE TRIGGER trg_employment_statuses_updated_at BEFORE UPDATE ON public.employment_statuses
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 6) FKs opcionais em PROFILES --------------------------------
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS location_id UUID REFERENCES public.locations(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS job_title_id UUID REFERENCES public.job_titles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS pay_grade_id UUID REFERENCES public.pay_grades(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS employment_status_id UUID REFERENCES public.employment_statuses(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_profiles_department_id ON public.profiles(department_id);
CREATE INDEX IF NOT EXISTS idx_profiles_job_title_id ON public.profiles(job_title_id);
CREATE INDEX IF NOT EXISTS idx_profiles_location_id ON public.profiles(location_id);

-- 7) SEEDS ----------------------------------------------------
INSERT INTO public.employment_statuses (name, description) VALUES
  ('CLT', 'Contrato regido pela Consolidação das Leis do Trabalho'),
  ('PJ', 'Prestação de serviços via Pessoa Jurídica'),
  ('Estágio', 'Contrato de estágio conforme Lei 11.788/2008'),
  ('Terceirizado', 'Profissional contratado via empresa terceira')
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.locations (name, city, state, country) VALUES
  ('Matriz', 'São Paulo', 'SP', 'BR')
ON CONFLICT DO NOTHING;

INSERT INTO public.departments (name, description) VALUES
  ('Engenharia', 'Time responsável por desenvolvimento de software'),
  ('Produto', 'Time de gestão de produto e discovery'),
  ('Design', 'Time de UX/UI e Design System'),
  ('Recursos Humanos', 'Gestão de pessoas e cultura'),
  ('Comercial', 'Vendas, pré-vendas e sucesso do cliente')
ON CONFLICT DO NOTHING;

INSERT INTO public.job_titles (name, seniority_level) VALUES
  ('Estagiário', 1),
  ('Analista Júnior', 3),
  ('Analista Pleno', 5),
  ('Analista Sênior', 7),
  ('Especialista', 8),
  ('Coordenador', 8),
  ('Gerente', 9),
  ('Diretor', 10),
  ('Product Designer', 6),
  ('Engenheiro de Software', 6)
ON CONFLICT (name) DO NOTHING;
