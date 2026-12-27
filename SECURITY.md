# Security notes
- Importing or removing 3D models needs the admin key (`ADMIN_KEY` env var, sent as `X-Admin-Key`). If the variable is unset, imports are disabled.
- API rate limit per IP (default 240 requests/min, 6 uploads/min). Counters are in memory, so they reset on restart and are per instance.
- Security headers (nosniff, frame deny, referrer policy, HSTS over HTTPS). CORS allows only the origins in `CORS_ORIGINS`.
- Uploads: .glb/.gltf only, 50 MB max, content check, random file names.
- Not included: user accounts, per-user data, a managed database. Simulation history is shared by all visitors. Add a login before storing private data.
- Report issues privately to the repo owner.

## Accounts (v20)
- Firebase web config values are public identifiers. Access is enforced by `firestore.rules`: a user can only read or write `users/<their uid>/...`. Publish those rules before sharing the site.
- No service-account key is used or needed. Never commit one.
- Add only your own site address under Firebase Authentication, Authorized domains.
