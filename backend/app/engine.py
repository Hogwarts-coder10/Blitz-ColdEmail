import hashlib
import json
import os
import secrets
import urllib.request
from pathlib import Path
from typing import Any, Dict, List, Optional

from .database import DEFAULT_DB_PATH, db_session, init_and_seed_db, utc_now_iso
from .services.cv_parser import (
    OLLAMA_URL,
    extract_profile_structured,
    extract_text_from_pdf_bytes,
)
from .services.drafter import generate_personalized_draft
from .services.email_verify import enrich_founder_email
from .services.mailer import execute_safe_test_send
from .services.matcher import get_encoder_status, rank_founders_for_user


def _ensure_auth_tables(conn) -> None:
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            salt TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS auth_sessions (
            token TEXT PRIMARY KEY,
            user_id INTEGER NOT NULL,
            created_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id)
        )
        """
    )


def _ensure_outreach_columns(conn) -> None:
    cols = {row[1] for row in conn.execute("PRAGMA table_info(outreach)").fetchall()}
    if "delivery_mode" not in cols:
        conn.execute("ALTER TABLE outreach ADD COLUMN delivery_mode TEXT")


def _hash_password(password: str, salt: Optional[str] = None) -> tuple[str, str]:
    use_salt = salt or secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        use_salt.encode("utf-8"),
        120_000,
    ).hex()
    return digest, use_salt


def register_user(name: str, email: str, password: str) -> Dict[str, Any]:
    clean_email = email.strip().lower()
    clean_name = name.strip() or clean_email.split("@")[0]
    if "@" not in clean_email:
        raise ValueError("Enter a valid email address.")
    if len(password) < 6:
        raise ValueError("Password must be at least 6 characters.")

    pw_hash, salt = _hash_password(password)
    now = utc_now_iso()
    token = secrets.token_urlsafe(32)

    with db_session(get_active_db_path()) as conn:
        _ensure_auth_tables(conn)
        existing = conn.execute("SELECT id FROM users WHERE email = ?", (clean_email,)).fetchone()
        if existing:
            raise ValueError("An account with this email already exists. Sign in instead.")

        cur = conn.execute(
            "INSERT INTO users (name, email, password_hash, salt, created_at) VALUES (?, ?, ?, ?, ?)",
            (clean_name, clean_email, pw_hash, salt, now),
        )
        user_id = cur.lastrowid
        conn.execute(
            "INSERT INTO auth_sessions (token, user_id, created_at) VALUES (?, ?, ?)",
            (token, user_id, now),
        )
        # Sync name & email into the active workspace profile
        load_profile(conn)
        conn.execute(
            "UPDATE user_profile SET name = ?, email = ?, updated_at = ? WHERE id = 1",
            (clean_name, clean_email, now),
        )

    return {
        "token": token,
        "user": {"id": user_id, "name": clean_name, "email": clean_email},
    }


def login_user(email: str, password: str) -> Dict[str, Any]:
    clean_email = email.strip().lower()
    with db_session(get_active_db_path()) as conn:
        _ensure_auth_tables(conn)
        row = conn.execute("SELECT * FROM users WHERE email = ?", (clean_email,)).fetchone()
        if not row:
            raise ValueError("Invalid email or password.")

        pw_hash, _ = _hash_password(password, row["salt"])
        if not secrets.compare_digest(pw_hash, row["password_hash"]):
            raise ValueError("Invalid email or password.")

        token = secrets.token_urlsafe(32)
        now = utc_now_iso()
        conn.execute(
            "INSERT INTO auth_sessions (token, user_id, created_at) VALUES (?, ?, ?)",
            (token, row["id"], now),
        )

    return {
        "token": token,
        "user": {"id": row["id"], "name": row["name"], "email": row["email"]},
    }


def get_session_user(token: str) -> Optional[Dict[str, Any]]:
    if not token:
        return None
    with db_session(get_active_db_path()) as conn:
        _ensure_auth_tables(conn)
        row = conn.execute(
            """
            SELECT u.id, u.name, u.email
            FROM auth_sessions s
            JOIN users u ON u.id = s.user_id
            WHERE s.token = ?
            """,
            (token,),
        ).fetchone()
        return dict(row) if row else None


def logout_session(token: str) -> Dict[str, Any]:
    with db_session(get_active_db_path()) as conn:
        _ensure_auth_tables(conn)
        conn.execute("DELETE FROM auth_sessions WHERE token = ?", (token,))
    return {"ok": True}


def get_active_db_path() -> Path:
    return Path(os.getenv("PROOFR_DB_PATH", str(DEFAULT_DB_PATH)))


def ensure_db_ready(db_path: Optional[Path] = None) -> int:
    return init_and_seed_db(db_path or get_active_db_path())


def load_profile(conn) -> Dict[str, Any]:
    row = conn.execute("SELECT * FROM user_profile WHERE id = 1").fetchone()
    if not row:
        now = utc_now_iso()
        conn.execute("INSERT INTO user_profile (id, updated_at) VALUES (1, ?)", (now,))
        row = conn.execute("SELECT * FROM user_profile WHERE id = 1").fetchone()
    return {
        "name": row["name"],
        "email": row["email"],
        "raw_cv_text": row["raw_cv_text"],
        "education": json.loads(row["education_json"]),
        "past_companies": json.loads(row["past_companies_json"]),
        "skills": json.loads(row["skills_json"]),
        "interests": json.loads(row["interests_json"]),
        "projects": json.loads(row["projects_json"]),
        "target_roles": json.loads(row["target_roles_json"]),
        "updated_at": row["updated_at"],
    }


def save_profile(conn, data: Dict[str, Any]) -> Dict[str, Any]:
    now = utc_now_iso()
    conn.execute(
        """
        UPDATE user_profile SET
            name = ?,
            email = ?,
            raw_cv_text = ?,
            education_json = ?,
            past_companies_json = ?,
            skills_json = ?,
            interests_json = ?,
            projects_json = ?,
            target_roles_json = ?,
            updated_at = ?
        WHERE id = 1
        """,
        (
            data.get("name", ""),
            data.get("email", ""),
            data.get("raw_cv_text", ""),
            json.dumps(data.get("education", [])),
            json.dumps(data.get("past_companies", [])),
            json.dumps(data.get("skills", [])),
            json.dumps(data.get("interests", [])),
            json.dumps(data.get("projects", [])),
            json.dumps(data.get("target_roles", ["Founding Engineer", "Software Engineer", "AI Engineer"])),
            now,
        ),
    )
    return load_profile(conn)


def load_founders_with_startups(conn) -> List[Dict[str, Any]]:
    rows = conn.execute(
        """
        SELECT
            f.*,
            s.name AS startup_name,
            s.domain AS startup_domain,
            s.sector AS startup_sector,
            s.stage AS startup_stage,
            s.city AS startup_city,
            s.one_liner AS startup_one_liner,
            s.why_interesting AS startup_why_interesting,
            s.tech_stack_json AS startup_tech_stack_json,
            s.source_note AS startup_source_note,
            o.status AS outreach_status
        FROM founders f
        JOIN startups s ON s.id = f.startup_id
        LEFT JOIN outreach o ON o.founder_id = f.id
        """
    ).fetchall()

    results: List[Dict[str, Any]] = []
    for r in rows:
        inferred_email = r["inferred_email"]
        email_patterns = json.loads(r["email_patterns_json"])
        mx_valid = bool(r["mx_valid"])
        mx_provider = r["mx_provider"]
        email_confidence = r["email_confidence"]

        if not inferred_email:
            email_info = enrich_founder_email(r["full_name"], r["startup_domain"])
            inferred_email = email_info["inferred_email"]
            email_patterns = email_info["email_patterns"]
            mx_valid = email_info["mx_valid"]
            mx_provider = email_info["mx_provider"]
            email_confidence = email_info["email_confidence"]
            conn.execute(
                """
                UPDATE founders SET
                    inferred_email = ?,
                    email_patterns_json = ?,
                    mx_valid = ?,
                    mx_provider = ?,
                    email_confidence = ?
                WHERE id = ?
                """,
                (
                    inferred_email,
                    json.dumps(email_patterns),
                    int(mx_valid),
                    mx_provider,
                    email_confidence,
                    r["id"],
                ),
            )

        results.append(
            {
                "id": r["id"],
                "full_name": r["full_name"],
                "role": r["role"],
                "bio": r["bio"],
                "education": r["education"],
                "past_companies": json.loads(r["past_companies_json"]),
                "interests": json.loads(r["interests_json"]),
                "linkedin_url": r["linkedin_url"],
                "public_hook": r["public_hook"],
                "inferred_email": inferred_email,
                "email_patterns": email_patterns,
                "mx_valid": mx_valid,
                "mx_provider": mx_provider,
                "email_confidence": email_confidence,
                "outreach_status": r["outreach_status"],
                "startup": {
                    "id": r["startup_id"],
                    "name": r["startup_name"],
                    "domain": r["startup_domain"],
                    "sector": r["startup_sector"],
                    "stage": r["startup_stage"],
                    "city": r["startup_city"],
                    "one_liner": r["startup_one_liner"],
                    "why_interesting": r["startup_why_interesting"],
                    "tech_stack": json.loads(r["startup_tech_stack_json"]),
                    "source_note": r["startup_source_note"],
                },
            }
        )
    return results


def get_system_health() -> Dict[str, Any]:
    ollama_connected = False
    try:
        with urllib.request.urlopen(f"{OLLAMA_URL}/api/tags", timeout=1.2) as res:
            ollama_connected = res.status == 200
    except Exception:
        ollama_connected = False

    with db_session(get_active_db_path()) as conn:
        startup_count = conn.execute("SELECT COUNT(*) FROM startups").fetchone()[0]

    return {
        "status": "ok",
        "database": "sqlite_wal",
        "startups_seeded": startup_count,
        "matcher_engine": get_encoder_status(),
        "llm_engine": "ollama_connected" if ollama_connected else "deterministic_fallback_active",
    }


def get_user_profile() -> Dict[str, Any]:
    with db_session(get_active_db_path()) as conn:
        return load_profile(conn)


def update_user_profile(data: Dict[str, Any]) -> Dict[str, Any]:
    with db_session(get_active_db_path()) as conn:
        return save_profile(conn, data)


def parse_and_save_text(text: str, name: Optional[str] = None, email: Optional[str] = None) -> Dict[str, Any]:
    extracted = extract_profile_structured(text)
    with db_session(get_active_db_path()) as conn:
        existing = load_profile(conn)
        merged = {
            "name": name or extracted["name"] or existing["name"],
            "email": email or extracted["email"] or existing["email"],
            "raw_cv_text": text,
            "education": extracted["education"] or existing["education"],
            "past_companies": extracted["past_companies"] or existing["past_companies"],
            "skills": extracted["skills"] or existing["skills"],
            "interests": extracted["interests"] or existing["interests"],
            "projects": extracted["projects"] or existing["projects"],
            "target_roles": existing["target_roles"],
        }
        saved = save_profile(conn, merged)
        saved["extraction_mode"] = extracted.get("extraction_mode")
        return saved


def parse_and_save_pdf(raw_bytes: bytes) -> Dict[str, Any]:
    raw_text = extract_text_from_pdf_bytes(raw_bytes)
    return parse_and_save_text(raw_text)


def get_ranked_founders() -> List[Dict[str, Any]]:
    with db_session(get_active_db_path()) as conn:
        profile = load_profile(conn)
        founders = load_founders_with_startups(conn)
        return rank_founders_for_user(profile, founders)


def get_founder_by_id(founder_id: str) -> Optional[Dict[str, Any]]:
    for item in get_ranked_founders():
        if item["id"] == founder_id:
            return item
    return None


def generate_or_get_draft(founder_id: str, regenerate: bool = False) -> Dict[str, Any]:
    target_founder = get_founder_by_id(founder_id)
    if not target_founder:
        raise KeyError(f"Founder '{founder_id}' not found.")

    with db_session(get_active_db_path()) as conn:
        existing = conn.execute("SELECT * FROM outreach WHERE founder_id = ?", (founder_id,)).fetchone()
        if existing and not regenerate:
            return {
                "founder_id": founder_id,
                "subject": existing["subject"],
                "body": existing["body"],
                "match_score": target_founder["match_score"],
                "match_reasons": target_founder["match_reasons"],
                "generation_mode": "cached_draft",
                "status": existing["status"],
            }
        profile = load_profile(conn)

    draft = generate_personalized_draft(profile, target_founder, target_founder["match_reasons"])

    with db_session(get_active_db_path()) as conn:
        now = utc_now_iso()
        conn.execute(
            """
            INSERT INTO outreach (
                founder_id, subject, body, match_score, match_reasons_json, status, updated_at
            ) VALUES (?, ?, ?, ?, ?, 'draft', ?)
            ON CONFLICT(founder_id) DO UPDATE SET
                subject = excluded.subject,
                body = excluded.body,
                match_score = excluded.match_score,
                match_reasons_json = excluded.match_reasons_json,
                updated_at = excluded.updated_at
            """,
            (
                founder_id,
                draft["subject"],
                draft["body"],
                target_founder["match_score"],
                json.dumps(target_founder["match_reasons"]),
                now,
            ),
        )
        status_row = conn.execute("SELECT status FROM outreach WHERE founder_id = ?", (founder_id,)).fetchone()

    return {
        "founder_id": founder_id,
        "subject": draft["subject"],
        "body": draft["body"],
        "match_score": target_founder["match_score"],
        "match_reasons": target_founder["match_reasons"],
        "generation_mode": draft["generation_mode"],
        "status": status_row["status"] if status_row else "draft",
    }


def send_outreach_safely(
    founder_id: str,
    subject: str,
    body: str,
    test_recipient_email: Optional[str] = None,
) -> Dict[str, Any]:
    target_founder = get_founder_by_id(founder_id)
    if not target_founder:
        raise KeyError(f"Founder '{founder_id}' not found.")

    with db_session(get_active_db_path()) as conn:
        profile = load_profile(conn)
        domains = {r["domain"].lower() for r in conn.execute("SELECT domain FROM startups").fetchall()}

    test_email = (test_recipient_email or profile.get("email") or "").strip()
    delivery = execute_safe_test_send(
        founder_email=target_founder["inferred_email"],
        blocked_domains=domains,
        user_test_email=test_email,
        subject=subject,
        body=body,
    )

    now = utc_now_iso()
    with db_session(get_active_db_path()) as conn:
        _ensure_outreach_columns(conn)
        conn.execute(
            """
            INSERT INTO outreach (
                founder_id, subject, body, match_score, match_reasons_json,
                status, sent_to_test_email, delivery_mode, updated_at
            ) VALUES (?, ?, ?, ?, ?, 'sent', ?, ?, ?)
            ON CONFLICT(founder_id) DO UPDATE SET
                subject = excluded.subject,
                body = excluded.body,
                match_score = excluded.match_score,
                match_reasons_json = excluded.match_reasons_json,
                status = 'sent',
                sent_to_test_email = excluded.sent_to_test_email,
                delivery_mode = excluded.delivery_mode,
                updated_at = excluded.updated_at
            """,
            (
                founder_id,
                subject,
                body,
                target_founder["match_score"],
                json.dumps(target_founder["match_reasons"]),
                delivery["delivered_to"],
                delivery["delivery_mode"],
                now,
            ),
        )
        conn.execute(
            """
            INSERT INTO outbox_logs (
                founder_id, founder_name, startup_name, intended_founder_email,
                delivered_to, delivery_mode, subject, body, sent_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                founder_id,
                target_founder["full_name"],
                target_founder["startup"]["name"],
                target_founder["inferred_email"],
                delivery["delivered_to"],
                delivery["delivery_mode"],
                subject,
                body,
                now,
            ),
        )

    return {
        "ok": True,
        "status": "sent",
        "delivery_mode": delivery["delivery_mode"],
        "delivered_to": delivery["delivered_to"],
        "intended_founder_email": target_founder["inferred_email"],
        "subject": subject,
        "body": body,
        "ethereal_web": delivery.get("ethereal_web"),
        "ethereal_user": delivery.get("ethereal_user"),
        "ethereal_pass": delivery.get("ethereal_pass"),
        "sent_at": now,
    }


