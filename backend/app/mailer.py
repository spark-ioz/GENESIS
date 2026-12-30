"""Email alerts. Settings come only from environment variables (never stored in code). Pick ONE route:

1. BREVO_API_KEY  + MAIL_FROM (a sender address verified in Brevo)         works on the free Render plan (HTTPS)
2. RESEND_API_KEY (+ optional MAIL_FROM; default onboarding@resend.dev)    works on the free Render plan (HTTPS)
3. SMTP_HOST, SMTP_PORT (default 587), SMTP_USER, SMTP_PASSWORD, MAIL_FROM  needs a paid Render plan or a local run
The server only sends fixed-format alert emails, with caps so it cannot be used as a spam relay.
"""
import os
import re
import smtplib
import ssl
import threading
import time
import json
import logging
import urllib.error
import urllib.request
from email.message import EmailMessage
from html import escape

EMAIL_RE = re.compile(r"^[A-Za-z0-9._%+\-]{1,64}@[A-Za-z0-9.\-]{1,190}\.[A-Za-z]{2,24}$")
DAY_CAP = int(os.getenv("MAIL_DAILY_CAP") or "40")          # all emails from this server per 24 h
PER_RECIPIENT_CAP = int(os.getenv("MAIL_PER_RECIPIENT_DAY") or "8")
REPEAT_HOURS = 6                                         # same alert to the same person at most every 6 h
log = logging.getLogger("genesis.mail")
_lock = threading.Lock()
_sent: list[tuple[float, str, str]] = []                 # (time, recipient, dedupe key)


def _env(name: str, default: str = "") -> str:
    return (os.getenv(name) or default).strip()   # a blank value counts as "not set"


def provider() -> str:
    if _env("BREVO_API_KEY") and _env("MAIL_FROM"):
        return "brevo"
    if _env("RESEND_API_KEY"):
        return "resend"
    if _env("SMTP_HOST") and _env("SMTP_USER") and _env("SMTP_PASSWORD"):
        return "smtp"
    return ""


def configured() -> bool:
    return bool(provider())


def valid_email(x: str) -> bool:
    return bool(isinstance(x, str) and EMAIL_RE.match(x.strip()))


def reserve(to: str, key: str, dedupe: bool = True) -> str | None:
    """Check the limits and, if all is well, book the slot in one step (no race between two requests).
    Returns None when we may send, else a short reason. Call release() if the send then fails."""
    now = time.time()
    with _lock:
        _sent[:] = [s for s in _sent if now - s[0] < 86400]
        if len(_sent) >= DAY_CAP:
            return "The daily email limit of this server has been reached."
        if sum(1 for s in _sent if s[1] == to) >= PER_RECIPIENT_CAP:
            return "Daily email limit for this address reached."
        if dedupe and any(s[1] == to and s[2] == key and now - s[0] < REPEAT_HOURS * 3600 for s in _sent):
            return "This alert was already emailed recently."
        _sent.append((now, to, key))
    return None


def release(to: str, key: str) -> None:
    with _lock:
        for i in range(len(_sent) - 1, -1, -1):
            if _sent[i][1] == to and _sent[i][2] == key:
                del _sent[i]
                break


def _record(to: str, key: str) -> None:
    with _lock:
        _sent.append((time.time(), to, key))


def build(asset_name: str, level: str, headline: str, lines: list[str], link: str) -> tuple[str, str, str]:
    tag = "CRITICAL" if level == "critical" else "WARNING"
    subject = f"[GENESIS {tag}] {asset_name}: {headline}"[:160]
    text = "\n".join([f"{asset_name}: {headline}", "", *[f"- {l}" for l in lines], "", f"Open GENESIS: {link}" if link else "", "",
                      "This is a screening-level estimate from a simulation, not a safety certificate. You get this email because email alerts are on in GENESIS Settings."])
    colour = "#c4281c" if level == "critical" else "#b36b00"
    items = "".join(f"<li style='margin:4px 0'>{escape(l)}</li>" for l in lines)
    html = (f"<div style='font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:auto;border:1px solid #e3dccb;border-radius:14px;overflow:hidden'>"
            f"<div style='background:{colour};color:#fff;padding:14px 18px;font-size:13px;letter-spacing:.06em'>{tag}</div>"
            f"<div style='padding:18px'><h2 style='margin:0 0 4px;font-size:19px;color:#1c1812'>{escape(asset_name)}</h2>"
            f"<p style='margin:0 0 12px;color:#3a3328'>{escape(headline)}</p><ul style='padding-left:18px;color:#1c1812'>{items}</ul>"
            + (f"<p><a href='{escape(link)}' style='background:#d4af37;color:#1a1405;text-decoration:none;padding:9px 16px;border-radius:999px;font-weight:600'>Open GENESIS</a></p>" if link else "")
            + "<p style='color:#7d7260;font-size:12px'>Screening-level estimate from a simulation, not a safety certificate. You receive this because email alerts are on in GENESIS Settings.</p></div></div>")
    return subject, text, html


def _post(url: str, headers: dict, body: dict) -> None:
    req = urllib.request.Request(url, data=json.dumps(body).encode(), method="POST",
                                 headers={"Content-Type": "application/json", "User-Agent": "GENESIS/1.0", **headers})
    try:
        urllib.request.urlopen(req, timeout=20).read()
    except urllib.error.HTTPError as e:
        detail = e.read(300).decode("utf-8", "ignore").replace("\n", " ")
        raise RuntimeError(f"The mail service said no ({e.code}). {detail}") from None


def _split(frm: str) -> tuple[str, str]:
    m = re.match(r"^\s*(.*?)\s*<([^>]+)>\s*$", frm)
    return (m.group(1) or "GENESIS", m.group(2)) if m else ("GENESIS", frm)


def send(to: str, subject: str, text: str, html: str) -> None:
    p = provider()
    if p == "brevo":
        name, addr = _split(_env("MAIL_FROM"))
        _post("https://api.brevo.com/v3/smtp/email", {"api-key": _env("BREVO_API_KEY")},
              {"sender": {"name": name, "email": addr}, "to": [{"email": to}], "subject": subject, "htmlContent": html, "textContent": text})
        return
    if p == "resend":
        _post("https://api.resend.com/emails", {"Authorization": "Bearer " + _env("RESEND_API_KEY")},
              {"from": _env("MAIL_FROM", "GENESIS <onboarding@resend.dev>"), "to": [to], "subject": subject, "html": html, "text": text})
        return
    host, port = _env("SMTP_HOST"), int(_env("SMTP_PORT", "587"))
    user, pw = _env("SMTP_USER"), os.environ["SMTP_PASSWORD"]
    msg = EmailMessage()
    msg["Subject"], msg["From"], msg["To"] = subject, _env("MAIL_FROM", user), to
    msg.set_content(text)
    msg.add_alternative(html, subtype="html")
    ctx = ssl.create_default_context()
    if port == 465:
        with smtplib.SMTP_SSL(host, port, context=ctx, timeout=20) as s:
            s.login(user, pw); s.send_message(msg)
    else:
        with smtplib.SMTP(host, port, timeout=20) as s:
            s.starttls(context=ctx); s.login(user, pw); s.send_message(msg)


def dispatch(to: str, key: str, asset_name: str, level: str, headline: str, lines: list[str], link: str) -> None:
    """Runs in the background after the slot was reserved. A mail problem must never crash the API, but it is logged."""
    subject, text, html = build(asset_name, level, headline, lines, link)
    try:
        send(to, subject, text, html)
    except Exception as e:  # noqa: BLE001
        release(to, key)
        log.warning("alert email to %s failed: %s", to.split("@")[-1], str(e)[:200])
