
CREATE TABLE public.vacancies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  requirements TEXT,
  department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
  location_id UUID REFERENCES public.locations(id) ON DELETE SET NULL,
  job_title_id UUID REFERENCES public.job_titles(id) ON DELETE SET NULL,
  employment_type TEXT NOT NULL DEFAULT 'clt' CHECK (employment_type IN ('clt','pj','estagio','temporario','freelancer')),
  work_mode TEXT NOT NULL DEFAULT 'presencial' CHECK (work_mode IN ('presencial','remoto','hibrido')),
  salary_min NUMERIC(12,2), salary_max NUMERIC(12,2),
  vacancies_count INTEGER NOT NULL DEFAULT 1 CHECK (vacancies_count > 0),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','closed','archived')),
  hiring_manager_id UUID, recruiter_id UUID,
  published_at TIMESTAMPTZ, closes_at TIMESTAMPTZ,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_vacancies_status ON public.vacancies(status);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vacancies TO authenticated;
GRANT SELECT ON public.vacancies TO anon;
GRANT ALL ON public.vacancies TO service_role;
ALTER TABLE public.vacancies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "vacancies read published or staff" ON public.vacancies FOR SELECT
  USING (status = 'published' OR has_role(auth.uid(),'admin') OR has_role(auth.uid(),'gestor'));
CREATE POLICY "vacancies write admin" ON public.vacancies FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_vacancies_updated_at BEFORE UPDATE ON public.vacancies FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.candidates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT, linkedin_url TEXT, resume_url TEXT, cover_letter TEXT,
  current_position TEXT, years_experience INTEGER, location TEXT, source TEXT,
  tags TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[], notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_candidates_email ON public.candidates(email);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.candidates TO authenticated;
GRANT ALL ON public.candidates TO service_role;
ALTER TABLE public.candidates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "candidates read admin or self" ON public.candidates FOR SELECT TO authenticated
  USING (has_role(auth.uid(),'admin') OR user_id = auth.uid());
CREATE POLICY "candidates insert self or admin" ON public.candidates FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() OR has_role(auth.uid(),'admin'));
CREATE POLICY "candidates update admin or self" ON public.candidates FOR UPDATE TO authenticated
  USING (has_role(auth.uid(),'admin') OR user_id = auth.uid())
  WITH CHECK (has_role(auth.uid(),'admin') OR user_id = auth.uid());
CREATE POLICY "candidates delete admin" ON public.candidates FOR DELETE TO authenticated
  USING (has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_candidates_updated_at BEFORE UPDATE ON public.candidates FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.candidate_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vacancy_id UUID NOT NULL REFERENCES public.vacancies(id) ON DELETE CASCADE,
  candidate_id UUID NOT NULL REFERENCES public.candidates(id) ON DELETE CASCADE,
  stage TEXT NOT NULL DEFAULT 'applied' CHECK (stage IN ('applied','screening','interview','offer','hired','rejected','withdrawn')),
  rating INTEGER CHECK (rating BETWEEN 1 AND 5),
  rejection_reason TEXT,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  moved_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  moved_by UUID, notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (vacancy_id, candidate_id)
);
CREATE INDEX idx_app_vac_stage ON public.candidate_applications(vacancy_id, stage);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.candidate_applications TO authenticated;
GRANT ALL ON public.candidate_applications TO service_role;
ALTER TABLE public.candidate_applications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "apps read admin or self" ON public.candidate_applications FOR SELECT TO authenticated
  USING (has_role(auth.uid(),'admin')
    OR EXISTS (SELECT 1 FROM public.candidates c WHERE c.id = candidate_id AND c.user_id = auth.uid()));
CREATE POLICY "apps insert self or admin" ON public.candidate_applications FOR INSERT TO authenticated
  WITH CHECK (has_role(auth.uid(),'admin')
    OR EXISTS (SELECT 1 FROM public.candidates c WHERE c.id = candidate_id AND c.user_id = auth.uid()));
CREATE POLICY "apps update admin" ON public.candidate_applications FOR UPDATE TO authenticated
  USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));
CREATE POLICY "apps delete admin" ON public.candidate_applications FOR DELETE TO authenticated
  USING (has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_apps_updated_at BEFORE UPDATE ON public.candidate_applications FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.interviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.candidate_applications(id) ON DELETE CASCADE,
  scheduled_at TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 60,
  mode TEXT NOT NULL DEFAULT 'video' CHECK (mode IN ('presencial','video','telefone')),
  location_or_url TEXT,
  interviewers UUID[] NOT NULL DEFAULT ARRAY[]::UUID[],
  round_number INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','completed','no_show','cancelled')),
  created_by UUID, notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_interviews_app ON public.interviews(application_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.interviews TO authenticated;
GRANT ALL ON public.interviews TO service_role;
ALTER TABLE public.interviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "interviews read stakeholders" ON public.interviews FOR SELECT TO authenticated
  USING (has_role(auth.uid(),'admin') OR auth.uid() = ANY(interviewers));
CREATE POLICY "interviews write admin" ON public.interviews FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_interviews_updated_at BEFORE UPDATE ON public.interviews FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.interview_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  interview_id UUID NOT NULL REFERENCES public.interviews(id) ON DELETE CASCADE,
  interviewer_id UUID NOT NULL,
  recommendation TEXT NOT NULL CHECK (recommendation IN ('strong_hire','hire','no_hire','strong_no_hire')),
  technical_score INTEGER CHECK (technical_score BETWEEN 1 AND 5),
  cultural_score INTEGER CHECK (cultural_score BETWEEN 1 AND 5),
  strengths TEXT, concerns TEXT, notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (interview_id, interviewer_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.interview_feedback TO authenticated;
GRANT ALL ON public.interview_feedback TO service_role;
ALTER TABLE public.interview_feedback ENABLE ROW LEVEL SECURITY;
CREATE POLICY "if read stakeholders" ON public.interview_feedback FOR SELECT TO authenticated
  USING (has_role(auth.uid(),'admin') OR interviewer_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.interviews i WHERE i.id = interview_id AND auth.uid() = ANY(i.interviewers)));
CREATE POLICY "if write own or admin" ON public.interview_feedback FOR ALL TO authenticated
  USING (interviewer_id = auth.uid() OR has_role(auth.uid(),'admin'))
  WITH CHECK (interviewer_id = auth.uid() OR has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_if_updated_at BEFORE UPDATE ON public.interview_feedback FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
