# Project Flow — System Architecture & Component Structure

## 1. High-Level System Architecture

```mermaid
flowchart LR
    U[Browser / Mobile Client] -->|HTTPS| V[Vercel: Next.js App Router]
    V -->|Supabase JS / SSR| SA[Supabase Auth: Email + Google OAuth]
    V -->|REST + Bearer JWT| R[Render: FastAPI Python API]
    R -->|Verify JWT| SA
    R -->|SQLAlchemy 2.0| PG[(PostgreSQL: Supabase / Render)]
    R -->|Upload / Download| ST[(Document Storage / Local or S3)]
    R -->|LLM / Fallback Engine| AI[AI Assistant Service]
```

## 2. Design Principles

1. **Zero Monetization Gatekeeping**: Every workspace capability—AI Assistant, unlimited projects, documents, team collaboration, and analytics—is available out of the box with no billing, plan checks, or feature flags tied to tiers.
2. **Modular Monolith Backend**: Clean FastAPI router isolation (`auth`, `dashboard`, `projects`, `tasks`, `ai`, `documents`, `team`, `notifications`, `search`, `admin`) backed by shared service/repository helpers.
3. **Resilient Auth Flow**: Production verifies Supabase Auth JWT tokens (`HS256`/`JWKS`). In local demo/test mode, signed Project Flow dev tokens or Supabase sessions work seamlessly without blocking developer setup.
4. **Enterprise Frontend Architecture**: Next.js App Router with route groups, reusable glassmorphic primitives, keyboard-first command palette (`Cmd/Ctrl + K`), optimistic drag-and-drop Kanban updates, and responsive mobile drawer navigation.

## 3. Folder Structure

```text
captionhandler/
├── backend/
│   ├── app/
│   │   ├── core/
│   │   │   ├── config.py           # Environment configuration
│   │   │   ├── database.py         # SQLAlchemy engine & session dependency
│   │   │   └── security.py         # Supabase JWT + local auth verification
│   │   ├── models/
│   │   │   └── models.py           # SQLAlchemy ORM models
│   │   ├── schemas/
│   │   │   └── schemas.py          # Pydantic v2 request/response schemas
│   │   ├── services/
│   │   │   ├── activity.py         # Activity audit & notification helpers
│   │   │   └── ai_service.py       # AI planning, breakdown, summary, insights, reports
│   │   ├── routers/
│   │   │   ├── auth.py             # Login, register, forgot-password, profile
│   │   │   ├── dashboard.py        # Analytics, deadlines, charts, activity
│   │   │   ├── projects.py         # Project CRUD, members, progress
│   │   │   ├── tasks.py            # Tasks, subtasks, Kanban moves, comments
│   │   │   ├── ai.py               # 5 AI Assistant workflows + history
│   │   │   ├── documents.py        # Upload, list, search, download, delete
│   │   │   ├── team.py             # Team directory, discussions, replies, mentions
│   │   │   ├── notifications.py    # Unread count, mark read, reminders
│   │   │   ├── search.py           # Unified global search
│   │   │   └── admin.py            # Users, project oversight, logs, settings
│   │   ├── seed.py                 # Realistic initial workspace seed data
│   │   └── main.py                 # FastAPI app, CORS, health, error handlers
│   ├── tests/
│   │   └── test_api.py             # End-to-end API tests via FastAPI TestClient
│   ├── requirements.txt
│   ├── render.yaml
│   └── .env.example
├── database/
│   └── schema.sql                  # Full PostgreSQL DDL
├── docs/
│   ├── ARCHITECTURE.md
│   ├── API_REFERENCE.md
│   ├── WIREFRAMES.md
│   ├── ROADMAP.md
│   └── DEPLOYMENT.md
└── frontend/
    ├── src/
    │   ├── app/
    │   │   ├── page.tsx            # SEO Landing page
    │   │   ├── login/page.tsx
    │   │   ├── register/page.tsx
    │   │   ├── forgot-password/page.tsx
    │   │   └── (app)/              # Authenticated App Shell routes
    │   │       ├── layout.tsx      # Sidebar + Topbar + Global Search + AI Drawer
    │   │       ├── dashboard/page.tsx
    │   │       ├── projects/page.tsx
    │   │       ├── tasks/page.tsx
    │   │       ├── documents/page.tsx
    │   │       ├── team/page.tsx
    │   │       ├── notifications/page.tsx
    │   │       ├── profile/page.tsx
    │   │       └── admin/page.tsx
    │   ├── components/
    │   │   ├── layout/             # AppShell, Sidebar, Topbar, ThemeToggle
    │   │   ├── search/             # CommandPalette (Cmd+K global search)
    │   │   ├── ai/                 # AIAssistantDrawer & workflow tabs
    │   │   ├── projects/           # ProjectCard, ProjectModal
    │   │   ├── tasks/              # KanbanBoard, TaskListView, TaskDetailModal
    │   │   └── ui/                 # GlassCard, Badge, ProgressBar, Modal, EmptyState
    │   ├── lib/
    │   │   ├── api.ts              # Typed API client with auth headers & error normalization
    │   │   ├── supabase.ts         # Supabase browser client
    │   │   └── types.ts            # Shared TypeScript interfaces
    │   └── context/
    │       ├── AuthContext.tsx     # Session, user profile, logout
    │       └── ThemeContext.tsx    # Dark/Light mode persistence
    ├── package.json
    ├── tailwind.config.ts
    └── next.config.ts
```
