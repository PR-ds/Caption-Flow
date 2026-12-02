# Project Flow — Development Roadmap

## Phase 1: Foundation & Authentication (Week 1–2)
- Initialize Next.js (App Router, TypeScript, Tailwind CSS) and FastAPI project skeletons.
- Provision PostgreSQL schema (`users`, `projects`, `tasks`, `documents`, `notifications`, `system_settings`).
- Configure Supabase Auth (Email/Password, Google OAuth, Password Recovery) and FastAPI JWT verification middleware.
- Build SEO landing page, Login, Register, Forgot Password, and Profile management.

## Phase 2: Core Project & Task Engine (Week 3–4)
- Implement Project CRUD APIs, team member assignments, priority levels, and automatic/manual progress tracking.
- Build Tasks & Subtasks APIs, drag-and-drop Kanban board, dense List view, deadline tracking, and threaded task comments.
- Build Dashboard analytics aggregation endpoint and visualization cards.

## Phase 3: Document Center, Collaboration & Search (Week 5–6)
- Implement multipart Document upload, project folder organization, file download, and recent files feed.
- Build Team Workspace discussions, replies, `@mention` parsing, activity audit logging, and real-time notification generation.
- Implement unified `Cmd+K` Global Search across Projects, Tasks, and Documents.

## Phase 4: AI Assistant & Admin Oversight (Week 7)
- Implement AI workflows: Project Planning, Task Breakdown, Meeting Note Summarization, Productivity Insights, and Automated Project Reports (supporting Gemini / OpenAI keys with deterministic fallback).
- Build Admin Panel for User role/status management, Project oversight, Activity audit monitoring, and System Settings.

## Phase 5: Hardening, QA & Deployment (Week 8)
- Automated FastAPI `TestClient` integration tests for all core endpoints.
- Responsive mobile audit, dark/light contrast polish, glassmorphic animation tuning.
- Deploy Frontend to Vercel, Backend to Render, Database & Auth to Supabase.
