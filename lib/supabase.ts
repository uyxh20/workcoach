import { createClient } from "@supabase/supabase-js"

// Fallback values for development/preview
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co"
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-key"

// Create client with error handling
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: false, // Disable auth for now
  },
})

// Helper function to check if Supabase is properly configured
export const isSupabaseConfigured = () => {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    process.env.NEXT_PUBLIC_SUPABASE_URL !== "https://placeholder.supabase.co"
  )
}

export type Database = {
  public: {
    Tables: {
      resources: {
        Row: {
          id: string
          name: string
          role: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          role: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          role?: string
          created_at?: string
          updated_at?: string
        }
      }
      projects: {
        Row: {
          id: string
          name: string
          description: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      hour_assignments: {
        Row: {
          id: string
          resource_id: string
          project_id: string
          start_date: string
          end_date: string
          total_hours: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          resource_id: string
          project_id: string
          start_date: string
          end_date: string
          total_hours: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          resource_id?: string
          project_id?: string
          start_date?: string
          end_date?: string
          total_hours?: number
          created_at?: string
          updated_at?: string
        }
      }
      audit_logs: {
        Row: {
          id: string
          table_name: string
          record_id: string
          action: string
          actor_aad_id: string
          old_values: any
          new_values: any
          created_at: string
        }
        Insert: {
          id?: string
          table_name: string
          record_id: string
          action: string
          actor_aad_id: string
          old_values?: any
          new_values?: any
          created_at?: string
        }
        Update: {
          id?: string
          table_name?: string
          record_id?: string
          action?: string
          actor_aad_id?: string
          old_values?: any
          new_values?: any
          created_at?: string
        }
      }
    }
  }
}
