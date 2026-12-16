# 🚀 ResumeRadar

### 🎯 Scan. Analyze. Improve.

**ResumeRadar** is an ATS-focused resume analysis and optimization platform designed to help job seekers understand how their resumes perform, identify areas for improvement, and better align their resumes with job descriptions.

Whether you're preparing for internships, placements, or professional opportunities, ResumeRadar helps you make your resume clearer, stronger, and more effective.

---

## 📌 Table of Contents

- [🌟 Overview](#-overview)
- [✨ Features](#-features)
- [🛠️ Tech Stack](#️-tech-stack)
- [📁 Project Structure](#-project-structure)
- [📋 Prerequisites](#-prerequisites)
- [⚙️ Installation and Setup](#️-installation-and-setup)
- [🔐 Environment Variables](#-environment-variables)
- [🗄️ Supabase Setup](#️-supabase-setup)
- [▶️ Running the Application](#️-running-the-application)
- [☁️ Deployment](#️-deployment)
- [🛡️ Security and Privacy](#️-security-and-privacy)
- [⚠️ Limitations](#️-limitations)
- [🔮 Future Improvements](#-future-improvements)
- [📄 License](#-license)

---

## 🌟 Overview

ResumeRadar aims to simplify resume improvement through structured analysis and practical recommendations.

The platform provides tools to:

- 📄 Analyze uploaded resumes.
- 🎯 Identify ATS-related issues.
- 🔍 Compare resumes against job descriptions.
- ✏️ Edit and improve resume content.
- 🎨 Choose professional resume templates.
- 📥 Export resumes in PDF and DOCX formats.

The application combines a modern React frontend, a Python FastAPI backend, and Supabase for authentication and database management.

---

## ✨ Features

| Feature | Description |
|---|---|
| 📄 Resume Upload | Upload resumes in PDF and DOCX formats. |
| 🎯 ATS Analysis | Identify formatting and content-related issues. |
| 🔍 Job Description Matching | Compare resume content with target job descriptions. |
| ✏️ Resume Editor | Edit and manage resume information. |
| 🎨 Professional Templates | Choose from multiple resume layouts. |
| 📥 Resume Export | Download resumes in PDF and DOCX formats. |
| 🔐 Authentication | User registration and login through Supabase. |
| 📂 Resume Management | Save and manage personal resumes. |
| 🌓 Theme Support | Switch between light and dark themes. |

---

## 🛠️ Tech Stack

### 💻 Frontend
- React
- Vite
- JavaScript
- HTML5
- CSS3

### ⚙️ Backend
- Python
- FastAPI
- PyMuPDF
- python-docx

### 🗄️ Database and Authentication
- Supabase
- PostgreSQL
- Supabase Auth
- Row Level Security (RLS)

### ☁️ Deployment and Tools
- Vercel
- Render
- Git
- GitHub

---

## 📁 Project Structure

```text
ResumeRader/
│
├── backend/
│   ├── engine/
│   ├── main.py
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env.example
│
├── public/
│
├── src/
│   ├── components/
│   ├── pages/
│   ├── contexts/
│   ├── services/
│   └── ...
│
├── supabase/
│   └── migrations/
│       ├── 001_initial_schema.sql
│       ├── 002_row_level_security.sql
│       ├── 003_resume_editor_and_privacy.sql
│       └── 004_production_security_hardening.sql
│
├── .env.example
├── .gitignore
├── package.json
├── render.yaml
├── vercel.json
└── README.md
```

---

## 📋 Prerequisites

Before getting started, make sure you have:

- 📦 [Node.js](https://nodejs.org/)
- 🐍 [Python](https://www.python.org/)
- 📥 npm
- 🔧 [Git](https://git-scm.com/)
- 🗄️ [Supabase Account](https://supabase.com/)

---

## ⚙️ Installation and Setup

### 1️⃣ Clone the Repository

```bash
git clone https://github.com/kireetinikatakam-ops/ResumeRadar.git
cd ResumeRadar
```

### 2️⃣ Install Frontend Dependencies

```bash
npm install
```

### 3️⃣ Set Up the Backend

Navigate to the backend directory:

```powershell
cd backend
```

Create a Python virtual environment:

```powershell
python -m venv .venv
```

Activate the environment:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install the required dependencies:

```powershell
pip install -r requirements.txt
```

If PowerShell blocks script execution, run:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy RemoteSigned
```

Then activate the virtual environment again.

---

## 🔐 Environment Variables

Environment variables are required to connect the application to Supabase and the backend API.

### 💻 Frontend Configuration

Create a `.env.local` file in the project root.

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
VITE_APP_URL=http://localhost:5173
VITE_PARSER_API_URL=http://127.0.0.1:8001
```

### ⚙️ Backend Configuration

Use `backend/.env.example` as a reference when configuring the backend environment.

```env
ENVIRONMENT=development
ALLOWED_ORIGINS=http://localhost:5173
PORT=8001
```

### 🔑 Where to Find Supabase Credentials

1. Open your Supabase project.
2. Navigate to **Project Settings**.
3. Open **API / API Keys**.
4. Copy your Project URL and publishable or anon key.

Replace the example values with your actual configuration.

> ⚠️ Never upload `.env.local`, private credentials, or Supabase service-role keys to GitHub.

---

## 🗄️ Supabase Setup

ResumeRadar uses Supabase for authentication and database management.

### Steps

1. Create a new project on [Supabase](https://supabase.com/).
2. Open the project's **SQL Editor**.
3. Locate the migration files inside `supabase/migrations/`.
4. Execute the following SQL migrations in the given order.

| Order | Migration File |
|---|---|
| 1️⃣ | `001_initial_schema.sql` |
| 2️⃣ | `002_row_level_security.sql` |
| 3️⃣ | `003_resume_editor_and_privacy.sql` |
| 4️⃣ | `004_production_security_hardening.sql` |

5. Configure the frontend environment variables.
6. Configure the required authentication settings.

**Important:** Run all migrations in sequence to ensure the database schema and security policies are configured correctly.

---

## ▶️ Running the Application

ResumeRadar requires two separate terminals to run the frontend and backend.

### 🖥️ Terminal 1 — Backend

Navigate to the backend folder:

```powershell
cd backend
```

Activate the virtual environment:

```powershell
.\.venv\Scripts\Activate.ps1
```

Start the FastAPI server:

```powershell
.\.venv\Scripts\uvicorn.exe main:app --host 127.0.0.1 --port 8001
```

**Backend URL:**

`http://127.0.0.1:8001`

**Health Check:**

`http://127.0.0.1:8001/api/v1/health`

### 🌐 Terminal 2 — Frontend

Navigate to the project root and run:

```bash
npm run dev
```

**Frontend URL:**

`http://localhost:5173/`

> 💡 Keep both terminals running while using the application. If you change the backend port, update the frontend API configuration accordingly.

---

## ☁️ Deployment

ResumeRadar supports separate frontend and backend deployment.

### 🌐 Frontend — Vercel

1. Push your project to GitHub.
2. Log in to [Vercel](https://vercel.com/).
3. Import the ResumeRadar repository.
4. Configure the required frontend environment variables.
5. Deploy the application.
6. Update the production application URL.

### ⚙️ Backend — Render

1. Log in to [Render](https://render.com/).
2. Connect your GitHub repository.
3. Configure the backend using the deployment configuration.
4. Add the required production environment variables.
5. Deploy the FastAPI service.
6. Verify the backend health endpoint.

### 🔐 Production Configuration

After deployment:

- Update the frontend backend API URL.
- Configure the correct CORS origin.
- Update Supabase Site URL.
- Add the deployed frontend domain to Supabase Redirect URLs.
- Verify authentication and resume analysis functionality.

---

## 🛡️ Security and Privacy

ResumeRadar incorporates several security measures:

- 🔐 Supabase Row Level Security (RLS).
- 👤 User-specific data access.
- 🔑 Environment-based configuration.
- 🌐 Restricted CORS origins.
- 📦 File upload size validation.
- 🛡️ Sanitized backend error responses.
- 🔒 Protected authentication workflows.

**Security Guidelines:**

- Never commit private environment files.
- Never expose Supabase service-role keys in frontend code.
- Use environment variables for sensitive configuration.
- Keep dependencies updated.
- Apply database migrations in the correct order.

---

## ⚠️ Limitations

- Scanned PDFs requiring OCR are not currently supported.
- Resume analysis depends on the readability and quality of uploaded documents.
- ATS compatibility varies across recruitment platforms.
- Analysis recommendations are guidance, not a guarantee of interview selection.

---

## 🔮 Future Improvements

Some potential enhancements include:

- 🤖 More advanced resume recommendations.
- 📷 OCR support for scanned resumes.
- 🎨 Additional professional resume templates.
- 🎯 Improved job description matching.
- 📊 Detailed resume analytics.
- 🌍 Expanded customization and export options.

---

## 📄 License

No license has been specified for this project yet.

---

<div align="center">

### 🚀 ResumeRadar

**Scan. Analyze. Improve.**

Built to help job seekers make every resume count.

</div>
