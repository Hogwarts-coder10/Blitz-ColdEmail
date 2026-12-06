import re
import subprocess
from typing import Any, Dict, List, Tuple

try:
    import dns.resolver  # type: ignore

    _HAS_DNSPYTHON = True
except Exception:
    _HAS_DNSPYTHON = False

_MX_CACHE: Dict[str, Tuple[bool, str, List[str]]] = {}


def generate_founder_permutations(full_name: str, domain: str) -> List[str]:
    clean_name = re.sub(r"[^a-zA-Z\s]", "", full_name).strip().lower()
    parts = [p for p in clean_name.split() if p]
    domain = domain.strip().lower()
    if not parts or not domain:
        return []
    first = parts[0]
    last = parts[-1] if len(parts) > 1 else ""
    patterns = [f"{first}@{domain}"]
    if last and last != first:
        patterns.append(f"{first}.{last}@{domain}")
        patterns.append(f"{first[0]}{last}@{domain}")
        patterns.append(f"{first[0]}@{domain}")
    else:
        patterns.append(f"founders@{domain}")
    return patterns


def _classify_mx_provider(mx_hosts: List[str]) -> str:
    joined = " ".join(mx_hosts).lower()
    if "google.com" in joined or "googlemail.com" in joined:
        return "Google Workspace"
    if "outlook.com" in joined or "protection.outlook.com" in joined:
        return "Microsoft 365"
    if "zoho" in joined:
        return "Zoho Mail"
    if "protonmail" in joined or "proton.ch" in joined:
        return "Proton Mail"
    if "mimecast" in joined or "pphosted" in joined:
        return "Enterprise Gateway"
    if mx_hosts:
        return f"Custom MX ({mx_hosts[0].rstrip('.')})"
    return "No MX Record"


def verify_domain_mx(domain: str) -> Tuple[bool, str, List[str]]:
    domain = domain.strip().lower()
    if domain in _MX_CACHE:
        return _MX_CACHE[domain]

    hosts: List[str] = []
    try:
        if _HAS_DNSPYTHON:
            resolver = dns.resolver.Resolver(configure=True)
            resolver.timeout = 2.0
            resolver.lifetime = 2.5
            answers = resolver.resolve(domain, "MX")
            hosts = sorted([str(rdata.exchange).rstrip(".") for rdata in answers])
        else:
            proc = subprocess.run(
                ["nslookup", "-type=mx", domain],
                capture_output=True,
                text=True,
                timeout=2.0,
            )
            for m in re.findall(r"mail exchanger = \d+\s+([^\s]+)", proc.stdout):
                hosts.append(m.rstrip("."))
    except Exception:
        hosts = []

    if hosts:
        result = (True, _classify_mx_provider(hosts), hosts)
    else:
        syntactically_valid = bool(re.match(r"^[a-z0-9.-]+\.[a-z]{2,}$", domain))
        result = (False, "DNS Lookup Deferred", []) if syntactically_valid else (False, "Invalid Domain", [])

    _MX_CACHE[domain] = result
    return result


def enrich_founder_email(full_name: str, domain: str) -> Dict[str, Any]:
    patterns = generate_founder_permutations(full_name, domain)
    primary = patterns[0] if patterns else ""
    mx_valid, mx_provider, _ = verify_domain_mx(domain)
    if mx_valid:
        confidence = 91 if "Google" in mx_provider or "Microsoft" in mx_provider else 84
    else:
        confidence = 72 if primary else 0
    return {
        "inferred_email": primary,
        "email_patterns": patterns,
        "mx_valid": mx_valid,
        "mx_provider": mx_provider,
        "email_confidence": confidence,
    }
