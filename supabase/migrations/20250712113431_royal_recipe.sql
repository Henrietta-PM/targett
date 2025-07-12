/*
  # Add selected_activities column to goals table

  1. Changes
    - Add `selected_activities` column to `goals` table as JSONB type
    - This will store an array of activity objects selected during trip planning
    - Column is nullable to maintain compatibility with existing records

  2. Security
    - No changes to RLS policies needed as this is just adding a column
    - Existing policies will continue to work with the new column
*/

-- Add selected_activities column to goals table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'goals' AND column_name = 'selected_activities'
  ) THEN
    ALTER TABLE goals ADD COLUMN selected_activities JSONB;
  END IF;
END $$;