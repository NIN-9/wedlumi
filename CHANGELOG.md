# Changelog

## Unreleased — Etapp #01

- Add a same-origin Cloudflare Worker API and static asset binding for auth and private project operations.
- Integrate pinned Neon Auth `@neon/auth@0.8.2` and Neon serverless driver `@neondatabase/serverless@1.2.2`.
- Add email/password registration and login, required verification, sign-out, OTP password reset and localized account screens.
- Add PostgreSQL migration for profiles, weddings, multi-owner memberships and email-bound, expiring invitations with hashed tokens.
- Enforce forced RLS, least-privilege database roles, transaction-local verified identity, server-side membership checks and last-owner protection.
- Add project creation, editing, switching, member view, invitation creation/acceptance/revocation and leaving a project.
- Add test/preview configuration examples and a guard against deploying production from a feature branch.
- Update product, architecture, security, roadmap and contributor documentation for stage #01.
- Apply migration `0001_shared_wedding_projects.sql` to the Neon test branch. No production migration or deployment was performed.

Local validation observed: TypeScript, ESLint, 4 Vitest tests, 14 Playwright Chromium tests with an anonymous Auth-session mock, Vite production build and Wrangler deploy dry-run passed. Worker CPU, isolated live preview, email delivery and two-account browser acceptance remain outstanding. A read-only catalog review confirmed role attributes and no runtime role password is configured. GitHub Actions run `49289558873` passed for commit `4314abcfb885180cdf4c4965e26f798266707049`, and Cloudflare deployed the branch preview at `https://85acd845-wedlumi.nin9.workers.dev`; live checks from this workspace are blocked by its outbound proxy (`CONNECT tunnel failed, response 403`). This stage is not merged, deployed to production or production-verified.
