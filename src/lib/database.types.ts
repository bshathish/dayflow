// Row shapes matching the SQL schema (snake_case). Hand-written — if the schema changes materially, regenerate with `supabase gen types typescript`.

export type TaskStatusDb = "pending" | "in_progress" | "done" | "deferred";
export type TaskPriorityDb = "critical" | "high" | "normal" | "low";
export type ProjectStatusDb = "active" | "paused" | "shipped" | "archived";
export type CadenceDb = "daily" | "weekly" | "monthly" | "quarterly";
export type DepStatusDb = "blocked" | "active" | "ready" | "shipped";

export interface ProfileRow {
  id: string;
  email: string | null;
  display_name: string | null;
  avatar_url: string | null;
  timezone: string | null;
  onboarded_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectRow {
  id: string;
  user_id: string;
  code: string;
  name: string;
  summary: string | null;
  progress: number;
  status: ProjectStatusDb;
  due_date: string | null;
  owner: string | null;
  tags: string[];
  thumbnail: string | null;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface GoalRow {
  id: string;
  user_id: string;
  name: string;
  cadence: CadenceDb;
  streak: number;
  target: number;
  current_count: number;
  last_checkin: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskRow {
  id: string;
  user_id: string;
  vector: string;
  title: string;
  description: string | null;
  status: TaskStatusDb;
  priority: TaskPriorityDb;
  project_id: string | null;
  goal_id: string | null;
  start_time: string | null;
  end_time: string | null;
  estimated_minutes: number | null;
  tags: string[];
  scheduled_for: string;
  position: number;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface JournalRow {
  id: string;
  user_id: string;
  entry_date: string;
  prompt: string;
  response: string;
  mood: number | null;
  created_at: string;
  updated_at: string;
}

export interface DependencyNodeRow {
  id: string;
  user_id: string;
  label: string;
  tier: number;
  status: DepStatusDb;
  depends_on: string[];
  created_at: string;
  updated_at: string;
}

export interface FocusSessionRow {
  id: string;
  user_id: string;
  task_id: string | null;
  started_at: string;
  ended_at: string | null;
  duration_ms: number;
  created_at: string;
}

// Minimal Database interface so supabase-js has typed `.from(...)` calls.
export interface Database {
  public: {
    Tables: {
      profiles:          { Row: ProfileRow;        Insert: Partial<ProfileRow>        & { id: string };    Update: Partial<ProfileRow> };
      projects:          { Row: ProjectRow;        Insert: Partial<ProjectRow>        & { user_id: string; code: string; name: string };    Update: Partial<ProjectRow> };
      goals:             { Row: GoalRow;           Insert: Partial<GoalRow>           & { user_id: string; name: string };    Update: Partial<GoalRow> };
      tasks:             { Row: TaskRow;           Insert: Partial<TaskRow>           & { user_id: string; vector: string; title: string };    Update: Partial<TaskRow> };
      journal_entries:   { Row: JournalRow;        Insert: Partial<JournalRow>        & { user_id: string; prompt: string; response: string };    Update: Partial<JournalRow> };
      dependency_nodes:  { Row: DependencyNodeRow; Insert: Partial<DependencyNodeRow> & { user_id: string; label: string };    Update: Partial<DependencyNodeRow> };
      focus_sessions:    { Row: FocusSessionRow;   Insert: Partial<FocusSessionRow>   & { user_id: string };    Update: Partial<FocusSessionRow> };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
