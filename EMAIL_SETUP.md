# Email alerts: setup

GENESIS emails you when it finds a very dangerous situation (a failing safety check, risk above 50%, or a sensor alarm).

**Important:** Render's free plan blocks the normal mail ports (SMTP), so Gmail/SMTP will NOT work there.
Use a mail service that works over HTTPS. Pick ONE of the two below.

## Option A: Resend (simplest, alerts go to your own email)
1. Sign up at resend.com with the email address that should get the alerts.
2. Create an API key (API Keys, "Create API key", sending access).
3. In Render, open your service, then Environment, and add one variable: `RESEND_API_KEY` = the key.
4. Save. In GENESIS Settings, Email alerts, use the same email you signed up with, then "Send test email".
Without your own verified domain, Resend only delivers to the email you signed up with.

## Option B: Brevo (can email any address)
1. Sign up at brevo.com (free plan).
2. Add and verify a sender email (Senders, Domains and dedicated IPs).
3. Create an API key (SMTP and API, API keys).
4. In Render, Environment, add `BREVO_API_KEY` = the key and `MAIL_FROM` = the verified sender email.
5. Save, then send a test email from GENESIS Settings.

## Rules
- Keys go only in Render Environment (or a local `.env`). Never on GitHub, never in a screenshot.
- Limits: one email per problem per 6 hours, 8 per person per day, 40 per day for the whole site.
- The free Render plan sleeps when nobody visits, so emails go out only while the site is open and sees the danger.
- If the test email fails, the message on screen says why (for example a wrong key or an unverified sender). Also check spam.
- Paid Render plan or local run: normal SMTP also works (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM`).
- This is a screening tool, not a safety certificate.
