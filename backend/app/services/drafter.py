from typing import Any, Dict, List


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
    return _deterministic_cold_email(user_profile, founder, match_reasons)
