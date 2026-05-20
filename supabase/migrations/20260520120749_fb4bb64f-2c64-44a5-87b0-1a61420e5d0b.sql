-- Tabela de registros de ponto
CREATE TABLE public.time_entries (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('check_in', 'break_start', 'break_end', 'check_out')),
    entry_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    location_latitude DOUBLE PRECISION,
    location_longitude DOUBLE PRECISION,
    photo_url TEXT,
    device_info JSONB,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'adjusted')),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Tabela de configurações de jornada
CREATE TABLE public.time_configurations (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE, -- Se NULL, é configuração padrão/global
    work_hours_per_day INTERVAL NOT NULL DEFAULT '08:00:00',
    start_time TIME,
    end_time TIME,
    break_duration INTERVAL DEFAULT '01:00:00',
    allow_overtime BOOLEAN DEFAULT true,
    require_photo BOOLEAN DEFAULT false,
    require_location BOOLEAN DEFAULT true,
    geo_fencing_radius_meters INTEGER, -- Raio permitido em metros
    office_latitude DOUBLE PRECISION,
    office_longitude DOUBLE PRECISION,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Tabela de ajustes de ponto (solicitações)
CREATE TABLE public.time_adjustments (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    time_entry_id UUID REFERENCES public.time_entries(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    requested_at TIMESTAMP WITH TIME ZONE NOT NULL,
    requested_type TEXT NOT NULL CHECK (requested_type IN ('check_in', 'break_start', 'break_end', 'check_out')),
    reason TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    reviewed_by UUID REFERENCES auth.users(id),
    reviewed_at TIMESTAMP WITH TIME ZONE,
    review_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Habilitar RLS
ALTER TABLE public.time_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.time_configurations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.time_adjustments ENABLE ROW LEVEL SECURITY;

-- Políticas para time_entries
CREATE POLICY "Users can view their own entries" ON public.time_entries
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own entries" ON public.time_entries
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Managers can view their team entries" ON public.time_entries
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE profiles.id = time_entries.user_id 
            AND profiles.manager_id = auth.uid()
        ) OR 
        EXISTS (
            SELECT 1 FROM auth.users 
            WHERE id = auth.uid() 
            AND (raw_app_meta_data->'roles')::jsonb ? 'admin'
        )
    );

-- Políticas para time_configurations
CREATE POLICY "Everyone can view configurations" ON public.time_configurations
    FOR SELECT USING (true);

CREATE POLICY "Admins can manage configurations" ON public.time_configurations
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM auth.users 
            WHERE id = auth.uid() 
            AND (raw_app_meta_data->'roles')::jsonb ? 'admin'
        )
    );

-- Políticas para time_adjustments
CREATE POLICY "Users can view and create their own adjustments" ON public.time_adjustments
    FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Managers can view and review adjustments" ON public.time_adjustments
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE profiles.id = time_adjustments.user_id 
            AND profiles.manager_id = auth.uid()
        ) OR 
        EXISTS (
            SELECT 1 FROM auth.users 
            WHERE id = auth.uid() 
            AND (raw_app_meta_data->'roles')::jsonb ? 'admin'
        )
    );

-- Trigger para updated_at
CREATE TRIGGER update_time_entries_updated_at BEFORE UPDATE ON public.time_entries FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_time_configurations_updated_at BEFORE UPDATE ON public.time_configurations FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_time_adjustments_updated_at BEFORE UPDATE ON public.time_adjustments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
