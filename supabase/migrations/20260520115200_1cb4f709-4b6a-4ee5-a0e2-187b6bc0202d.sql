-- Add requirements_status to user_career_progress
ALTER TABLE public.user_career_progress 
ADD COLUMN IF NOT EXISTS requirements_status JSONB DEFAULT '{}'::jsonb;

-- Add evolution_tips to career_steps
ALTER TABLE public.career_steps 
ADD COLUMN IF NOT EXISTS evolution_tips TEXT;

-- Seed some tips if they are empty
UPDATE public.career_steps 
SET evolution_tips = 'Foque em dominar as ferramentas base e entender os processos internos da equipe.'
WHERE order_index = 0 AND evolution_tips IS NULL;

UPDATE public.career_steps 
SET evolution_tips = 'Comece a assumir responsabilidades por pequenas entregas de ponta a ponta e busque feedback constante.'
WHERE order_index = 1 AND evolution_tips IS NULL;

UPDATE public.career_steps 
SET evolution_tips = 'Desenvolva autonomia técnica e comece a mentorar novos integrantes do time.'
WHERE order_index = 2 AND evolution_tips IS NULL;
