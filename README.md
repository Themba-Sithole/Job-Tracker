# JobTrackr AI

Full-stack job application tracker with AI-powered cover letters, CV builder, Kanban board, and MongoDB persistence.

## Stack

- **Frontend:** React (Vercel)
- **Backend:** Express + MongoDB Atlas (Render)
- **AI:** Groq (text) + Gemini (screenshots)

## Local development

```bash
# Backend
cd backend
cp .env.example .env   # fill in keys
npm install
npm run dev

# Frontend (new terminal)
cd ..
npm install
npm start
```

Open http://localhost:3000

## Unified workflow

All tabs share one **active job** (shown in the top bar):

1. **Import** or **Board** — add/select a job
2. **AI Tools** — cover letter uses job description automatically; saves to job
3. **CV Builder** — tailors to active job; saves generated CV to job
4. **Contacts** — pre-fills recruiter from active job
5. **Reminders** — syncs interview/deadline dates from job

No copy-paste between tabs.

## Deploy

### 1. MongoDB Atlas
- Create free cluster
- Network Access → allow `0.0.0.0/0` (for Render)
- Copy connection string → `MONGODB_URI`

### 2. Render (backend)
- Connect GitHub repo
- Root directory: `backend`
- Start: `node server.js`
- Environment variables:
  - `MONGODB_URI`
  - `GROQ_API_KEY`
  - `GEMINI_API_KEY`
  - `JWT_SECRET` (long random string)
  - `CLIENT_URL` = your Vercel URL

### 3. Vercel (frontend)
- Import repo
- Framework: Create React App
- **Required env var:** `REACT_APP_API_URL` = `https://your-render-app.onrender.com/api`
- Redeploy after adding the env var (builds bake in env vars at compile time)

> Without `REACT_APP_API_URL`, the app calls `/api` on Vercel (which returns HTML) and will crash.

## API keys (free)

- Groq: https://console.groq.com
- Gemini: https://aistudio.google.com
