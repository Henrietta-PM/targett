/*
  # Fix infinite recursion in RLS policies

  1. Problem
    - RLS policies on goals and group_members tables create circular dependency
    - goals_select_group_member policy checks group_members table
    - group_members policies check goals table
    - This creates infinite recursion when evaluating policies

  2. Solution
    - Create helper function to check goal ownership without triggering RLS
    - Use SECURITY INVOKER to prevent RLS recursion
    - Replace problematic policies with ones using the helper function

  3. Changes
    - Drop recursive policies on group_members table
    - Create is_goal_owner helper function
    - Recreate group_members policies using helper function
*/

-- Drop problematic policies that cause recursion
DROP POLICY IF EXISTS "group_members_select_goal_owner" ON group_members;
DROP POLICY IF EXISTS "group_members_manage_goal_owner" ON group_members;

-- Create a helper function to check if the current user owns a goal
-- This function is SECURITY INVOKER to prevent RLS recursion when called from policies
CREATE OR REPLACE FUNCTION public.is_goal_owner(p_goal_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
BEGIN
  RETURN EXISTS (SELECT 1 FROM public.goals WHERE id = p_goal_id AND user_id = auth.uid());
END;
$$;

-- Recreate policies for group_members table using the new helper function

-- Allow users to read group members for goals they own
CREATE POLICY "group_members_select_goal_owner" ON group_members
  FOR SELECT TO authenticated
  USING (public.is_goal_owner(goal_id));

-- Allow goal owners to manage group members (insert, update, delete)
CREATE POLICY "group_members_manage_goal_owner" ON group_members
  FOR ALL TO authenticated
  USING (public.is_goal_owner(goal_id))
  WITH CHECK (public.is_goal_owner(goal_id));