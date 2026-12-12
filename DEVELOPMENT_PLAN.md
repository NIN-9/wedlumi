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

Wrangler is pinned to 4.173.1, above the 4.135.0 minimum required for Worker Previews. Its installed CLI includes `wrangler preview`; `wrangler.jsonc` now declares `"previews": {}`. The Cloudflare Builds configuration already reports PR previews enabled and uses `npx wrangler preview`, with `main` and `npx wrangler deploy` retained for production. The config change was pushed on the existing feature branch, but Cloudflare still has not registered a Preview or a build for the PR. The live preview and route checks are blocked on the Workers Builds integration. Feature builds must not deploy the production Worker.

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
| Rendered UI review | Home and planning preview inspected at 1440 px and 390 px. No clipping or overflow observed. |

GitHub Actions passed on the Preview configuration commit `d77124103317ef0807c05ff9026a19ba392bda94` in run `49015964914`. All workflow steps passed, including typecheck, lint, unit tests, production build and Playwright E2E. A later documentation-only status update is being pushed separately. No Cloudflare PR preview exists, so live route and visual checks remain unverified.

## Pull request and preview status

- PR #1 targets `main`: https://github.com/NIN-9/wedlumi/pull/1.
- Preview configuration commit: `d77124103317ef0807c05ff9026a19ba392bda94`.
- GitHub Actions run `49015964914` passed on that commit; the Quality checks job reports all steps successful, including Playwright E2E.
- Workers Builds reports PR previews enabled and uses `npx wrangler preview`; production is still `main` with `npm run build` and `npx wrangler deploy`. After the feature-branch push, Cloudflare still listed zero Preview records and only the original failed `main` build. The registered production trigger still includes only `main`.
- The Cloudflare Builds API labels its configured build token `wedlumi build token`; token permissions were not exposed for inspection. Confirm the dashboard is not using a Livskoll token and that the Wedlumi build token can run a Preview.
- Local Wrangler is not authenticated, so it cannot directly create a Preview. A temporary empty Wedlumi Preview record created during diagnostics was deleted before any deployment; the current Preview list is empty. No production deployment was attempted.

Before stage #00 can be marked ready to merge, the repository owner must inspect the Cloudflare Workers Builds PR event/Preview integration for this repository, verify the Wedlumi build token has Preview access, and trigger or restore Preview creation for commit `d77124103317ef0807c05ff9026a19ba392bda94`. Then record its URL and verify `/`, `/planera`, direct links, language switching and responsive widths. Do not merge without explicit product-owner approval.

## Cost and external services

No paid service is enabled. No Supabase, Resend, domain, production secret, database or authentication service is configured in this stage. Do not change unrelated Cloudflare resources or existing project infrastructure.
