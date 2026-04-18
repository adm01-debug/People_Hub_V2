-- Tabela de avaliações de treinamentos
CREATE TABLE public.training_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  training_id uuid NOT NULL REFERENCES public.trainings(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating int NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, training_id)
);

CREATE INDEX idx_training_reviews_training ON public.training_reviews(training_id);
CREATE INDEX idx_training_reviews_user ON public.training_reviews(user_id);

ALTER TABLE public.training_reviews ENABLE ROW LEVEL SECURITY;

-- SELECT: dono, admin, ou gestor do dono
CREATE POLICY "View training reviews"
ON public.training_reviews
FOR SELECT
TO authenticated
USING (
  user_id = auth.uid()
  OR has_role(auth.uid(), 'admin'::app_role)
  OR is_manager_of(auth.uid(), user_id)
);

-- INSERT: somente o próprio usuário e somente se concluiu o curso
CREATE POLICY "Insert own review when completed"
ON public.training_reviews
FOR INSERT
TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND EXISTS (
    SELECT 1 FROM public.training_enrollments e
    WHERE e.training_id = training_reviews.training_id
      AND e.user_id = auth.uid()
      AND e.status = 'completed'
  )
);

-- UPDATE: só o autor
CREATE POLICY "Update own review"
ON public.training_reviews
FOR UPDATE
TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- DELETE: só o autor
CREATE POLICY "Delete own review"
ON public.training_reviews
FOR DELETE
TO authenticated
USING (user_id = auth.uid());

-- Trigger updated_at
CREATE TRIGGER update_training_reviews_updated_at
BEFORE UPDATE ON public.training_reviews
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Função para recalcular rating médio do curso
CREATE OR REPLACE FUNCTION public.recalc_training_rating()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _training uuid;
  _avg numeric;
BEGIN
  _training := COALESCE(NEW.training_id, OLD.training_id);
  SELECT AVG(rating)::numeric(3,2) INTO _avg
  FROM public.training_reviews
  WHERE training_id = _training;
  UPDATE public.trainings
  SET rating = _avg, updated_at = now()
  WHERE id = _training;
  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_recalc_training_rating
AFTER INSERT OR UPDATE OR DELETE ON public.training_reviews
FOR EACH ROW EXECUTE FUNCTION public.recalc_training_rating();