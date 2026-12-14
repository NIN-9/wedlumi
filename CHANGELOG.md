# Changelog

## Unreleased — Etapp #00

- Establish a responsive React, strict TypeScript and Vite application foundation.
- Add Swedish and English landing page content and persistent language switching.
- Add a labelled visual planning-portal preview and not-found routing.
- Include the supplied Wedlumi brand kit and local licensed font families.
- Add lint, unit and browser test structure, CI, Cloudflare Workers static-asset configuration and project documentation.
- Declare the current Wrangler Worker Previews configuration while preserving the `main` production branch and `npx wrangler deploy` production command.
- Trigger and deploy the Cloudflare Preview for the existing feature branch. Its URL and deployment metadata match the current revision; live browser verification remains blocked by this environment's network tunnel.
- Refine the home page and planning-portal preview against approved brand profile 0.2; localize interface copy, metadata and accessibility names; add translation-consistency and bilingual route checks.
- Add full-page desktop and mobile screenshots in Swedish and English under `docs/visual-review/etapp-00/` for product-owner review. These are local-build captures, not live-preview verification.
- Fix the Swedish planning-portal sidebar title overflow by preserving the full accessible/mobile title and using a localized two-line desktop title; add component-level overflow assertions at 320, 375, 390, 768, 1024 and 1440 px.
- Center and slightly enlarge the existing approved seal image without editing its SVG asset; add image-box centering assertions at mobile, tablet and desktop widths.
- Add full-page tablet screenshots for both pages and languages; document that no print-specific CSS or PDF export feature exists and that print-media layout emulation was checked at all required widths.
- Record the product owner's 2026-12-14 decision to use Neon PostgreSQL for Wedlumi, with Neon Auth (Better Auth) pending stage #01 validation. No Neon project, integration, dependency or paid service was added.
- Cloudflare Preview build `15211466-9dee-4f26-ab4c-487c2780fa3f` and deployment `655c8562-3421-4a4e-b3c4-ff23cb45b878` succeeded for revision `bcdfc5b1e69d7e68a7b6f736c94180843a00e680`; GitHub Actions run `49271119314` passed on the same revision. Live page content remains unverified because this browser environment cannot reach Workers.dev.

This work is not merged, deployed or production-verified until those events are separately confirmed.
