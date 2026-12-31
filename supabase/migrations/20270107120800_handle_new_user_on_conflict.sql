-- Defesa em profundidade no trigger de provisionamento de usuario.
--
-- public.handle_new_user() (20260418012306) insere em profiles e em user_roles
-- sem ON CONFLICT. Hoje nao existe caminho que reexecute os dois INSERTs na
-- mesma transacao (has_role e STABLE e nao enxerga a linha ainda nao commitada),
-- entao nao ha bug ativo. O risco e de retry do GoTrue, reimport de usuarios ou
-- restore de backup: nesses casos o trigger roda de novo para um id que ja tem
-- profile e o cadastro falha com duplicate key, derrubando a criacao do usuario.
--
-- Torna o provisionamento idempotente. O comportamento observavel nao muda em
-- nenhum caminho normal: as linhas inseridas sao identicas.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.email
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'colaborador')
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN NEW;
END;
$$;