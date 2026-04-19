
CREATE OR REPLACE FUNCTION public.get_survey_keyword_cloud(_survey_id uuid, _limit integer DEFAULT 20)
RETURNS TABLE(term text, count bigint)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _actor uuid := auth.uid();
  _stop text[] := ARRAY[
    'a','o','as','os','um','uma','uns','umas','de','da','do','das','dos','em','na','no','nas','nos',
    'e','é','ou','mas','que','se','já','ja','para','pra','por','com','sem','sob','sobre','até','ate',
    'eu','tu','ele','ela','nós','nos','vós','vos','eles','elas','meu','minha','meus','minhas','seu',
    'sua','seus','suas','nosso','nossa','nossos','nossas','isto','isso','aquilo','este','esta','esse',
    'essa','aquele','aquela','ao','aos','à','às','as','os','não','nao','sim','muito','muita','muitos',
    'muitas','mais','menos','também','tambem','só','so','já','agora','quando','onde','como','porque',
    'pois','então','entao','assim','ser','estar','tem','têm','ter','foi','será','seria','está','estão',
    'estamos','sou','é','são','sao','vai','vão','vao','fazer','feito','fica','ficar','tem','ter','está',
    'estava','estavam','tinha','tinham','seja','sejam','fosse','fossem','será','foram','sendo','tendo',
    'isso','aquilo','algum','alguns','alguma','algumas','outro','outra','outros','outras','meu','sua',
    'pelos','pelas','pela','pelo','dele','dela','deles','delas','nele','nela','neles','nelas','aqui',
    'ali','lá','la','aí','ai','muito','pouco','bem','mal','seu','minha','nosso','os','as','o','a',
    'que','de','para','em','por','com','um','uma','é','dos','das','no','na','os','as'
  ];
BEGIN
  IF _actor IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;
  IF NOT public.has_role(_actor, 'admin'::app_role) THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  RETURN QUERY
  WITH raw AS (
    SELECT lower(unnest(regexp_split_to_array(
             regexp_replace(coalesce(r.text_value, ''), '[^[:alnum:]áéíóúâêôãõçàüÁÉÍÓÚÂÊÔÃÕÇÀÜ\s-]', ' ', 'g'),
             '\s+'
           ))) AS w
    FROM public.survey_responses r
    JOIN public.survey_questions q ON q.id = r.question_id
    WHERE r.survey_id = _survey_id
      AND q.type = 'text'
      AND r.text_value IS NOT NULL
  ),
  cleaned AS (
    SELECT w
    FROM raw
    WHERE length(w) >= 4
      AND w !~ '^[0-9]+$'
      AND NOT (w = ANY(_stop))
  )
  SELECT w AS term, COUNT(*) AS count
  FROM cleaned
  GROUP BY w
  ORDER BY count DESC, term ASC
  LIMIT GREATEST(_limit, 1);
END;
$function$;
