-- =========================================================
-- Etapa 5 — Reconhecimento (elogios públicos e mural)
-- =========================================================

CREATE TABLE public.company_values (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  icon text NOT NULL DEFAULT 'Award',
  color text NOT NULL DEFAULT 'primary',
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.company_values TO authenticated;
GRANT ALL ON public.company_values TO service_role;

CREATE TABLE public.recognitions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL,
  receiver_id uuid NOT NULL,
  value_id uuid REFERENCES public.company_values(id) ON DELETE SET NULL,
  message text NOT NULL,
  points integer NOT NULL DEFAULT 0 CHECK (points >= 0 AND points <= 100),
  visibility text NOT NULL DEFAULT 'public'
    CHECK (visibility IN ('public','private')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT recognitions_no_self CHECK (sender_id <> receiver_id),
  CONSTRAINT recognitions_message_len CHECK (char_length(btrim(message)) BETWEEN 3 AND 2000)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.recognitions TO authenticated;
GRANT ALL ON public.recognitions TO service_role;

CREATE TABLE public.recognition_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recognition_id uuid NOT NULL REFERENCES public.recognitions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  emoji text NOT NULL DEFAULT '👏' CHECK (char_length(emoji) BETWEEN 1 AND 8),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (recognition_id, user_id, emoji)
);

GRANT SELECT, INSERT, DELETE ON public.recognition_reactions TO authenticated;
GRANT ALL ON public.recognition_reactions TO service_role;

CREATE INDEX idx_recognitions_receiver ON public.recognitions(receiver_id);
CREATE INDEX idx_recognitions_sender ON public.recognitions(sender_id);
CREATE INDEX idx_recognitions_created ON public.recognitions(created_at DESC);
CREATE INDEX idx_recognitions_value ON public.recognitions(value_id);
CREATE INDEX idx_recognition_reactions_rec ON public.recognition_reactions(recognition_id);

-- ===== RLS =====
ALTER TABLE public.company_values ENABLE ROW LEVEL SECURITY;

CREATE POLICY "company_values_select" ON public.company_values
FOR SELECT TO authenticated
USING (is_active OR public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "company_values_write" ON public.company_values
FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

ALTER TABLE public.recognitions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "recognitions_select" ON public.recognitions
FOR SELECT TO authenticated
USING (
  visibility = 'public'
  OR sender_id = auth.uid()
  OR receiver_id = auth.uid()
  OR public.has_role(auth.uid(), 'admin'::app_role)
);

CREATE POLICY "recognitions_insert" ON public.recognitions
FOR INSERT TO authenticated
WITH CHECK (sender_id = auth.uid());

CREATE POLICY "recognitions_update_own" ON public.recognitions
FOR UPDATE TO authenticated
USING (sender_id = auth.uid())
WITH CHECK (sender_id = auth.uid());

CREATE POLICY "recognitions_delete_own" ON public.recognitions
FOR DELETE TO authenticated
USING (sender_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role));

ALTER TABLE public.recognition_reactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "recognition_reactions_select" ON public.recognition_reactions
FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.recognitions r
    WHERE r.id = recognition_reactions.recognition_id
      AND (
        r.visibility = 'public'
        OR r.sender_id = auth.uid()
        OR r.receiver_id = auth.uid()
        OR public.has_role(auth.uid(), 'admin'::app_role)
      )
  )
);

CREATE POLICY "recognition_reactions_insert" ON public.recognition_reactions
FOR INSERT TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND EXISTS (
    SELECT 1 FROM public.recognitions r
    WHERE r.id = recognition_reactions.recognition_id
      AND (
        r.visibility = 'public'
        OR r.sender_id = auth.uid()
        OR r.receiver_id = auth.uid()
      )
  )
);

CREATE POLICY "recognition_reactions_delete_own" ON public.recognition_reactions
FOR DELETE TO authenticated
USING (user_id = auth.uid());

-- ===== updated_at triggers =====
CREATE TRIGGER trg_company_values_updated_at
BEFORE UPDATE ON public.company_values
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_recognitions_updated_at
BEFORE UPDATE ON public.recognitions
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ===== Seed dos valores padrão =====
INSERT INTO public.company_values (name, description, icon, color) VALUES
  ('Colaboração', 'Trabalha junto e apoia o time para chegar mais longe.', 'Users', 'primary'),
  ('Excelência', 'Entrega com qualidade e cuida dos detalhes.', 'Award', 'primary'),
  ('Protagonismo', 'Toma a frente e resolve com autonomia.', 'Rocket', 'primary'),
  ('Foco no cliente', 'Coloca a necessidade do cliente no centro das decisões.', 'Heart', 'primary'),
  ('Inovação', 'Propõe novas formas de fazer e experimenta com responsabilidade.', 'Lightbulb', 'primary');
