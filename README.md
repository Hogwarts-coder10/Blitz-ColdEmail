# Blitz

**A local-first, deterministic cold outreach engine built for high-signal engineering networking across Indian startups.**

Blitz ingests a candidate's CV, extracts verified engineering proof of work, ranks 20 curated Indian startups and founders with transparent overlap explanations, resolves founder corporate emails via live DNS MX verification, synthesizes strictly fact-anchored pitches, and dispatches safe test mail behind a domain-level **Outbound Guard**—operating with **zero LLM API dependencies** and **zero hallucinated claims**.

---

## Key Capabilities

* **100% Deterministic & API-Free Core:** Resume extraction (`cv_parser.py`), founder ranking (`matcher.py`), and correspondence drafting (`drafter.py`) run locally using deterministic rule-based extraction and grounded synthesis—no OpenAI, Anthropic, or local Ollama server required.
* **Curated Indian Startup Index:** Ships with 20 high-growth Indian startups across Bengaluru, Mumbai, Delhi NCR, Hyderabad, and Chennai, complete with tech stacks, funding stages, and verifiable founder `public_hook` citations.
* **Live DNS MX Verification (`email_verify.py`):** Generates ranked corporate email permutations (`first@domain`, `first.last@domain`, `f.last@domain`) and queries live DNS Mail Exchanger (`MX`) records to verify active mail routing and provider infrastructure.
* **Outbound Guard & Inline Sandbox Preview (`mailer.py` & `OutreachStudio.jsx`):**
  * Blocks test dispatches to any real startup domain in the database (`blocked_domains`).
  * Wraps test mail with `[BLITZ TEST -> founder_email]` audit headers.
  * Supports **Resend HTTPS (`port 443`)**, **SMTP STARTTLS (`port 587`)**, and automatic **`local_sandbox`** fallback with an inline email previewer inside `OutreachStudio` so reviewers can inspect full headers and bodies even when outbound SMTP ports are firewalled.
* **Closed-Loop Outreach Ledger:** Tracks state transitions (`draft` → `sent` → `replied`), writes immutable audit records to `outbox_logs`, and supports one-click **Simulate Reply** testing.

---

## Architecture & Project Structure

```text
Blitz/
├── backend/
│   ├── app/
│   │   ├── database.py              # SQLite (WAL mode) schema & seed loader
│   │   ├── engine.py                # Auth, profile, ranking, drafting & outreach orchestration
│   │   ├── main.py                  # FastAPI routes & threadpool offloading
│   │   └── services/
│   │       ├── cv_parser.py         # Deterministic PDF & text resume entity extractor
│   │       ├── matcher.py           # Multi-signal founder ranker & overlap explainer
│   │       ├── email_verify.py      # Corporate email permutation & live DNS MX verifier
│   │       ├── drafter.py           # Fact-anchored, zero-hallucination pitch synthesizer
│   │       └── mailer.py            # Outbound Guard firewall & Resend / SMTP / Sandbox mailer
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── api.js                   # Typed REST client
    │   ├── App.jsx                  # Workspace shell, auth & outreach ledger
    │   └── components/
    │       └── OutreachStudio.jsx   # Founder dossier, draft composer & inline sandbox preview
    └── package.json
```

---

## Local Development Setup

### 1. Backend (FastAPI + SQLite)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

The SQLite database (`backend/data/blitz.db`) initializes and seeds the 20 Indian startups automatically on startup.

### 2. Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Configuration (Optional Environment Variables)

Blitz works out of the box with **zero environment variables** configured (defaulting to `local_sandbox` / Ethereal delivery). For cloud deployments (e.g., Render + Vercel), you can optionally configure:

| Variable | Description | Default |
| :--- | :--- | :--- |
| `RESEND_API_KEY` | Resend API key for HTTPS (`port 443`) inbox delivery when SMTP ports are blocked. Unverified external reviewer addresses automatically fall back to `local_sandbox`. | `""` (disabled) |
| `RESEND_FROM` | Verified sender identity for Resend. | `Blitz Outreach Desk <onboarding@resend.dev>` |
| `SMTP_HOST` / `SMTP_PORT` | Custom SMTP relay host and port. | `""` / `587` |
| `SMTP_USER` / `SMTP_PASSWORD` | Credentials for custom SMTP relay. | `""` |
| `PROOFR_DB_PATH` | Custom filesystem path for the SQLite database file. | `backend/data/blitz.db` |

---

## Outbound Safety Guarantees

1. **Zero Production Leakage:** Every send request is validated against the target founder's inferred address and the full set of startup domains in SQLite; matching domains raise an immediate Outbound Guard block before any network socket is opened.
2. **Audit Logging:** Every dispatched test email and simulated founder reply is persisted to `outbox_logs` with timestamp, delivery transport (`resend_https`, `smtp_tls`, `ethereal_sandbox`, or `local_sandbox`), and recipient metadata.