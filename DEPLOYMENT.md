# ResumeRadar — Cloud Integration & Production Deployment Guide

Complete free-tier deployment checklist for **Supabase** (Auth + PostgreSQL + RLS), **Render** (FastAPI Python Engine), and **Vercel** (React + Vite Frontend).

---

## 1. Supabase Setup (Free Tier)

1. Create a free Supabase project at https://supabase.com.
2. Open **SQL Editor** and execute the 4 migrations **in exact order**:
   1. `supabase/migrations/001_initial_schema.sql`
   2. `supabase/migrations/002_row_level_security.sql`
   3. `supabase/migrations/003_resume_editor_and_privacy.sql`
   4. `supabase/migrations/004_production_security_hardening.sql`
3. Verify in **Database → Tables** that RLS is enabled on all 5 tables (`profiles`, `resumes`, `analysis_reports`, `saved_templates`, `user_preferences`).
4. Verify in **Database → Security Advisor** that there are zero mutable `search_path` or RLS warnings.
5. Open **Authentication → URL Configuration**:
   - **Site URL:** `https://<your-app>.vercel.app`
   - **Redirect URLs:**
     - `https://<your-app>.vercel.app/dashboard`
     - `https://<your-app>.vercel.app/reset-password`
     - (Optional local dev): `http://127.0.0.1:5173/dashboard`, `http://127.0.0.1:5173/reset-password`
6. Copy **Project URL** and **Public Anon Key** (`Project Settings → API`). **Never copy or use the `service_role` key in frontend code.**

---

## 2. Backend Deployment — Render Free Tier (FastAPI)

Option A (Blueprint): Connect your GitHub repository in Render and select `render.yaml`.
Option B (Manual Web Service or Docker):
- **Root Directory:** `backend`
- **Runtime:** Python 3.12 (`render.yaml`) or Docker (`backend/Dockerfile`)
- **Build Command:** `pip install --upgrade pip && pip install -r requirements.txt`
- **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT --proxy-headers --forwarded-allow-ips='*' --no-server-header`
- **Health Check Path:** `/api/v1/health`

### Required Backend Environment Variables
| Variable | Example Value | Notes |
|---|---|---|
| `ENVIRONMENT` | `production` | Disables public `/docs` & `/openapi.json` |
| `ALLOWED_ORIGINS` | `https://<your-app>.vercel.app` | Comma-separated, no trailing slash, never `*` |
| `PORT` | *(auto-injected by Render)* | Defaults to `8000` locally |

Verify backend health after deploy:
```bash
curl https://<your-api>.onrender.com/api/v1/health
```
*(Note: Render free-tier web services spin down after 15 minutes of inactivity; the first request after idle may take ~25–50s to wake.)*

---

## 3. Frontend Deployment — Vercel Free Tier (React + Vite)

1. Import your GitHub repository into Vercel (auto-detects Vite and `vercel.json`).
2. Add these **Environment Variables** in Vercel Project Settings:

| Variable | Example Value |
|---|---|
| `VITE_SUPABASE_URL` | `https://<project-ref>.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | `<your-supabase-public-anon-key>` |
| `VITE_APP_URL` | `https://<your-app>.vercel.app` |
| `VITE_PARSER_API_URL` | `https://<your-api>.onrender.com/api/v1` |

3. Deploy and verify SPA routing works directly on `/dashboard`, `/analyzer`, `/editor`, `/login`, and `/reset-password`.

---

## 4. Mandatory Two-Account Live Verification Checklist (Before Public Launch)

Run these checks once Supabase, Render, and Vercel are connected:
- [ ] Register **Account A** → verify `profiles` and `user_preferences` rows are auto-created.
- [ ] Upload a real PDF and DOCX under Account A → verify `resumes` and `analysis_reports` persist after hard refresh and re-login.
- [ ] Edit resume in `/editor` → verify autosave persists in `resumes.content_json` and **Export PDF / DOCX** contains latest edits with selectable text.
- [ ] Test **Forgot Password** → click email link → reset password on `/reset-password` → log in with new password.
- [ ] Register **Account B** in an incognito window → confirm Account B sees **0** resumes, **0** reports, and **0** profile data from Account A, and verify direct API queries for Account A's UUIDs return empty rows under RLS.
- [ ] Trigger **Delete Account** on Account B → verify `profiles`, `resumes`, `analysis_reports`, `saved_templates`, `user_preferences`, and `auth.users` rows for Account B are completely removed while Account A's records remain untouched.
