# Security checklist (pen-test prep)

CampusFound is an anonymous public bulletin for found items plus a cookie-authenticated admin console. The Next.js app is the only intended write path; Supabase is accessed with the service role on the server.

## Before inviting auditors

1. Apply migration `db/migrations/010_enable_rls_deny_public.sql` so anon/authenticated cannot query tables directly via PostgREST.
2. Confirm `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_SECRET`, and `CRON_SECRET` are set only as server env vars (never `NEXT_PUBLIC_*`).
3. Set strong unique values for `ADMIN_SECRET` and `CRON_SECRET` (32+ random bytes).
4. Prefer `SUPABASE_STORAGE_MODE=signed` if listing photos may contain personal data.
5. In Supabase Storage, ensure the listings bucket is not world-writable for the anon key; only the service role should upload.
6. Rotate any secrets that were shared in chat, tickets, or screenshots.
7. Deploy with HTTPS only (Vercel default) so admin cookies set `Secure`.

## Controls in this codebase

| Area | Control |
|------|---------|
| Admin session | HMAC-signed httpOnly cookie, `SameSite=strict`, 8h TTL |
| Admin routes | Edge middleware + `requireAdminSession()` on APIs |
| Admin login | Rate limit (5 / 15 min per IP) + timing-safe secret compare |
| Cron | Bearer / header secret with timing-safe compare |
| Uploads | Size/MIME allowlist + magic-byte verification |
| Campus tenancy | Create/detail/report/admin listing ops scoped when `NEXT_PUBLIC_CAMPUS_SLUG` is set |
| Search | PostgREST filter values double-quoted to reduce filter injection |
| Headers | CSP, HSTS, `X-Frame-Options`, `nosniff`, Referrer-Policy, Permissions-Policy |
| DB | RLS deny-by-default for anon/authenticated (migration 010) |

## Known residual risks (disclose to auditors)

- Public anonymous `POST /api/items` is intentional; abuse is mitigated by rate limits, not authentication.
- In-memory rate limits are per serverless isolate (not global). Use Redis/Upstash for multi-instance consistency if abuse is observed.
- Roles `moderator` vs `admin` are stored but not privilege-separated yet.
- Magic-byte checks prevent trivial polyglots; they are not a malware scanner.
- Direct storage URL guessing may still be possible in `public` storage mode if object paths are known.

## Reporting

Internal ops: see `docs/OPS_RUNBOOK.md`. External disclosure contact: set `NEXT_PUBLIC_MODERATION_CONTACT` and use that channel for user reports.
