/*
  # Fix infinite recursion in goals RLS policies

  1. Problem
    - The current SELECT and UPDATE policies for goals table create infinite recursion
    - They reference group_members table which references back to goals table
    
  2. Solution
    - Drop the problematic policies
    - Create new simplified policies that avoid circular references
    - Use direct user_id checks and simpler group membership checks
    
  3. Changes
    - Remove recursive policies for goals table
    - Add new non-recursive policies for goals access
    - Ensure group functionality still works without recursion
*/

-- Drop the problematic policies that cause infinite recursion
DROP POLICY IF EXISTS "Users can read own goals" ON goals;
DROP POLICY IF EXISTS "Users can update own goals" ON goals;

-- Create new simplified policies without recursion

-- Allow users to read their own goals (direct ownership)
CREATE POLICY "Users can read own goals"
  ON goals
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Allow users to read goals where they are group members
-- This uses a simpler approach without circular references
CREATE POLICY "Users can read group goals"
  ON goals
  FOR SELECT
  TO authenticated
  USING (
    goal_type IN ('group', 'agency') 
    AND id IN (
      SELECT goal_id 
      FROM group_members 
      WHERE user_id = auth.uid()
    )
  );

-- Allow users to update their own goals (direct ownership)
CREATE POLICY "Users can update own goals"
  ON goals
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Allow group owners to update group goals
CREATE POLICY "Group owners can update group goals"
  ON goals
  FOR UPDATE
  TO authenticated
  USING (
    goal_type IN ('group', 'agency')
    AND id IN (
      SELECT goal_id 
      FROM group_members 
      WHERE user_id = auth.uid() 
      AND role = 'owner'
    )
  )
  WITH CHECK (
    goal_type IN ('group', 'agency')
    AND id IN (
      SELECT goal_id 
      FROM group_members 
      WHERE user_id = auth.uid() 
      AND role = 'owner'
    )
  );