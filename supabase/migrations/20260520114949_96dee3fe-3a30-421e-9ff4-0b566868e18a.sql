-- Add columns to pdi_actions
ALTER TABLE public.pdi_actions 
ADD COLUMN IF NOT EXISTS action_type TEXT DEFAULT 'other',
ADD COLUMN IF NOT EXISTS external_link TEXT,
ADD COLUMN IF NOT EXISTS priority TEXT DEFAULT 'medium';

-- Add check constraints for valid values
ALTER TABLE public.pdi_actions 
ADD CONSTRAINT pdi_actions_action_type_check 
CHECK (action_type IN ('training', 'meeting', 'book', 'project', 'other', 'mentoring', 'feedback')),
ADD CONSTRAINT pdi_actions_priority_check 
CHECK (priority IN ('low', 'medium', 'high'));
