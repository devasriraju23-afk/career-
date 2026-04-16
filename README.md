# 🎯 Career AI — AI-Powered Career Recommendation System

A full-stack, production-ready web application that analyses user skills with AI/ML and recommends the best career paths, complete with skill gap analysis, learning roadmaps, and downloadable PDF reports.

---

## ✨ Features

| Feature | Details |
|---|---|
| **Authentication** | JWT-based register/login, bcrypt password hashing, protected routes |
| **User Profile** | Editable name, bio, education, experience, interests, GitHub/LinkedIn |
| **Skill Management** | Manual entry, quick-add suggestions, remove individual skills |
| **AI Recommendations** | TF-IDF + cosine similarity engine, top 3 matches with % score |
| **Skill Gap Analysis** | Missing vs matching skills per career, learning roadmap |
| **PDF Report** | Celery background task generates a formatted PDF with all analysis |
| **Dashboard** | Stats cards, animated career cards, responsive layout |
| **Caching** | Redis caches recommendations for 5 minutes |

---

## 🏗 Tech Stack

**Frontend:** Next.js 14 · Tailwind CSS · Axios · Framer Motion  
**Backend:** Python FastAPI · JWT · bcrypt  
**Database:** MongoDB (Motor async driver)  
**AI/ML:** scikit-learn TF-IDF · cosine similarity  
**Background Tasks:** Celery + Redis  
**PDF Generation:** ReportLab  
**DevOps:** Docker · Docker Compose  

---

## 📁 Project Structure

```
career-ai/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app entry point
│   │   ├── auth/
│   │   │   └── jwt_handler.py   # JWT creation, verification, bcrypt
│   │   ├── config/
│   │   │   └── settings.py      # Pydantic settings (env vars)
│   │   ├── routes/
│   │   │   ├── auth.py          # POST /auth/register, /auth/login
│   │   │   ├── user.py          # GET/PUT /user/profile, skills CRUD
│   │   │   ├── recommend.py     # POST /recommend/
│   │   │   └── report.py        # POST /report/generate, GET /report/status
│   │   ├── schemas/
│   │   │   └── schemas.py       # Pydantic request/response models
│   │   ├── services/
│   │   │   ├── recommendation.py  # TF-IDF cosine similarity engine
│   │   │   ├── report.py          # ReportLab PDF builder
│   │   │   └── tasks.py           # Celery background tasks
│   │   └── utils/
│   │       └── database.py      # Motor MongoDB client + seeding
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env
│
├── frontend/
│   ├── pages/
│   │   ├── index.js             # Root redirect
│   │   ├── _app.js              # App wrapper (AuthProvider + Toaster)
│   │   ├── auth/
│   │   │   ├── login.js         # Login page
│   │   │   └── register.js      # Register page
│   │   └── dashboard/
│   │       ├── index.js         # Main dashboard with recommendations
│   │       ├── skills.js        # Skill manager + gap analysis
│   │       ├── profile.js       # Editable profile form
│   │       └── report.js        # PDF report generator
│   ├── components/
│   │   ├── AuthContext.js       # Global auth state (React context)
│   │   ├── layout/
│   │   │   ├── Sidebar.js       # Navigation sidebar
│   │   │   └── DashboardLayout.js  # Layout wrapper + auth guard
│   │   ├── dashboard/
│   │   │   └── CareerCard.js    # Expandable career recommendation card
│   │   └── ui/
│   │       └── index.js         # StatCard, MatchCircle, SkillTag, etc.
│   ├── services/
│   │   └── api.js               # Axios instance + all API calls
│   ├── styles/
│   │   └── globals.css          # Tailwind + custom design tokens
│   ├── Dockerfile
│   └── .env.local
│
├── data/
│   └── careers.json             # 12 career paths with skills + roadmaps
│
├── docker-compose.yml
└── README.md
```

---

## 🚀 Quick Start (Docker — Recommended)

