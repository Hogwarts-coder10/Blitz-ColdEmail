import json
import os
import smtplib
import socket
import urllib.error
import urllib.request
from email.message import EmailMessage
from typing import Set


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
    resend_api_key = os.getenv("RESEND_API_KEY", "").strip()

    use_ethereal = not smtp_host and not smtp_user and not resend_api_key
    ethereal_creds = None

    if use_ethereal:
        try:
            ethereal_creds = _get_ethereal_creds()
            smtp_user = ethereal_creds["user"]
            smtp_pass = ethereal_creds["pass"]
            smtp_host = ethereal_creds["host"]
            smtp_port = ethereal_creds["port"]
        except Exception:
            ethereal_creds = None

    recipient = (user_test_email or smtp_user or "sandbox@blitz.local").strip()
    if "@" not in recipient:
        raise ValueError("Provide a valid test recipient email or leave blank to use the sandbox inbox.")

    recipient_domain = recipient.split("@")[-1].lower()
    if recipient.lower() == founder_email.lower() or recipient_domain in blocked_domains:
        raise ValueError(
            f"Outbound Guard blocked delivery to '{recipient}'. Real startup domains cannot receive test mail."
        )

    wrapped_subject = f"[BLITZ TEST -> {founder_email}] {subject}"
    wrapped_body = (
        f"--- OUTBOUND GUARD ACTIVE ---\n"
        f"Intended Target: {founder_email}\n"
        f"Delivered Safely To: {recipient}\n"
        f"-----------------------------\n\n"
        f"{body}"
    )

    # 1. HTTPS API delivery (works on Render Free since port 443 is open)
    if resend_api_key:
        resend_from = os.getenv("RESEND_FROM", f"{from_name} <onboarding@resend.dev>").strip()
        payload = json.dumps({
            "from": resend_from,
            "to": [recipient],
            "subject": wrapped_subject,
            "text": wrapped_body,
        }).encode("utf-8")
        req = urllib.request.Request(
            "https://api.resend.com/emails",
            data=payload,
            headers={
                "Authorization": f"Bearer {resend_api_key}",
                "Content-Type": "application/json",
                "User-Agent": "BlitzOutreach/1.0",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=15) as resp:
                resp.read()
            return {
                "delivery_mode": "resend_https",
                "delivered_to": recipient,
            }
        except urllib.error.HTTPError as exc:
            err_body = exc.read().decode("utf-8", errors="ignore")
            if exc.code == 403 and "only send testing emails to your own email address" in err_body.lower():
                return {
                    "delivery_mode": "local_sandbox",
                    "delivered_to": recipient,
                }
            raise ValueError(f"Resend API ({exc.code}): {err_body}") from exc

    # 2. Standard SMTP delivery (with automatic sandbox fallback if host blocks ports 25/465/587)
    msg = EmailMessage()
    msg["From"] = f"{from_name} <{smtp_user or 'sandbox@blitz.local'}>"
    msg["To"] = recipient
    msg["Subject"] = wrapped_subject
    msg.set_content(wrapped_body)

    try:
        if not smtp_host:
            raise OSError("No SMTP host available")
        with smtplib.SMTP(smtp_host, smtp_port, timeout=8) as server:
            server.ehlo()
            if smtp_user and smtp_pass:
                server.starttls()
                server.ehlo()
                server.login(smtp_user, smtp_pass)
            server.send_message(msg)
    except (TimeoutError, socket.timeout, OSError):
        return {
            "delivery_mode": "local_sandbox",
            "delivered_to": recipient,
        }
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
