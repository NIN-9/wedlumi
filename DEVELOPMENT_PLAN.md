# Development plan

## Current stage #01 — Neon Auth and shared projects

**Starting point:** fetched `origin/main`, commit `f0940de151f7491d1fbf63882a5d96941ea85c66`. The earlier stage #00 is merged on `main` as supplied in the task context.

**Feature branch:** `feat/etapp-01-auth-wedding-projects`
**Pull request:** #2, `Etapp #01: Neon authentication and shared wedding projects`, targeting `main` (draft while live acceptance/configuration is incomplete).
**Current status:** `BLOCKED` pending real Neon Auth/email/session and A/B/C browser acceptance plus Cloudflare Worker CPU evidence. No merge or production deployment is authorized.

### Implementation

- Neon Auth (`@neon/auth@0.8.2`) handles email/password registration and sign-in, email verification, sign-out, session lookup and email OTP password reset. The server toolkit is beta; the package version is pinned.
- The Cloudflare Worker hosts the same-origin Auth proxy and private APIs; static assets continue to use SPA fallback. Every private API verifies the Auth session server-side and requires a verified email.
- Migration `migrations/0001_shared_wedding_projects.sql` creates profiles, weddings, owners/members and expiring/revocable email-bound project invitations. It remains applied history. Forward migration `migrations/0002_auth_and_membership_corrections.sql` adds the `expired` invitation state, replaces Auth profile and membership routines with explicit column projections, and preserves preferred profile names. RLS is enabled and forced. The runtime role has `NOBYPASSRLS`; verified user context is transaction-local and scoped to each query transaction.
- Invite links contain a 256-bit random token in the URL fragment. Only its SHA-256 hash is stored; the recipient must sign in with the invited verified email. Owners can revoke a pending link; one of multiple owners can leave.
- Migrations `0001` and `0002` were applied to the designated Neon test branch only. Read-only catalog checks confirmed `wedlumi_app` is login-enabled, non-superuser, non-inheriting, `NOBYPASSRLS`, and has no membership in the migration or policy role; `wedlumi_policy` is a non-login role. A random test-only runtime password is configured in the Cloudflare Preview secret binding; its value is not in the repository or report. Production database/Auth settings and secrets are not configured by this feature branch.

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

Correction validation passed typecheck, lint, Vitest (24 tests), production build and Playwright Chromium (24 tests) against a local production preview. The E2E run restores bilingual home-copy and seal-centering checks from #00, checks private portal/account layouts at six widths in both languages, and verifies that invite-link copying works independently of the required invite-email form. A reproducible PostgreSQL policy test is in `tests/db/rls.integration.sql`; the opt-in concurrent runtime test is `npm run test:db:concurrency`. Direct Neon test-branch checks verified A/B membership, C isolation, name preservation, expired-token rejection, re-invitation, duplicate-invite race handling and concurrent last-owner exit. These are DB-function/RLS tests, not browser Auth or email-delivery acceptance.

### Current branch Preview and CI snapshot

