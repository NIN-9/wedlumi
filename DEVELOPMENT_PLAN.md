# Development plan

## Current stage #00

**Scope:** project foundation, approved graphic identity, bilingual responsive home page, language persistence, route shell, clearly labelled planning portal design preview, tests, documentation and CI/deployment configuration.

**Starting point:** latest fetched `origin/main`, commit `ba4c234f12f829effb8c19a36193ab069be7da3c`.

**Feature branch:** `feat/etapp-00-foundation`.
**Current stage status:** `BLOCKED` pending live browser verification of the Cloudflare Preview. PR #1 is open. The active Preview deployment and GitHub Actions both pass for the verified branch revision. No merge or production deployment is authorized.

## Read-only reference review

The available private `NIN-9/livskoll` repository was reviewed without changes. Its `AGENTS.md`, `DEVELOPMENT_PLAN.md`, architecture and security documents reinforce the value of starting from current `main`, keeping one feature per PR, verifying the actual Cloudflare preview, recording automated versus live checks separately, using `npm ci` on Node 24, and not presenting planned features as available. Those practices are reflected here. Its Supabase/session/cache patterns are future design references only and were not copied into stage #00.

The available private `NIN-9/framtal` default branch contains only a short README and `.gitignore`; no application code or development process was available to reuse. Neither reference repository was modified.

## Local commands

```sh
npm ci
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install --with-deps chromium
npm run test:e2e
```

Visual review must include the home page and portal preview at 320, 375, 390, 768 and 1440 CSS pixels. Confirm direct routes, language persistence, keyboard focus, absence of horizontal overflow and browser-console errors. Record actual commands and results in the PR and stage report.

## GitHub Actions

Workflow `.github/workflows/ci.yml` runs `npm ci`, type checking, lint, Vitest, Playwright Chromium and production build for pull requests and pushes to `main`. Playwright installs its pinned Chromium browser in CI. The workflow does not deploy production.

## Cloudflare Workers Builds

Workers Builds is connected to the Wedlumi GitHub repository, with production branch `main`, auto-build and PR previews enabled, root `/`, build command `npm run build`, production command `npx wrangler deploy` and preview command `npx wrangler preview`. The production trigger still targets only `main`. The feature branch Preview is now registered and deployed. The Worker subdomain settings are `enabled: false` and `previews_enabled: true`, which exposes Preview URLs while leaving the production workers.dev route off. No Livskoll or Framtal resources were changed. `wrangler.jsonc` targets the `wedlumi` Worker with static assets in `dist`, SPA fallback, Workers.dev preview URLs and the current `previews` configuration block.

Wrangler is pinned to 4.173.1, above the 4.135.0 minimum required for Worker Previews. Its installed CLI includes `wrangler preview`; `wrangler.jsonc` declares `"previews": {}`. A no-op commit on the existing feature branch triggered the Cloudflare Preview build. The Preview URL is `https://feat-etapp-00-foundation-wedlumi.nin9.workers.dev`; at the latest verified snapshot, build and deployment metadata matched commit `0bb5b6c3e614dc15c71a72b2520c2761e004373f`. Branch auto-build remains enabled. The Cloud browser could not load the URL because the environment returned `net::ERR_TUNNEL_CONNECTION_FAILED`; do not treat deployment metadata as a substitute for live page verification. Feature builds must not deploy the production Worker.

