
CREATE OR REPLACE FUNCTION public.seed_first_user_data()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _profile_count int;
  _ana_id uuid := gen_random_uuid();
  _carlos_id uuid := gen_random_uuid();
  _obj1_id uuid := gen_random_uuid();
  _obj2_id uuid := gen_random_uuid();
BEGIN
  SELECT count(*) INTO _profile_count FROM public.profiles;
  IF _profile_count <> 1 THEN
    RETURN NEW;
  END IF;

  -- Demo profiles (sem auth user — apenas para popular relacionamentos)
  INSERT INTO public.profiles (id, full_name, email, job_title, department)
  VALUES
    (_ana_id, 'Ana Silva (demo)', 'ana.demo@empresa.com', 'Product Designer', 'Design'),
    (_carlos_id, 'Carlos Mendes (demo)', 'carlos.demo@empresa.com', 'Engenheiro de Software', 'Engenharia');

  INSERT INTO public.user_roles (user_id, role) VALUES
    (_ana_id, 'colaborador'),
    (_carlos_id, 'colaborador');

  -- Feedbacks de exemplo
  INSERT INTO public.feedbacks (from_id, to_id, type, message, is_public) VALUES
    (_ana_id, NEW.id, 'praise', 'Excelente trabalho na última entrega — sua organização ajudou todo o time a manter o ritmo!', true),
    (_carlos_id, NEW.id, 'constructive', 'Sugestão: documentar mais cedo as decisões técnicas pode acelerar revisões. Seguimos juntos!', true),
    (NEW.id, _ana_id, 'praise', 'Sua proposta de design ficou impecável. Clareza visual e alinhamento perfeito com o briefing.', true),
    (NEW.id, _carlos_id, 'suggestion', 'Que tal montarmos uma sessão semanal de pair programming? Acho que vai render bastante.', true);

  -- Objetivos do usuário
  INSERT INTO public.objectives (id, owner_id, title, description, scope, period, status)
  VALUES
    (_obj1_id, NEW.id, 'Acelerar entregas do squad', 'Reduzir lead time e aumentar previsibilidade das releases.', 'individual', 'Q1 2026', 'in_progress'),
    (_obj2_id, NEW.id, 'Desenvolver liderança técnica', 'Fortalecer presença técnica e mentoria no time.', 'individual', 'Q1 2026', 'in_progress');

  -- Key results (progresso será recalculado pelo trigger recalc_kr_progress)
  INSERT INTO public.key_results (objective_id, title, metric, start_value, current_value, target_value)
  VALUES
    (_obj1_id, 'Reduzir lead time médio para 5 dias', 'dias',  10, 7,   5),
    (_obj1_id, 'Atingir 90% de releases sem rollback', '%',    70, 82,  90),
    (_obj1_id, 'Concluir 12 deploys no trimestre',     'deploys', 0, 4, 12),
    (_obj2_id, 'Mentorear 3 colegas com 1:1 quinzenal','pessoas', 0, 1,  3),
    (_obj2_id, 'Publicar 4 artigos técnicos internos', 'artigos', 0, 1,  4);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS seed_first_user_data_trigger ON public.profiles;
CREATE TRIGGER seed_first_user_data_trigger
  AFTER INSERT ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.seed_first_user_data();
