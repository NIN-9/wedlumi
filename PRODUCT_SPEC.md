# Wedlumi product specification

## Product direction

Wedlumi accompanies a couple from early planning through the celebration and thank-you notes. It combines a private planning portal, a personal wedding website and an individually addressed guest portal. It supports different relationship structures, cultures, languages, traditions and celebration formats.

**Swedish message:** Ert bröllop. På ert sätt.
**English message:** Your wedding. Your way.

## Product areas

1. Private planning portal for a shared project.
2. Personal wedding website with only expressly published information.
3. Guest portal for individual invitations and RSVPs.

## Stage #00 — foundation

Stage #00 established the React, strict TypeScript, Vite, React Router, i18next, accessible styling, CI and Cloudflare Workers static asset foundation, with a bilingual landing page and a design-only portal preview. Its deployment and acceptance history is recorded in the existing PR and stage report.

## Stage #01 — Neon Auth and shared projects

Stage #01 implements individual email/password accounts through Neon Auth, required email verification, sign-in/sign-out and email OTP password reset; a private `/planera` portal; profiles; shared wedding projects; membership invitations; and project settings for names, date, timezone, currency and language. This stage does not implement events, guests, RSVP, budgets, tasks, suppliers, accommodation, transport, public wedding pages, OAuth or guest accounts.

A project creator is its first owner. A verified account may own multiple projects and a project may have multiple owners. A project can be shared by an email-bound, seven-day invitation. Invitation tokens are random, stored as SHA-256 hashes, compared to the verified account email and revoked by the owner. Every project read and write is authorized server-side and protected by PostgreSQL RLS. The last project owner cannot leave. Deleting the linked Neon Auth user is blocked by a restrictive foreign key while project data exists.

The portal supports Swedish and English copy. Wedding project configuration is stored independently from the account language preference. API responses that contain private data are not cacheable.

## Future stage scopes

- **#02:** Multi-day plans, events and venues.
- **#03:** Invitation list, guests and CSV import.
- **#04:** Digital invitations and individual RSVPs.
- **#05:** Budget and financial tracking.
- **#06:** Tasks and suppliers.
- **#07:** Accommodation and transport.
- **#08:** Personal wedding website with expressly published information.
- **#09:** Seating and meals.
- **#10:** Design studio and wedding materials.
- **#11:** Commercial launch preparation.

The private pilot context is not used in public behavior, fixtures, logs or previews. The existing save-the-date website does not need replacing.

## Brand and product principles

Use the approved Wedlumi 0.2 identity: Espresso `#513D35`, Ivory `#FAF7F0`, Parchment `#E5DBCE`, Antique Rose `#C1A7A7`, Wild Sage `#A5AC96`, Dusty Lavender `#B7A0B9` and Champagne `#B49A70`. Use Cormorant Garamond, Baskervville and Source Sans 3 where appropriate. Preserve original logo proportions and avoid generic SaaS dashboards, gradients, generic AI art and unnecessary wedding symbols.
