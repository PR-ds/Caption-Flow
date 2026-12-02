# Project Flow — Production Deployment Guide

Deploy **Frontend on Vercel**, **Backend on Render**, and **PostgreSQL + Auth on Supabase**.

---

## 1. Supabase Setup (Database & Authentication)

1. Create a new project in [Supabase](https://supabase.com).
2. Open **SQL Editor** and run `database/schema.sql` to create all tables, enums, indexes, and default system settings.
3. Under **Authentication -> Providers**:
   - Enable **Email** (with password reset redirect URL `https://your-vercel-domain.vercel.app/login`).
   - Enable **Google** OAuth (configure Google Cloud Client ID & Secret, and set callback URL to your Supabase auth callback).
4. Copy from **Project Settings -> API & Database**:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_JWT_SECRET` (found under JWT Settings)
   - `DATABASE_URL` (PostgreSQL connection string)

---

## 2. Backend Deployment on Render

1. Push this repository to GitHub/GitLab.
2. In Render, click **New + -> Blueprint** (or **Web Service**) pointing to `backend/`.
   - Build Command: `pip install -r requirements.txt`
   - Start Command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
3. Configure Environment Variables on Render:
   - `DATABASE_URL`: Supabase PostgreSQL connection string (`postgresql://...`)
   - `SUPABASE_URL`: Your Supabase project URL
   - `SUPABASE_JWT_SECRET`: Your Supabase JWT secret
   - `APP_SECRET_KEY`: Random 64-char secret for local/fallback tokens
   - `CORS_ORIGINS`: `https://your-vercel-domain.vercel.app,http://localhost:3000`
   - `GEMINI_API_KEY` or `OPENAI_API_KEY` (optional — enables live LLM responses; deterministic intelligent engine runs automatically if omitted)
   - `SEED_ON_STARTUP`: `true` (optional for initial demo population, set `false` after first boot if desired)
4. Verify deployment at `https://your-render-service.onrender.com/health` and `/docs`.

---

## 3. Frontend Deployment on Vercel

1. In Vercel, import the repository and set **Root Directory** to `frontend`.
2. Framework Preset: **Next.js**.
3. Configure Environment Variables in Vercel:
   - `NEXT_PUBLIC_API_URL`: `https://your-render-service.onrender.com/api/v1`
   - `NEXT_PUBLIC_SUPABASE_URL`: Your Supabase project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Your Supabase anon public key
4. Deploy. Update `CORS_ORIGINS` on Render and Redirect URLs in Supabase with your final Vercel production URL.
