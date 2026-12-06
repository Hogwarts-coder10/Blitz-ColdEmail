# BLITZ — Local-First Indian Founder Outreach Engine

Blitz is an end-to-end, zero-API-cost founder discovery and cold-outreach engine built for software engineers and builders targeting India's top engineering teams. 

It parses your resume locally, ranks founders using a deterministic hybrid scoring engine, verifies live corporate mail servers via DNS MX records, drafts grounded cold emails, and protects real founder inboxes with an Outbound Guard sandbox.

---

## Core Architecture & Features

1. **Local Signal Extraction (`pypdf` + Deterministic NLP)**
   - Extracts education, past companies, technical stack, open-source contributions, and proof-of-work projects directly from PDF resumes or raw text—zero external cloud parsers required.
   - Fully editable candidate profile before ranking.

2. **Hybrid Match Scoring Engine**
   - Combines **55% n-gram TF-IDF cosine similarity** with **45% explicit overlap** (shared tech stack, alumni networks, and domain hooks) to produce transparent, explainable founder rankings.

3. **Live DNS MX Verification (`dnspython`)**
   - Generates common founder email permutations (`first@domain`, `first.last@domain`, etc.) and queries live DNS MX records to identify Google Workspace / Microsoft 365 configurations and confidence scores.

4. **Grounded Correspondence Studio & Outbound Guard**
   - Synthesizes concise (<115 words), hallucination-free cold pitches anchored strictly in your extracted proof of work and the founder's public engineering hooks.
   - **Outbound Guard:** Hard-blocks test sends from ever reaching real startup domains.
   - **Dual-Mode Mailer:** Automatically provisions disposable **Ethereal Sandbox** inboxes when SMTP credentials are left blank, or seamlessly upgrades to standard `STARTTLS` SMTP when configured.

5. **Two-Way Pipeline & Reply Simulator**
   - Tracks drafts, test sends, follow-ups, and replies in a persistent SQLite (WAL mode) ledger, complete with a one-click **Simulate Founder Reply** thread generator.

6. **Zero-Dependency Local Auth**
   - Built-in account registration, login, and session management using `hashlib.pbkdf2_hmac` (SHA-256) and `secrets` backed by SQLite, alongside an ephemeral Guest session mode.

---

## Tech Stack

- **Backend:** Python 3.11+, FastAPI, Uvicorn, SQLite (WAL mode), `pypdf`, `dnspython`, `scikit-learn` (TF-IDF)
- **Frontend:** React 18, Vite, Tailwind CSS, Lucide Icons
- **Mail Delivery:** Python `smtplib` (`STARTTLS`) + Nodemailer Ethereal API Sandbox

---

## Project Structure

```text
ColdEmailTool/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI routes & exception handlers
│   │   ├── engine.py            # Auth, profile, ranking, drafting & outreach orchestration
│   │   ├── database.py          # SQLite WAL setup & startup/founder seeding
│   │   ├── models.py            # Pydantic request/response schemas
│   │   └── services/
│   │       ├── cv_parser.py     # PDF & raw text signal extraction
│   │       ├── matcher.py       # Hybrid TF-IDF + overlap founder ranking
│   │       ├── email_verify.py  # Permutation generator & live DNS MX lookup
│   │       ├── drafter.py       # Grounded outreach email generator
│   │       └── mailer.py        # Outbound Guard + Ethereal/SMTP delivery
│   ├── .env                     # Environment configuration
│   └── requirements.txt
└── frontend/
    ├── public/
    │   └── art/
    │       └── plate-needle.jpg # Halftone architectural hero artwork
    ├── src/
    │   ├── api.js               # Standardized fetch wrapper & error parser
    │   ├── App.jsx              # Auth state, routing & workspace shell
    │   └── components/
    │       ├── LandingPage.jsx
    │       ├── AuthPage.jsx
    │       ├── ResumeUploadPage.jsx
    │       ├── Onboarding.jsx
    │       ├── Discover.jsx
    │       ├── OutreachStudio.jsx
    │       └── Tracker.jsx
    └── package.json
```

---

## Local Development Setup

### 1. Backend Setup

```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

Create a `backend/.env` file (leave `SMTP_HOST` and `SMTP_USER` blank to use the zero-config Ethereal Sandbox):

```env
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASSWORD=
SMTP_FROM_NAME=Blitz Outreach Desk
```

Start the FastAPI server:

```bash
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend Setup

In a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Email Delivery Modes

| Mode | Configuration in `backend/.env` | Behavior |
| :--- | :--- | :--- |
| **Ethereal Sandbox (Default)** | Leave `SMTP_HOST` and `SMTP_USER` empty | Auto-generates a disposable Ethereal inbox on send and displays the clickable web inbox link + credentials directly in the UI and terminal. |
| **Real SMTP (`STARTTLS`)** | Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, and `SMTP_PASSWORD` | Delivers safe test emails directly to the **Test Inbox** address entered in the Founder Desk while keeping real founder domains locked. |

---

## Deployment Notes

- **Database Persistence:** Blitz stores users, sessions, candidate profiles, and outreach logs in SQLite (`WAL` mode). When deploying via Docker, Render, Railway, or a VPS, mount a persistent volume to the directory containing the SQLite database file (configurable via `PROOFR_DB_PATH`).
- **Single-Origin Serving:** For production, run `npm run build` inside `frontend/` and mount `frontend/dist` via FastAPI's `StaticFiles` so a single Uvicorn/Gunicorn process serves both the UI and `/api` routes.