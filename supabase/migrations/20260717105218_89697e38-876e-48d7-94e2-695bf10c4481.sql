
-- ============================================================================
-- P1 — Estruturas portadas do OrangeHRM (adaptadas para Postgres + RLS)
-- Módulos: Leave estruturado | i18n | Email templates
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Helper trigger reutilizável para updated_at
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- MÓDULO 1 — LEAVE ESTRUTURADO
-- ============================================================================

-- 1.1 Catálogo de tipos de ausência (férias, atestado, licença, folga, etc.)
CREATE TABLE public.leave_types (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  color TEXT NOT NULL DEFAULT '#64748b',
  default_annual_days NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (default_annual_days >= 0),
  requires_approval BOOLEAN NOT NULL DEFAULT true,
  requires_attachment BOOLEAN NOT NULL DEFAULT false,
  counts_as_worked BOOLEAN NOT NULL DEFAULT false,
  is_paid BOOLEAN NOT NULL DEFAULT true,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.leave_types TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.leave_types TO authenticated;
GRANT ALL ON public.leave_types TO service_role;

ALTER TABLE public.leave_types ENABLE ROW LEVEL SECURITY;

CREATE POLICY "leave_types read for authenticated"
  ON public.leave_types FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "leave_types write for admin"
  ON public.leave_types FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER trg_leave_types_updated_at
  BEFORE UPDATE ON public.leave_types
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 1.2 Direitos anuais por usuário/tipo (o "quanto tem direito de tirar")
CREATE TABLE public.leave_entitlements (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  leave_type_id UUID NOT NULL REFERENCES public.leave_types(id) ON DELETE RESTRICT,
  period_year INTEGER NOT NULL CHECK (period_year BETWEEN 2000 AND 2100),
  entitled_days NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (entitled_days >= 0),
  carried_over_days NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (carried_over_days >= 0),
  notes TEXT,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, leave_type_id, period_year)
);

CREATE INDEX idx_leave_ent_user ON public.leave_entitlements(user_id, period_year);
CREATE INDEX idx_leave_ent_type ON public.leave_entitlements(leave_type_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.leave_entitlements TO authenticated;
GRANT ALL ON public.leave_entitlements TO service_role;

ALTER TABLE public.leave_entitlements ENABLE ROW LEVEL SECURITY;

-- Usuário lê seus próprios direitos; admin/gestor da equipe leem também
CREATE POLICY "leave_entitlements read own or related"
  ON public.leave_entitlements FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR public.has_role(auth.uid(), 'admin')
    OR public.is_profile_related(user_id)
  );

-- Somente admin cria/edita/apaga (concessão de direitos é ato administrativo)
CREATE POLICY "leave_entitlements write admin"
  ON public.leave_entitlements FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER trg_leave_ent_updated_at
  BEFORE UPDATE ON public.leave_entitlements
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 1.3 Comentários em pedidos de ausência (thread simples)
CREATE TABLE public.leave_request_comments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  absence_id UUID NOT NULL REFERENCES public.absences(id) ON DELETE CASCADE,
  author_id UUID NOT NULL,
  comment TEXT NOT NULL CHECK (length(comment) BETWEEN 1 AND 2000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_leave_comments_absence ON public.leave_request_comments(absence_id, created_at);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.leave_request_comments TO authenticated;
GRANT ALL ON public.leave_request_comments TO service_role;

ALTER TABLE public.leave_request_comments ENABLE ROW LEVEL SECURITY;

-- Ler: dono da ausência, autor do comentário, admin ou gestor relacionado
CREATE POLICY "leave_comments read"
  ON public.leave_request_comments FOR SELECT TO authenticated
  USING (
    author_id = auth.uid()
    OR public.has_role(auth.uid(), 'admin')
    OR EXISTS (
      SELECT 1 FROM public.absences a
      WHERE a.id = absence_id
        AND (a.user_id = auth.uid() OR public.is_profile_related(a.user_id))
    )
  );

-- Inserir: qualquer usuário que possa ver a ausência
CREATE POLICY "leave_comments insert"
  ON public.leave_request_comments FOR INSERT TO authenticated
  WITH CHECK (
    author_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.absences a
      WHERE a.id = absence_id
        AND (a.user_id = auth.uid() OR public.is_profile_related(a.user_id) OR public.has_role(auth.uid(), 'admin'))
    )
  );

