-- Etapa F do roadmap de Clima: canal de opinioes anonimo.
-- Regra dura: nenhuma policy pode revelar author_id a admin. O autor le o
-- proprio vinculo; o RH le a mensagem mas nunca o vinculo.

CREATE TYPE public.opinion_message_status AS ENUM ('new', 'in_review', 'answered', 'archived');

CREATE TABLE public.opinion_channel_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  body text NOT NULL,
  category text,
  status public.opinion_message_status NOT NULL DEFAULT 'new',
  converted_plan_id uuid REFERENCES public.action_plans(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT opinion_channel_body_nao_vazio CHECK (length(btrim(body)) > 0),
  CONSTRAINT opinion_channel_body_tamanho CHECK (length(body) <= 4000)
);

CREATE TABLE public.opinion_channel_replies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL REFERENCES public.opinion_channel_messages(id) ON DELETE CASCADE,
  body text NOT NULL,
  author_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT opinion_channel_reply_nao_vazio CHECK (length(btrim(body)) > 0),
  CONSTRAINT opinion_channel_reply_tamanho CHECK (length(body) <= 4000)
);

-- Vinculo de autoria guardado em tabela propria: quem le a mensagem nunca ve o autor.
CREATE TABLE public.opinion_channel_authors (
  message_id uuid PRIMARY KEY REFERENCES public.opinion_channel_messages(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_opinion_channel_messages_status ON public.opinion_channel_messages(status);
CREATE INDEX idx_opinion_channel_messages_category ON public.opinion_channel_messages(category);
CREATE INDEX idx_opinion_channel_messages_created ON public.opinion_channel_messages(created_at DESC);
CREATE INDEX idx_opinion_channel_replies_message ON public.opinion_channel_replies(message_id);
CREATE INDEX idx_opinion_channel_authors_author ON public.opinion_channel_authors(author_id);

CREATE TRIGGER trg_opinion_channel_messages_updated
  BEFORE UPDATE ON public.opinion_channel_messages
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Publica a mensagem e registra a autoria na mesma transacao, sem devolver o autor.
CREATE OR REPLACE FUNCTION public.submit_opinion_message(_body text, _category text DEFAULT NULL)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _id uuid;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'autenticacao obrigatoria' USING ERRCODE = '28000';
  END IF;
  IF _body IS NULL OR length(btrim(_body)) = 0 THEN
    RAISE EXCEPTION 'mensagem vazia' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.opinion_channel_messages(body, category)
  VALUES (btrim(_body), NULLIF(btrim(coalesce(_category, '')), ''))
  RETURNING id INTO _id;

  INSERT INTO public.opinion_channel_authors(message_id, author_id)
  VALUES (_id, _uid);

  RETURN _id;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_opinion_message(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.submit_opinion_message(text, text) FROM anon;
GRANT EXECUTE ON FUNCTION public.submit_opinion_message(text, text) TO authenticated;

-- Converte uma mensagem em plano de acao (Etapa E) sem expor quem escreveu.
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
  IF NOT (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager')) THEN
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

-- Mensagens: RH le e modera; o autor le a propria. Nunca ha join expondo o autor.
CREATE POLICY "Rh le mensagens do canal" ON public.opinion_channel_messages
  FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'manager')
    OR EXISTS (SELECT 1 FROM public.opinion_channel_authors a WHERE a.message_id = id AND a.author_id = auth.uid())
  );

CREATE POLICY "Autor cria mensagem" ON public.opinion_channel_messages
  FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "Rh modera mensagens" ON public.opinion_channel_messages
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager'))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager'));

CREATE POLICY "Rh remove mensagens" ON public.opinion_channel_messages
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Respostas: RH escreve e o autor da mensagem acompanha a thread.
CREATE POLICY "Le respostas visiveis" ON public.opinion_channel_replies
  FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'manager')
    OR EXISTS (
      SELECT 1 FROM public.opinion_channel_authors a
      WHERE a.message_id = opinion_channel_replies.message_id AND a.author_id = auth.uid()
    )
  );

CREATE POLICY "Rh responde" ON public.opinion_channel_replies
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager'));

CREATE POLICY "Rh edita resposta" ON public.opinion_channel_replies
  FOR UPDATE TO authenticated
  USING (author_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
  WITH CHECK (author_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Rh remove resposta" ON public.opinion_channel_replies
  FOR DELETE TO authenticated
  USING (author_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

-- Autoria: SOMENTE o proprio autor le o seu vinculo. Admin nao tem policy aqui.
CREATE POLICY "Autor ve o proprio vinculo" ON public.opinion_channel_authors
  FOR SELECT TO authenticated
  USING (author_id = auth.uid());

CREATE POLICY "Autor registra o proprio vinculo" ON public.opinion_channel_authors
  FOR INSERT TO authenticated
  WITH CHECK (author_id = auth.uid());

CREATE POLICY "Autor remove o proprio vinculo" ON public.opinion_channel_authors
  FOR DELETE TO authenticated
  USING (author_id = auth.uid());
