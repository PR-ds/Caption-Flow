# Project Flow — REST API Reference

Base URL: `https://api.projectflow.example.com/api/v1` (Local: `http://localhost:8000/api/v1`)
Interactive Swagger UI: `/docs` | ReDoc: `/redoc` | Health Check: `GET /health`

All authenticated endpoints accept `Authorization: Bearer <token>` (Supabase JWT or Project Flow session token).

---

## 1. Authentication & Profile (`/auth`)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/auth/register` | Register a new user account and profile |
| `POST` | `/auth/login` | Sign in with email and password |
| `POST` | `/auth/google` | Exchange/verify Google OAuth token or demo OAuth session |
| `POST` | `/auth/forgot-password` | Request password reset email / token |
| `GET` | `/auth/me` | Retrieve current authenticated user profile |
| `PATCH` | `/auth/me` | Update user profile (name, job title, department, bio, avatar, theme, timezone) |

## 2. Dashboard (`/dashboard`)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/dashboard/overview` | Metrics (active projects, tasks completed, overdue, velocity), task status breakdown, priority distribution, active projects, upcoming deadlines, recent activity |

## 3. Projects (`/projects`)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/projects` | List projects (`status`, `priority`, `q` filters) |
| `POST` | `/projects` | Create project and assign team members |
| `GET` | `/projects/{project_id}` | Get project details with members and task counts |
| `PATCH` | `/projects/{project_id}` | Update project fields, status, priority, progress, members |
| `DELETE` | `/projects/{project_id}` | Delete project |

## 4. Tasks, Subtasks & Comments (`/tasks`)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/tasks` | List tasks (`project_id`, `status`, `priority`, `assignee_id`, `q`, `include_subtasks`) |
| `POST` | `/tasks` | Create a task or subtask (`parent_task_id`) |
| `GET` | `/tasks/{task_id}` | Get task with subtasks and comments |
| `PATCH` | `/tasks/{task_id}` | Update task fields, status, position, deadline, assignee |
| `POST` | `/tasks/{task_id}/move` | Drag-and-drop Kanban status & column position update |
| `DELETE` | `/tasks/{task_id}` | Delete task and subtasks |
| `POST` | `/tasks/{task_id}/comments` | Add task comment with `@mention` extraction & notifications |

## 5. AI Assistant (`/ai`)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/ai/project-plan` | Generate phased project planning roadmap and milestones |
| `POST` | `/ai/task-breakdown` | Break down an objective into actionable tasks & subtasks |
| `POST` | `/ai/summarize-notes` | Summarize meeting notes into decisions, risks, and action items |
| `POST` | `/ai/productivity-insights` | Analyze workspace velocity, bottlenecks, and workload balance |
| `POST` | `/ai/project-report` | Generate an automated executive status report for a project |
| `GET` | `/ai/history` | List recent AI generations for the current user |

## 6. Document Center (`/documents`)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/documents` | List documents (`project_id`, `folder`, `q`) + recent files |
| `POST` | `/documents/upload` | Multipart file upload organized by project and folder |
| `GET` | `/documents/{doc_id}/download` | Download stored document binary |
| `DELETE` | `/documents/{doc_id}` | Delete document metadata and stored file |

## 7. Team Collaboration (`/team`)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/team/members` | List workspace team members and task workload stats |
| `GET` | `/team/activity` | Retrieve workspace-wide or project activity feed |
| `GET` | `/team/discussions` | List project discussions and pinned announcements |
| `POST` | `/team/discussions` | Create a discussion thread (`@mentions` trigger notifications) |
| `POST` | `/team/discussions/{discussion_id}/replies` | Reply to a discussion thread |

## 8. Notifications (`/notifications`)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/notifications` | List notifications and unread count |
| `PATCH` | `/notifications/{notification_id}/read` | Mark single notification as read |
| `POST` | `/notifications/read-all` | Mark all notifications for current user as read |
| `POST` | `/notifications/check-deadlines` | Trigger deadline reminder scan for upcoming 48h tasks |

## 9. Global Search (`/search`)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/search?q=...&scope=all|projects|tasks|documents` | Search across projects, tasks, and documents simultaneously |

## 10. Admin Panel (`/admin`)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/admin/overview` | System metrics, users count, projects, tasks, storage used |
| `GET` | `/admin/users` | List all workspace users |
| `PATCH` | `/admin/users/{user_id}` | Update user role (`admin`, `manager`, `member`) or active status |
| `GET` | `/admin/activity` | Full audit log stream |
| `GET` | `/admin/settings` | Read system settings |
| `PATCH` | `/admin/settings` | Update system settings |
