# Changelog

## Unreleased — Etapp #01

- Add a same-origin Cloudflare Worker API and static asset binding for auth and private project operations.
- Integrate pinned Neon Auth `@neon/auth@0.8.2` and Neon serverless driver `@neondatabase/serverless@1.2.2`.
- Add email/password registration and login, required verification, sign-out, OTP password reset and localized account screens.
- Add PostgreSQL migrations for profiles, weddings, multi-owner memberships and email-bound invitations with hashed tokens. `0002` preserves applied migration `0001` and corrects Auth column grants, member-list authorization, profile creation, invitation expiry/re-invite handling and token hashing.
- Enforce forced RLS, least-privilege database roles, transaction-local verified identity, server-side membership checks and last-owner protection.
- Add project creation, editing, switching, member view, invitation creation/acceptance/revocation and leaving a project.
- Add test/preview configuration examples and a guard against deploying production from a feature branch.
- Update product, architecture, security, roadmap, development plan and contributor documentation for stage #01; transfer the complete stage #00 release closeout from PR #1.
- Apply migrations `0001_shared_wedding_projects.sql` and `0002_auth_and_membership_corrections.sql` to the Neon test branch. No production migration or deployment was performed.
- Add pure regression tests for canonical invitation hashing, token-storage projection, Auth allowlisting/content types, redirect validation, session expiry, multiple `Set-Cookie` headers and exact preview DB targeting.
- Add `tests/db/rls.integration.sql` and an opt-in runtime-role concurrency script for duplicate invitations and concurrent owner departure.
- Restore stage #00 bilingual home-copy and seal-centering browser assertions. Replace portal design-preview assertions with private-route/account checks because `/planera` now requires authentication.

Correction validation: typecheck, lint, Vitest (24 tests), production build and Playwright Chromium (24 tests) passed. The added authenticated UI mock confirms the copy action remains usable after the required invite-email field is reset. Neon test-branch functions/RLS checks passed with disposable fixtures for A/B sharing, C isolation, preferred profile names, expired invitations, re-invitation, unique active invites and concurrent last-owner exit. GitHub Actions run `49296779141` passed for PR head `6d8db74dd5ca1119ee137d2686513ed14f74007e`.

Live Preview check on 2026-12-14: stable branch URL returned HTTP 200 in shell and the shared browser loaded Wedlumi. Cloudflare Preview deployment #5 (`434bedd8-49d6-4540-ba2a-f58cc4036df5`) reports the exact PR-head SHA and tag `6d8db74`. Its isolated test bindings are configured; the runtime password and cookie secret are secret Preview bindings and were not printed. Anonymous `/api/profile` and `/api/weddings` returned 401 with `Cache-Control: no-store`. The active Cloud environment has restricted egress with the package-manager preset and only the stable Preview hostname added.

Preliminary Cloudflare CPU sample: a GraphQL query filtered to `isPreview=1` and `previewSlug=feat-etapp-01-auth-wedding-projects` returned 9 invocations in the sample window, 0 errors and a maximum `cpuTime` of 5,708 µs (5.708 ms). These were static/Auth-preflight requests; authenticated project operations have not yet been measured, and the account's effective CPU limit is unconfirmed. The first telemetry request was stopped by the automatic approval-review usage limit; the query succeeded after the limit window passed.

Accounts A and B have completed signup and email verification. Read-only Neon test-branch checks confirm distinct user IDs; B has an active session, while A currently has none. Both have app profiles and one wedding membership, but no shared project membership yet. The user handled passwords and verification codes; none were recorded. Sign-in/reset flows, invite acceptance, authenticated API behavior and Account C remain pending. The separate shared-desktop browser remains inaccessible, so the owner is continuing through separate browser contexts. These database checks do not substitute for browser acceptance. PR #2 stays draft and `BLOCKED`; no merge or production deployment is authorized.

Preview review screenshot showed the invite-create submit control could be confused with the separate copy action, and the two areas nearly overlapped. The fix changes the create label, styles the copy action as a separate prominent button, adds spacing, and selects the link for manual copying if browser clipboard access is unavailable. Typecheck, lint, Vitest (24 tests), production build and Playwright Chromium (24 tests) pass. Commit `c115fea` is on PR #2 and the stable Preview serves its JS/CSS bundle. On 2026-12-18, however, anonymous `/api/profile` returned HTTP 503 `service_not_configured`; Preview Auth/API acceptance remains blocked pending repair of the feature-only test bindings. A screen still showing the old underlined copy link needs a hard refresh.

## Completed — Etapp #00 closeout transferred

PR #1 accepted head `21360d4062d4372ecc658f8a9b01bf699bbbd708` was merged as `f0940de151f7491d1fbf63882a5d96941ea85c66`. The accepted revision passed GitHub Actions `49271404356`, including 22 Chromium E2E checks. Cloudflare production deployment `382a0b83-c748-471b-9565-fa9cbdc21f76` / version `a4d7238c-7c52-430c-902a-bfc56bfadbef` receives 100% of traffic at `https://wedlumi.nin9.workers.dev`. On 2026-12-14, the product owner confirmed production checks for the home page, portal, language switching/persistence, direct links, accepted design and mobile layout. The assistant verified GitHub and deployment metadata; direct browser access from that environment was unavailable. No paid service was enabled by #00. The detailed implementation, CI/preview evidence and production state are in `DEVELOPMENT_PLAN.md`.
