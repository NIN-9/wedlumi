# Wedlumi product specification

## Product direction

Wedlumi is intended to accompany a couple from early planning and save the date through their celebration and thank-you notes. It brings a private planning portal, a personal wedding website and an individually addressed guest portal into one product, with shared access rules and data.

The product should support different relationship structures, cultures, languages, traditions and celebration formats. A wedding may span any number of days, events and venues and include multiple project members.

**Swedish message:** Ert bröllop. På ert sätt.
**English message:** Your wedding. Your way.

Supporting messages are “Because love has no template”, “It all starts with a promise” and “One love. Many moments.”

## Product areas

1. Private planning portal for a shared project.
2. Personal wedding website with only expressly published information.
3. Guest portal for individual invitations and RSVPs.

Longer-term capabilities include multi-day plans, guests and invitation groups, event-specific guest access, invitations and individual responses, budgets, tasks, suppliers, accommodation, transport, seating, meals and wedding materials.

## Stage #00 scope

The first stage establishes React, TypeScript strict mode, Vite, React Router, npm, semantic CSS tokens, i18next, ESLint, Vitest, Playwright, GitHub Actions and Cloudflare Workers static assets. It delivers a responsive bilingual landing page, persistent language choice, basic routes, an accessible future-portal shell, a labelled visual preview using synthetic copy, favicon, error route and project documentation.

No accounts, authentication, wedding projects, operational database, guests, invitations, RSVP, budget, tasks, suppliers, accommodation, transport or other future module is implemented. No pilot-project detail is hardcoded. The existing save-the-date website does not need replacing.

The product owner selected Neon PostgreSQL for future Wedlumi data on 2026-12-14; Neon Auth (Better Auth) is the intended authentication option pending compatibility validation. This is a future architecture decision only: stage #00 has no Neon project, integration, dependencies, credentials, or database objects. See [ARCHITECTURE.md](ARCHITECTURE.md) and [SECURITY.md](SECURITY.md) for the stage #01 validation and security requirements.

## Pilot and MVP direction

The intended pilot is a private multi-day celebration with a welcome gathering, ceremony, dinner, party, brunch, accommodation and transport. Guest eligibility can differ by event, including children attending the ceremony but not later events. These are requirements for later stages and must not be used as public preview data or hardcoded product rules. Private pilot dates, locations and identities are intentionally omitted from this repository's public-facing artifacts.

The longer-term MVP includes individual accounts, a shared wedding project, multi-day plans, invitation groups and guests, digital invitations and individual RSVPs, budget tracking, tasks and suppliers, accommodation and transport. The user-supplied existing save-the-date page may remain in place at first.

## Brand and product principles

Use the approved Wedlumi 0.2 graphic identity: Espresso `#513D35`, Ivory `#FAF7F0`, Parchment `#E5DBCE`, Antique Rose `#C1A7A7`, Wild Sage `#A5AC96`, Dusty Lavender `#B7A0B9` and Champagne `#B49A70`. Use Cormorant Garamond for headings, Baskervville for editorial text and Source Sans 3 for functional UI where appropriate. Preserve original logo proportions.

The visual direction is an understated European wedding magazine with Wildflower, Classic and Romantic influence. Use editorial type, generous margins and responsive asymmetry. Avoid generic SaaS dashboards, Inter as a dominant typeface, excessive rounded cards, pastel gradients, generic AI art and unnecessary wedding symbols. Do not present future wedding styles—Romantic, Classic, Wildflower, Dreamer, Rebel, Festival, Minimalist and Glamorous—as implemented features in stage #00.

## Known gaps

No detailed product stories, account lifecycle, roles matrix, service-level expectations, retention schedule, supported browser matrix, accessibility conformance target or final commercial model has been supplied. These are decisions for the relevant stage; do not infer requirements prematurely. Domain registration, trademark checks and commercial launch are explicitly not blockers for stage #00.
