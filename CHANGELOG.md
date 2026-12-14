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

Correction validation: typecheck, lint, Vitest (24 tests), production build and Playwright Chromium (23 tests) pass. Neon test-branch functions/RLS checks passed with disposable fixtures for A/B sharing, C isolation, preferred profile names, expired invitations, re-invitation, unique active invites and concurrent last-owner exit. These DB checks do not substitute for real Auth signup/session/browser/email acceptance. The preview runtime role still has no password. Preview email/Auth acceptance, Cloudflare CPU measurement and latest remote preview verification remain outstanding. No merge or production deployment is authorized.

## Completed — Etapp #00 closeout transferred

PR #1 accepted head `21360d4062d4372ecc658f8a9b01bf699bbbd708` was merged as `f0940de151f7491d1fbf63882a5d96941ea85c66`. The accepted revision passed GitHub Actions `49271404356`, including 22 Chromium E2E checks. Cloudflare production deployment `382a0b83-c748-471b-9565-fa9cbdc21f76` / version `a4d7238c-7c52-430c-902a-bfc56bfadbef` receives 100% of traffic at `https://wedlumi.nin9.workers.dev`. On 2026-12-14, the product owner confirmed production checks for the home page, portal, language switching/persistence, direct links, accepted design and mobile layout. The assistant verified GitHub and deployment metadata; direct browser access from that environment was unavailable. No paid service was enabled by #00. The detailed implementation, CI/preview evidence and production state are in `DEVELOPMENT_PLAN.md`.
