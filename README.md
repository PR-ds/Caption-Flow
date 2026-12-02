# Project Flow — AI-Powered Project & Workflow SaaS

Project Flow is an enterprise-grade, modern AI-powered workspace for managing projects, tasks, documents, team collaboration, and AI-assisted workflows—with **every feature unlocked by default** (no paywalls, plans, tiers, or billing).

## Architecture Overview

- **Frontend (`frontend/`)**: Next.js (App Router), React, TypeScript, Tailwind CSS, `@supabase/supabase-js` & `@supabase/ssr`, `@dnd-kit` / native HTML5 drag-and-drop Kanban, Lucide icons, dark/light theme system, glassmorphism UI inspired by Linear, Notion, and Asana.
- **Backend (`backend/`)**: FastAPI (Python), SQLAlchemy 2.0, Pydantic v2, PostgreSQL (`psycopg` / `asyncpg` + SQLite fallback for local testing), Supabase Auth JWT verification, AI Assistant service (OpenAI / Google Gemini compatible with intelligent deterministic fallback).
- **Database (`database/`)**: PostgreSQL schema with UUID primary keys, relational integrity, full-text search indexes, activity audit logging, and seed data.
- **Deployment**: Frontend on **Vercel**, Backend on **Render**, Auth & Postgres on **Supabase** (or Render Managed PostgreSQL).

## Core Modules & Pages

| Route | Purpose |
| :--- | :--- |
| `/` | SEO-friendly landing page with product showcase |
| `/login` | Email/password & Google OAuth sign-in |
| `/register` | Account creation with profile initialization |
| `/forgot-password` | Password reset request & recovery flow |
| `/dashboard` | Analytics overview, active projects, task progress, deadlines, activity |
| `/projects` | Project grid/list, creation, status, priority, members, progress |
| `/tasks` | Kanban board (drag-and-drop), List view, subtasks, deadlines, comments |
| `/documents` | File upload, project folders, recent files, search |
| `/team` | Team workspace, activity feed, project discussions, `@mentions` |
| `/notifications` | Deadline reminders, task updates, activity alerts |
| `/profile` | User profile management, avatar, preferences, password |
| `/admin` | User management, project oversight, activity monitoring, system settings |

## Documentation

- [Architecture & Component Structure](docs/ARCHITECTURE.md)
- [API Endpoints Reference](docs/API_REFERENCE.md)
- [UI Wireframe Descriptions](docs/WIREFRAMES.md)
- [Development Roadmap](docs/ROADMAP.md)
- [Deployment Guide (Vercel + Render + Supabase)](docs/DEPLOYMENT.md)
- [PostgreSQL Database Schema](database/schema.sql)

## Quick Start

### 1. Backend (FastAPI)

```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

Interactive OpenAPI docs are available at `http://localhost:8000/docs`.

### 2. Frontend (Next.js)

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.
