ALTER TABLE public.events 
ADD COLUMN IF NOT EXISTS registered_count_override integer;