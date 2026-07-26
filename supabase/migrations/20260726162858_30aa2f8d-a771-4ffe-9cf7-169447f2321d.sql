-- ============ Etapa 7: LMS (trilhas) + gamificação ============

CREATE TABLE public.learning_paths (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  cover_url text,
  category text,
  is_published boolean NOT NULL DEFAULT false,
  points_reward integer NOT NULL DEFAULT 100,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.learning_paths TO authenticated;
GRANT ALL ON public.learning_paths TO service_role;
ALTER TABLE public.learning_paths ENABLE ROW LEVEL SECURITY;
CREATE POLICY "View published paths" ON public.learning_paths FOR SELECT TO authenticated
  USING (is_published OR public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins manage paths" ON public.learning_paths FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TABLE public.learning_path_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  path_id uuid NOT NULL REFERENCES public.learning_paths(id) ON DELETE CASCADE,
  training_id uuid NOT NULL REFERENCES public.trainings(id) ON DELETE CASCADE,
  position integer NOT NULL DEFAULT 0,
  is_required boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (path_id, training_id)
);
CREATE INDEX idx_lpi_path ON public.learning_path_items(path_id, position);
CREATE INDEX idx_lpi_training ON public.learning_path_items(training_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.learning_path_items TO authenticated;
GRANT ALL ON public.learning_path_items TO service_role;
ALTER TABLE public.learning_path_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "View path items" ON public.learning_path_items FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.learning_paths p WHERE p.id = path_id AND (p.is_published OR public.has_role(auth.uid(), 'admin'::app_role))));
CREATE POLICY "Admins manage path items" ON public.learning_path_items FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TABLE public.learning_path_enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  path_id uuid NOT NULL REFERENCES public.learning_paths(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress','completed')),
  progress numeric(5,2) NOT NULL DEFAULT 0,
  enrolled_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (path_id, user_id)
);
CREATE INDEX idx_lpe_user ON public.learning_path_enrollments(user_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.learning_path_enrollments TO authenticated;
GRANT ALL ON public.learning_path_enrollments TO service_role;
ALTER TABLE public.learning_path_enrollments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "View own path enrollments" ON public.learning_path_enrollments FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role) OR public.is_manager_of(auth.uid(), user_id));
CREATE POLICY "Manage own path enrollments" ON public.learning_path_enrollments FOR ALL TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role));

CREATE TABLE public.learning_points_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  points integer NOT NULL,
  reason text NOT NULL,
  source_type text NOT NULL CHECK (source_type IN ('training','path','manual')),
  source_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, source_type, source_id)
);
CREATE INDEX idx_lpl_user ON public.learning_points_log(user_id, created_at DESC);
GRANT SELECT ON public.learning_points_log TO authenticated;
GRANT ALL ON public.learning_points_log TO service_role;
ALTER TABLE public.learning_points_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "View points" ON public.learning_points_log FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage points" ON public.learning_points_log FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TABLE public.learning_badges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  badge_key text NOT NULL,
  label text NOT NULL,
  icon text,
  awarded_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, badge_key)
);
CREATE INDEX idx_lb_user ON public.learning_badges(user_id);
GRANT SELECT ON public.learning_badges TO authenticated;
GRANT ALL ON public.learning_badges TO service_role;
ALTER TABLE public.learning_badges ENABLE ROW LEVEL SECURITY;
CREATE POLICY "View badges" ON public.learning_badges FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage badges" ON public.learning_badges FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER trg_lp_updated BEFORE UPDATE ON public.learning_paths
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_lpe_updated BEFORE UPDATE ON public.learning_path_enrollments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Recalcula trilhas quando um treinamento muda de estado
CREATE OR REPLACE FUNCTION public.recalc_learning_paths_for_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _p record;
  _total int;
  _done int;
  _pct numeric;
  _completed_count int;
