# Agentic Profile Matching

An AI-powered candidate–job matching system. Upload a resume or a job
description, and the system extracts structured data (skills, experience,
title), stores it in Postgres, and scores/ranks candidates against jobs
using a transparent, explainable scoring model.

Built with **FastAPI**, **PostgreSQL** (via SQLAlchemy 2.0), and a
Hugging Face LLM for resume parsing.

---

## Architecture

```mermaid
flowchart LR
    subgraph Ingestion
        R[Resume file<br/>PDF / DOCX / TXT] --> DL1[document_loader]
        JD[Job description file] --> DL2[document_loader]
        DL1 --> CP[candidate_parser<br/>LLM-based extraction]
        DL2 --> JP[job_parser<br/>rule-based extraction]
    end

    subgraph API["FastAPI layer (app/main.py)"]
        AUTH[auth.py<br/>X-API-Key]
        LOG[logging_config.py<br/>structured JSON logs]
    end

    CP --> REPO1[candidate_repository]
    JP --> REPO2[job_repository]

    REPO1 --> DB[(PostgreSQL)]
    REPO2 --> DB

    DB --> ME[matching_engine<br/>skill + experience scoring]
    ME --> MS[matching_service]
    MS --> RS[ranking_service]

    MS --> API
    RS --> API
    AUTH -.protects.-> API
    LOG -.wraps.-> API
```

**Flow summary:**

1. A resume or job description is uploaded as a file.
2. `document_loader` extracts raw text (PDF/DOCX/TXT).
3. Resumes are parsed by an LLM (`candidate_parser`, via Hugging Face
   Inference API) into a structured `CandidateProfile`. Job descriptions
   are parsed deterministically with regex/heading rules (`job_parser`) —
   no LLM call needed on that path.
4. Structured data is normalized (`skill_normalizer`) and persisted
   through `candidate_repository` / `job_repository`.
5. `matching_engine` scores a candidate against a job on skill overlap
   (must-have / nice-to-have) and experience fit.
6. `matching_service` orchestrates a single candidate↔job match;
   `ranking_service` runs that across every candidate for a job and
   returns them sorted by score.

---

## Tech stack

| Layer            | Technology                                   |
|-------------------|-----------------------------------------------|
| API framework      | FastAPI                                        |
| Database           | PostgreSQL + SQLAlchemy 2.0 (declarative)     |
| Resume parsing     | Hugging Face Inference API (LLM)              |
| Auth               | API key (`X-API-Key` header)                  |
| Logging            | Structured JSON logs with request-ID correlation |
| Testing            | pytest                                         |

---

## Project structure

```
app/
  main.py                FastAPI app: routes, auth wiring, error handlers
  auth.py                X-API-Key authentication dependency
  logging_config.py      Structured JSON logging + request-ID middleware
  database.py            SQLAlchemy engine/session/Base
  models.py               ORM models: Candidate, Job, Skill, *Skill link tables

  document_loader.py     PDF/DOCX/TXT -> raw text
  candidate_parser.py    Raw resume text -> CandidateProfile (LLM)
  job_parser.py           Raw JD text -> JobRequirements (rule-based)
  skill_normalizer.py     Canonicalizes skill names (e.g. "Postgres" -> "PostgreSQL")
  semantic_matcher.py     Optional embedding-based skill similarity (sentence-transformers)

  candidate_repository.py  Candidate CRUD + skill linking
  job_repository.py         Job CRUD + skill linking
  repository.py              Read helpers joining entities with their skills

  matching_engine.py      Pure scoring logic (skills + experience -> 0-100)
  matching_service.py     DB-aware orchestration of a single match
  ranking_service.py      Ranks all candidates against one job

  candidate_schema.py, job_schema.py, matching_schema.py, api_schema.py
                           Pydantic request/response models

config/
  settings.py             Environment-driven settings (.env)

tests/                    pytest suite (see "Testing" below)
data/                     Sample resume text used by tests
uploads/                  Runtime storage for uploaded resumes/JDs (gitignored)
```

---

## Setup

### 1. Prerequisites

- Python 3.12+
- PostgreSQL (local install, or `docker compose up -d db` if you have a
  compose file / Postgres container available)
- A Hugging Face API token (for resume parsing) — free tier works, get one
  at https://huggingface.co/settings/tokens

### 2. Clone and install

