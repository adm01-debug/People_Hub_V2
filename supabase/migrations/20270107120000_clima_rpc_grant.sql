-- CORRECAO 270104: a migration 20260514211540 revogou EXECUTE das RPCs de clima
-- de `authenticated` sem reconceder em nenhuma migration posterior. Como o frontend
-- chama essas RPCs com o token do usuario (src/hooks/useClimate.ts, useKeywordCloud.ts
-- e src/components/clima/CommentsTab.tsx), as telas de clima/comentarios/nuvem de
-- palavras respondiam "permission denied for function".
--
-- A autorizacao real dessas RPCs ja esta DENTRO de cada funcao: todas sao
-- SECURITY DEFINER, exigem auth.uid() nao nulo e checam public.has_role(actor,'admin')
-- (ou o status da pesquisa, no caso de get_climate_enps_history/get_climate_metrics).
-- Ou seja, reconceder EXECUTE a `authenticated` restaura o frontend sem ampliar o
-- acesso a dado algum: quem nao e admin continua recebendo 'not authorized'.
-- `anon` permanece sem EXECUTE (revogado em 20260514211523).

GRANT EXECUTE ON FUNCTION public.get_climate_metrics(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_survey_text_responses(uuid, text, integer, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_survey_keyword_cloud(uuid, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_climate_enps_history() TO authenticated;