-- Seed evaluations for the actual logged-in admin user (Joaquim) so the E2E test reflects real usage
DO $$
DECLARE
  _joaquim uuid := 'b26445db-68ec-42ff-a6d0-8a534efbeaa2';
  _ana     uuid := 'acf8a83f-fba5-43a5-86bd-e93e11a80868';
  _carlos  uuid := 'e1cc5599-619c-4b62-8d13-06d47f2a9282';
  _cycle   uuid;
BEGIN
  SELECT id INTO _cycle FROM evaluation_cycles WHERE name = 'Avaliação Q1 2026' AND status = 'active' ORDER BY created_at LIMIT 1;
  IF _cycle IS NULL THEN RETURN; END IF;

  -- Self
  INSERT INTO evaluations (cycle_id, evaluator_id, evaluee_id, type, status)
  SELECT _cycle, _joaquim, _joaquim, 'self', 'pending'
  WHERE NOT EXISTS (SELECT 1 FROM evaluations WHERE cycle_id=_cycle AND evaluator_id=_joaquim AND evaluee_id=_joaquim AND type='self');

  -- Peer: Joaquim → Ana
  INSERT INTO evaluations (cycle_id, evaluator_id, evaluee_id, type, status)
  SELECT _cycle, _joaquim, _ana, 'peer', 'pending'
  WHERE NOT EXISTS (SELECT 1 FROM evaluations WHERE cycle_id=_cycle AND evaluator_id=_joaquim AND evaluee_id=_ana AND type='peer');

  -- Peer: Joaquim → Carlos
  INSERT INTO evaluations (cycle_id, evaluator_id, evaluee_id, type, status)
  SELECT _cycle, _joaquim, _carlos, 'peer', 'pending'
  WHERE NOT EXISTS (SELECT 1 FROM evaluations WHERE cycle_id=_cycle AND evaluator_id=_joaquim AND evaluee_id=_carlos AND type='peer');

  -- Recebidas: Ana → Joaquim (submitted, with ratings)
  INSERT INTO evaluations (id, cycle_id, evaluator_id, evaluee_id, type, status, overall_score, general_comment, submitted_at)
  SELECT '33333333-0000-0000-0000-000000000001'::uuid, _cycle, _ana, _joaquim, 'peer', 'submitted', 4.4,
         'Joaquim conduziu o trimestre com excelente clareza e empatia. Manteve foco mesmo em momentos de pressão.', now() - interval '3 days'
  WHERE NOT EXISTS (SELECT 1 FROM evaluations WHERE id='33333333-0000-0000-0000-000000000001'::uuid);

  -- Recebidas: Carlos → Joaquim (submitted)
  INSERT INTO evaluations (id, cycle_id, evaluator_id, evaluee_id, type, status, overall_score, general_comment, submitted_at)
  SELECT '33333333-0000-0000-0000-000000000002'::uuid, _cycle, _carlos, _joaquim, 'peer', 'submitted', 4.0,
         'Boa colaboração técnica. Sugestão: aumentar visibilidade das decisões em canal público.', now() - interval '5 days'
  WHERE NOT EXISTS (SELECT 1 FROM evaluations WHERE id='33333333-0000-0000-0000-000000000002'::uuid);

  -- Ratings for the two received evaluations (use first 4 competencies)
  INSERT INTO evaluation_ratings (evaluation_id, competency_id, rating, comment)
  SELECT '33333333-0000-0000-0000-000000000001'::uuid, c.id, 
         CASE c.name WHEN 'Comunicação' THEN 5 WHEN 'Colaboração' THEN 5 WHEN 'Liderança' THEN 4 ELSE 4 END,
         NULL
  FROM competencies c
  WHERE NOT EXISTS (SELECT 1 FROM evaluation_ratings WHERE evaluation_id='33333333-0000-0000-0000-000000000001'::uuid AND competency_id=c.id)
  LIMIT 5;

  INSERT INTO evaluation_ratings (evaluation_id, competency_id, rating, comment)
  SELECT '33333333-0000-0000-0000-000000000002'::uuid, c.id, 
         CASE c.name WHEN 'Conhecimento Técnico' THEN 5 WHEN 'Comunicação' THEN 4 ELSE 4 END,
         NULL
  FROM competencies c
  WHERE NOT EXISTS (SELECT 1 FROM evaluation_ratings WHERE evaluation_id='33333333-0000-0000-0000-000000000002'::uuid AND competency_id=c.id)
  LIMIT 5;
END $$;