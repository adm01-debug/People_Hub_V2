
-- Assets (patrimônio)
CREATE TABLE public.assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_tag TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('notebook','desktop','celular','tablet','monitor','headset','mobiliario','veiculo','outro')),
  brand TEXT, model TEXT, serial_number TEXT,
  purchase_date DATE, purchase_price NUMERIC(12,2),
  warranty_until DATE,
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available','assigned','maintenance','retired','lost')),
  location_id UUID REFERENCES public.locations(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_assets_status ON public.assets(status);
CREATE INDEX idx_assets_category ON public.assets(category);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.assets TO authenticated;
GRANT ALL ON public.assets TO service_role;
ALTER TABLE public.assets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "assets read auth" ON public.assets FOR SELECT TO authenticated USING (true);
CREATE POLICY "assets write admin" ON public.assets FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_assets_updated_at BEFORE UPDATE ON public.assets FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.asset_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id UUID NOT NULL REFERENCES public.assets(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  assigned_at DATE NOT NULL DEFAULT CURRENT_DATE,
  returned_at DATE,
  condition_at_assignment TEXT,
  condition_at_return TEXT,
  responsibility_signed BOOLEAN NOT NULL DEFAULT FALSE,
  signed_at TIMESTAMPTZ,
  assigned_by UUID,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (returned_at IS NULL OR returned_at >= assigned_at)
);
CREATE INDEX idx_aa_asset ON public.asset_assignments(asset_id);
CREATE INDEX idx_aa_user ON public.asset_assignments(user_id);
CREATE UNIQUE INDEX uniq_asset_active ON public.asset_assignments(asset_id) WHERE returned_at IS NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.asset_assignments TO authenticated;
GRANT ALL ON public.asset_assignments TO service_role;
ALTER TABLE public.asset_assignments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "aa read self/admin/manager" ON public.asset_assignments FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR has_role(auth.uid(),'admin') OR is_manager_of(auth.uid(), user_id));
CREATE POLICY "aa write admin" ON public.asset_assignments FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_aa_updated_at BEFORE UPDATE ON public.asset_assignments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Trigger: manter status do asset em sincronia
CREATE OR REPLACE FUNCTION public.sync_asset_status() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.returned_at IS NULL THEN
    UPDATE public.assets SET status = 'assigned' WHERE id = NEW.asset_id;
  ELSIF TG_OP = 'UPDATE' AND OLD.returned_at IS NULL AND NEW.returned_at IS NOT NULL THEN
    UPDATE public.assets SET status = 'available' WHERE id = NEW.asset_id;
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER trg_aa_sync_status AFTER INSERT OR UPDATE ON public.asset_assignments
  FOR EACH ROW EXECUTE FUNCTION public.sync_asset_status();

-- Organization documents
CREATE TABLE public.organization_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL DEFAULT 'politica' CHECK (category IN ('politica','manual','termo','contrato','comunicado','beneficio','seguranca','outro')),
  document_type TEXT NOT NULL DEFAULT 'file' CHECK (document_type IN ('file','link','text')),
  file_url TEXT,
  external_url TEXT,
  content TEXT,
  version TEXT NOT NULL DEFAULT '1.0',
  requires_acknowledgment BOOLEAN NOT NULL DEFAULT FALSE,
  audience TEXT NOT NULL DEFAULT 'all' CHECK (audience IN ('all','managers','admins')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  published_at TIMESTAMPTZ DEFAULT now(),
  archived_at TIMESTAMPTZ,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_orgdoc_active ON public.organization_documents(is_active, category);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.organization_documents TO authenticated;
GRANT ALL ON public.organization_documents TO service_role;
ALTER TABLE public.organization_documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "orgdoc read audience" ON public.organization_documents FOR SELECT TO authenticated
  USING (is_active AND (audience = 'all'
    OR (audience = 'managers' AND (has_role(auth.uid(),'gestor') OR has_role(auth.uid(),'admin')))
    OR (audience = 'admins' AND has_role(auth.uid(),'admin'))));
CREATE POLICY "orgdoc write admin" ON public.organization_documents FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_orgdoc_updated_at BEFORE UPDATE ON public.organization_documents FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Acknowledgments (aceite de leitura)
CREATE TABLE public.document_acknowledgments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES public.organization_documents(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  acknowledged_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  version_at_ack TEXT NOT NULL,
  ip_address TEXT,
  UNIQUE (document_id, user_id, version_at_ack)
);
GRANT SELECT, INSERT ON public.document_acknowledgments TO authenticated;
GRANT ALL ON public.document_acknowledgments TO service_role;
ALTER TABLE public.document_acknowledgments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "docack read self admin" ON public.document_acknowledgments FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR has_role(auth.uid(),'admin'));
CREATE POLICY "docack insert self" ON public.document_acknowledgments FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());