def list_all_outreach() -> List[Dict[str, Any]]:
    with db_session(get_active_db_path()) as conn:
        _ensure_outreach_columns(conn)
        rows = conn.execute(
            """
            SELECT
                o.*,
                f.full_name AS founder_name,
                f.role AS founder_role,
                f.inferred_email,
                s.name AS startup_name,
                s.city AS startup_city,
                s.sector AS startup_sector
            FROM outreach o
            JOIN founders f ON f.id = o.founder_id
            JOIN startups s ON s.id = f.startup_id
            ORDER BY o.updated_at DESC
            """
        ).fetchall()
        return [
            {
                "id": r["id"],
                "founder_id": r["founder_id"],
                "founder_name": r["founder_name"],
                "founder_role": r["founder_role"],
                "inferred_email": r["inferred_email"],
                "startup_name": r["startup_name"],
                "startup_city": r["startup_city"],
                "startup_sector": r["startup_sector"],
                "subject": r["subject"],
                "body": r["body"],
                "match_score": r["match_score"],
                "match_reasons": json.loads(r["match_reasons_json"]),
                "status": r["status"],
                "sent_to_test_email": r["sent_to_test_email"],
                "delivery_mode": r["delivery_mode"],
                "updated_at": r["updated_at"],
            }
            for r in rows
        ]


