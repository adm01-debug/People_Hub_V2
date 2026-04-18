CREATE OR REPLACE FUNCTION public.seed_first_user_data()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _profile_count int;
  _ana_id uuid := gen_random_uuid();
  _carlos_id uuid := gen_random_uuid();
  _obj1_id uuid := gen_random_uuid();
  _obj2_id uuid := gen_random_uuid();
  _survey_id uuid := gen_random_uuid();
  _q_enps uuid := gen_random_uuid();
  _q_s1 uuid := gen_random_uuid();
  _q_s2 uuid := gen_random_uuid();
  _q_s3 uuid := gen_random_uuid();
  _q_text uuid := gen_random_uuid();
BEGIN
  SELECT count(*) INTO _profile_count FROM public.profiles;
  IF _profile_count <> 1 THEN
    RETURN NEW;
  END IF;

  -- Cria auth users mínimos para os demos (sem senha utilizável)
  INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data, is_super_admin)
  VALUES
    (_ana_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ana.demo@empresa.com', '', now(), now(), now(), '{"provider":"demo"}'::jsonb, '{"full_name":"Ana Silva (demo)"}'::jsonb, false),
    (_carlos_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'carlos.demo@empresa.com', '', now(), now(), now(), '{"provider":"demo"}'::jsonb, '{"full_name":"Carlos Mendes (demo)"}'::jsonb, false);

  INSERT INTO public.profiles (id, full_name, email, job_title, department) VALUES
    (_ana_id, 'Ana Silva (demo)', 'ana.demo@empresa.com', 'Product Designer', 'Design'),
    (_carlos_id, 'Carlos Mendes (demo)', 'carlos.demo@empresa.com', 'Engenheiro de Software', 'Engenharia')
  ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, job_title = EXCLUDED.job_title, department = EXCLUDED.department;

  INSERT INTO public.user_roles (user_id, role) VALUES
    (_ana_id, 'colaborador'),
    (_carlos_id, 'colaborador')
  ON CONFLICT DO NOTHING;

  INSERT INTO public.feedbacks (from_id, to_id, type, message, is_public) VALUES
    (_ana_id, NEW.id, 'praise', 'Excelente trabalho na última entrega — sua organização ajudou todo o time a manter o ritmo!', true),
    (_carlos_id, NEW.id, 'constructive', 'Sugestão: documentar mais cedo as decisões técnicas pode acelerar revisões. Seguimos juntos!', true),
    (NEW.id, _ana_id, 'praise', 'Sua proposta de design ficou impecável. Clareza visual e alinhamento perfeito com o briefing.', true),
    (NEW.id, _carlos_id, 'suggestion', 'Que tal montarmos uma sessão semanal de pair programming? Acho que vai render bastante.', true);

  INSERT INTO public.objectives (id, owner_id, title, description, scope, period, status) VALUES
    (_obj1_id, NEW.id, 'Acelerar entregas do squad', 'Reduzir lead time e aumentar previsibilidade das releases.', 'individual', 'Q1 2026', 'in_progress'),
    (_obj2_id, NEW.id, 'Desenvolver liderança técnica', 'Fortalecer presença técnica e mentoria no time.', 'individual', 'Q1 2026', 'in_progress');

  INSERT INTO public.key_results (objective_id, title, metric, start_value, current_value, target_value) VALUES
    (_obj1_id, 'Reduzir lead time médio para 5 dias', 'dias',  10, 7,   5),
    (_obj1_id, 'Atingir 90% de releases sem rollback', '%',    70, 82,  90),
    (_obj1_id, 'Concluir 12 deploys no trimestre',     'deploys', 0, 4, 12),
    (_obj2_id, 'Mentorear 3 colegas com 1:1 quinzenal','pessoas', 0, 1,  3),
    (_obj2_id, 'Publicar 4 artigos técnicos internos', 'artigos', 0, 1,  4);

  -- ===== Clima: pesquisa ativa demo =====
  INSERT INTO public.climate_surveys (id, name, description, start_date, end_date, status, is_anonymous, created_by)
  VALUES (_survey_id, 'Pulse Q1 2026', 'Pesquisa rápida para sentir o pulso do time neste trimestre.', current_date - 7, current_date + 14, 'active', true, NEW.id);

  INSERT INTO public.survey_questions (id, survey_id, text, type, position) VALUES
    (_q_enps, _survey_id, 'De 0 a 10, o quanto você recomendaria a empresa como um ótimo lugar para trabalhar?', 'enps', 1),
    (_q_s1,   _survey_id, 'Estou satisfeito(a) com a clareza dos objetivos do meu time.', 'scale', 2),
    (_q_s2,   _survey_id, 'Sinto que recebo feedback útil sobre meu trabalho com frequência.', 'scale', 3),
    (_q_s3,   _survey_id, 'Tenho oportunidades reais de crescimento e aprendizado.', 'scale', 4),
    (_q_text, _survey_id, 'O que poderíamos melhorar nas próximas semanas?', 'text', 5);

  -- Respostas anônimas (8 respondentes simulados)
  INSERT INTO public.survey_responses (survey_id, question_id, user_id, numeric_value) VALUES
    (_survey_id, _q_enps, NULL, 10), (_survey_id, _q_enps, NULL, 9),
    (_survey_id, _q_enps, NULL, 9),  (_survey_id, _q_enps, NULL, 8),
    (_survey_id, _q_enps, NULL, 7),  (_survey_id, _q_enps, NULL, 8),
    (_survey_id, _q_enps, NULL, 6),  (_survey_id, _q_enps, NULL, 9),
    (_survey_id, _q_s1, NULL, 4), (_survey_id, _q_s1, NULL, 5),
    (_survey_id, _q_s1, NULL, 4), (_survey_id, _q_s1, NULL, 3),
    (_survey_id, _q_s1, NULL, 5), (_survey_id, _q_s1, NULL, 4),
    (_survey_id, _q_s1, NULL, 4), (_survey_id, _q_s1, NULL, 5),
    (_survey_id, _q_s2, NULL, 4), (_survey_id, _q_s2, NULL, 4),
    (_survey_id, _q_s2, NULL, 3), (_survey_id, _q_s2, NULL, 5),
    (_survey_id, _q_s2, NULL, 4), (_survey_id, _q_s2, NULL, 4),
    (_survey_id, _q_s2, NULL, 3), (_survey_id, _q_s2, NULL, 4),
    (_survey_id, _q_s3, NULL, 5), (_survey_id, _q_s3, NULL, 4),
    (_survey_id, _q_s3, NULL, 4), (_survey_id, _q_s3, NULL, 4),
    (_survey_id, _q_s3, NULL, 3), (_survey_id, _q_s3, NULL, 5),
    (_survey_id, _q_s3, NULL, 4), (_survey_id, _q_s3, NULL, 4);

  INSERT INTO public.survey_responses (survey_id, question_id, user_id, text_value) VALUES
    (_survey_id, _q_text, NULL, 'Mais espaço para deep work nas terças e quintas.'),
    (_survey_id, _q_text, NULL, 'Continuar investindo em pair programming e revisões em par.'),
    (_survey_id, _q_text, NULL, 'Rituais de planejamento mais curtos e objetivos.');

  RETURN NEW;
END;
$function$;