- The stable Cloudflare branch Preview is `https://feat-etapp-01-auth-wedding-projects-wedlumi.nin9.workers.dev`; Neon Auth trusts that exact origin. The invitation UI fix is in app-code commit `c115fea`; later PR commits update Preview configuration and acceptance documentation. PR #2 remains open, draft and unmerged. The stable Preview serves the fixed bundle (`assets/index-hOpc5Fzf.js` and `assets/index-sudNeDAU.css`); the root and `/planera` return HTTP 200.
- **Preview runtime restored (2026-12-18):** automatic Preview build #10 again omitted `APP_ENV`, `APP_ORIGIN` and `NEON_AUTH_BASE_URL` because `wrangler.jsonc` had an empty `previews` block. Preview-only deployment #11 restores the verified non-secret values and inherits existing test secret bindings. The source config now defines them in `previews.vars` so future deployments retain them. No secret values were read or changed. Final stable-URL checks return 200 with `null` from `/api/auth/get-session`, and 401 `authentication_required` with `Cache-Control: no-store` from anonymous `/api/profile` and `/api/weddings`. Production was not changed.
- The Cloud environment now enforces restricted egress with the package-manager preset and the exact stable Preview hostname allowed. Direct HTTPS reaches the stable Preview. The app shell loads; this does not prove Auth or API readiness.
- Accounts A and B have completed signup and email verification with distinct Neon Auth user IDs. B has an active session; A has no currently active session. Both have an app profile and one wedding membership, but those memberships are not yet shared. Account C remains pending. Earlier database/RLS checks passed, but live Auth session restoration, sign-in/reset flows, invitation acceptance, authenticated API coverage and C isolation remain unverified. The sign-in attempt shown during the 503 outage used Account A; it needs a fresh retry now that the runtime is repaired.
- The invite-copy usability correction is on the current PR head: create is labelled separately, the copy action is a prominent button outside the required-email form, spacing is corrected, and clipboard denial selects the link with a manual-copy notice. Mocked authenticated Chromium E2E verifies copying with the email field blank. The hosted JS/CSS bundle hashes match this commit. A screen still showing the old underlined “Kopiera länken” text needs a hard refresh; the current UI uses a dark button.
- GitHub Actions run [49296779141](https://github.com/NIN-9/wedlumi/actions/runs/49296779141) passed for the preceding feature revision. The current local correction run passed typecheck, lint, Vitest (24 tests), build and Playwright Chromium (24 tests); see the changelog for the test split.

### Preview configuration gates

For live acceptance, configure and verify the isolated bindings and secrets on the feature Preview only:

- `APP_ENV=preview`
- `APP_ORIGIN` equal to the exact branch preview origin
- `NEON_AUTH_BASE_URL` for the designated test Auth endpoint
- `DATABASE_URL` for the designated test branch's pooled endpoint with a dedicated least-privilege runtime role
- `NEON_AUTH_COOKIE_SECRET` with at least 32 cryptographically random bytes

Never reuse preview values in production. Do not print secret values. Verify that branch preview configuration does not alter the production Worker route or `main` build configuration. The public Preview values live under `previews.vars` in `wrangler.jsonc`; secrets are supplied through the Preview secret binding. The Worker accepts only the expected preview URL and checks the test branch Auth/database host, so update the pinned host only with an explicitly reviewed test-environment decision.

### Manual acceptance protocol

Run this protocol only against the Cloudflare branch Preview and the isolated Neon test branch. The product owner supplied three separate Gmail plus-addresses for **Account A**, **Account B** and **Account C**. Verify Neon Auth creates three distinct user IDs after signup; do not infer identity separation from the mailbox aliases. Use separate browser contexts and synthetic wedding details. The owner retrieves and enters verification OTPs from Gmail; no password or OTP is stored in this repository or report. Accounts A and B are registered and verified with distinct user IDs. B has an active Auth session; A has no currently active session. Each has an app profile and one wedding membership, with no shared wedding membership yet. Account C remains pending. Anonymous smoke checks pass after Preview runtime repair; retry the last failed Account A sign-in in its separate context.

1. Accounts A and B signup and email verification are complete. Anonymous `/api/profile` and `/api/weddings` return 401 with `Cache-Control: no-store`. In A's browser context, verify session restoration, protected APIs, sign-in and password-reset OTP. Confirm an unverified session cannot access `/api/profile` or any project endpoint. Retry A sign-in after the Preview outage; if a new verification code is needed, ask the owner to retrieve and enter it.
2. As A, create two synthetic projects, change one project's names/date/timezone/currency/language, switch between both, and confirm the values persist after reload. Confirm the other project does not show the changed values.
3. As A, invite B's mailbox to project one. Open the invitation in B's separate profile, accept it, and confirm both A and B see the same project and owner membership. Confirm B cannot access project two or any identifier belonging to it by direct API request. Verify the invitation token does not log the recipient in: an existing session remains active, and if it belongs to a different email the app requires an explicit switch/sign-in to B before acceptance.
4. As A, invite C to project one, revoke the invitation, and confirm C cannot accept it. Create a fresh invitation to C and confirm a verified account with a different email cannot accept it; C can accept only after signing into the matching mailbox. Verify the invitation stops working after seven days using database time or a controlled test fixture, and verify reuse after acceptance is rejected.
5. Confirm the last remaining owner cannot leave. With A and B as owners, confirm one can leave and the remaining owner still has access. Confirm the remaining owner cannot leave until another owner joins.
6. Sign out and account-switch in the same profile. Confirm no prior account's projects, member list, invitations or pending invite token appears. Confirm invitation tokens are absent from URL/history after capture, are not in local/session storage, and never appear in Worker logs or referrer headers.
7. Inspect browser network and storage, Worker logs, and Auth/DB records for secret or token exposure. Measure the heaviest Worker request CPU time against the Cloudflare plan limit. Check browser console, direct navigation to `/planera` and `/konto`, narrow viewport layout, Swedish/English text, and private response `Cache-Control: no-store`. The anonymous private-route smoke test currently passes (401 plus `no-store` for profile and project listing). A Cloudflare GraphQL sample tagged `isPreview=1` and `previewSlug=feat-etapp-01-auth-wedding-projects` returned 9 invocations in the sample window, 0 errors, and a maximum observed `cpuTime` of 5,708 µs (5.708 ms). The sample includes static/auth-preflight requests; it does not yet include authenticated project operations. The account's effective CPU limit is not confirmed, so this is preliminary evidence, not the final limit comparison.

Record each case as pass/fail with timestamp, preview commit, browser/version and non-personal evidence. If any security case fails, do not accept or merge. Remove synthetic test accounts/data after evidence is recorded, without deleting shared project data before its audit is complete.

### Merge, production and scope gates

Product-owner acceptance of the preview and explicit merge approval are required before merge. Before launch, configure and verify automatic invitation emails in the test environment for A/B/C; keep test and production mail settings separate and do not enable paid services without approval. Production secrets/database/Auth must be provisioned as a separate environment, then deployment happens only from `main`. Apply/review production migration separately; never copy test data. After deployment verify account lifecycle, private API, project creation, sharing, RLS, last-owner handling and logs. Record implementation, tests, acceptance, merge, deployment and production verification separately. Stage #02 must not begin before stage #01 is merged and production-verified.

## Stage #00 — completed release record transferred from PR #1

**Status: MERGED — stage #00 complete.** The product owner accepted PR #1 head `21360d4062d4372ecc658f8a9b01bf699bbbd708` and authorized squash merge. GitHub confirmed merge commit `f0940de151f7491d1fbf63882a5d96941ea85c66`. This complete closeout is carried forward so later stages retain the test evidence and production state.

- **Scope delivered:** project foundation, approved graphic identity, bilingual responsive home page, language persistence, route shell, clearly labelled planning design preview, tests, documentation and CI/deployment configuration. The final design correction fixed the Swedish `Planeringsportalen` sidebar overflow, preserved the supplied centered seal SVG, localized page content/metadata/accessibility labels, and recorded the approved Neon direction for future stages.
- **Automated verification on the accepted head:** GitHub Actions [49271404356](https://github.com/NIN-9/wedlumi/actions/runs/49271404356) passed. Local typecheck, lint, build, 4 unit tests, and 22 Chromium Playwright tests passed. E2E covered direct routes, both languages, language switching, overflow at 320/375/390/768/1024/1440 px, console errors and seal centering.
- **Preview evidence:** Cloudflare Preview build `2e211d3c-87d1-4b4a-9d1f-cdfd7f4b4582` succeeded for the accepted head. Branch URL: `https://feat-etapp-00-foundation-wedlumi.nin9.workers.dev`; deployment `363a85d1-7c85-45fa-a52e-19ffc97da5a1`, unique URL `https://363a85d1-wedlumi.nin9.workers.dev`. Visual review screenshots are linked in the [stage #00 review collection](https://github.com/NIN-9/wedlumi/blob/21360d4062d4372ecc658f8a9b01bf699bbbd708/docs/visual-review/etapp-00/README.md) and came from the local production build, not Cloudflare.
- **Live-preview limitation:** the Cloud environment could not open `workers.dev` (`net::ERR_TUNNEL_CONNECTION_FAILED`; host outside outbound allowlist). The deployment metadata matched the accepted SHA, but live preview content was not verified from that environment.
- **Production release:** main CI [49278597462](https://github.com/NIN-9/wedlumi/actions/runs/49278597462) passed. Cloudflare production build `7751c7b6-cf21-44ec-8662-ee8a081f2d24` succeeded for the main merge SHA; deployment `382a0b83-c748-471b-9565-fa9cbdc21f76`, version `a4d7238c-7c52-430c-902a-bfc56bfadbef`, received 100% of traffic at `https://wedlumi.nin9.workers.dev`. On 2026-12-14, the product owner confirmed six production checks: home, planning portal, language switching/persistence, direct links, accepted design and mobile layout. Assistant verified GitHub and Cloudflare deployment metadata; direct browser verification from the assistant environment was unavailable.
- **Operations and boundaries:** `main` is the production branch; production command is `npx wrangler deploy`. No paid service was enabled by #00. The product owner selected Neon PostgreSQL for Wedlumi because Supabase free-project capacity was exhausted. Stage #00 itself had no Neon integration, credentials or migrations. Livskoll and Framtal were not changed.

Stage #01 does not change Livskoll or Framtal. The prior #00 live-preview limitation and production-owner acceptance are recorded separately and must not be conflated.
