ALTER TABLE public.survey_responses 
ADD COLUMN options_value TEXT[];

COMMENT ON COLUMN public.survey_responses.options_value IS 'Armazena as opções selecionadas em perguntas de múltipla escolha.';