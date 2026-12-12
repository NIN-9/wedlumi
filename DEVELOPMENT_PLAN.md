# Development plan

## Current stage #00

**Scope:** project foundation, approved graphic identity, bilingual responsive home page, language persistence, route shell, clearly labelled planning portal design preview, tests, documentation and CI/deployment configuration.

**Starting point:** latest fetched `origin/main`, commit `ba4c234f12f829effb8c19a36193ab069be7da3c`.

**Feature branch:** `feat/etapp-00-foundation`.
**Current stage status:** `BLOCKED` pending a verified Cloudflare PR preview. PR #1 is open with the documentation follow-up pushed. GitHub Actions passed on the preceding implementation head; checks for the documentation-only follow-up have not appeared yet. No merge or production deployment is authorized.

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

Read-only inspection of the Workers Builds configuration confirmed the GitHub repository, production branch `main`, auto-build enabled, PR previews enabled, root directory `/`, build command `npm run build`, production deploy command `npx wrangler deploy` and preview deploy command `npx wrangler preview`. `wrangler.jsonc` targets the `wedlumi` Worker with static assets in `dist`, SPA fallback and Workers.dev preview URLs. The current Worker inventory reports a dashboard-template deployment with no static assets; it is not the stage #00 app and was not changed.

Workers Builds reports PR previews enabled and the Wrangler config enables Workers.dev preview URLs. The current PR has not produced a build or preview, so this remains an infrastructure blocker. The repository owner needs to investigate the missing PR trigger in Cloudflare and provide a preview that tracks the current PR head. Verify that the preview is separate from production. Feature builds must not deploy the `wedlumi` production worker.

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
| `XDG_CONFIG_HOME=/tmp/wedlumi-cloudflare-config npx wrangler deploy --dry-run` | Passed; Wrangler accepted the Workers Static Assets configuration and read the built asset directory. No deployment was performed. |
| Rendered UI review | Home and planning preview inspected at 1440 px and 390 px. No clipping or overflow observed. |

GitHub Actions passed on the implementation head `dcbdd820fdae1f24a7dce3e11644989f0f461739`. No check run has appeared yet for the documentation-only follow-up. The live Cloudflare PR preview remains unverified.

## Pull request and preview status

- PR #1 targets `main`: https://github.com/NIN-9/wedlumi/pull/1.
- GitHub Actions CI passed on the preceding implementation head `dcbdd820fdae1f24a7dce3e11644989f0f461739`; no run has appeared yet for the documentation-only follow-up.
- Workers Builds configuration reports PR previews enabled and uses `npx wrangler preview`, but Cloudflare has not created a build or preview for this PR. Its build list still contains only the initial failed `main` build; there is no preview record.
- Local `wrangler whoami` reports that this environment is not authenticated, so it cannot create a separate preview from the CLI. No production deployment was attempted.

Before stage #00 can be marked ready to merge, the repository owner needs to resolve why the configured Cloudflare PR preview was not triggered, then verify a preview for the current PR head. Do not merge without explicit product-owner approval.

## Cost and external services

No paid service is enabled. No Supabase, Resend, domain, production secret, database or authentication service is configured in this stage. Do not change unrelated Cloudflare resources or existing project infrastructure.
