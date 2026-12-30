-- Amplia o construtor de pesquisas (Etapa C do roadmap) com tipos de pergunta
-- que hoje faltam: NPS numerico, escolha unica, matriz, ranking, slider, data
-- e booleano. Valores existentes sao preservados; ADD VALUE e aditivo.

ALTER TYPE public.question_type ADD VALUE IF NOT EXISTS 'nps';
ALTER TYPE public.question_type ADD VALUE IF NOT EXISTS 'single_choice';
ALTER TYPE public.question_type ADD VALUE IF NOT EXISTS 'matrix';
ALTER TYPE public.question_type ADD VALUE IF NOT EXISTS 'ranking';
ALTER TYPE public.question_type ADD VALUE IF NOT EXISTS 'slider';
ALTER TYPE public.question_type ADD VALUE IF NOT EXISTS 'date';
ALTER TYPE public.question_type ADD VALUE IF NOT EXISTS 'boolean';