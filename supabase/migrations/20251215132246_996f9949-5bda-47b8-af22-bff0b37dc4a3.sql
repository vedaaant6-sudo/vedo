-- Drop existing table and recreate with TEXT user_id to support Firebase Auth IDs
DROP TABLE IF EXISTS public.contacts;

-- Create contacts table with TEXT user_id
CREATE TABLE public.contacts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  phone_number TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.contacts ENABLE ROW LEVEL SECURITY;

-- Create policies for user access
CREATE POLICY "Users can view their own contacts" 
ON public.contacts 
FOR SELECT 
USING (user_id = current_setting('request.jwt.claims', true)::json->>'sub' OR user_id = current_setting('request.jwt.claims', true)::json->>'user_id');

CREATE POLICY "Users can create their own contacts" 
ON public.contacts 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Users can update their own contacts" 
ON public.contacts 
FOR UPDATE 
USING (user_id = current_setting('request.jwt.claims', true)::json->>'sub' OR user_id = current_setting('request.jwt.claims', true)::json->>'user_id');

CREATE POLICY "Users can delete their own contacts" 
ON public.contacts 
FOR DELETE 
USING (user_id = current_setting('request.jwt.claims', true)::json->>'sub' OR user_id = current_setting('request.jwt.claims', true)::json->>'user_id');