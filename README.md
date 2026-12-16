# ResumeRadar — Full-Stack ATS Resume Analysis Platform

**Scan. Analyze. Improve.**

Full-stack **ResumeRadar** platform combining:
- **React + Vite Frontend (`src/`)**: Warm luxury editorial aesthetic (Deep Espresso, Warm Black, Soft Ivory, Cream, Champagne Gold, Muted Bronze, Warm Grey), official transparent brand identity, Light & Dark modes, subtle 2.5D elements, and 7 workspace views + full Auth flows.
- **Python FastAPI Analysis Engine (`backend/`)**: Real PDF (**PyMuPDF**) & DOCX (**python-docx**) extraction, 11-section detection, rule-based quality checks, 6-category precision skill extraction with interactive corrections, and dual-evidence Job Description matching.
- **Supabase Auth, PostgreSQL & RLS (`supabase/migrations/`)**: Secure email/password authentication, password recovery, protected routes, per-user profile & preference sync, and strict Row Level Security across `profiles`, `resumes`, `analysis_reports`, `saved_templates`, and `user_preferences`.

## Setup & Running Locally

### 1. Supabase Database & Auth Setup
1. Create a Supabase project and run the SQL migrations in order inside the **Supabase SQL Editor**:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_row_level_security.sql`
2. In Supabase **Authentication → URL Configuration**, add `http://127.0.0.1:5173/reset-password` and `http://127.0.0.1:5173/dashboard` to Redirect URLs.
3. Copy `.env.example` to `.env.local` and set:
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-public-anon-key
   VITE_APP_URL=http://127.0.0.1:5173
   VITE_PARSER_API_URL=/api/v1
   ```
   *(Never expose a Supabase `service_role` key in frontend code.)*

### 2. Start the Python Analysis Engine (Port 8000)
```powershell
cd backend
.\.venv\Scripts\uvicorn.exe main:app --host 127.0.0.1 --port 8000
```

### 3. Start the Frontend (Port 5173)
```powershell
npm install
npm run dev
```

### Verification Commands
```powershell
npm run build
.\backend\.venv\Scripts\python.exe -m unittest discover -s backend\tests -v
```
