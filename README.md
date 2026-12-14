# Wedlumi

Wedlumi is a wedding planning platform in development. Its product direction is to bring planning, invitations and a personal wedding website together while leaving room for different cultures and ways of celebrating.

## Etapp #00

This repository contains the technical foundation, responsive public landing page, Swedish and English language switching, and a clearly marked visual sketch of the future planning portal. The portal preview uses synthetic copy only. It has no accounts, persistence, planning data, guests, RSVP, budget or active product controls.

## Local development

Requirements: Node.js 24 LTS or later supported release, npm 11, and Git.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. The page starts in Swedish unless an earlier language choice is stored in this browser.

## Quality checks

```sh
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install --with-deps chromium
npm run test:e2e
```

The Playwright suite covers direct navigation, language switching and storage, not-found routing, keyboard focus, component-level horizontal overflow at 320, 375, 390, 768, 1024 and 1440 pixels, and seal-image centering.

## Cloudflare

Cloudflare Workers Builds is connected to this repository. The intended settings are documented in [DEVELOPMENT_PLAN.md](DEVELOPMENT_PLAN.md). `wrangler.jsonc` serves the Vite `dist` output as static assets, applies an SPA fallback for direct routes, and declares Worker Preview configuration. Use the `npx wrangler preview` build command for branch previews. Deploy production only from `main` after an accepted merge; preview deployments must not replace production.

The product owner selected Neon PostgreSQL for future Wedlumi data, with Neon Auth (Better Auth) as the intended auth option pending technical validation in stage #01. There is no Neon project or integration in stage #00; see [ARCHITECTURE.md](ARCHITECTURE.md) and [SECURITY.md](SECURITY.md).

## Project documents

- [AGENTS.md](AGENTS.md) — required branch, review and release process
- [PRODUCT_SPEC.md](PRODUCT_SPEC.md) — agreed scope and known gaps
- [ARCHITECTURE.md](ARCHITECTURE.md) — application and planned data architecture
- [SECURITY.md](SECURITY.md) — current controls and future security requirements
- [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) — brand assets, tokens and design direction
- [DEVELOPMENT_PLAN.md](DEVELOPMENT_PLAN.md) — current implementation and delivery checks
- [ROADMAP.md](ROADMAP.md) — staged product roadmap and milestones
- [CHANGELOG.md](CHANGELOG.md) — shipped and proposed changes

## Brand assets and fonts

The approved version 0.2 wordmark, ivory wordmark, monogram, seal and PNG companions are stored in `public/brand/`. The assets were copied from the supplied brand kit without alterations. The SVGs were checked for external resources and executable script content. The bundled Cormorant Garamond, Baskervville and Source Sans 3 font packages declare the SIL Open Font License 1.1; their package license files are in `node_modules/@fontsource/` after installation.

## Status

No authentication, database, domain, email service, paid service or production deployment is configured in this stage. A feature branch is not production-ready until checks, preview review, product-owner acceptance, merge and production verification have each been recorded separately.
