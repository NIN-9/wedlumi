# Development plan

## Current stage #00

**Scope:** project foundation, approved graphic identity, bilingual responsive home page, language persistence, route shell, clearly labelled planning portal design preview, tests, documentation and CI/deployment configuration.

**Starting point:** latest fetched `origin/main`, commit `ba4c234f12f829effb8c19a36193ab069be7da3c`.

**Feature branch:** `feat/etapp-00-foundation`.
**Current stage status:** `BLOCKED` pending a verified Cloudflare PR preview. PR #1 is open. The product owner reported CI passed on head `65c8ccb1b6c0923180723294cc60761ff4bd9a11` (run `49014658173`). No merge or production deployment is authorized.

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

Read-only inspection of the Workers Builds configuration confirmed the GitHub repository, production branch `main`, auto-build enabled, PR previews enabled, root directory `/`, build command `npm run build`, production deploy command `npx wrangler deploy` and preview deploy command `npx wrangler preview`. Current Cloudflare API state shows the `wedlumi` Worker, its production trigger scoped only to `main`, a Wedlumi-labelled build token, no Preview records and only the original failed `main` build. No Livskoll or Framtal resources were changed. `wrangler.jsonc` targets the `wedlumi` Worker with static assets in `dist`, SPA fallback, Workers.dev preview URLs and the current `previews` configuration block.

Wrangler is pinned to 4.173.1, above the 4.135.0 minimum required for Worker Previews. Its installed CLI includes `wrangler preview`; `wrangler.jsonc` now declares `"previews": {}`. The Cloudflare Builds configuration already reports PR previews enabled and uses `npx wrangler preview`, with `main` and `npx wrangler deploy` retained for production. The current PR had not produced a preview before this config update. Push the config change on the existing feature branch, then confirm Cloudflare creates a Preview for the resulting PR head. Verify that the preview is distinct from production and test the requested routes and responsive states. Feature builds must not deploy the production Worker.

References: [Worker Previews setup](https://developers.cloudflare.com/workers/previews/get-started/), [Workers Builds branch configuration](https://developers.cloudflare.com/workers/ci-cd/builds/build-branches/), and the installed Wrangler 4.173.1 `config-schema.json` and `wrangler preview --help` output. The docs endpoint was unavailable from this environment; the configuration block and command support were verified against the installed package.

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
| `XDG_CONFIG_HOME=/tmp/wedlumi-cloudflare-config npx wrangler deploy --dry-run` | Passed after adding `previews`; Wrangler accepted the config and packaged 29 assets. No deployment was performed. |
| Rendered UI review | Home and planning preview inspected at 1440 px and 390 px. No clipping or overflow observed. |

GitHub Actions passed on `65c8ccb1b6c0923180723294cc60761ff4bd9a11` (run `49014658173`), as reported by the product owner. CI for the new Preview config commit must be verified after push. The live Cloudflare PR preview remains unverified.

## Pull request and preview status

- PR #1 targets `main`: https://github.com/NIN-9/wedlumi/pull/1.
- CI passed on the incoming head `65c8ccb1b6c0923180723294cc60761ff4bd9a11` in run `49014658173`; verify CI for the new head after push.
- Workers Builds reports PR previews enabled, uses `npx wrangler preview`, and keeps its production trigger on `main` with `npx wrangler deploy`. Before this update, no PR Preview existed and only the original failed `main` build was recorded.
- Local Wrangler is not authenticated, so it cannot directly create a Preview from this environment. Workers Builds must create the Preview on the pushed PR update. No production deployment was attempted.

Before stage #00 can be marked ready to merge, verify a Cloudflare Preview for the new PR head, then validate the live site. If no Preview is created, the repository owner must investigate the Workers Builds PR event/Preview integration and confirm the Wedlumi build token has the required access. Do not merge without explicit product-owner approval.

## Cost and external services

No paid service is enabled. No Supabase, Resend, domain, production secret, database or authentication service is configured in this stage. Do not change unrelated Cloudflare resources or existing project infrastructure.
