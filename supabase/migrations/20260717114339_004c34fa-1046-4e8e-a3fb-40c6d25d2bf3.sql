
-- =========================================
-- ETAPA 2 — PIM EXPANDIDO
-- =========================================

-- Helper: is_manager_of já existe. Reutilizamos.

-- ---------- CATALOGS ----------
CREATE TABLE public.skills_catalog (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  category TEXT,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.skills_catalog TO authenticated;
GRANT ALL ON public.skills_catalog TO service_role;
ALTER TABLE public.skills_catalog ENABLE ROW LEVEL SECURITY;
CREATE POLICY "skills_catalog_read_all" ON public.skills_catalog FOR SELECT TO authenticated USING (true);
CREATE POLICY "skills_catalog_admin_write" ON public.skills_catalog FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
GRANT INSERT, UPDATE, DELETE ON public.skills_catalog TO authenticated;
CREATE TRIGGER trg_skills_catalog_updated BEFORE UPDATE ON public.skills_catalog
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.languages_catalog (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.languages_catalog TO authenticated;
GRANT ALL ON public.languages_catalog TO service_role;
ALTER TABLE public.languages_catalog ENABLE ROW LEVEL SECURITY;
CREATE POLICY "languages_catalog_read_all" ON public.languages_catalog FOR SELECT TO authenticated USING (true);
CREATE POLICY "languages_catalog_admin_write" ON public.languages_catalog FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
GRANT INSERT, UPDATE, DELETE ON public.languages_catalog TO authenticated;
CREATE TRIGGER trg_languages_catalog_updated BEFORE UPDATE ON public.languages_catalog
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------- PIM TABLES (per-employee) ----------

CREATE TABLE public.employee_dependents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  relationship TEXT NOT NULL,
  birth_date DATE,
  cpf TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_employee_dependents_user ON public.employee_dependents(user_id);

CREATE TABLE public.employee_emergency_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  relationship TEXT NOT NULL,
  phone_primary TEXT NOT NULL,
  phone_secondary TEXT,
  email TEXT,
  address TEXT,
  is_primary BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_employee_emergency_user ON public.employee_emergency_contacts(user_id);

CREATE TABLE public.employee_addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  address_type TEXT NOT NULL DEFAULT 'residential' CHECK (address_type IN ('residential','commercial','other')),
  street TEXT NOT NULL,
  number TEXT,
  complement TEXT,
  neighborhood TEXT,
  city TEXT NOT NULL,
  state TEXT,
  postal_code TEXT,
  country TEXT NOT NULL DEFAULT 'BR',
  is_primary BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_employee_addresses_user ON public.employee_addresses(user_id);

CREATE TABLE public.employee_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  doc_type TEXT NOT NULL,
  doc_number TEXT NOT NULL,
  issuing_authority TEXT,
  issue_date DATE,
  expiry_date DATE,
  file_path TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_employee_documents_user ON public.employee_documents(user_id);
CREATE INDEX idx_employee_documents_expiry ON public.employee_documents(expiry_date) WHERE expiry_date IS NOT NULL;

CREATE TABLE public.employee_work_experience (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  company TEXT NOT NULL,
  job_title TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE,
  is_current BOOLEAN NOT NULL DEFAULT false,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (end_date IS NULL OR end_date >= start_date)
);
CREATE INDEX idx_employee_work_exp_user ON public.employee_work_experience(user_id);

CREATE TABLE public.employee_education (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  institution TEXT NOT NULL,
  course TEXT NOT NULL,
  degree_level TEXT NOT NULL CHECK (degree_level IN ('fundamental','medio','tecnico','graduacao','pos','mestrado','doutorado','mba','outro')),
  start_year INT,
  end_year INT,
  is_completed BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (end_year IS NULL OR start_year IS NULL OR end_year >= start_year)
);
CREATE INDEX idx_employee_education_user ON public.employee_education(user_id);

CREATE TABLE public.employee_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  skill_id UUID NOT NULL REFERENCES public.skills_catalog(id) ON DELETE RESTRICT,
  proficiency_level INT NOT NULL DEFAULT 3 CHECK (proficiency_level BETWEEN 1 AND 5),
  years_of_experience NUMERIC(4,1),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, skill_id)
);
CREATE INDEX idx_employee_skills_user ON public.employee_skills(user_id);
CREATE INDEX idx_employee_skills_skill ON public.employee_skills(skill_id);

CREATE TABLE public.employee_languages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  language_id UUID NOT NULL REFERENCES public.languages_catalog(id) ON DELETE RESTRICT,
  reading_level TEXT NOT NULL CHECK (reading_level IN ('basico','intermediario','avancado','fluente','nativo')),
  writing_level TEXT NOT NULL CHECK (writing_level IN ('basico','intermediario','avancado','fluente','nativo')),
  speaking_level TEXT NOT NULL CHECK (speaking_level IN ('basico','intermediario','avancado','fluente','nativo')),
  is_native BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, language_id)
);
CREATE INDEX idx_employee_languages_user ON public.employee_languages(user_id);

-- ---------- GRANTS & RLS ----------
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'employee_dependents','employee_emergency_contacts','employee_addresses',
    'employee_documents','employee_work_experience','employee_education',
    'employee_skills','employee_languages'
  ] LOOP
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated;', t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role;', t);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', t);
    -- self can manage own rows
    EXECUTE format($f$CREATE POLICY "%1$s_self_all" ON public.%1$I FOR ALL TO authenticated
      USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());$f$, t);
    -- admin full
    EXECUTE format($f$CREATE POLICY "%1$s_admin_all" ON public.%1$I FOR ALL TO authenticated
      USING (public.has_role(auth.uid(),'admin'))
      WITH CHECK (public.has_role(auth.uid(),'admin'));$f$, t);
    -- manager read of direct reports
    EXECUTE format($f$CREATE POLICY "%1$s_manager_read" ON public.%1$I FOR SELECT TO authenticated
      USING (public.is_manager_of(auth.uid(), user_id));$f$, t);
    -- updated_at trigger
    EXECUTE format('CREATE TRIGGER trg_%1$s_updated BEFORE UPDATE ON public.%1$I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();', t);
  END LOOP;
END $$;

-- ---------- SEEDS ----------
INSERT INTO public.languages_catalog (code, name) VALUES
  ('pt-BR','Português (Brasil)'),
  ('en','Inglês'),
  ('es','Espanhol'),
  ('fr','Francês'),
  ('de','Alemão'),
  ('it','Italiano'),
  ('ja','Japonês'),
  ('zh','Mandarim')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.skills_catalog (name, category) VALUES
  ('Comunicação','Soft Skills'),
  ('Trabalho em Equipe','Soft Skills'),
  ('Liderança','Soft Skills'),
  ('Resolução de Problemas','Soft Skills'),
  ('Gestão de Tempo','Soft Skills'),
  ('Pensamento Analítico','Soft Skills'),
  ('React','Tecnologia'),
  ('TypeScript','Tecnologia'),
  ('Node.js','Tecnologia'),
  ('SQL','Tecnologia'),
  ('PostgreSQL','Tecnologia'),
  ('Python','Tecnologia'),
  ('Excel Avançado','Ferramentas'),
  ('Power BI','Ferramentas'),
  ('Figma','Ferramentas'),
  ('Gestão de Projetos','Gestão'),
  ('Scrum','Metodologias'),
  ('Kanban','Metodologias')
ON CONFLICT (name) DO NOTHING;
