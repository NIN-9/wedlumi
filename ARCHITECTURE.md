# Wedlumi architecture

## Application and service boundary

The client is a React single-page application built with Vite and strict TypeScript. `src/app` owns routes and page composition; `src/i18n` owns Swedish and English copy; `src/styles` owns responsive styling. `src/worker.ts` is the Cloudflare Worker entry point and serves the static SPA plus same-origin `/api/*` routes. Requests pass through the Worker so static responses receive the content-security and browser-security headers; assets use SPA fallback.

Neon PostgreSQL is the relational store. Neon Auth (Better Auth) provides email/password auth, email verification, sessions and OTP password reset. The Worker uses Neon Auth's server toolkit and same-origin auth proxy. The auth package is pinned at `@neon/auth@0.8.2`; its Worker adapter is documented as beta, so upgrades require compatibility and session regression review.

The browser never receives a database URL or credential. The Worker verifies the Auth session with Neon Auth for each protected API request, requires a verified email, and sends that verified UUID to the database only as a transaction-local `app.user_id` setting. Each data query and `set_config(..., true)` run in the same Neon HTTP transaction; the app uses the pooled endpoint and does not rely on session-level settings. RLS is enabled and forced on all stage #01 application tables. `wedlumi_app` has only required table privileges, `NOBYPASSRLS`, and no migration or policy-role membership. Narrow `SECURITY DEFINER` routines are owned by the non-login `wedlumi_policy` role.

## Stage #01 schema

Migration `migrations/0001_shared_wedding_projects.sql` creates:

- `profiles`, linked to `neon_auth."user"` with `ON DELETE RESTRICT`;
- `weddings`, with partner names, date, timezone, currency and language;
- `wedding_members`, allowing multiple project owners;
- `wedding_member_invites`, storing only a unique SHA-256 token hash and a normalized recipient email.

Database routines create profiles and projects, accept/revoke invitations, and prevent the last owner from leaving. RLS applies to direct table access; security-definer routines perform the few controlled writes that membership rules require. Invitation tokens are held in a URL fragment, removed from browser history immediately, and retained only in module memory until acceptance or sign-out. The Worker never logs tokens or user data.

The migration is versioned and applied to the existing Neon test branch. Test and production credentials and data must be separate. No migration runs automatically at Worker startup. Apply future migrations with the separately managed migration role after review; never give the runtime role DDL privileges.

Forward migration `migrations/0002_auth_and_membership_corrections.sql` preserves `0001` as applied history. It replaces profile creation and invitation acceptance to select only `id`, `name`, `email` and `emailVerified` from Neon Auth, adds a membership-scoped member-list function, records expired invitation state, and permits re-invites after expiration. `GET /api/profile` is read-only; `POST` creates once, and `PATCH` updates explicit fields. The reproducible RLS/function fixture is `tests/db/rls.integration.sql` and rolls back all fixture rows.

## Deployment configuration

`wrangler.jsonc` binds the built `dist` assets and routes `/api/*` through the Worker. Local, preview and production environments require distinct `APP_ENV`, `APP_ORIGIN`, `DATABASE_URL`, `NEON_AUTH_BASE_URL` and `NEON_AUTH_COOKIE_SECRET` configuration. Preview configuration is pinned to the designated test Auth endpoint and pooled database host; production values must be provisioned separately after merge approval. Secrets belong in Cloudflare Worker secret storage, never `.env`, `.dev.vars.example`, the client bundle or Git history.

`npm run deploy` has a guard that refuses deployment from a branch other than `main`. PR previews use a separate branch preview deployment. Do not deploy production or merge as part of this stage.

## Next stages

The conceptual next schema includes wedding days, venues, events, invitation groups, guests, event eligibility, invitations and individual RSVP responses. Use compound project-scoped constraints and RLS. Separate invitation delivery status from guest RSVP status. Preserve explicit project timezones, use exact money representation, and paginate larger lists. Add only when the corresponding stage is approved.
