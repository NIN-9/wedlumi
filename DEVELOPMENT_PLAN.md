# Development plan

## Current stage #00

**Scope:** project foundation, approved graphic identity, bilingual responsive home page, language persistence, route shell, clearly labelled planning portal design preview, tests, documentation and CI/deployment configuration.

**Starting point:** latest fetched `origin/main`, commit `ba4c234f12f829effb8c19a36193ab069be7da3c`.

**Feature branch:** `feat/etapp-00-foundation`.
**Current stage status:** `BLOCKED` at remote delivery. Implementation and local verification are complete; the GitHub integration must be granted repository write access before a PR and Cloudflare preview can be created. No merge or production deployment is authorized.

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

Configure Cloudflare Workers Builds branch/PR builds to produce a separate preview deployment. The Wrangler config enables Workers.dev preview URLs. Verify in Cloudflare that each PR preview tracks the current PR head and that its URL/deployment is separate from production. Feature builds must not deploy the `wedlumi` production worker. Exact dashboard controls can vary by current Cloudflare account UI; if they require owner access, the owner must enable PR previews for the repository and share the preview URL for verification.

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

The GitHub Actions result and live Cloudflare PR preview remain separate checks and are recorded after the pull request is available.

## Remote delivery blocker

The local commit is complete, but `git push -u origin feat/etapp-00-foundation` was denied with HTTP 403 for GitHub login `NIN-9`. The GitHub API also denied creation of the Git tree with HTTP 403 (`Resource not accessible by integration`). No remote feature branch or pull request was created. Add `NIN-9/wedlumi` to the connected GitHub installation's repository access, then verify permission and push this branch. GitHub Actions and the PR-specific Cloudflare preview have not run.

## Cost and external services

No paid service is enabled. No Supabase, Resend, domain, production secret, database or authentication service is configured in this stage. Do not change unrelated Cloudflare resources or existing project infrastructure.
