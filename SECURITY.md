# Security and privacy architecture

## Stage #00

The current app is a static client. It has no accounts, database, secrets, email, analytics, tracking, cookies or private wedding information. The portal screen is labelled as a visual preview and contains synthetic wording only. Do not place pilot details, personal information or credentials in source, tests, logs, screenshots intended for public previews or repository history.

Never expose a database connection string, password, token, service credential or other secret in frontend code, browser bundles, or `VITE_*` variables. Do not add real credentials to `.env.example`; use Cloudflare Workers secret storage for future server-side values. No authentication or database is configured in this stage.

## Planned controls before private data

- **Approved provider direction (2026-12-14):** Neon PostgreSQL for Wedlumi; Neon Auth (Better Auth) is the intended auth option, pending current official documentation and Cloudflare Workers compatibility validation in stage #01. Neon is not Supabase-compatible by assumption; do not carry over Supabase SDKs, Auth APIs, `auth.uid()` helpers, or policy semantics without validating equivalents.
- Validate registration and email verification, login/logout, password reset, session lifecycle, and server-side verification of every authenticated identity.
- Bind only a server-verified user identity to PostgreSQL RLS context. Confirm that identity/context is safely scoped per transaction with the chosen connection pooling model. Use least-privilege database roles; normal user requests must never use a privileged RLS-bypass role.
- Never expose database connection strings or credentials in browser code or `VITE_*` variables. Store server credentials only as Workers secrets and rotate them through the documented process.
- Project-based authorization with negative cross-project access tests. A user can belong to multiple weddings; a project can have multiple owners and administrators.
- Real two-account RLS verification, negative cross-project authorization tests, and tests for missing, invalid, stale, or mismatched identity/context before introducing private records.
- Only expressly published information may be public. Enforce guest-specific permitted events on the server.
- Guest links use cryptographically random, revocable tokens stored as hashes. Prevent token leakage through logs, referrer information, browser URLs and third-party resources.
- Protect the final project owner from removal. Deleting a user account must not automatically delete a shared wedding project.
- Minimize personal data and plan for GDPR subject access, export and deletion. Keep test and production environments and data separate; prefer an EU region where available.
- Clear user-specific query/cache state on sign-out, account switch, and identity change. Never reuse one user's cached project data for another user.
- Paginate larger datasets and use stable sorting. Give explicit loading, saving, success and error states.
- Avoid logging personal data and secrets. Review new dependencies and external services for data handling.

These are design requirements only. Stage #00 creates no Neon project or integration, tables, migrations, auth flows, policies or guest tokens. Re-check current Neon and Cloudflare documentation before stage #01; do not enable paid services without product-owner approval.
