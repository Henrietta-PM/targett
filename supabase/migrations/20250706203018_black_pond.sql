/*
  # Create user profile trigger

  1. New Functions
    - `handle_new_user()` - Creates a profile record when a new user signs up
  
  2. New Triggers  
    - `on_auth_user_created` - Fires after user creation to populate profiles table
  
  3. Security
    - Function runs with security definer to bypass RLS during user creation
  
  This migration ensures that when a user signs up through Supabase Auth, 
  a corresponding profile record is automatically created in the profiles table.
*/

-- Create the function to handle new user creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    new.id,
    new.email,
    new.raw_user_meta_data->>'full_name'
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop the trigger if it exists to avoid conflicts
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Create the trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();