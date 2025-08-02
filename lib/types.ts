export interface Resource {
  id: string
  name: string
  role: string
  created_at: string
  updated_at: string
}

export interface Project {
  id: string
  name: string
  description: string | null
  created_at: string
  updated_at: string
}

export interface HourAssignment {
  id: string
  resource_id: string
  project_id: string
  start_date: string
  end_date: string
  total_hours: number
  created_at: string
  updated_at: string
  resource?: Resource
  project?: Project
}

export interface AuditLog {
  id: string
  table_name: string
  record_id: string
  action: string
  actor_aad_id: string
  old_values: any
  new_values: any
  created_at: string
}

export type ViewMode = "capacity" | "timeline"
