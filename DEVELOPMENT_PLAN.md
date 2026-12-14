# Development plan

## Current stage #01 — Neon Auth and shared projects

**Starting point:** fetched `origin/main`, commit `f0940de151f7491d1fbf63882a5d96941ea85c66`. The earlier stage #00 is merged on `main` as supplied in the task context.

**Feature branch:** `feat/etapp-01-auth-wedding-projects`
**Pull request:** #2, `Etapp #01: Neon authentication and shared wedding projects`, targeting `main` (draft while live acceptance/configuration is incomplete).
**Current status:** `BLOCKED` pending isolated Cloudflare preview configuration and real-browser acceptance using three authorized synthetic accounts. No merge or production deployment is authorized.

### Implementation

- Neon Auth (`@neon/auth@0.8.2`) handles email/password registration and sign-in, email verification, sign-out, session lookup and email OTP password reset. The server toolkit is beta; the package version is pinned.
- The Cloudflare Worker hosts the same-origin Auth proxy and private APIs; static assets continue to use SPA fallback. Every private API verifies the Auth session server-side and requires a verified email.
- Migration `migrations/0001_shared_wedding_projects.sql` creates profiles, weddings, owners/members and expiring/revocable email-bound project invitations. RLS is enabled and forced. The runtime role has `NOBYPASSRLS`; verified user context is transaction-local and scoped to each query transaction.
- Invite links contain a 256-bit random token in the URL fragment. Only its SHA-256 hash is stored; the recipient must sign in with the invited verified email. Owners can revoke a pending link; one of multiple owners can leave.
- The migration was applied to the designated Neon test branch only. Read-only catalog checks confirmed `wedlumi_app` is login-enabled, non-superuser, non-inheriting, `NOBYPASSRLS`, and has no membership in the migration or policy role; `wedlumi_policy` is a non-login role. The runtime role has no password configured yet. Production database/Auth settings and secrets are not configured by this feature branch.

### Local setup and checks

Use Node.js 24+ and npm 11+. Copy `.dev.vars.example` to ignored `.dev.vars` and populate it only with isolated test values obtained from approved secret storage. Never commit secrets or put them in `VITE_*` variables.

```sh
npm ci
npm run typecheck
npm run lint
npm test
npm run build
XDG_CONFIG_HOME=/tmp/wedlumi-wrangler-config npx wrangler deploy --dry-run
```

Local results on this branch: `npm run typecheck` passed; `npm run lint` passed; `npm test` passed (1 file, 4 tests); `npm run build` passed; Wrangler `deploy --dry-run` passed and packaged 29 assets; Playwright passed (14 Chromium tests) against the local production build, with the Auth session mocked as anonymous. The browser suite covers both languages, account/portal entry, invitation fragment removal, direct routes, console errors, keyboard focus and horizontal overflow at six widths. It does not exercise real Auth, Worker API, database or RLS behavior. Vite reports a 502.25 kB minified main JavaScript chunk.

### Current branch preview and CI snapshot

- Cloudflare branch Preview deployed `feat/etapp-01-auth-wedding-projects` for commit `4314abcfb885180cdf4c4965e26f798266707049`: [https://85acd845-wedlumi.nin9.workers.dev](https://85acd845-wedlumi.nin9.workers.dev). Cloudflare reports the deployment as successful.
- GitHub Actions CI run [49289558873](https://github.com/NIN-9/wedlumi/actions/runs/49289558873) passed for that commit.
- A direct request from this workspace to the preview failed at its outbound proxy with `CONNECT tunnel failed, response 403`; live page, browser security headers, authenticated routes and visual rendering could not be inspected here.
- No preview runtime credential is configured: the `wedlumi_app` role has no password. No synthetic test mailboxes were supplied. Do not treat the deployed static Worker as a tested authenticated service until preview secrets and mailboxes are provisioned and the acceptance protocol below passes.

### Preview configuration gates

Before using personal data, provision isolated preview bindings and secrets in Cloudflare's preview environment only:

- `APP_ENV=preview`
- `APP_ORIGIN` equal to the exact branch preview origin
- `NEON_AUTH_BASE_URL` for the designated test Auth endpoint
- `DATABASE_URL` for the designated test branch's pooled endpoint with a dedicated least-privilege runtime role
- `NEON_AUTH_COOKIE_SECRET` with at least 32 cryptographically random bytes

Never reuse preview values in production. Do not print secret values. Verify that branch preview configuration does not alter the production Worker route or `main` build configuration. The Worker currently accepts only the expected preview URL and checks the test branch Auth/database host, so update the pinned host only with an explicitly reviewed test-environment decision.

### Manual acceptance protocol

Run this protocol only against the Cloudflare branch preview and the isolated Neon test branch. Use three synthetic mailboxes controlled by the product owner, labelled **Account A**, **Account B** and **Account C**. Do not use real wedding details. Confirm mail can be delivered to these mailboxes before the test; no OTP or invitation email has been sent during implementation.

1. Open the branch preview in a clean browser profile. Create Account A, receive and submit the verification OTP, sign out, sign in, and verify password-reset OTP flow. Confirm an unverified session cannot access `/api/profile` or any project endpoint.
2. As A, create two synthetic projects, change one project's names/date/timezone/currency/language, switch between both, and confirm the values persist after reload. Confirm the other project does not show the changed values.
3. As A, invite B's mailbox to project one. Open the invitation in a second clean profile, sign up and verify B, accept the invite, and confirm both A and B see the same project and owner membership. Confirm B cannot access project two or any identifier belonging to it by direct API request.
4. As A, invite C to project one, revoke the invitation, and confirm C cannot accept it. Create a fresh invitation to C and confirm a verified account with a different email cannot accept it; C can accept only after signing into the matching mailbox. Verify the invitation stops working after seven days using database time or a controlled test fixture, and verify reuse after acceptance is rejected.
5. Confirm the last remaining owner cannot leave. With A and B as owners, confirm one can leave and the remaining owner still has access. Confirm the remaining owner cannot leave until another owner joins.
6. Sign out and account-switch in the same profile. Confirm no prior account's projects, member list, invitations or pending invite token appears. Confirm invitation tokens are absent from URL/history after capture, are not in local/session storage, and never appear in Worker logs or referrer headers.
7. Inspect browser network and storage, Worker logs, and Auth/DB records for secret or token exposure. Measure the heaviest Worker request CPU time against the Cloudflare plan limit. Check browser console, direct navigation to `/planera` and `/konto`, narrow viewport layout, Swedish/English text, and private response `Cache-Control: no-store`.

Record each case as pass/fail with timestamp, preview commit, browser/version and non-personal evidence. If any security case fails, do not accept or merge. Remove synthetic test accounts/data after evidence is recorded, without deleting shared project data before its audit is complete.

### Merge, production and scope gates

Product-owner acceptance of the preview and explicit merge approval are required before merge. Production secrets/database/Auth must be provisioned as a separate environment, then deployment happens only from `main`. Apply/review production migration separately; never copy test data. After deployment verify account lifecycle, private API, project creation, sharing, RLS, last-owner handling and logs. Record implementation, tests, acceptance, merge, deployment and production verification separately. Stage #02 must not begin before stage #01 is merged and production-verified.

## Stage #00 historical note

The foundation stage was merged to `main` before this feature branch. Its implementation and historic browser-preview checks are documented in the stage #00 PR and earlier commit history. Stage #01 does not change Livskoll or Framtal.