-- Editar/apagar apenas o próprio comentário ou admin
CREATE POLICY "leave_comments update own"
  ON public.leave_request_comments FOR UPDATE TO authenticated
  USING (author_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
  WITH CHECK (author_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "leave_comments delete own or admin"
  ON public.leave_request_comments FOR DELETE TO authenticated
  USING (author_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER trg_leave_comments_updated_at
  BEFORE UPDATE ON public.leave_request_comments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 1.4 FK opcional em absences.leave_type_id (retrocompatível com type TEXT existente)
ALTER TABLE public.absences
  ADD COLUMN IF NOT EXISTS leave_type_id UUID REFERENCES public.leave_types(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_absences_leave_type ON public.absences(leave_type_id);

-- 1.5 Seed de tipos padrão (compatível com o campo type TEXT que já existe)
INSERT INTO public.leave_types (code, name, color, default_annual_days, requires_approval, requires_attachment, is_paid)
VALUES
  ('vacation',    'Férias',                        '#3b82f6', 30, true,  false, true),
  ('sick_leave',  'Atestado médico',               '#ef4444',  0, false, true,  true),
  ('maternity',   'Licença maternidade',           '#ec4899', 120, true,  true,  true),
  ('paternity',   'Licença paternidade',           '#8b5cf6',  5, true,  true,  true),
  ('bereavement', 'Licença nojo',                  '#64748b',  3, true,  false, true),
  ('marriage',    'Licença gala (casamento)',      '#f59e0b',  3, true,  false, true),
  ('unpaid',      'Licença não remunerada',        '#94a3b8',  0, true,  false, false),
  ('compensatory','Folga compensatória',           '#10b981',  0, true,  false, true)
ON CONFLICT (code) DO NOTHING;

-- ============================================================================
-- MÓDULO 2 — INTERNACIONALIZAÇÃO (i18n)
-- ============================================================================

-- 2.1 Idiomas disponíveis
CREATE TABLE public.i18n_languages (
  code TEXT NOT NULL PRIMARY KEY CHECK (code ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  name TEXT NOT NULL,
  native_name TEXT NOT NULL,
  is_default BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Garante no máximo um idioma default (índice parcial único)
CREATE UNIQUE INDEX uq_i18n_lang_default ON public.i18n_languages((is_default)) WHERE is_default = true;

GRANT SELECT ON public.i18n_languages TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.i18n_languages TO authenticated;
GRANT ALL ON public.i18n_languages TO service_role;

ALTER TABLE public.i18n_languages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "i18n_lang read public"
  ON public.i18n_languages FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "i18n_lang write admin"
  ON public.i18n_languages FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER trg_i18n_lang_updated_at
  BEFORE UPDATE ON public.i18n_languages
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2.2 Traduções (chave-valor por namespace e idioma)
CREATE TABLE public.i18n_translations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  language_code TEXT NOT NULL REFERENCES public.i18n_languages(code) ON DELETE CASCADE,
  namespace TEXT NOT NULL DEFAULT 'common' CHECK (length(namespace) BETWEEN 1 AND 64),
  key TEXT NOT NULL CHECK (length(key) BETWEEN 1 AND 255),
  value TEXT NOT NULL,
  description TEXT,
  updated_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (language_code, namespace, key)
);

CREATE INDEX idx_i18n_tr_lookup ON public.i18n_translations(language_code, namespace);

GRANT SELECT ON public.i18n_translations TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.i18n_translations TO authenticated;
GRANT ALL ON public.i18n_translations TO service_role;

ALTER TABLE public.i18n_translations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "i18n_tr read public"
  ON public.i18n_translations FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "i18n_tr write admin"
  ON public.i18n_translations FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER trg_i18n_tr_updated_at
  BEFORE UPDATE ON public.i18n_translations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2.3 Seed idioma default do produto
INSERT INTO public.i18n_languages (code, name, native_name, is_default, is_active)
VALUES ('pt-BR', 'Portuguese (Brazil)', 'Português (Brasil)', true, true)
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.i18n_languages (code, name, native_name, is_active)
VALUES
  ('en-US', 'English (US)', 'English (US)', true),
  ('es-ES', 'Spanish',      'Español',      true)
ON CONFLICT (code) DO NOTHING;

-- ============================================================================
-- MÓDULO 3 — EMAIL TEMPLATES E CONFIGURAÇÃO
-- ============================================================================

-- 3.1 Templates de email (versionáveis por locale)
CREATE TABLE public.email_templates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT NOT NULL CHECK (length(code) BETWEEN 1 AND 100),
  locale TEXT NOT NULL DEFAULT 'pt-BR' REFERENCES public.i18n_languages(code) ON DELETE RESTRICT,
  subject TEXT NOT NULL,
  body_html TEXT NOT NULL,
  body_text TEXT,
  variables JSONB NOT NULL DEFAULT '[]'::jsonb,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  updated_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (code, locale)
);

CREATE INDEX idx_email_tpl_code ON public.email_templates(code) WHERE is_active = true;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.email_templates TO authenticated;
GRANT ALL ON public.email_templates TO service_role;

ALTER TABLE public.email_templates ENABLE ROW LEVEL SECURITY;

-- Somente admin (templates podem conter marketing/branding sensível)
CREATE POLICY "email_tpl admin only"
  ON public.email_templates FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER trg_email_tpl_updated_at
  BEFORE UPDATE ON public.email_templates
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3.2 Configurações globais de email (from_email, from_name, reply_to, etc.)
CREATE TABLE public.email_configurations (
  key TEXT NOT NULL PRIMARY KEY CHECK (key ~ '^[a-z0-9_]+$'),
  value TEXT NOT NULL,
  description TEXT,
  is_secret BOOLEAN NOT NULL DEFAULT false,
  updated_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.email_configurations TO authenticated;
GRANT ALL ON public.email_configurations TO service_role;

ALTER TABLE public.email_configurations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "email_cfg admin only"
  ON public.email_configurations FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER trg_email_cfg_updated_at
  BEFORE UPDATE ON public.email_configurations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3.3 Seed de defaults sensatos
INSERT INTO public.email_configurations (key, value, description) VALUES
  ('from_email',        'nao-responda@rh360.app', 'Endereço remetente padrão'),
  ('from_name',         'RH360',                  'Nome do remetente padrão'),
  ('reply_to_email',    '',                       'Endereço opcional para respostas'),
  ('footer_text',       'RH360 — Plataforma Estratégica de Gestão de Pessoas', 'Rodapé padrão'),
  ('brand_primary_color','#3b82f6',               'Cor primária usada em templates')
ON CONFLICT (key) DO NOTHING;
