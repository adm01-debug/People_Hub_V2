-- Add created_by to trainings
ALTER TABLE public.trainings 
ADD COLUMN created_by UUID REFERENCES auth.users(id);

COMMENT ON COLUMN public.trainings.created_by IS 'User ID of the instructor/creator who should receive notifications';

-- Set created_by for existing trainings if possible (optional but helpful)
-- UPDATE public.trainings SET created_by = (SELECT id FROM public.profiles LIMIT 1) WHERE created_by IS NULL;
