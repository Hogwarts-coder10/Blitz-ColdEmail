import json
import os
import urllib.request
from typing import Any, Dict, List

OLLAMA_URL = os.getenv("OLLAMA_URL", "http://127.0.0.1:11434")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "qwen2.5:7b")


def _deterministic_cold_email(
    user_profile: Dict[str, Any],
    founder: Dict[str, Any],
    match_reasons: List[str],
) -> Dict[str, str]:
    startup = founder["startup"]
    first_name = founder["full_name"].split()[0]
    sender_name = user_profile.get("name") or "An Engineering Candidate"
    skills = user_profile.get("skills", [])
    projects = user_profile.get("projects", [])
    education = user_profile.get("education", [])

    top_skills = ", ".join(skills[:3]) if skills else "Python, C++, and full-stack systems"
    proof_line = (
        f"Recently, I {projects[0][0].lower() + projects[0][1:]}"
        if projects
        else f"I've been building production systems with {top_skills}"
    )
    if not proof_line.endswith("."):
        proof_line += "."

    hook = founder.get("public_hook") or startup["one_liner"]
    edu_tag = f" ({education[0]})" if education else ""

    subject = f"Engineering @ {startup['name']} — {top_skills.split(',')[0].strip()} builder"
    body = (
        f"Hi {first_name},\n\n"
        f"I've been following {startup['name']}'s work on {startup['sector'].lower()}—especially your note where you {hook[0].lower() + hook[1:] if len(hook) > 1 else hook}\n\n"
        f"{proof_line} {match_reasons[0] if match_reasons else ''}\n\n"
        f"I'd love to contribute as an engineering intern / founding engineer in {startup['city']}. "
        f"Would you be open to a quick 10-minute chat or sharing who leads engineering hiring on your team?\n\n"
        f"Best,\n{sender_name}{edu_tag}"
    )
    return {"subject": subject[:140], "body": body, "generation_mode": "grounded_template"}


def generate_personalized_draft(
    user_profile: Dict[str, Any],
    founder: Dict[str, Any],
    match_reasons: List[str],
) -> Dict[str, str]:
    fallback = _deterministic_cold_email(user_profile, founder, match_reasons)
    startup = founder["startup"]

    prompt = (
        "Write a crisp, high-signal cold email (under 115 words) from the candidate to the startup founder.\n"
        "STRICT RULES:\n"
        "1. Use ONLY facts provided below. Never invent metrics, past jobs, or mutual connections.\n"
        "2. Reference the founder's public hook or company product specifically in sentence 1-2.\n"
        "3. Connect 1 concrete project or skill from the candidate.\n"
        "4. End with a low-friction ask for an engineering internship / founding engineer role.\n"
        "5. Return ONLY valid JSON with keys: subject, body.\n\n"
        f"CANDIDATE: {json.dumps({k: user_profile.get(k) for k in ['name', 'education', 'skills', 'projects', 'interests']})}\n"
        f"FOUNDER: {founder['full_name']} ({founder['role']} at {startup['name']}, {startup['city']})\n"
        f"STARTUP: {startup['one_liner']} | Stack: {', '.join(startup.get('tech_stack', []))}\n"
        f"PUBLIC HOOK: {founder.get('public_hook', '')}\n"
        f"MATCH REASONS: {json.dumps(match_reasons)}\n"
    )

    try:
        req = urllib.request.Request(
            f"{OLLAMA_URL}/api/generate",
            data=json.dumps(
                {
                    "model": OLLAMA_MODEL,
                    "prompt": prompt,
                    "format": "json",
                    "stream": False,
                    "options": {"temperature": 0.35},
                }
            ).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=12.0) as resp:
            raw_json = json.loads(resp.read().decode("utf-8")).get("response", "{}")
            parsed = json.loads(raw_json)
            subject = str(parsed.get("subject", "")).strip()
            body = str(parsed.get("body", "")).strip()
            if len(subject) >= 5 and len(body) >= 40:
                return {
                    "subject": subject[:160],
                    "body": body,
                    "generation_mode": f"ollama:{OLLAMA_MODEL}",
                }
            return fallback
    except Exception:
        return fallback
