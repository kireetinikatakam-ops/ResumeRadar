 <h1 align="center">🚀 ResumeRadar</h1>

<div align="center">

### Scan. Analyze. Improve.

**Your resume deserves more than a quick scan.**

An ATS-focused resume analysis and optimization platform designed to help job seekers identify resume gaps, match job descriptions, and improve their professional profiles.

<br/>

![React](https://img.shields.io/badge/React-Frontend-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-Build_Tool-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Python](https://img.shields.io/badge/Python-Backend-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-API-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Database-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)

<br/>

**[✨ Features](#-features) · [🛠️ Tech Stack](#️-tech-stack) · [⚙️ Installation](#️-installation-and-setup) · [🚀 Get Started](#️-running-the-application)**

</div>

---

<h2 align="center">🌟 Overview</h2>

ResumeRadar aims to simplify resume improvement through structured analysis and practical recommendations.

Whether you're preparing for internships, placements, or professional opportunities, ResumeRadar helps you make your resume clearer, stronger, and more effective.

<div align="center">

### 📄 Scan → 🎯 Analyze → ✏️ Improve → 🚀 Apply

</div>

---

<h2 align="center">✨ Features</h2>

| Feature | Description |
|:---:|---|
| 📄 **Resume Upload** | Upload resumes in PDF and DOCX formats. |
| 🎯 **ATS Analysis** | Identify formatting and content-related issues. |
| 🔍 **Job Description Matching** | Compare resume content with target job descriptions. |
| ✏️ **Resume Editor** | Edit and manage resume information. |
| 🎨 **Professional Templates** | Choose from multiple resume layouts. |
| 📥 **Resume Export** | Download resumes in PDF and DOCX formats. |
| 🔐 **Authentication** | User registration and login through Supabase. |
| 📂 **Resume Management** | Save and manage personal resumes. |
| 🌓 **Theme Support** | Switch between light and dark themes. |

---

<h2 align="center">🛠️ Tech Stack</h2>

<div align="center">

### 💻 Frontend

![React](https://img.shields.io/badge/React-61DAFB?style=flat-square&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)

### ⚙️ Backend

![Python](https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)

### 🗄️ Database & Authentication

![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=flat-square&logo=supabase&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)

### ☁️ Deployment & Tools

![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white)
![Render](https://img.shields.io/badge/Render-46E3B7?style=flat-square&logo=render&logoColor=black)
![Git](https://img.shields.io/badge/Git-F05032?style=flat-square&logo=git&logoColor=white)
![GitHub](https://img.shields.io/badge/GitHub-181717?style=flat-square&logo=github&logoColor=white)

</div>

---

<h2 align="center">📁 Project Structure</h2>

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

<h2 align="center">📋 Prerequisites</h2>

Before getting started, make sure you have:

- 📦 [Node.js](https://nodejs.org/)
- 🐍 [Python](https://www.python.org/)
- 📥 npm
- 🔧 [Git](https://git-scm.com/)
- 🗄️ [Supabase Account](https://supabase.com/)

---

<h2 align="center">⚙️ Installation and Setup</h2>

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

Install the dependencies:

```powershell
pip install -r requirements.txt
```

If PowerShell blocks script execution, run:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy RemoteSigned
```

Then activate the environment again.

---

<h2 align="center">🔐 Environment Variables</h2>

Environment variables are required to connect ResumeRadar to Supabase and the backend API.

### 💻 Frontend Configuration

Create a `.env.local` file in the project root.

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
VITE_APP_URL=http://localhost:5173
VITE_PARSER_API_URL=http://127.0.0.1:8001
```

### ⚙️ Backend Configuration

Use `backend/.env.example` as a reference.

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

Replace the example values with your own configuration.

> ⚠️ Never commit `.env.local`, private credentials, or Supabase service-role keys to GitHub.

---

<h2 align="center">🗄️ Supabase Setup</h2>

ResumeRadar uses Supabase for authentication and database management.

### Setup Steps

1. Create a project on [Supabase](https://supabase.com/).
2. Open the project's **SQL Editor**.
3. Locate the migration files inside `supabase/migrations/`.
4. Execute the following migrations in the given order.

| Order | Migration File |
|:---:|---|
| 1️⃣ | `001_initial_schema.sql` |
| 2️⃣ | `002_row_level_security.sql` |
| 3️⃣ | `003_resume_editor_and_privacy.sql` |
| 4️⃣ | `004_production_security_hardening.sql` |

5. Configure your frontend environment variables.
6. Configure the required Supabase authentication settings.

**Important:** Run all migrations in sequence to ensure that the database schema and security policies are configured correctly.

---

<h2 align="center">▶️ Running the Application</h2>

ResumeRadar requires two separate terminals to run the frontend and backend.

### 🖥️ Terminal 1 — Backend

Navigate to the backend directory:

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

<div align="center">

**⚙️ Backend**

`http://127.0.0.1:8001`

**❤️ Health Check**

`http://127.0.0.1:8001/api/v1/health`

</div>

### 🌐 Terminal 2 — Frontend

Navigate to the project root:

```powershell
cd ResumeRader
```

Start the development server:

```bash
npm run dev
```

<div align="center">

**💻 Frontend**

`http://localhost:5173/`

</div>

> 💡 Keep both terminals running while using the application. If you change the backend port, update the frontend API configuration accordingly.

---

<h2 align="center">☁️ Deployment</h2>

ResumeRadar supports separate frontend and backend deployment.

### 🌐 Frontend — Vercel

1. Push the project to GitHub.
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
- Update the Supabase Site URL.
- Add the deployed frontend domain to Supabase Redirect URLs.
- Verify authentication and resume analysis functionality.

---

<h2 align="center">🛡️ Security and Privacy</h2>

ResumeRadar incorporates several security measures:

- 🔐 Supabase Row Level Security (RLS).
- 👤 User-specific data access.
- 🔑 Environment-based configuration.
- 🌐 Restricted CORS origins.
- 📦 File upload size validation.
- 🛡️ Sanitized backend error responses.
- 🔒 Protected authentication workflows.

### Security Guidelines

- Never commit private environment files.
- Never expose Supabase service-role keys in frontend code.
- Use environment variables for sensitive configuration.
- Keep dependencies updated.
- Apply database migrations in the correct order.

---

<h2 align="center">⚠️ Limitations</h2>

- Scanned PDFs requiring OCR are not currently supported.
- Resume analysis depends on the readability and quality of uploaded documents.
- ATS compatibility varies across recruitment platforms.
- Analysis recommendations are guidance, not a guarantee of interview selection.

---

<h2 align="center">🔮 Future Improvements</h2>

Potential enhancements include:

- 🤖 More advanced resume recommendations.
- 📷 OCR support for scanned resumes.
- 🎨 Additional professional resume templates.
- 🎯 Improved job description matching.
- 📊 Detailed resume analytics.
- 🌍 Expanded customization and export options.

---

<h2 align="center">📄 License</h2>

No license has been specified for this project yet.

---

<div align="center">

<h1>🚀 ResumeRadar</h1>

### Scan. Analyze. Improve.

**Built to help job seekers make every resume count.**

<br/>

⭐ If you find this project interesting, consider giving it a star!

</div>
