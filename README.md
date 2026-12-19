# Wedlumi

Wedlumi is a wedding planning platform in development. Its product direction is to bring private planning, invitations and a personal wedding website together while leaving room for different cultures and ways of celebrating.

## Current scope: Etapp #01

The application includes a bilingual landing page and a private `/planera` portal backed by Neon Auth and Neon PostgreSQL. Accounts support email verification and password reset. Verified users can create projects, update project settings, invite another owner by email-bound link, accept/revoke invitations and leave a project when another owner remains. Events, guests, RSVP, budgets, tasks and public wedding pages are future stages.

## Local development

Requirements: Node.js 24 LTS or later supported release, npm 11, and Git.

```sh
npm ci
cp .dev.vars.example .dev.vars
npm run dev
```

Fill `.dev.vars` only with test environment values supplied through an approved secret manager. Never commit it. The Worker dev server uses local origin `http://localhost:8787`; use the Cloudflare-compatible Wrangler workflow described in `DEVELOPMENT_PLAN.md` when exercising Worker routes.

## Quality checks

```sh
npm run typecheck
npm run lint
npm test
npm run build
npx wrangler deploy --dry-run
```

The existing Playwright suite covers the foundation UI. Stage #01 acceptance also requires real browser checks against the isolated Cloudflare preview and Neon test branch; see `DEVELOPMENT_PLAN.md`.

## Data and deployment

Neon PostgreSQL stores project data. Neon Auth handles accounts. The Worker is the only data API and uses RLS with a transaction-local, server-verified identity. The first schema is in `migrations/0001_shared_wedding_projects.sql`. Runtime credentials and Auth cookie secrets must be provisioned separately for local, preview and production environments. `.env.example` and `.dev.vars.example` are templates only.

`npm run deploy` refuses to deploy unless the current branch is `main`. PR previews must use a separate test environment. Do not deploy production without an accepted merge and explicit product-owner approval.

## Project documents

- [AGENTS.md](AGENTS.md) — required branch, review and release process
- [PRODUCT_SPEC.md](PRODUCT_SPEC.md) — agreed scope
- [ARCHITECTURE.md](ARCHITECTURE.md) — services, schema and deployment boundaries
- [SECURITY.md](SECURITY.md) — trust boundaries and verification requirements
- [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) — brand assets, tokens and design direction
- [DEVELOPMENT_PLAN.md](DEVELOPMENT_PLAN.md) — setup, checks and acceptance protocol
- [ROADMAP.md](ROADMAP.md) — staged capabilities
- [CHANGELOG.md](CHANGELOG.md) — proposed changes
