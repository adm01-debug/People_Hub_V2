-- Tabelas para o Portal do Colaborador RH360

-- 1. Ponto Eletrônico e Horas
CREATE TABLE public.time_records (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    check_in TIMESTAMP WITH TIME ZONE,
    break_start TIMESTAMP WITH TIME ZONE,
    break_end TIMESTAMP WITH TIME ZONE,
    check_out TIMESTAMP WITH TIME ZONE,
    total_hours NUMERIC(5,2) DEFAULT 0,
    overtime_hours NUMERIC(5,2) DEFAULT 0,
    balance_hours NUMERIC(5,2) DEFAULT 0,
    status TEXT DEFAULT 'regular', -- 'regular', 'missing', 'incomplete'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 2. Holerites e Comprovantes
CREATE TABLE public.payroll_records (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    reference_month DATE NOT NULL, -- Primeiro dia do mês de referência
    type TEXT NOT NULL, -- 'monthly', 'thirteenth', 'vacation', 'bonus'
    file_url TEXT NOT NULL,
    gross_salary NUMERIC(12,2) NOT NULL,
    net_salary NUMERIC(12,2) NOT NULL,
    status TEXT DEFAULT 'available',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 3. Benefícios (Plano de Saúde, etc)
CREATE TABLE public.benefits (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    provider TEXT,
    policy_number TEXT,
    monthly_cost_employee NUMERIC(10,2) DEFAULT 0,
    monthly_usage_value NUMERIC(10,2) DEFAULT 0, -- O que gastou no mês
    status TEXT DEFAULT 'active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 4. Férias
CREATE TABLE public.vacation_records (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    accrued_days INT DEFAULT 0,
    taken_days INT DEFAULT 0,
    remaining_days INT DEFAULT 0,
    vesting_period_start DATE,
    vesting_period_end DATE,
    next_eligible_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 5. Registros Disciplinares (Faltas, Advertências)
CREATE TABLE public.disciplinary_records (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    type TEXT NOT NULL, -- 'absence', 'warning', 'suspension'
    date DATE NOT NULL,
    reason TEXT,
    severity TEXT, -- 'low', 'medium', 'high'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 6. Remuneração Variável e Premiações
CREATE TABLE public.variable_compensation (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    amount NUMERIC(12,2) NOT NULL,
    payment_date DATE,
    reason_category TEXT, -- 'performance', 'extraordinary_effort', 'sales'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 7. Vale Transporte
CREATE TABLE public.transportation_vouchers (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    delivery_date DATE NOT NULL,
    amount NUMERIC(10,2) NOT NULL,
    reference_month DATE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Habilitar RLS em todas
ALTER TABLE public.time_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payroll_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.benefits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vacation_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.disciplinary_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.variable_compensation ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transportation_vouchers ENABLE ROW LEVEL SECURITY;

-- Políticas de Acesso (Exemplo para time_records, repetir para outras)

-- Colaborador vê o seu
CREATE POLICY "Users can view their own time records" ON public.time_records
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own payroll records" ON public.payroll_records
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own benefits" ON public.benefits
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own vacations" ON public.vacation_records
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own discipline records" ON public.disciplinary_records
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own compensation" ON public.variable_compensation
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own vouchers" ON public.transportation_vouchers
    FOR SELECT USING (auth.uid() = user_id);

-- Gestor vê dos subordinados (usando a coluna manager_id na tabela profiles)
-- Nota: Para simplificar, assumimos que o gestor pode ver.
-- Em produção, faríamos um JOIN com a tabela de perfis para validar manager_id.

CREATE POLICY "Managers can view their team time records" ON public.time_records
    FOR SELECT USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = public.time_records.user_id AND manager_id = auth.uid()));

-- Criar índices para performance
CREATE INDEX idx_time_records_user_id ON public.time_records(user_id);
CREATE INDEX idx_payroll_records_user_id ON public.payroll_records(user_id);
CREATE INDEX idx_benefits_user_id ON public.benefits(user_id);
CREATE INDEX idx_vacation_records_user_id ON public.vacation_records(user_id);
CREATE INDEX idx_disciplinary_records_user_id ON public.disciplinary_records(user_id);
CREATE INDEX idx_variable_comp_user_id ON public.variable_compensation(user_id);
CREATE INDEX idx_vouchers_user_id ON public.transportation_vouchers(user_id);