def update_outreach_record(
    founder_id: str,
    status: str,
    subject: Optional[str] = None,
    body: Optional[str] = None,
) -> Dict[str, Any]:
    with db_session(get_active_db_path()) as conn:
        existing = conn.execute("SELECT * FROM outreach WHERE founder_id = ?", (founder_id,)).fetchone()
        if not existing:
            raise KeyError("Outreach record not found.")
        now = utc_now_iso()
        conn.execute(
            """
            UPDATE outreach SET
                status = ?,
                subject = COALESCE(?, subject),
                body = COALESCE(?, body),
                updated_at = ?
            WHERE founder_id = ?
            """,
            (status, subject, body, now, founder_id),
        )
    return {"ok": True, "founder_id": founder_id, "status": status, "updated_at": now}


def simulate_founder_reply(founder_id: str) -> Dict[str, Any]:
    target_founder = get_founder_by_id(founder_id)
    if not target_founder:
        raise KeyError(f"Founder '{founder_id}' not found.")

    with db_session(get_active_db_path()) as conn:
        existing = conn.execute("SELECT * FROM outreach WHERE founder_id = ?", (founder_id,)).fetchone()
        if not existing:
            raise KeyError("Send or draft an outreach email first before simulating a reply.")

        profile = load_profile(conn)
        candidate_first = (profile.get("name") or "there").split()[0]
        founder_first = target_founder["full_name"].split()[0]
        startup_name = target_founder["startup"]["name"]
        stack = target_founder["startup"].get("tech_stack", [])
        top_tech = stack[0] if stack else "core systems"

        reply_text = (
            f"Hey {candidate_first} — appreciate the thoughtful note and concrete links. "
            f"We're actively scaling our {top_tech} work at {startup_name} right now. "
            f"Are you free for a quick 15-min technical chat later this week?\n\n"
            f"— {founder_first}"
        )

        now = utc_now_iso()
        conn.execute(
            """
            UPDATE outreach SET
                status = 'replied',
                updated_at = ?
            WHERE founder_id = ?
            """,
            (now, founder_id),
        )
        conn.execute(
            """
            INSERT INTO outbox_logs (
                founder_id, founder_name, startup_name, intended_founder_email,
                delivered_to, delivery_mode, subject, body, sent_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                founder_id,
                target_founder["full_name"],
                startup_name,
                target_founder["inferred_email"],
                profile.get("email") or "blitz_simulated_inbox",
                "simulated_founder_reply",
                f"Re: {existing['subject']}",
                reply_text,
                now,
            ),
        )

    return {
        "ok": True,
        "founder_id": founder_id,
        "status": "replied",
        "reply_subject": f"Re: {existing['subject']}",
        "reply_body": reply_text,
        "replied_at": now,
    }


def get_outbox_history() -> List[Dict[str, Any]]:
    with db_session(get_active_db_path()) as conn:
        rows = conn.execute("SELECT * FROM outbox_logs ORDER BY id DESC LIMIT 50").fetchall()
        return [dict(r) for r in rows]
