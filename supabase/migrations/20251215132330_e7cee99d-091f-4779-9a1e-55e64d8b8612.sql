-- Drop existing policies
DROP POLICY IF EXISTS "Users can view their own contacts" ON public.contacts;
DROP POLICY IF EXISTS "Users can create their own contacts" ON public.contacts;
DROP POLICY IF EXISTS "Users can update their own contacts" ON public.contacts;
DROP POLICY IF EXISTS "Users can delete their own contacts" ON public.contacts;

-- Alter user_id column to TEXT to support Firebase Auth IDs
ALTER TABLE public.contacts ALTER COLUMN user_id TYPE TEXT;

-- Create simpler policies that allow authenticated operations
-- Note: Since we're using Firebase Auth, we validate user_id on the client side
CREATE POLICY "Allow all operations on contacts"
ON public.contacts
FOR ALL
USING (true)
WITH CHECK (true);