BEGIN
  -- Pontos por treinamento concluído (idempotente via UNIQUE)
  IF NEW.status = 'completed' THEN
    INSERT INTO public.learning_points_log(user_id, points, reason, source_type, source_id)
    VALUES (NEW.user_id, 20, 'Treinamento concluído', 'training', NEW.training_id)
    ON CONFLICT DO NOTHING;
  END IF;

  FOR _p IN
    SELECT DISTINCT i.path_id
    FROM public.learning_path_items i
    WHERE i.training_id = NEW.training_id
  LOOP
    SELECT COUNT(*) INTO _total
      FROM public.learning_path_items i WHERE i.path_id = _p.path_id AND i.is_required;

    SELECT COUNT(*) INTO _done
      FROM public.learning_path_items i
      JOIN public.training_enrollments te
        ON te.training_id = i.training_id AND te.user_id = NEW.user_id
      WHERE i.path_id = _p.path_id AND i.is_required AND te.status = 'completed';

    _pct := CASE WHEN _total = 0 THEN 0 ELSE ROUND((_done::numeric / _total) * 100, 2) END;

    UPDATE public.learning_path_enrollments e
      SET progress = _pct,
          status = CASE WHEN _pct >= 100 THEN 'completed' ELSE 'in_progress' END,
          completed_at = CASE WHEN _pct >= 100 THEN COALESCE(e.completed_at, now()) ELSE NULL END,
          updated_at = now()
      WHERE e.path_id = _p.path_id AND e.user_id = NEW.user_id;

    IF _pct >= 100 THEN
      INSERT INTO public.learning_points_log(user_id, points, reason, source_type, source_id)
      SELECT NEW.user_id, lp.points_reward, 'Trilha concluída: ' || lp.title, 'path', lp.id
      FROM public.learning_paths lp
      WHERE lp.id = _p.path_id
        AND EXISTS (SELECT 1 FROM public.learning_path_enrollments e
                    WHERE e.path_id = _p.path_id AND e.user_id = NEW.user_id)
      ON CONFLICT DO NOTHING;
    END IF;
  END LOOP;

  -- Conquistas por marcos de treinamentos concluídos
  SELECT COUNT(*) INTO _completed_count
    FROM public.training_enrollments te
    WHERE te.user_id = NEW.user_id AND te.status = 'completed';

  IF _completed_count >= 1 THEN
    INSERT INTO public.learning_badges(user_id, badge_key, label, icon)
    VALUES (NEW.user_id, 'first_training', 'Primeiro passo', 'Sparkles') ON CONFLICT DO NOTHING;
  END IF;
  IF _completed_count >= 5 THEN
    INSERT INTO public.learning_badges(user_id, badge_key, label, icon)
    VALUES (NEW.user_id, 'five_trainings', 'Aprendiz dedicado', 'BookOpen') ON CONFLICT DO NOTHING;
  END IF;
  IF _completed_count >= 10 THEN
    INSERT INTO public.learning_badges(user_id, badge_key, label, icon)
    VALUES (NEW.user_id, 'ten_trainings', 'Mestre do conhecimento', 'GraduationCap') ON CONFLICT DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_recalc_learning_paths
AFTER INSERT OR UPDATE OF status ON public.training_enrollments
FOR EACH ROW EXECUTE FUNCTION public.recalc_learning_paths_for_user();

-- Leaderboard de aprendizagem
CREATE OR REPLACE FUNCTION public.get_learning_leaderboard(_limit integer DEFAULT 10)
RETURNS TABLE(
  out_user_id uuid,
  out_full_name text,
  out_avatar_url text,
  out_department text,
  out_points bigint,
  out_badges bigint,
  out_paths_completed bigint
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT
    p.id,
    p.full_name,
    p.avatar_url,
    p.department,
    COALESCE((SELECT SUM(l.points) FROM public.learning_points_log l WHERE l.user_id = p.id), 0)::bigint,
    (SELECT COUNT(*) FROM public.learning_badges b WHERE b.user_id = p.id)::bigint,
    (SELECT COUNT(*) FROM public.learning_path_enrollments e WHERE e.user_id = p.id AND e.status = 'completed')::bigint
  FROM public.profiles p
  WHERE auth.uid() IS NOT NULL
  ORDER BY 5 DESC, 6 DESC, p.full_name
  LIMIT GREATEST(COALESCE(_limit, 10), 1);
$$;

REVOKE EXECUTE ON FUNCTION public.get_learning_leaderboard(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_learning_leaderboard(integer) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.recalc_learning_paths_for_user() FROM PUBLIC;