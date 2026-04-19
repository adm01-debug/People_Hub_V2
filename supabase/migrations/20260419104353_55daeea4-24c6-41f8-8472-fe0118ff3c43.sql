-- =========================================================
-- A) Realtime: restringir subscrições por canal
-- =========================================================
-- Habilita RLS em realtime.messages e cria policy que só permite
-- SELECT/broadcast quando o "topic" do canal pertence ao próprio usuário.
-- Convenção de nomes de canal usada pelo app:
--   notif-rt-<user_id>            (já em useNotifications)
--   user-rt-<user_id>             (genérico futuro)
--   admin-*                        (apenas admins)
-- Demais canais mantêm bloqueio padrão.
ALTER TABLE IF EXISTS realtime.messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated can receive own channels" ON realtime.messages;
CREATE POLICY "Authenticated can receive own channels"
  ON realtime.messages
  FOR SELECT
  TO authenticated
  USING (
    -- canal pessoal: notif-rt-<uid> / user-rt-<uid>
    (extension = 'postgres_changes' AND (
      topic = 'notif-rt-' || auth.uid()::text
      OR topic = 'user-rt-' || auth.uid()::text
    ))
    OR (extension = 'broadcast' AND (
      topic = 'notif-rt-' || auth.uid()::text
      OR topic = 'user-rt-' || auth.uid()::text
    ))
    OR public.has_role(auth.uid(), 'admin'::public.app_role)
  );

DROP POLICY IF EXISTS "Authenticated can broadcast own channels" ON realtime.messages;
CREATE POLICY "Authenticated can broadcast own channels"
  ON realtime.messages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (extension = 'broadcast' AND (
      topic = 'notif-rt-' || auth.uid()::text
      OR topic = 'user-rt-' || auth.uid()::text
    ))
    OR public.has_role(auth.uid(), 'admin'::public.app_role)
  );

COMMENT ON POLICY "Authenticated can receive own channels" ON realtime.messages IS
  'Cada usuário só recebe broadcasts/postgres_changes em canais com seu próprio uid no topic. Admins recebem tudo.';

-- =========================================================
-- B) Profiles: restringir SELECT amplo
-- =========================================================
DROP POLICY IF EXISTS "Authenticated can view profiles" ON public.profiles;

-- Admins veem tudo
CREATE POLICY "Admins can view all profiles"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

COMMENT ON POLICY "Admins can view all profiles" ON public.profiles IS
  'Admins têm acesso completo ao diretório (gestão de pessoas).';

-- Usuário comum: próprio + gestor + liderados + pessoas com vínculo
CREATE POLICY "Users can view related profiles"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    -- próprio perfil
    id = auth.uid()
    -- meu gestor
    OR id = (SELECT manager_id FROM public.profiles WHERE id = auth.uid())
    -- meus liderados (sou manager_of(id))
    OR public.is_manager_of(auth.uid(), id)
    -- pessoas com quem troquei feedback
    OR EXISTS (
      SELECT 1 FROM public.feedbacks f
      WHERE (f.from_id = auth.uid() AND f.to_id = profiles.id)
         OR (f.to_id = auth.uid() AND f.from_id = profiles.id)
    )
    -- pessoas com quem tenho 1:1
    OR EXISTS (
      SELECT 1 FROM public.one_on_ones m
      WHERE (m.manager_id = auth.uid() AND m.report_id = profiles.id)
         OR (m.report_id = auth.uid() AND m.manager_id = profiles.id)
    )
    -- avaliações que envolvem ambos
    OR EXISTS (
      SELECT 1 FROM public.evaluations e
      WHERE (e.evaluator_id = auth.uid() AND e.evaluee_id = profiles.id)
         OR (e.evaluee_id = auth.uid() AND e.evaluator_id = profiles.id)
    )
    -- atualizações de KR feitas por ele em meus objetivos / e vice-versa
    OR EXISTS (
      SELECT 1 FROM public.key_result_updates kru
      JOIN public.key_results kr ON kr.id = kru.key_result_id
      JOIN public.objectives o ON o.id = kr.objective_id
      WHERE kru.user_id = profiles.id AND o.owner_id = auth.uid()
    )
    -- autor de pesquisa de clima
    OR EXISTS (
      SELECT 1 FROM public.climate_surveys cs
      WHERE cs.created_by = profiles.id
    )
    -- objetivos team/company expõem owner
    OR EXISTS (
      SELECT 1 FROM public.objectives o
      WHERE o.owner_id = profiles.id
        AND o.scope IN ('team'::public.objective_scope, 'company'::public.objective_scope)
    )
  );

COMMENT ON POLICY "Users can view related profiles" ON public.profiles IS
  'Não-admins só veem perfis com vínculo direto: próprio, gestor, liderados, contraparte de feedback/1:1/avaliação, atualizações em seus KRs, owners de objetivos team/company, criadores de pesquisa de clima. Email da empresa inteira deixa de ser exposto.';

-- =========================================================
-- C) Feedback reactions: alinhar visibilidade ao feedback
-- =========================================================
DROP POLICY IF EXISTS "View reactions" ON public.feedback_reactions;

CREATE POLICY "View reactions on visible feedbacks"
  ON public.feedback_reactions
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.feedbacks f
      WHERE f.id = feedback_reactions.feedback_id
        AND (
          f.is_public = true
          OR f.from_id = auth.uid()
          OR f.to_id = auth.uid()
          OR public.has_role(auth.uid(), 'admin'::public.app_role)
        )
    )
  );

COMMENT ON POLICY "View reactions on visible feedbacks" ON public.feedback_reactions IS
  'Reações só são visíveis se o feedback associado também for visível pelo usuário (mesma matriz de visibilidade da tabela feedbacks).';