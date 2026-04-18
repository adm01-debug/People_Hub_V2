ALTER TABLE public.feedbacks REPLICA IDENTITY FULL;
ALTER TABLE public.feedback_reactions REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.feedbacks;
ALTER PUBLICATION supabase_realtime ADD TABLE public.feedback_reactions;