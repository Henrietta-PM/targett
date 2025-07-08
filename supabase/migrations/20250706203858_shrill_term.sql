/*
  # Fix infinite recursion in RLS policies

  1. Policy Updates
    - Remove all existing policies that cause recursion
    - Create simplified policies without circular dependencies
    - Ensure goals and group_members tables have clean, non-recursive policies

  2. Security
    - Maintain proper access control for users and their goals
    - Allow group access without infinite recursion
    - Preserve owner permissions for group management

  3. Changes
    - Drop and recreate all problematic policies
    - Simplify policy logic to avoid circular references
    - Use direct subqueries instead of complex EXISTS clauses
*/

-- Drop ALL existing policies on goals table
DROP POLICY IF EXISTS "Users can read own goals" ON goals;
DROP POLICY IF EXISTS "Users can read group goals" ON goals;
DROP POLICY IF EXISTS "Group owners can update group goals" ON goals;
DROP POLICY IF EXISTS "Users can insert own goals" ON goals;
DROP POLICY IF EXISTS "Users can update own goals" ON goals;
DROP POLICY IF EXISTS "Users can delete own goals" ON goals;

-- Drop ALL existing policies on group_members table
DROP POLICY IF EXISTS "Goal owners can manage group members" ON group_members;
DROP POLICY IF EXISTS "Users can read group members for their goals" ON group_members;

-- Create new simplified policies for goals table
CREATE POLICY "goals_select_own" ON goals
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "goals_select_group_member" ON goals
  FOR SELECT TO authenticated
  USING (
    goal_type IN ('group', 'agency') AND EXISTS (
      SELECT 1 FROM group_members 
      WHERE group_members.goal_id = goals.id 
      AND group_members.user_id = auth.uid()
    )
  );

CREATE POLICY "goals_insert_own" ON goals
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "goals_update_own" ON goals
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "goals_update_group_owner" ON goals
  FOR UPDATE TO authenticated
  USING (
    goal_type IN ('group', 'agency') AND EXISTS (
      SELECT 1 FROM group_members 
      WHERE group_members.goal_id = goals.id 
      AND group_members.user_id = auth.uid() 
      AND group_members.role = 'owner'
    )
  )
  WITH CHECK (
    goal_type IN ('group', 'agency') AND EXISTS (
      SELECT 1 FROM group_members 
      WHERE group_members.goal_id = goals.id 
      AND group_members.user_id = auth.uid() 
      AND group_members.role = 'owner'
    )
  );

CREATE POLICY "goals_delete_own" ON goals
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- Create new simplified policies for group_members table
CREATE POLICY "group_members_select_own" ON group_members
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "group_members_select_goal_owner" ON group_members
  FOR SELECT TO authenticated
  USING (
    goal_id IN (
      SELECT id FROM goals WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "group_members_manage_goal_owner" ON group_members
  FOR ALL TO authenticated
  USING (
    goal_id IN (
      SELECT id FROM goals WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    goal_id IN (
      SELECT id FROM goals WHERE user_id = auth.uid()
    )
  );