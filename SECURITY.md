# Security and privacy architecture

## Stage #00

The current app is a static client. It has no accounts, database, secrets, email, analytics, tracking, cookies or private wedding information. The portal screen is labelled as a visual preview and contains synthetic wording only. Do not place pilot details, personal information or credentials in source, tests, logs, screenshots intended for public previews or repository history.

Never expose a service-role key or other secret in frontend code. Do not add real credentials to `.env.example`; use platform secret storage for future server-side values. No authentication or database is configured in this stage.

## Planned controls before private data

- Supabase Auth for individual accounts and PostgreSQL RLS for private project data.
- Project-based authorization with negative cross-project access tests. A user can belong to multiple weddings; a project can have multiple owners and administrators.
- Real two-account, RLS verification and negative authorization tests before introducing private records.
- Only expressly published information may be public. Enforce guest-specific permitted events on the server.
- Guest links use cryptographically random, revocable tokens stored as hashes. Prevent token leakage through logs, referrer information, browser URLs and third-party resources.
- Protect the final project owner from removal. Deleting a user account must not automatically delete a shared wedding project.
- Minimize personal data and plan for subject access, export and deletion. Keep test and production data separate.
- Clear user-specific query/cache state on sign-out and account switch. Never reuse one user's cached project data for another user.
- Paginate larger datasets and use stable sorting. Give explicit loading, saving, success and error states.
- Avoid logging personal data and secrets. Review new dependencies and external services for data handling.

These are design requirements only. Stage #00 creates no tables, auth flows, policies or guest tokens.