### Prerequisites
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) ≥ 24
- [Docker Compose](https://docs.docker.com/compose/) v2

### 1. Clone and configure

```bash
git clone <your-repo-url> career-ai
cd career-ai
```

The `.env` file for backend is already included with safe defaults. **Change the `SECRET_KEY` before deploying to production.**

### 2. Build and start all services

```bash
docker-compose up --build
```

This will:
1. Start MongoDB on port `27017`
2. Start Redis on port `6379`
3. Build and start the FastAPI backend on port `8000`
4. Start the Celery worker for background PDF tasks
5. Build and start the Next.js frontend on port `3000`

The first boot auto-seeds 12 career paths into MongoDB.

### 3. Open the app

| Service | URL |
|---|---|
| **Frontend** | http://localhost:3000 |
| **API Docs** | http://localhost:8000/docs |
| **API Health** | http://localhost:8000/health |
| **ReDoc** | http://localhost:8000/redoc |

---

## 💻 Local Development (Without Docker)

### Backend

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Set environment variables
cp .env .env.local
# Edit .env.local — change MONGODB_URL and REDIS_URL to localhost

# Run FastAPI (requires MongoDB running locally)
uvicorn app.main:app --reload --port 8000

# In a separate terminal — run Celery worker (requires Redis)
celery -A app.services.tasks.celery_app worker --loglevel=info
```

### Frontend

```bash
cd frontend

# Install dependencies
npm install

# Configure API URL
echo "NEXT_PUBLIC_API_URL=http://localhost:8000" > .env.local

# Start dev server
npm run dev
```

Open http://localhost:3000

---

## 🔌 API Reference

All protected routes require `Authorization: Bearer <token>` header.

### Authentication

| Method | Endpoint | Body | Description |
|---|---|---|---|
| POST | `/api/auth/register` | `{name, email, password}` | Create account, returns JWT |
| POST | `/api/auth/login` | `{email, password}` | Login, returns JWT |
| POST | `/api/auth/logout` | — | Logout (client clears token) |

### User Profile

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/user/profile` | Get current user profile |
| PUT | `/api/user/profile` | Update profile fields |
| GET | `/api/user/stats` | Profile completeness, skill count |
| POST | `/api/user/skills/add` | Add a skill `{skill: "Python"}` |
| DELETE | `/api/user/skills/{skill}` | Remove a skill |

### Recommendations

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/recommend/` | Recommend from provided `{skills, interests}` |
| GET | `/api/recommend/from-profile` | Recommend from saved profile |
| GET | `/api/recommend/careers` | List all career paths |

### Reports

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/report/generate` | Queue PDF generation (Celery) |
| GET | `/api/report/status/{task_id}` | Poll task status |
| POST | `/api/report/download` | Synchronous PDF download |

---

## 🤖 AI Engine — How It Works

The recommendation engine (`backend/app/services/recommendation.py`) uses a three-stage scoring approach:

```
Final Score = (Direct Match × 60%) + (Cosine Similarity × 30%) + (Interest Boost × 10%)
```

1. **Direct Skill Match (60%)** — Counts exactly how many of the career's required skills appear in the user's skill list. `match% = matching_skills / total_required × 100`

2. **TF-IDF Cosine Similarity (30%)** — Converts both skill lists to TF-IDF vectors (with bigrams) and computes cosine similarity. This catches semantic matches like "ML" ≈ "Machine Learning".

3. **Interest Boost (10%)** — If the user's stated interests align with a career category (e.g., "AI" → "Data & AI"), that career gets a bonus boost.

Results are sorted descending and the top 3 are returned.

---

## 🗄 Database Schema

### `users` collection
```json
{
  "_id": "ObjectId",
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "$2b$12$...",          // bcrypt hash
  "bio": "Full-stack developer...",
  "location": "San Francisco, CA",
  "education": "BSc Computer Science",
  "experience_years": 3,
  "skills": ["Python", "React", "SQL"],
  "interests": ["AI", "Web Development"],
  "linkedin_url": "https://linkedin.com/in/jane",
  "github_url": "https://github.com/jane",
  "created_at": "2024-01-15T10:00:00Z",
  "updated_at": "2024-01-20T15:30:00Z"
}
```

### `careers` collection
```json
{
  "_id": "ObjectId",
  "role": "Data Scientist",
  "category": "Data & AI",
  "description": "Extract insights from large datasets...",
  "required_skills": ["Python", "Machine Learning", "SQL", "Statistics"],
  "nice_to_have": ["TensorFlow", "Spark", "Tableau"],
  "avg_salary": "$100,000 - $150,000",
  "growth_rate": "35%",
  "roadmap": ["Learn Python", "Master statistics", "..."]
}
```

---

## 🔒 Security

- Passwords hashed with `bcrypt` (cost factor 12)
- JWT tokens expire after 24 hours
- All dashboard routes protected server-side and client-side
- CORS configured to only allow the frontend origin
- Input validation via Pydantic schemas on all endpoints
- MongoDB queries use parameterised ObjectId lookups (no injection risk)

---

## 🛠 Environment Variables

| Variable | Default | Description |
|---|---|---|
| `MONGODB_URL` | `mongodb://mongo:27017` | MongoDB connection string |
| `DATABASE_NAME` | `career_ai_db` | Database name |
| `SECRET_KEY` | (change this!) | JWT signing secret |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `1440` | JWT TTL (24h) |
| `REDIS_URL` | `redis://redis:6379/0` | Redis connection |
| `CELERY_BROKER_URL` | `redis://redis:6379/0` | Celery message broker |
| `ALLOWED_ORIGINS` | `["http://localhost:3000"]` | CORS allowed origins |

---

## 📦 Career Paths in the Dataset

The seeded dataset (`data/careers.json`) includes 12 career paths:

- Full Stack Developer
- Data Scientist
- Machine Learning Engineer
- DevOps Engineer
- Cloud Architect
- Cybersecurity Analyst
- UI/UX Designer
- Blockchain Developer
- Product Manager
- Mobile Developer
- Backend Engineer
- AI Research Scientist

Each career includes: required skills, nice-to-have skills, salary range, growth rate, and an 8-step learning roadmap.

---

## 🐛 Troubleshooting

**MongoDB connection refused**
```bash
docker-compose ps        # check mongo is healthy
docker-compose logs mongo
```

**Celery not processing tasks**
```bash
docker-compose logs celery_worker
# If Redis isn't available, the API gracefully falls back to sync PDF generation
```

**Frontend can't reach backend**  
Check `NEXT_PUBLIC_API_URL` in `.env.local`. For Docker, it should be `http://backend:8000`.

**Port already in use**  
Change the host port in `docker-compose.yml` (e.g., `"8001:8000"` for backend).

---

## 📄 License

MIT — free for personal and commercial use.
