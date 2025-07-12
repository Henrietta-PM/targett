import { createClient } from '@supabase/supabase-js'

// Validate environment variables
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing Supabase environment variables. Please ensure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set in your .env file.'
  )
}

// Validate URL format
try {
  new URL(supabaseUrl)
} catch (error) {
  throw new Error(
    `Invalid VITE_SUPABASE_URL: "${supabaseUrl}". Please ensure it's a valid URL (e.g., https://your-project-ref.supabase.co)`
  )
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          full_name: string | null
          avatar_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          full_name?: string | null
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          full_name?: string | null
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      goals: {
        Row: {
          id: string
          user_id: string
          title: string
          description: string | null
          target_amount: number
          current_amount: number
          goal_type: 'solo' | 'group' | 'agency'
          category: string
          target_date: string | null
          status: 'active' | 'completed' | 'paused'
          auto_save_amount: number | null
          auto_save_frequency: 'daily' | 'weekly' | 'monthly' | null
          created_at: string
          updated_at: string
          selected_activities: any[] | null
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          description?: string | null
          target_amount: number
          current_amount?: number
          goal_type: 'solo' | 'group' | 'agency'
          category: string
          target_date?: string | null
          status?: 'active' | 'completed' | 'paused'
          auto_save_amount?: number | null
          auto_save_frequency?: 'daily' | 'weekly' | 'monthly' | null
          created_at?: string
          updated_at?: string
          selected_activities?: any[] | null
        }
        Update: {
          id?: string
          user_id?: string
          title?: string
          description?: string | null
          target_amount?: number
          current_amount?: number
          goal_type?: 'solo' | 'group' | 'agency'
          category?: string
          target_date?: string | null
          status?: 'active' | 'completed' | 'paused'
          auto_save_amount?: number | null
          auto_save_frequency?: 'daily' | 'weekly' | 'monthly' | null
          created_at?: string
          updated_at?: string
          selected_activities?: any[] | null
        }
      }
      transactions: {
        Row: {
          id: string
          goal_id: string
          user_id: string
          amount: number
          type: 'deposit' | 'withdrawal'
          description: string | null
          created_at: string
        }
        Insert: {
          id?: string
          goal_id: string
          user_id: string
          amount: number
          type: 'deposit' | 'withdrawal'
          description?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          goal_id?: string
          user_id?: string
          amount?: number
          type?: 'deposit' | 'withdrawal'
          description?: string | null
          created_at?: string
        }
      }
      group_members: {
        Row: {
          id: string
          goal_id: string
          user_id: string
          role: 'owner' | 'member'
          joined_at: string
        }
        Insert: {
          id?: string
          goal_id: string
          user_id: string
          role?: 'owner' | 'member'
          joined_at?: string
        }
        Update: {
          id?: string
          goal_id?: string
          user_id?: string
          role?: 'owner' | 'member'
          joined_at?: string
        }
      }
    }
  }
}