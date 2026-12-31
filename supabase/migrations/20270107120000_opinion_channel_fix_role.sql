-- E017 (RM-021): o canal de opinioes usava o papel 'manager', que nao existe no
-- enum public.app_role. A migration 20260728160000 falha em
-- "CREATE POLICY Rh le mensagens do canal" com
--   invalid input value for enum app_role: "manager"
-- deixando as tabelas criadas e as policies ausentes.
--
-- Decisao D22 (A): a moderacao e a leitura do canal ficam restritas a RH e
-- administradores. Como nao existe papel 'rh' no enum, a regra resolve para 'admin'.
--
-- Idempotente: pode rodar sobre o estado parcial deixado pela falha, sobre uma
-- instalacao ja correta ou do zero. Nao altera o enum e nao mexe no anonimato.

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $do$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'opinion_message_status') THEN
    CREATE TYPE public.opinion_message_status AS ENUM ('new', 'in_review', 'answered', 'archived');
  END IF;
END
$do$;

CREATE TABLE IF NOT EXISTS public.opinion_channel_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  body text NOT NULL,
  category text,
  status public.opinion_message_status NOT NULL DEFAULT 'new',
  converted_plan_id uuid REFERENCES public.action_plans(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT opinion_channel_messages_body_not_blank CHECK (length(btrim(body)) > 0),
  CONSTRAINT opinion_channel_messages_body_max CHECK (length(body) <= 4000)
);

CREATE TABLE IF NOT EXISTS public.opinion_channel_replies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL REFERENCES public.opinion_channel_messages(id) ON DELETE CASCADE,
  body text NOT NULL,
  author_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT opinion_channel_replies_body_not_blank CHECK (length(btrim(body)) > 0)
);

CREATE TABLE IF NOT EXISTS public.opinion_channel_authors (
  message_id uuid PRIMARY KEY REFERENCES public.opinion_channel_messages(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_opinion_channel_messages_status ON public.opinion_channel_messages(status);
CREATE INDEX IF NOT EXISTS idx_opinion_channel_messages_category ON public.opinion_channel_messages(category);
CREATE INDEX IF NOT EXISTS idx_opinion_channel_messages_created ON public.opinion_channel_messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_opinion_channel_replies_message ON public.opinion_channel_replies(message_id);
CREATE INDEX IF NOT EXISTS idx_opinion_channel_authors_author ON public.opinion_channel_authors(author_id);

DROP TRIGGER IF EXISTS trg_opinion_channel_messages_updated ON public.opinion_channel_messages;
CREATE TRIGGER trg_opinion_channel_messages_updated
  BEFORE UPDATE ON public.opinion_channel_messages
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- D22 (A): so administradores convertem a mensagem em plano de acao.
CREATE OR REPLACE FUNCTION public.convert_opinion_to_action_plan(
  _message_id uuid,
  _title text,
  _department_id uuid DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _plan uuid;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'permissao negada' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.action_plans(title, description, department_id, created_by, status)
  VALUES (
    _title,
    (SELECT body FROM public.opinion_channel_messages WHERE id = _message_id),
    _department_id,
    auth.uid(),
    'active'
  )
  RETURNING id INTO _plan;

  UPDATE public.opinion_channel_messages
     SET converted_plan_id = _plan,
         status = 'in_review'
   WHERE id = _message_id;

  RETURN _plan;
END;
$$;

REVOKE ALL ON FUNCTION public.convert_opinion_to_action_plan(uuid, text, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.convert_opinion_to_action_plan(uuid, text, uuid) FROM anon;
GRANT EXECUTE ON FUNCTION public.convert_opinion_to_action_plan(uuid, text, uuid) TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.opinion_channel_messages TO authenticated;
GRANT ALL ON public.opinion_channel_messages TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.opinion_channel_replies TO authenticated;
GRANT ALL ON public.opinion_channel_replies TO service_role;
GRANT SELECT ON public.opinion_channel_authors TO authenticated;
GRANT ALL ON public.opinion_channel_authors TO service_role;

ALTER TABLE public.opinion_channel_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opinion_channel_replies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opinion_channel_authors ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Rh le mensagens do canal" ON public.opinion_channel_messages;
CREATE POLICY "Rh le mensagens do canal" ON public.opinion_channel_messages
  FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    OR EXISTS (SELECT 1 FROM public.opinion_channel_authors a WHERE a.message_id = id AND a.author_id = auth.uid())
  );

DROP POLICY IF EXISTS "Autor cria mensagem" ON public.opinion_channel_messages;
CREATE POLICY "Autor cria mensagem" ON public.opinion_channel_messages
  FOR INSERT TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Rh modera mensagens" ON public.opinion_channel_messages;
CREATE POLICY "Rh modera mensagens" ON public.opinion_channel_messages
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Rh remove mensagens" ON public.opinion_channel_messages;
CREATE POLICY "Rh remove mensagens" ON public.opinion_channel_messages
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Le respostas visiveis" ON public.opinion_channel_replies;
CREATE POLICY "Le respostas visiveis" ON public.opinion_channel_replies
  FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    OR EXISTS (
      SELECT 1 FROM public.opinion_channel_authors a
      WHERE a.message_id = opinion_channel_replies.message_id AND a.author_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Rh responde" ON public.opinion_channel_replies;
CREATE POLICY "Rh responde" ON public.opinion_channel_replies
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Rh edita resposta" ON public.opinion_channel_replies;
CREATE POLICY "Rh edita resposta" ON public.opinion_channel_replies
  FOR UPDATE TO authenticated
  USING (author_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
  WITH CHECK (author_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Rh remove resposta" ON public.opinion_channel_replies;
CREATE POLICY "Rh remove resposta" ON public.opinion_channel_replies
  FOR DELETE TO authenticated
  USING (author_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Autor ve o proprio vinculo" ON public.opinion_channel_authors;
CREATE POLICY "Autor ve o proprio vinculo" ON public.opinion_channel_authors
  FOR SELECT TO authenticated
  USING (author_id = auth.uid());

DROP POLICY IF EXISTS "Autor registra o proprio vinculo" ON public.opinion_channel_authors;
CREATE POLICY "Autor registra o proprio vinculo" ON public.opinion_channel_authors
  FOR INSERT TO authenticated
  WITH CHECK (author_id = auth.uid());

DROP POLICY IF EXISTS "Autor remove o proprio vinculo" ON public.opinion_channel_authors;
CREATE POLICY "Autor remove o proprio vinculo" ON public.opinion_channel_authors
  FOR DELETE TO authenticated
  USING (author_id = auth.uid());

COMMIT;