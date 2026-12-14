# Security and privacy architecture

## Stage #01 controls

- Neon Auth email/password accounts require a verified email before project data operations. Protected Worker APIs verify the server-side session on every request and do not trust a browser-supplied identity.
- The Worker is the only data API. It validates same-origin write requests, constrains Auth proxy routes and redirects, validates request fields, returns generic server errors and adds no-store/security headers to private responses.
- Database connection details and the Auth cookie secret are server-only Worker bindings. `.env.example` and `.dev.vars.example` contain placeholders, not credentials. The frontend has no `VITE_*` secrets.
- `wedlumi_app` is a least-privilege login role with `NOINHERIT`, `NOBYPASSRLS` and no membership in the migration or policy role. `wedlumi_policy` is a non-login role. RLS is enabled and forced on profiles, weddings, members and invitations. The server binds verified UUID context transaction-locally in the same HTTP transaction as each query.
- Project authorization is checked in PostgreSQL policies and routines. Direct table grants cannot bypass RLS. All owners share access; the last owner cannot leave. Account deletion is blocked while referenced profile/project data exists.
- Invitation tokens contain 256 random bits; only SHA-256 hashes are persisted. Tokens are email-bound, expire after seven days, can be revoked, are placed in the URL fragment, removed from history at capture, and cleared on sign-out. Authenticated API responses are not cacheable.
- No analytics, third-party tracking, OAuth provider, paid service, or pilot data is introduced.

The Neon Auth server toolkit in the pinned `@neon/auth@0.8.2` package is marked beta by its own adapter guide. Review it and repeat session/cookie and Worker compatibility checks before upgrading. Keep secrets per environment and rotate them through the provider's secret manager; never print them in logs or CI output.

## Remaining verification

A Cloudflare preview with test-only secrets must be deployed and exercised before private-data acceptance. Verify email delivery using three explicitly authorized synthetic test mailboxes; verify two-account sharing and negative cross-project access; test expiry, revocation, mismatched email, last-owner protection, password reset and sign-out/account switch. Measure Worker CPU on the actual preview; Cloudflare Free has a per-request CPU limit. Inspect preview responses, browser storage/history and logs for leaks. Do not use real wedding details.

Production requires a separately provisioned database/auth environment and secrets, reviewed migration procedure, owner acceptance, explicit merge approval and production verification. Plan GDPR access/export/deletion and retention before accepting real user data. No paid service may be enabled without explicit product-owner approval.
