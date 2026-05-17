-- Tabelas para Gestão de Carreira e Evolução

-- 1. Trilhas de Carreira
CREATE TABLE public.career_paths (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    department TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 2. Degraus/Níveis da Carreira
CREATE TABLE public.career_steps (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    path_id UUID NOT NULL REFERENCES public.career_paths(id) ON DELETE CASCADE,
    level_name TEXT NOT NULL, -- ex: "Júnior I", "Sênior III"
    order_index INT NOT NULL, -- Ordem na trilha
    requirements JSONB DEFAULT '[]', -- Requisitos de competências/tempo
    salary_range_min NUMERIC(12,2),
    salary_range_max NUMERIC(12,2),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 3. Progresso do Usuário na Carreira
CREATE TABLE public.user_career_progress (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    step_id UUID NOT NULL REFERENCES public.career_steps(id) ON DELETE CASCADE,
    started_at DATE NOT NULL DEFAULT CURRENT_DATE,
    expected_next_step_date DATE,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    UNIQUE(user_id) -- Um usuário está em um degrau por vez
);

-- Habilitar RLS
ALTER TABLE public.career_paths ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.career_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_career_progress ENABLE ROW LEVEL SECURITY;

-- Políticas
CREATE POLICY "Everyone can view career paths" ON public.career_paths FOR SELECT USING (true);
CREATE POLICY "Everyone can view career steps" ON public.career_steps FOR SELECT USING (true);
CREATE POLICY "Users can view their own career progress" ON public.user_career_progress FOR SELECT USING (auth.uid() = user_id);

-- Índices
CREATE INDEX idx_career_steps_path_id ON public.career_steps(path_id);
CREATE INDEX idx_user_career_user_id ON public.user_career_progress(user_id);

-- Inserir alguns dados de exemplo (opcional, mas bom para o 10/10)
DO $$
DECLARE
    path_id UUID;
BEGIN
    INSERT INTO public.career_paths (name, description, department)
    VALUES ('Engenharia de Software', 'Trilha técnica para desenvolvedores', 'Tecnologia')
    RETURNING id INTO path_id;

    INSERT INTO public.career_steps (path_id, level_name, order_index, requirements)
    VALUES 
        (path_id, 'Estagiário', 1, '["Lógica de Programação"]'),
        (path_id, 'Júnior I', 2, '["React", "SQL"]'),
        (path_id, 'Júnior II', 3, '["Node.js", "Clean Code"]'),
        (path_id, 'Pleno I', 4, '["Arquitetura", "Mentoria"]');
END $$;
