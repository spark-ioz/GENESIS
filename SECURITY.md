# Security notes
- Importing or removing 3D models needs the admin key (`ADMIN_KEY` env var, sent as `X-Admin-Key`). If the variable is unset, imports are disabled.
- API rate limit per IP (default 240 requests/min, 6 uploads/min). Counters are in memory, so they reset on restart and are per instance.
- Security headers (nosniff, frame deny, referrer policy, HSTS over HTTPS). CORS allows only the origins in `CORS_ORIGINS`.
- Uploads: .glb/.gltf only, 50 MB max, content check, random file names.
- The server has no user accounts of its own: simulation history and alerts are shared by all visitors (saved projects and models live in each person's Firebase account). Anyone can clear alerts or delete saved runs. Add server-side login before storing private data.
- Email alerts: the send route is open to visitors but limited (5 requests a minute per address, 8 emails a day per recipient, 40 a day in total) and only puts links back to this site into an email. Treat the mail key like a password.
- Report issues privately to the repo owner.

## Accounts (v20)
- Firebase web config values are public identifiers. Access is enforced by `firestore.rules`: a user can only read or write `users/<their uid>/...`. Publish those rules before sharing the site.
- No service-account key is used or needed. Never commit one.
- Add only your own site address under Firebase Authentication, Authorized domains.
