# Project Flow — UI Wireframe Descriptions

Design inspirations: **Linear** (crisp typography, keyboard-first command palette, dense status badges), **Notion** (clean document & sidebar hierarchy), **Trello/Asana/ClickUp** (fluid Kanban drag-and-drop & subtasks), **Whitestair** (airy glassmorphic surfaces, subtle hairline borders, high-contrast dark/light themes).

---

## 1. Public SEO Landing Page (`/`)
- **Top Nav**: Project Flow logo mark, anchor links (`Features`, `AI Copilot`, `Workflows`, `Architecture`), Theme Toggle, `Sign In`, `Open Workspace` CTA. (Zero pricing/plans links.)
- **Hero Section**: Gradient mesh backdrop with glassmorphic product preview frame showing live Kanban + AI Assistant split view, headline, and dual CTAs (`Launch Workspace`, `Explore Live Demo`).
- **Core Capabilities Bento Grid**: 6 glass cards covering Projects, Kanban & List Tasks, AI Assistant, Document Center, Team Collaboration, and Admin Oversight.
- **Interactive AI Preview Strip**: Shows Meeting Notes -> Action Items & Project Roadmap transformation.

## 2. Authentication Pages (`/login`, `/register`, `/forgot-password`)
- **Centered Split/Glass Card**: Minimalist dark/light adaptive surface with subtle ambient glow.
- **Controls**: Google OAuth button (`Continue with Google`), divider, validated Email & Password fields, `Forgot password?` link, plus a one-click **Instant Demo Account** sign-in helper for frictionless evaluation.

## 3. Persistent Authenticated App Shell (`(app)/layout.tsx`)
- **Left Collapsible Sidebar (256px / 72px collapsed)**: Brand header, `Cmd+K` Search trigger pill, primary navigation (`Dashboard`, `Projects`, `Tasks`, `Documents`, `Team`, `Notifications` with live unread badge), bottom section (`Admin Panel`, `Profile`, Theme Toggle).
- **Top Utility Bar (64px, backdrop-blur)**: Dynamic page title & breadcrumbs, `Search projects, tasks, docs... (⌘K)` trigger, **AI Assistant** sparkle button (opens slide-over drawer), Notifications bell popover, User avatar menu.
- **Slide-Over AI Assistant Drawer**: 5 mode tabs (`Project Plan`, `Task Breakdown`, `Meeting Notes`, `Productivity`, `Status Report`) + project selector + markdown output card + history.

## 4. Dashboard (`/dashboard`)
- **KPI Row (4 cards)**: Active Projects, Tasks Completed, Upcoming Deadlines (7d), Team Velocity (%).
- **Middle Analytics Row (2 columns)**:
  - Left (7 cols): Task Progress Visualization (stacked bar / status distribution across Backlog, Todo, In Progress, Review, Done) + Priority breakdown.
  - Right (5 cols): Upcoming Deadlines list with due countdown pills.
- **Bottom Row (2 columns)**: Active Projects progress cards (progress bar, avatars, status pill) + Real-time Activity Feed.

## 5. Projects (`/projects`)
- **Header Toolbar**: Status filter chips (`All`, `Active`, `Planning`, `On Hold`, `Completed`), Priority filter, Search input, `+ New Project` modal button.
- **Project Cards Grid**: Project Key badge (`PF-CORE`), Priority pill, Description, Progress bar (`0–100%`), Member avatar stack, Task count, Due date, Edit/Delete quick actions.

## 6. Tasks (`/tasks`)
- **Toolbar**: Project filter dropdown, Assignee & Priority filters, View switcher (`Kanban Board` | `List View`), `+ New Task` button.
- **Kanban Board**: 5 draggable columns (`Backlog`, `Todo`, `In Progress`, `In Review`, `Done`) with task count badges, HTML5 drag-and-drop dropzone highlighting, priority tags, subtask progress counter (`2/4`), comment count, and due date badge.
- **List View**: Dense Linear-style table with inline status/priority selectors, assignee avatar, and due date.
- **Task Detail Modal**: Edit title/description/status/priority/deadline/assignee, interactive **Subtasks Checklist** (add & toggle completion), and **Task Comments** thread supporting `@mentions`.

## 7. Document Center (`/documents`)
- **Header**: Drag-and-drop Upload zone / button, Project & Folder filters, Document search bar.
- **Recent Files Strip**: Horizontal cards for the 4 most recently uploaded documents with file-type icons.
- **File Repository Table**: File name, Project tag, Folder pill, File size, Uploader, Uploaded date, Download & Delete actions.

## 8. Team Collaboration (`/team`)
- **Layout**: Left column (Project Discussions with pinned threads, `+ New Discussion`, inline replies, `@mention` chips) + Right column (Team Member Directory with workload stats & Live Workspace Activity Feed).

## 9. Notifications (`/notifications`)
- **Toolbar**: Filter (`All` | `Unread`), `Check Upcoming Deadlines` trigger, `Mark all as read` action.
- **Feed Cards**: Color-coded category icon (`Deadline`, `Task Update`, `Mention`, `Project Activity`), message, relative timestamp, deep link, and read toggle.

## 10. Profile (`/profile`) & Admin Panel (`/admin`)
- **Profile**: Avatar badge, editable Full Name, Job Title, Department, Bio, Timezone, and Theme Preference (`Light` / `Dark` / `System`).
- **Admin Panel**: 4 system KPIs, Tabs for `Users` (role switcher & active toggle), `Projects Oversight`, `Audit Logs`, and `System Settings` (workspace name, AI toggle, upload limit, default view).