```bash
git clone https://github.com/Kushal859/Agentic-Profile-Matching.git
cd Agentic-Profile-Matching
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

> `sentence-transformers` (used only by the optional `semantic_matcher`
> module, which isn't wired into the default matching path) pulls in
> PyTorch and is the heaviest dependency. If you don't need it, you can
> comment it out of `requirements.txt`.

### 3. Configure environment

```bash
cp .env.example .env
```

Edit `.env` and set:

```
DATABASE_URL=postgresql+psycopg2://postgres:postgres@localhost:5432/agentic_matching
HF_TOKEN=hf_your_token_here
API_KEYS=your-local-dev-key
LOG_LEVEL=INFO
```

### 4. Create the database

```bash
createdb agentic_matching
python -c "from app.database import create_tables; create_tables()"
```

### 5. Run the API

```bash
uvicorn app.main:app --reload
```

The API is now live at `http://localhost:8000`. Interactive docs (Swagger)
are at `http://localhost:8000/docs`, and ReDoc at `http://localhost:8000/redoc`.

---

## Authentication

Every endpoint except `/`, `/health`, `/docs`, `/redoc`, and `/openapi.json`
requires an `X-API-Key` header matching one of the keys in `API_KEYS`
(comma-separated in `.env`):

```bash
curl -H "X-API-Key: your-local-dev-key" http://localhost:8000/candidates
```

Missing key → `401`. Wrong key → `403`.

---

## API reference

| Method | Path                          | Description                                      |
|--------|-------------------------------|---------------------------------------------------|
| GET    | `/health`                     | Liveness + DB connectivity check (no auth)        |
| POST   | `/candidates`                 | Create a candidate from structured JSON            |
| GET    | `/candidates`                 | List candidates                                    |
| GET    | `/candidates/{id}`            | Get a candidate, including parsed skills           |
| POST   | `/candidates/upload`          | Upload a resume file (PDF/DOCX/TXT) → parsed candidate |
| POST   | `/jobs`                       | Create a job from structured JSON                  |
| GET    | `/jobs`                       | List jobs                                          |
| GET    | `/jobs/{id}`                  | Get a job, including must-have/nice-to-have skills |
| POST   | `/jobs/upload`                | Upload a job description file → parsed job         |
| POST   | `/match`                      | Score one candidate against one job                |
| GET    | `/jobs/{id}/rank-candidates`  | Rank every candidate against a job                 |

### Example: upload a resume

```bash
curl -X POST http://localhost:8000/candidates/upload \
  -H "X-API-Key: your-local-dev-key" \
  -F "file=@resume.pdf"
```

### Example: create a job and rank candidates

```bash
curl -X POST http://localhost:8000/jobs \
  -H "X-API-Key: your-local-dev-key" \
  -H "Content-Type: application/json" \
  -d '{
        "job_title": "Backend Engineer",
        "description": "...",
        "min_experience": 3,
        "must_have_skills": ["Python", "FastAPI", "PostgreSQL"],
        "nice_to_have_skills": ["Docker"]
      }'

curl -H "X-API-Key: your-local-dev-key" \
  http://localhost:8000/jobs/<job_id>/rank-candidates
```

### Error responses

All errors — 404s, validation failures, database errors, and unexpected
exceptions — share one shape:

```json
{
  "error": "HTTPException",
  "detail": "Candidate not found: <id>",
  "request_id": "a1b2c3d4-..."
}
```

The `request_id` also appears in the server's structured logs for that
request, so a client-reported error can be traced straight to the
matching log line.

---

## Testing

```bash
pytest
```

Tests that require a live third-party call (Hugging Face API connectivity,
or downloading a sentence-transformers model) are marked `live` and are
excluded by default. Run them explicitly with:

```bash
pytest -m live
```

All other tests — including full HTTP-level end-to-end flows through
`TestClient` (upload → match → rank) — run offline against a real local
Postgres database, with resume-parsing LLM calls mocked so results are
deterministic.

---

## Roadmap

- [x] Core parsing, matching, and ranking pipeline
- [x] Resume upload endpoint
- [x] Job description upload endpoint
- [x] API authentication
- [x] Structured error handling
- [x] Production-style JSON logging
- [ ] Docker / docker-compose
- [ ] CI (GitHub Actions)
- [ ] Deployment (Render/Railway/Fly.io)
