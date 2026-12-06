import re
from typing import Any, Dict, List

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

_ST_MODEL = None
_ENCODER_BACKEND = "tfidf_hybrid"

try:
    from sentence_transformers import SentenceTransformer  # type: ignore

    _ST_MODEL = SentenceTransformer("all-MiniLM-L6-v2")
    _ENCODER_BACKEND = "sentence-transformers:all-MiniLM-L6-v2"
except Exception:
    _ST_MODEL = None
    _ENCODER_BACKEND = "tfidf_hybrid"


def get_encoder_status() -> str:
    return _ENCODER_BACKEND


def _tokenize_set(items: List[str]) -> set:
    tokens = set()
    for item in items:
        clean = item.strip().lower()
        if clean:
            tokens.add(clean)
            for part in re.split(r"[/,()\-]+", clean):
                p = part.strip()
                if len(p) >= 2:
                    tokens.add(p)
    return tokens


def _build_user_doc(profile: Dict[str, Any]) -> str:
    parts = [
        " ".join(profile.get("skills", [])),
        " ".join(profile.get("interests", [])),
        " ".join(profile.get("education", [])),
        " ".join(profile.get("past_companies", [])),
        " ".join(profile.get("projects", [])),
        profile.get("raw_cv_text", "")[:2500],
    ]
    return "\n".join(p for p in parts if p.strip())


def _build_founder_doc(founder: Dict[str, Any]) -> str:
    startup = founder["startup"]
    parts = [
        startup["name"],
        startup["sector"],
        startup["one_liner"],
        startup["why_interesting"],
        " ".join(startup.get("tech_stack", [])),
        founder["full_name"],
        founder["role"],
        founder["bio"],
        founder.get("education", ""),
        " ".join(founder.get("past_companies", [])),
        " ".join(founder.get("interests", [])),
        founder.get("public_hook", ""),
    ]
    return "\n".join(p for p in parts if p.strip())


def _semantic_similarities(user_doc: str, founder_docs: List[str]) -> List[float]:
    if not user_doc.strip() or not founder_docs:
        return [0.45 for _ in founder_docs]
    if _ST_MODEL is not None:
        vecs = _ST_MODEL.encode([user_doc] + founder_docs, normalize_embeddings=True)
        user_vec = vecs[0:1]
        cand_vecs = vecs[1:]
        sims = np.dot(cand_vecs, user_vec.T).flatten().tolist()
        return [max(0.0, min(1.0, float(s))) for s in sims]

    vectorizer = TfidfVectorizer(ngram_range=(1, 2), stop_words="english", max_features=4000)
    matrix = vectorizer.fit_transform([user_doc] + founder_docs)
    sims = cosine_similarity(matrix[0:1], matrix[1:]).flatten().tolist()
    return [max(0.0, min(1.0, float(s) * 2.4)) for s in sims]


def rank_founders_for_user(profile: Dict[str, Any], founders: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    user_doc = _build_user_doc(profile)
    founder_docs = [_build_founder_doc(f) for f in founders]
    sem_scores = _semantic_similarities(user_doc, founder_docs)

    user_skills = _tokenize_set(profile.get("skills", []))
    user_interests = _tokenize_set(profile.get("interests", []))
    user_edu = _tokenize_set(profile.get("education", []))
    user_orgs = _tokenize_set(profile.get("past_companies", []))
    raw_lower = profile.get("raw_cv_text", "").lower()

    ranked: List[Dict[str, Any]] = []
    for idx, f in enumerate(founders):
        startup = f["startup"]
        f_edu = _tokenize_set([f.get("education", "")])
        f_orgs = _tokenize_set(f.get("past_companies", []))

        shared_stack = sorted(
            [s for s in startup.get("tech_stack", []) if s.lower() in user_skills or s.lower() in raw_lower]
        )
        shared_interests = sorted(
            [i for i in f.get("interests", []) if i.lower() in user_interests or i.lower() in raw_lower]
        )
        shared_edu = sorted([e for e in f_edu if e in user_edu and len(e) > 3])
        shared_orgs = sorted([o for o in f_orgs if o in user_orgs and len(o) > 2])

        stack_ratio = min(1.0, len(shared_stack) / max(1, min(4, len(startup.get("tech_stack", [])) or 1)))
        interest_ratio = min(1.0, len(shared_interests) / max(1, min(3, len(f.get("interests", [])) or 1)))
        pedigree_bonus = 0.25 if (shared_edu or shared_orgs) else 0.0
        structured_score = min(1.0, 0.55 * stack_ratio + 0.30 * interest_ratio + pedigree_bonus)

        combined = 0.55 * sem_scores[idx] + 0.45 * structured_score
        if not user_doc.strip():
            final_score = 68 - (idx % 12)
        else:
            final_score = int(round(44 + combined * 54))
            final_score = max(40, min(98, final_score))

        reasons: List[str] = []
        if shared_stack:
            reasons.append(f"Shared stack & tooling: {', '.join(shared_stack[:4])} used in {startup['name']}'s core systems.")
        if shared_interests:
            reasons.append(f"Aligned focus on {', '.join(shared_interests[:3])} with {f['full_name']}.")
        if shared_edu:
            reasons.append(f"Shared academic network ({', '.join(e.upper() for e in shared_edu[:2])}).")
        if shared_orgs:
            reasons.append(f"Common ecosystem background ({', '.join(o.title() for o in shared_orgs[:2])}).")
        if not reasons:
            reasons.append(
                f"{startup['name']} ({startup['city']}) is scaling {startup['sector']} systems matching your engineering profile."
            )
        if len(reasons) < 2 and f.get("public_hook"):
            reasons.append(f"Recent signal: {f['public_hook']}")

        enriched = dict(f)
        enriched["match_score"] = final_score
        enriched["match_reasons"] = reasons[:3]
        ranked.append(enriched)

    ranked.sort(key=lambda item: (item["match_score"], item["email_confidence"]), reverse=True)
    return ranked
