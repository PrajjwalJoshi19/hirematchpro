# HireMatch Pro

**The Problem:** I was repeatedly feeding my resume into opaque ATS black-holes and getting auto-rejected without feedback. 

**The Solution:** I built HireMatch Pro to engineer my way out of the problem. It is an AI-powered resume analyzer that scores a PDF against any job description, identifies specific missing skills, and generates targeted interview prep—giving candidates the feedback they need before hitting submit.
---

## Why This Is More Than a Chatbot Wrapper

Pasting a resume into the Gemini website gives unstructured prose that changes format every run. HireMatch Pro solves three real engineering problems:

**1. Structural Determinism** — The backend enforces a strict JSON schema on every Gemini response and validates all 8 required fields before touching the frontend. The animated SVG score circle and skill chips render reliably because the exact keys with the exact types are guaranteed on every API call.

**2. Document Ingestion Pipeline** — Copy-pasting a PDF breaks multi-column layouts and corrupts special characters. The backend receives raw PDF binary via multipart/form-data, extracts text programmatically with pdf-parse, cleans encoding artifacts, and detects scanned image-only PDFs with zero extractable text.

**3. Historical Persistence** — MongoDB stores every analysis. Users track their ATS score improve from v1 to v3 against the same job description. A Recharts line chart renders the score trend. A chatbot session has no memory.

---

## Features

- **ATS Score Analysis** — 0-100 score with animated SVG ring, reasoning, matched/missing skill counts
- **Skill Gap Detection** — Missing skills categorized as HIGH / MED / LOW importance with color-coded chips
- **Section Feedback** — Accordion cards for Summary, Experience, Skills, Education, Projects with individual scores
- **JD Tailoring Mode** — AI rewrites your summary and experience bullets with job description keywords incorporated
- **Interview Prep** — Generates one targeted interview question per missing high/medium skill with a talking point
- **Score History** — Recharts LineChart showing ATS score improvement across resume versions
- **Analysis History** — All past analyses with delete and reload functionality

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS v3, Recharts, Axios |
| Backend | Node.js, Express 5, MongoDB Atlas, Mongoose |
| AI | Google Gemini 3.5 Flash (free tier, 1000 req/day) |
| Auth | JWT (7-day expiry), bcrypt (12 rounds) |
| File Upload | Multer (memory storage), pdf-parse |
| Deployment | Vercel (frontend), Render.com (backend) |

---

## Local Setup

**Prerequisites:** Node.js v20+, npm v10+, MongoDB Atlas account, Gemini API key (free at aistudio.google.com)

```bash
# Clone repository
git clone https://github.com/YOUR_USERNAME/hirematchpro.git
cd hirematchpro

# Backend
cd server
npm install
cp .env.example .env
# Fill in .env with your credentials
npm run dev

# Frontend (new terminal)
cd client
npm install
cp .env.example .env
# Set VITE_API_URL=http://localhost:5000/api/v1
npm run dev
```

Open `http://localhost:5173`

---

## Live Demo

**Frontend:** https://hirematchpro.vercel.app  
**API Health:** https://hirematchpro-api.onrender.com/api/v1/health

---

## Built by

Prajjwal Joshi — B.Tech CSE, NSUT Delhi (2023–2027)  
Built out of sheer frustration with ATS systems, to help candidates level the playing field.
