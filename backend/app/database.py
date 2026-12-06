import json
import os
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Generator

BASE_DIR = Path(__file__).resolve().parent.parent
DEFAULT_DB_PATH = Path(os.getenv("PROOFR_DB_PATH", str(BASE_DIR / "proofr.db")))
SEED_DATA_PATH = BASE_DIR / "data" / "indian_startups.json"


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def get_connection(db_path: Path = DEFAULT_DB_PATH) -> sqlite3.Connection:
    conn = sqlite3.connect(str(db_path), timeout=10.0, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA synchronous=NORMAL;")
    conn.execute("PRAGMA foreign_keys=ON;")
    conn.execute("PRAGMA busy_timeout=5000;")
    return conn


@contextmanager
def db_session(db_path: Path = DEFAULT_DB_PATH) -> Generator[sqlite3.Connection, None, None]:
    conn = get_connection(db_path)
    try:
        with conn:
            yield conn
    finally:
        conn.close()


SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS user_profile (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    name TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL DEFAULT '',
    raw_cv_text TEXT NOT NULL DEFAULT '',
    education_json TEXT NOT NULL DEFAULT '[]',
    past_companies_json TEXT NOT NULL DEFAULT '[]',
    skills_json TEXT NOT NULL DEFAULT '[]',
    interests_json TEXT NOT NULL DEFAULT '[]',
    projects_json TEXT NOT NULL DEFAULT '[]',
    target_roles_json TEXT NOT NULL DEFAULT '["Founding Engineer", "Software Engineer", "AI Engineer"]',
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS startups (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    domain TEXT NOT NULL,
    sector TEXT NOT NULL,
    stage TEXT NOT NULL,
    city TEXT NOT NULL,
    one_liner TEXT NOT NULL,
    why_interesting TEXT NOT NULL,
    tech_stack_json TEXT NOT NULL DEFAULT '[]',
    source_note TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS founders (
    id TEXT PRIMARY KEY,
    startup_id TEXT NOT NULL UNIQUE REFERENCES startups(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL,
    bio TEXT NOT NULL,
    education TEXT NOT NULL DEFAULT '',
    past_companies_json TEXT NOT NULL DEFAULT '[]',
    interests_json TEXT NOT NULL DEFAULT '[]',
    linkedin_url TEXT NOT NULL DEFAULT '',
    public_hook TEXT NOT NULL DEFAULT '',
    inferred_email TEXT NOT NULL DEFAULT '',
    email_patterns_json TEXT NOT NULL DEFAULT '[]',
    mx_valid INTEGER NOT NULL DEFAULT 0,
    mx_provider TEXT NOT NULL DEFAULT 'Unchecked',
    email_confidence INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS outreach (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    founder_id TEXT NOT NULL UNIQUE REFERENCES founders(id) ON DELETE CASCADE,
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    match_score INTEGER NOT NULL DEFAULT 0,
    match_reasons_json TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'replied', 'follow_up')),
    sent_to_test_email TEXT NOT NULL DEFAULT '',
    delivery_mode TEXT NOT NULL DEFAULT 'simulated',
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS outbox_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    founder_id TEXT NOT NULL REFERENCES founders(id) ON DELETE CASCADE,
    founder_name TEXT NOT NULL,
    startup_name TEXT NOT NULL,
    intended_founder_email TEXT NOT NULL,
    delivered_to TEXT NOT NULL,
    delivery_mode TEXT NOT NULL,
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    sent_at TEXT NOT NULL
);
"""


def init_and_seed_db(db_path: Path = DEFAULT_DB_PATH, seed_path: Path = SEED_DATA_PATH) -> int:
    db_path.parent.mkdir(parents=True, exist_ok=True)
    with db_session(db_path) as conn:
        conn.executescript(SCHEMA_SQL)
        conn.execute(
            "INSERT OR IGNORE INTO user_profile (id, updated_at) VALUES (1, ?)",
            (utc_now_iso(),),
        )
        if not seed_path.exists():
            return 0
        records = json.loads(seed_path.read_text(encoding="utf-8"))
        for item in records:
            startup_id = item["id"]
            conn.execute(
                """
                INSERT INTO startups (
                    id, name, domain, sector, stage, city, one_liner, why_interesting, tech_stack_json, source_note
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(id) DO UPDATE SET
                    name=excluded.name,
                    domain=excluded.domain,
                    sector=excluded.sector,
                    stage=excluded.stage,
                    city=excluded.city,
                    one_liner=excluded.one_liner,
                    why_interesting=excluded.why_interesting,
                    tech_stack_json=excluded.tech_stack_json,
                    source_note=excluded.source_note
                """,
                (
                    startup_id,
                    item["name"],
                    item["domain"],
                    item["sector"],
                    item["stage"],
                    item["city"],
                    item["one_liner"],
                    item["why_interesting"],
                    json.dumps(item.get("tech_stack", [])),
                    item.get("source_note", ""),
                ),
            )
            f = item["founder"]
            founder_id = f"founder-{startup_id}"
            conn.execute(
                """
                INSERT INTO founders (
                    id, startup_id, full_name, role, bio, education, past_companies_json,
                    interests_json, linkedin_url, public_hook
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(id) DO UPDATE SET
                    full_name=excluded.full_name,
                    role=excluded.role,
                    bio=excluded.bio,
                    education=excluded.education,
                    past_companies_json=excluded.past_companies_json,
                    interests_json=excluded.interests_json,
                    linkedin_url=excluded.linkedin_url,
                    public_hook=excluded.public_hook
                """,
                (
                    founder_id,
                    startup_id,
                    f["full_name"],
                    f["role"],
                    f["bio"],
                    f.get("education", ""),
                    json.dumps(f.get("past_companies", [])),
                    json.dumps(f.get("interests", [])),
                    f.get("linkedin_url", ""),
                    f.get("public_hook", ""),
                ),
            )
        return len(records)
