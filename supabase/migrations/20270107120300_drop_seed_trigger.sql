-- CORRECAO 270104: desarma o seed automatico de dados ficticios no primeiro signup.
--
-- Causa: 20260418133956_6d5a3dbf cria
--   CREATE TRIGGER seed_first_user_data_trigger AFTER INSERT ON public.profiles
--     FOR EACH ROW EXECUTE FUNCTION public.seed_first_user_data();
-- e nenhuma migration posterior o remove. A funcao (versao final em
-- 20260418164747_570f4ded) insere em auth.users 2 usuarios "demo" com
-- encrypted_password = '' e instance_id zerado, contornando o GoTrue, e em
-- seguida fabrica pesquisa de clima "Pulse Q1 2026", 5 perguntas, 35 respostas
-- anonimas, 4 feedbacks, 2 objetivos e 5 key results.
--
-- Prova em Postgres 17: no primeiro signup de um ambiente limpo o resultado e
--   3 linhas em auth.users (1 real + ana.demo + carlos.demo, senha vazia),
--   1 climate_surveys, 35 survey_responses, 4 feedbacks, 2 objectives.
-- Esses numeros contaminam eNPS, clima e OKRs de forma indistinguivel de dado
-- real (so o sufixo "(demo)" no nome denuncia).
--
-- Os REVOKE de 20260514211523:11 e 20260514211556:3 NAO impedem o trigger:
-- a funcao e SECURITY DEFINER e executa com os privilegios do dono. E nao ha
-- nenhum chamador de seed_first_user_data() em src/ nem em supabase/functions/.
--
-- Remover o trigger e a funcao nao perde funcionalidade: o unico efeito era
-- popular dados ficticios automaticamente no primeiro signup. Se algum dia for
-- necessario popular dados de demonstracao, criar supabase/seed.sql (que nao
-- existe hoje) ou uma migration explicita.

DROP TRIGGER IF EXISTS seed_first_user_data_trigger ON public.profiles;
DROP FUNCTION IF EXISTS public.seed_first_user_data();
