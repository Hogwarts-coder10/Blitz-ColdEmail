import json
import os
import smtplib
import urllib.request
from email.message import EmailMessage
from typing import Optional, Set

_ETHEREAL_CACHE: Optional[dict] = None


def _get_ethereal_creds() -> dict:
    global _ETHEREAL_CACHE
    if _ETHEREAL_CACHE:
        return _ETHEREAL_CACHE

    req = urllib.request.Request(
        "https://api.nodemailer.com/user",
        data=json.dumps({"requestor": "blitz-dev", "version": "1.0"}).encode(),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=10) as resp:
        data = json.loads(resp.read().decode())
        _ETHEREAL_CACHE = {
            "user": data["user"],
            "pass": data["pass"],
            "host": data["smtp"]["host"],
            "port": int(data["smtp"]["port"]),
            "web": data.get("web", "https://ethereal.email/messages"),
        }
        return _ETHEREAL_CACHE


def execute_safe_test_send(
    *,
    founder_email: str,
    blocked_domains: Set[str],
    user_test_email: str,
    subject: str,
    body: str,
) -> dict:
    smtp_host = os.getenv("SMTP_HOST", "").strip()
    smtp_port = int(os.getenv("SMTP_PORT", "587"))
    smtp_user = os.getenv("SMTP_USER", "").strip()
    smtp_pass = os.getenv("SMTP_PASSWORD", "").replace(" ", "").strip()
    from_name = os.getenv("SMTP_FROM_NAME", "Blitz Outreach Desk").strip()

    use_ethereal = not smtp_host and not smtp_user
    ethereal_creds = None

    if use_ethereal:
        ethereal_creds = _get_ethereal_creds()
        smtp_user = ethereal_creds["user"]
        smtp_pass = ethereal_creds["pass"]
        smtp_host = ethereal_creds["host"]
        smtp_port = ethereal_creds["port"]

    recipient = (user_test_email or smtp_user).strip()
    if not recipient or "@" not in recipient:
        raise ValueError("Provide a valid test recipient email or leave blank to use the Ethereal sandbox inbox.")

    recipient_domain = recipient.split("@")[-1].lower()
    if recipient.lower() == founder_email.lower() or recipient_domain in blocked_domains:
        raise ValueError(
            f"Outbound Guard blocked delivery to '{recipient}'. Real startup domains cannot receive test mail."
        )

    msg = EmailMessage()
    msg["From"] = f"{from_name} <{smtp_user}>"
    msg["To"] = recipient
    msg["Subject"] = f"[BLITZ TEST -> {founder_email}] {subject}"
    msg.set_content(
        f"--- OUTBOUND GUARD ACTIVE ---\n"
        f"Intended Target: {founder_email}\n"
        f"Delivered Safely To: {recipient}\n"
        f"-----------------------------\n\n"
        f"{body}"
    )

    try:
        with smtplib.SMTP(smtp_host, smtp_port, timeout=15) as server:
            server.ehlo()
            if smtp_user and smtp_pass:
                server.starttls()
                server.ehlo()
                server.login(smtp_user, smtp_pass)
            server.send_message(msg)
    except Exception as exc:
        raise RuntimeError(f"SMTP delivery failed: {exc}") from exc

    result = {
        "delivery_mode": "ethereal_sandbox" if use_ethereal else "smtp_tls",
        "delivered_to": recipient,
    }

    if ethereal_creds:
        result["ethereal_web"] = ethereal_creds["web"]
        result["ethereal_user"] = ethereal_creds["user"]
        result["ethereal_pass"] = ethereal_creds["pass"]
        print("\n=== ETHEREAL SANDBOX INBOX ===")
        print(f"URL : {ethereal_creds['web']}")
        print(f"USER: {ethereal_creds['user']}")
        print(f"PASS: {ethereal_creds['pass']}")
        print("================================\n", flush=True)

    return result
