-- Add notification settings to trainings
ALTER TABLE public.trainings 
ADD COLUMN notify_before_days INTEGER DEFAULT 7;

COMMENT ON COLUMN public.trainings.notify_before_days IS 'Number of days before due_date to send notification (default per course)';

-- Add notification settings to enrollments (for per-user override)
ALTER TABLE public.training_enrollments
ADD COLUMN notify_before_days INTEGER;

COMMENT ON COLUMN public.training_enrollments.notify_before_days IS 'Override for notification days (null = use training default)';
