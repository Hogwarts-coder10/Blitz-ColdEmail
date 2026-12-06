import io
import json
import os
import re
import urllib.request
from typing import Any, Dict, List

from pypdf import PdfReader

OLLAMA_URL = os.getenv("OLLAMA_URL", "http://127.0.0.1:11434")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "qwen2.5:7b")

MAX_PDF_BYTES = 5 * 1024 * 1024  # 5 MB

KNOWN_SKILLS = [
    "Python", "C++", "C", "Rust", "Go", "Java", "TypeScript", "JavaScript", "SQL",
    "FastAPI", "Flask", "React", "Next.js", "Vite", "Electron", "Node.js", "GraphQL",
    "PyTorch", "TensorFlow", "Keras", "Scikit-learn", "NumPy", "SciPy", "Pandas",
    "CUDA", "Triton", "OpenCV", "Computer Vision", "LLMs", "RAG", "Reinforcement Learning",
    "Distributed Systems", "Kubernetes", "Docker", "PostgreSQL", "SQLite", "Redis",
    "Linux", "Compilers", "Vector Search", "OpenTelemetry", "AWS", "Git"
]

INSTITUTION_PATTERNS = [
    r"(IIT\s+[A-Za-z]+)",
    r"(NIT\s+[A-Za-z]+)",
    r"(IIIT\s+[A-Za-z]+)",
    r"(BITS\s+Pilani(?:\s+[A-Za-z]+)?)",
    r"(IISc\s+Bengaluru)",
    r"(VIT(?:-AP)?\s+University|VIT\s+Vellore)",
    r"(SRM\s+University)",
    r"(Manipal\s+Institute\s+of\s+Technology)",
    r"(Carnegie\s+Mellon\s+University)",
    r"(MIT(?:\s+Sloan)?)",
    r"(Stanford\s+University)",
    r"(B\.?Tech[^,\n]*)",
    r"(B\.?E\.?[^,\n]*)",
    r"(M\.?Tech[^,\n]*)",
]

COMPANY_HINTS = [
    "Google", "Microsoft", "Amazon", "Meta", "NVIDIA", "Qualcomm", "Flipkart",
    "Razorpay", "Zerodha", "Postman", "Freshworks", "Zoho", "Ola", "Uber",
    "SunPy", "Google Developer Group", "GDG", "ISRO", "DRDO"
]

INTEREST_KEYWORDS = {
    "Open Source": ["open-source", "open source", "pull request", "github", "foss", "gpl", "apache-2.0"],
    "Systems Engineering": ["systems", "c++", "kernel", "memory", "b-tree", "wal", "redis", "linux", "simd"],
    "Applied AI & ML": ["machine learning", "deep learning", "llm", "segmentation", "neural", "reinforcement learning", "fairness"],
    "Developer Tools": ["cli", "compiler", "sdk", "framework", "library", "devtools", "api"],
    "Full-Stack Product": ["react", "fastapi", "electron", "full-stack", "product", "mvp", "hackathon"],
}


def extract_text_from_pdf_bytes(data: bytes) -> str:
    if len(data) > MAX_PDF_BYTES:
        raise ValueError("PDF exceeds 5 MB limit.")
    if not data.startswith(b"%PDF"):
        raise ValueError("Invalid file format: expected a valid PDF document.")
    reader = PdfReader(io.BytesIO(data))
    pages_text: List[str] = []
    for page in reader.pages[:12]:
        txt = page.extract_text() or ""
        if txt.strip():
            pages_text.append(txt.strip())
    combined = "\n\n".join(pages_text).strip()
    if len(combined) < 40:
        raise ValueError(
            "Could not extract readable text from this PDF (it may be a scanned image). "
            "Please paste your CV or bio text directly."
        )
    return combined


def _dedupe_clean(items: List[str], limit: int = 16) -> List[str]:
    seen = set()
    out: List[str] = []
    for raw in items:
        val = re.sub(r"\s+", " ", str(raw)).strip(" -•,\t\n")
        if not val or len(val) < 2:
            continue
        key = val.lower()
        if key not in seen:
            seen.add(key)
            out.append(val)
        if len(out) >= limit:
            break
    return out


def deterministic_extract_profile(text: str) -> Dict[str, Any]:
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
    lower_text = text.lower()

    guessed_name = ""
    for line in lines[:5]:
        if 2 <= len(line.split()) <= 4 and "@" not in line and not any(ch.isdigit() for ch in line):
            if not any(h in line.lower() for h in ["resume", "curriculum", "cv", "profile", "summary"]):
                guessed_name = line.title() if line.isupper() else line
                break

    email_match = re.search(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", text)
    guessed_email = email_match.group(0) if email_match else ""

    education: List[str] = []
    for pat in INSTITUTION_PATTERNS:
        for m in re.findall(pat, text, flags=re.IGNORECASE):
            education.append(m)

    skills: List[str] = []
    for skill in KNOWN_SKILLS:
        escaped = re.escape(skill)
        if re.search(rf"(?<![A-Za-z0-9]){escaped}(?![A-Za-z0-9])", text, flags=re.IGNORECASE):
            skills.append(skill)

    past_companies: List[str] = []
    for comp in COMPANY_HINTS:
        if re.search(rf"\b{re.escape(comp)}\b", text, flags=re.IGNORECASE):
            past_companies.append(comp)

    projects: List[str] = []
    for line in lines:
        if any(k in line.lower() for k in ["built ", "developed ", "architected ", "created ", "open-source", "library", "engine"]):
            clean_proj = line.lstrip("•-* ").strip()
            if 15 <= len(clean_proj) <= 140:
                projects.append(clean_proj)

    interests: List[str] = []
    for label, kws in INTEREST_KEYWORDS.items():
        if any(kw in lower_text for kw in kws):
            interests.append(label)

    return {
        "name": guessed_name,
        "email": guessed_email,
        "education": _dedupe_clean(education, 6),
        "past_companies": _dedupe_clean(past_companies, 8),
        "skills": _dedupe_clean(skills, 18),
        "interests": _dedupe_clean(interests, 8),
        "projects": _dedupe_clean(projects, 6),
        "extraction_mode": "deterministic_fallback",
    }


def extract_profile_structured(text: str) -> Dict[str, Any]:
    fallback = deterministic_extract_profile(text)
    prompt = (
        "Extract structured career facts from the candidate resume/bio below. "
        "Return ONLY valid JSON with keys: name (string), email (string), education (list of strings), "
        "past_companies (list of strings), skills (list of strings), interests (list of strings), "
        "projects (list of concise 1-line project highlights). Do NOT invent facts.\n\n"
        f"CANDIDATE TEXT:\n{text[:7000]}"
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
                    "options": {"temperature": 0.1},
                }
            ).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=10.0) as resp:
            raw_json = json.loads(resp.read().decode("utf-8")).get("response", "{}")
            parsed = json.loads(raw_json)
            return {
                "name": str(parsed.get("name") or fallback["name"]),
                "email": str(parsed.get("email") or fallback["email"]),
                "education": _dedupe_clean(parsed.get("education") or fallback["education"], 6),
                "past_companies": _dedupe_clean(parsed.get("past_companies") or fallback["past_companies"], 8),
                "skills": _dedupe_clean(parsed.get("skills") or fallback["skills"], 18),
                "interests": _dedupe_clean(parsed.get("interests") or fallback["interests"], 8),
                "projects": _dedupe_clean(parsed.get("projects") or fallback["projects"], 6),
                "extraction_mode": f"ollama:{OLLAMA_MODEL}",
            }
    except Exception:
        return fallback
