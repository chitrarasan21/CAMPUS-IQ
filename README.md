# CampusIQ — AI-Powered Campus & Career Growth Companion

CampusIQ is a full-stack student development platform built with **React + TypeScript + Tailwind CSS**, **Python FastAPI**, **SQLAlchemy (SQLite / PostgreSQL)**, and a **RAG-backed AI Mentor** pipeline.

## Key Capabilities
- **8 Core Modules:** My QPA, Growth Card, COE Growth, Hackathon Hub, Coins & Rewards, AI Personal Mentor, CAT Track, and MAT Track (kept strictly independent).
- **Truthful Institutional Verification:** Never fabricates coin values, SPR/CRR/CRS formulas, QPA portal rules, or CAT/MAT official syllabuses. Unverified items display `Needs Official Verification` until an Administrator publishes official documentation.
- **10 AI Intelligence Endpoints:** RAG Q&A, Personalized Learning Plans, Performance Analysis, Daily Recommendations, Hackathon Idea Generator, Daily Study Plan Generator, Doubt Solver, Document Summarizer, Weakness Detection, and Progress Insights.
- **Role-Based Admin Console:** Upload PDF/TXT/MD documents into the RAG vector/TF-IDF index, verify institutional rules, manage practice banks, and publish student announcements.

## Running Locally

### 1. Backend (FastAPI)
```bash
cd backend
cp .env.example .env   # Optional: add GEMINI_API_KEY or OPENAI_API_KEY
.venv/bin/uvicorn app.main:app --reload --port 8000
```

### 2. Frontend (React + Vite)
```bash
cd frontend
npm run dev
```

Open `http://localhost:5173`.

## Demo Access (Development Only)
In `APP_ENV=development`, use the **Enter Demo Student** or **Enter Demo Admin** quick-access buttons on the login page (demo accounts are seeded with random ephemeral credentials and demo login is disabled in production).