References: [Worker Previews setup](https://developers.cloudflare.com/workers/previews/get-started/), [Workers Builds branch configuration](https://developers.cloudflare.com/workers/ci-cd/builds/build-branches/), and the installed Wrangler 4.173.1 `config-schema.json` and `wrangler preview --help` output. The docs site could not be fetched in this network-restricted environment; configuration and CLI support were verified against the installed package. Preview URLs are public unless access control is configured.

Production settings: branch `main`; build `npm run build`; deploy `npx wrangler deploy`; root `/`. Do not merge to resolve the existing initial `package.json` failure on `main`. Production code deployment is allowed only after an accepted merge. After merge, verify the deployment and direct routes on `https://wedlumi.nin9.workers.dev`.

## Completion gates

Record implementation, automated tests, rendered UI review, PR preview, owner acceptance, merge, production deployment and production verification separately. Use only `BLOCKED`, `AWAITING ACCEPTANCE`, `READY TO MERGE` and `MERGED`, as defined in `AGENTS.md`. Stage #01 cannot start until #00 is merged and production-verified.

## Local verification

| Check | Result |
| --- | --- |
| `npm ci` | Passed; lockfile installation completed. npm warned that the esbuild and workerd install scripts were not approved in this environment. |
| `npm run typecheck` | Passed. |
| `npm run lint` | Passed. |
| `npm test` | Passed: 3 unit tests. |
| `npm run build` | Passed. |
| `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm run test:e2e` | Passed: 12 Chromium tests against Vite's production preview server. Covers direct routes, language persistence, keyboard focus, and no horizontal overflow at 320, 375, 390, 768 and 1440 px in Swedish and English. |
| `npx wrangler --version` | Passed: 4.173.1, above the 4.135.0 Worker Previews minimum. |
| `XDG_CONFIG_HOME=/tmp/wedlumi-cloudflare-config WRANGLER_HIDE_BANNER=true npx wrangler preview --help` | Passed; the installed CLI provides the current Preview command and options. A remote deployment cannot be created from this environment because Wrangler is not authenticated. |
| `XDG_CONFIG_HOME=/tmp/wedlumi-cloudflare-config WRANGLER_HIDE_BANNER=true npx wrangler deploy --dry-run` | Passed after adding `previews`; Wrangler accepted the config and packaged 29 assets. No deployment was performed. |
| Cloudflare Workers Builds Preview | Build `3f706953-856c-4b38-a3a0-051fdfed58ef` completed successfully for commit `80b8112a26abcf63c59578e2fe84f94c111d86f8`; logs and deployment annotation show the matching `80b8112` tag. |
| Preview address and source | `https://feat-etapp-00-foundation-wedlumi.nin9.workers.dev`; Worker Preview API lists an active URL and latest deployment for that branch/commit. Browser content check blocked by this environment's network tunnel. |
| Rendered UI review | Home and planning preview inspected at 1440 px and 390 px. No clipping or overflow observed. |

GitHub Actions passed on the Preview-updated commit `80b8112a26abcf63c59578e2fe84f94c111d86f8` in run `49017856466`. All workflow steps passed, including typecheck, lint, unit tests, production build and Playwright E2E (12 tests). The CI suite verifies local routes and responsive widths; live browser checks on the Cloudflare Preview remain blocked by outbound tunnel access from this environment.

## Pull request and preview status

- PR #1 targets `main`: https://github.com/NIN-9/wedlumi/pull/1.
- Last verified snapshot before this documentation update: `0bb5b6c3e614dc15c71a72b2520c2761e004373f`.
- Cloudflare Preview build `a57bc024-6e58-44aa-918c-cb6c8dfc7ff3` completed successfully. Its `build_trigger_metadata.commit_hash`, branch and `workers/tag` deployment annotation match that snapshot. Preview URL: https://feat-etapp-00-foundation-wedlumi.nin9.workers.dev.
- GitHub Actions run `49018066428` passed on the same snapshot; every Quality checks step passed, including Playwright E2E.
- Workers Builds remains configured for production branch `main` and `npx wrangler deploy`. The Worker subdomain setting keeps the production route disabled and enables Preview URLs only. No production deployment was attempted.
- The Cloud browser returned `net::ERR_TUNNEL_CONNECTION_FAILED` when opening the preview. The page could not be visually inspected or tested for home, `/planera`, direct navigation, language switching or responsive layout in this environment. No workaround was attempted.
- The Cloudflare Builds API labels the configured build token `wedlumi build token`; token permissions were not exposed for inspection. The Cloudflare Preview URL is public unless access control is configured.

Before stage #00 can be marked ready to merge, restore outbound access from the verification browser to the Preview URL (or run the requested live browser checks from an authorized environment), verify `/`, `/planera`, direct links, language switching and responsive widths, and record the results. Keep the production route disabled and do not merge without explicit product-owner approval.

## Cost and external services

No paid service is enabled. No database or authentication service is configured in this stage. Neon PostgreSQL and Neon Auth (Better Auth) are the approved future Wedlumi direction, but no Neon project, integration, dependency or credential is present. Resend, domain, production secrets and real user data are also absent. Do not change unrelated Cloudflare resources or existing project infrastructure.

## Stage #00 design and UX correction — 2026-12-12

This correction continues from the existing feature branch and PR #1, based on the approved brand profile 0.2. It replaces the former decorative hero collage, removes repeated English brand phrases, introduces the requested three product areas, and redesigns the portal as a wider application shell. No stage #01 features, external photography, generated illustrations, user data or new dependencies were added. Page metadata, visible copy and accessibility labels are now localized in the Swedish/English resource dictionaries. Translation-key parity is covered by a unit test.

The portal has desktop sidebar navigation and wrapping mobile navigation. A single shared notice explains the design-only state and synthetic content; future areas are visibly disabled. The screenshot set under `docs/visual-review/etapp-00/` was rendered from the local production build at 1440 × 1000 and 390 × 844 in both languages. These images are review artifacts, not screenshots from Cloudflare.

Local verification for this correction:

| Check | Result |
| --- | --- |
| `npm run typecheck` | Passed. |
| `npm run lint` | Passed. |
| `npm test` | Passed: 4 unit tests, including Swedish/English key parity and non-empty values. |
| `npm run build` | Passed. |
| `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm run test:e2e` | Passed: 19 Chromium tests. Covers full bilingual home and portal copy, translated metadata and accessibility labels, language switching, direct routes, primary navigation, keyboard focus, console errors, and no horizontal page overflow at 320, 375, 390, 768, 1024 and 1440 px. |
| Full-page screenshot review | Captured and reviewed for both main routes, both languages, desktop and mobile. The images are linked in the visual-review README. |

The Cloudflare Preview must be confirmed against the pushed current PR-head through the deployment metadata after this correction is pushed. Live page content remains unverified from this Cloud environment: its earlier browser attempt returned `net::ERR_TUNNEL_CONNECTION_FAILED`, and `workers.dev` is not present in the environment's outbound host allowlist. Do not treat local Playwright results or matching Cloudflare commit metadata as live browser verification.

**Current stage status: `BLOCKED`** pending live-preview checks on `/`, `/planera`, direct navigation, both language states and desktop/mobile layout from a browser environment with access to Workers.dev, followed by product-owner acceptance. Exact Cloudflare and GitHub results for the final pushed PR-head are recorded in the PR and delivery report. No merge or production deployment has been made, and stage #01 has not started.

## Etapp #00 — slutlig design- och arkitekturkorrigering — 2026-12-14

The Swedish portal sidebar overflow came from the long, unbreakable `Planeringsportalen` heading at 34 px inside a narrower desktop sidebar. Before the fix, the heading and sidebar content exceeded their own widths at 768, 1024 and 1440 px, even though the document itself did not overflow. The desktop title is now split into two localized lines; its accessible name and compact mobile presentation retain the complete phrase. Browser assertions measure the shell, sidebar, title, navigation, content headings and schedule rows individually.

The supplied seal SVG remains unchanged. Its concentric artwork is centered in its 400 × 400 viewBox. The image box now uses explicit center positioning and a 64% seal-field size; browser checks confirm the box center within one CSS pixel at 390, 768 and 1440 px. No print-specific stylesheet, browser print action, or application PDF export implementation was found. Print-media emulation of `/planera` was checked in Swedish and English at 320, 375, 390, 768, 1024 and 1440 px without document or component horizontal overflow.

The product owner selected Neon PostgreSQL for Wedlumi on 2026-12-14 because the available Supabase free projects are exhausted. Neon Auth (Better Auth) is the intended auth option. This is a future architecture decision only: stage #00 has no Neon integration, project, dependency, credentials, migrations, auth or database objects. `ARCHITECTURE.md`, `SECURITY.md`, `PRODUCT_SPEC.md`, `ROADMAP.md` and `README.md` record the decision and the stage #01 validation gates, including current official Neon/Workers compatibility checks, account lifecycle, server-side identity validation, safe per-transaction RLS context under pooling, least-privilege roles, two-account and negative authorization tests, cache clearing, separated environments, EU region preference and GDPR data minimization. Historic Supabase references about the separate Livskoll repository remain explicitly historical and are not the Wedlumi architecture.

Visual review artifacts were captured from the local production build for `/` and `/planera`, in Swedish and English, at 1440 × 1000, 768 × 1000 and 390 × 844. They are linked in `docs/visual-review/etapp-00/README.md` and are not Cloudflare captures.

Local verification after the correction:

| Check | Result |
| --- | --- |
| `npm run typecheck` | Passed. |
| `npm run lint` | Passed. |
| `npm test` | Passed: 4 unit tests. |
| `npm run build` | Passed. |
| `PLAYWRIGHT_BASE_URL=http://127.0.0.1:4175 PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm run test:e2e` | Passed: 22 Chromium tests against the local production build, including direct routes, both languages, component overflow at all six widths, browser errors and seal centering at mobile/tablet/desktop sizes. |
| Print-media layout emulation | Passed at all six widths for both languages; no application PDF-export feature exists. |
| Full-page screenshot review | Captured and inspected at desktop, tablet and mobile sizes for both routes and both languages. |

## Latest pushed verification snapshot

- Branch: `feat/etapp-00-foundation`; current verified code/doc revision: `bcdfc5b1e69d7e68a7b6f736c94180843a00e680`.
- PR #1 remains open and mergeable: https://github.com/NIN-9/wedlumi/pull/1.
- GitHub Actions run [49271119314](https://github.com/NIN-9/wedlumi/actions/runs/49271119314) passed on this head. Typecheck, lint, unit tests, production build, Playwright installation and E2E all completed successfully.
- Cloudflare Workers Builds build `15211466-9dee-4f26-ab4c-487c2780fa3f` completed successfully for this exact commit and `feat/etapp-00-foundation`, with `npm run build` and `npx wrangler preview`.
- Latest Preview deployment: `655c8562-3421-4a4e-b3c4-ff23cb45b878`, tag `bcdfc5b`, address https://655c8562-wedlumi.nin9.workers.dev. Branch Preview URL: https://feat-etapp-00-foundation-wedlumi.nin9.workers.dev. Cloudflare deployment metadata matches the pushed head; that metadata does not verify rendered page content.
- The Cloud browser environment cannot reach `workers.dev` (previous result: `net::ERR_TUNNEL_CONNECTION_FAILED`; the host is outside its outbound allowlist). Live checks of `/`, `/planera`, direct links, both language states and responsive layout therefore remain blocked. Local Playwright and local screenshots are not substitutes for that live check.

Keep delivery status `BLOCKED` until the actual Preview content is checked in a browser with Workers.dev access and product-owner acceptance is recorded. Production remains on `main` with `npx wrangler deploy`; no merge, production deployment, paid service activation, unrelated-resource change or stage #01 work has occurred.
