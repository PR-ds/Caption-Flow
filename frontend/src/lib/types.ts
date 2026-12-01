export type UserRole = "admin" | "manager" | "member";
export type ProjectStatus = "planning" | "active" | "on_hold" | "completed" | "archived";
export type PriorityLevel = "low" | "medium" | "high" | "urgent";
export type TaskStatus = "backlog" | "todo" | "in_progress" | "in_review" | "done";

export interface User {
  id: string;
  email: string;
  full_name: string;
  avatar_url?: string | null;
  job_title: string;
  department: string;
  bio?: string | null;
  role: UserRole;
  is_active: boolean;
  theme_preference: "light" | "dark" | "system";
  timezone: string;
  created_at: string;
}

export interface ProjectMember {
  user_id: string;
  full_name: string;
  email: string;
  avatar_url?: string | null;
  job_title: string;
  project_role: string;
}

export interface Project {
  id: string;
  key: string;
  name: string;
  description?: string | null;
  status: ProjectStatus;
  priority: PriorityLevel;
  progress: number;
  color: string;
  start_date?: string | null;
  due_date?: string | null;
  owner_id: string;
  owner_name?: string | null;
  task_count: number;
  completed_task_count: number;
  members: ProjectMember[];
  created_at: string;
  updated_at: string;
}

export interface Subtask {
  id: string;
  title: string;
  status: TaskStatus;
  priority: PriorityLevel;
  assignee_id?: string | null;
  due_date?: string | null;
}

export interface TaskComment {
  id: string;
  task_id: string;
  author_id: string;
  author_name: string;
  author_avatar?: string | null;
  content: string;
  created_at: string;
}

export interface Task {
  id: string;
  project_id: string;
  project_name?: string | null;
  project_key?: string | null;
  parent_task_id?: string | null;
  title: string;
  description?: string | null;
  status: TaskStatus;
  priority: PriorityLevel;
  position: number;
  estimated_hours?: number | null;
  due_date?: string | null;
  assignee_id?: string | null;
  assignee_name?: string | null;
  assignee_avatar?: string | null;
  reporter_id: string;
  tags: string[];
  subtasks: Subtask[];
  comment_count: number;
  comments: TaskComment[];
  completed_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface DocumentItem {
  id: string;
  project_id?: string | null;
  project_name?: string | null;
  uploader_id: string;
  uploader_name?: string | null;
  title: string;
  file_name: string;
  mime_type: string;
  file_size: number;
  folder: string;
  summary?: string | null;
  tags: string[];
  created_at: string;
}

export interface DiscussionReply {
  id: string;
  discussion_id: string;
  author_id: string;
  author_name: string;
  author_avatar?: string | null;
  body: string;
  created_at: string;
}

export interface Discussion {
  id: string;
  project_id?: string | null;
  project_name?: string | null;
  author_id: string;
  author_name: string;
  author_avatar?: string | null;
  title: string;
  body: string;
  is_pinned: boolean;
  replies: DiscussionReply[];
  created_at: string;
}

export interface ActivityLog {
  id: string;
  actor_id?: string | null;
  actor_name: string;
  actor_avatar?: string | null;
  project_id?: string | null;
  entity_type: string;
  entity_id?: string | null;
  action: string;
  summary: string;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  type: "deadline" | "task_update" | "project_activity" | "mention" | "system";
  title: string;
  message: string;
  link?: string | null;
  is_read: boolean;
  created_at: string;
}

export interface TeamMemberStat {
  id: string;
  email: string;
  full_name: string;
  avatar_url?: string | null;
  job_title: string;
  department: string;
  role: UserRole;
  is_active: boolean;
  active_tasks: number;
  completed_tasks: number;
  last_seen_at?: string | null;
}

export interface AIResponse {
  id: string;
  feature: string;
  content: string;
  structured: Record<string, unknown>;
  provider: string;
  created_at: string;
}

export interface DashboardOverview {
  metrics: {
    active_projects: number;
    total_projects: number;
    total_tasks: number;
    completed_tasks: number;
    overdue_tasks: number;
    upcoming_deadlines_count: number;
    velocity_percent: number;
    total_documents: number;
  };
  task_status_breakdown: { status: TaskStatus; count: number }[];
  priority_breakdown: { priority: PriorityLevel; count: number }[];
  active_projects: Project[];
  upcoming_deadlines: Task[];
  recent_activity: ActivityLog[];
}

export interface SearchResponse {
  query: string;
  scope: string;
  projects: Project[];
  tasks: Task[];
  documents: DocumentItem[];
  total_results: number;
}
