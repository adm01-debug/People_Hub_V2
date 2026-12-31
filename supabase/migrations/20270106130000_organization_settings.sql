-- Configurações globais da organização.
-- A aba Organização (src/components/configuracoes/OrganizationTab.tsx) tinha
-- "Nome da Empresa" hardcoded e um botão "Salvar" que só exibia um toast
-- ("em breve"). Trabalho parcial de agente anterior: a tela existia, o backend não.
-- Esta migration cria o armazenamento key/value que a tela consome.
--
-- Leitura: qualquer usuário autenticado (a tela mostra o nome da empresa fora
-- do bloco admin também). Escrita: apenas admin, espelhando o formulário.

CREATE TABLE IF NOT EXISTS public.organization_settings (
  key TEXT NOT NULL PRIMARY KEY CHECK (key ~ '^[a-z0-9_]+$'),
  value TEXT NOT NULL DEFAULT '',
  description TEXT,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.organization_settings TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.organization_settings TO authenticated;
GRANT ALL ON public.organization_settings TO service_role;

ALTER TABLE public.organization_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "org_settings read authenticated" ON public.organization_settings;
CREATE POLICY "org_settings read authenticated"
  ON public.organization_settings FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "org_settings write admin" ON public.organization_settings;
CREATE POLICY "org_settings write admin"
  ON public.organization_settings FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "org_settings update admin" ON public.organization_settings;
CREATE POLICY "org_settings update admin"
  ON public.organization_settings FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "org_settings delete admin" ON public.organization_settings;
CREATE POLICY "org_settings delete admin"
  ON public.organization_settings FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

DROP TRIGGER IF EXISTS trg_org_settings_updated_at ON public.organization_settings;
CREATE TRIGGER trg_org_settings_updated_at
  BEFORE UPDATE ON public.organization_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Preenche updated_by automaticamente em qualquer escrita, para que a tela
-- consiga mostrar "última alteração por" sem o cliente ter que enviar o campo.
CREATE OR REPLACE FUNCTION public.set_org_settings_updated_by()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_by := auth.uid();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_org_settings_updated_by ON public.organization_settings;
CREATE TRIGGER trg_org_settings_updated_by
  BEFORE INSERT OR UPDATE ON public.organization_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_org_settings_updated_by();

INSERT INTO public.organization_settings (key, value, description) VALUES
  ('company_name', 'Empresa LTDA', 'Nome da empresa exibido em toda a plataforma'),
  ('company_trade_name', '', 'Nome fantasia, se diferente da razão social'),
  ('company_tax_id', '', 'CNPJ da organização'),
  ('company_timezone', 'America/Sao_Paulo', 'Fuso horário padrão da organização'),
  ('company_locale', 'pt-BR', 'Idioma/região padrão')
ON CONFLICT (key) DO NOTHING;