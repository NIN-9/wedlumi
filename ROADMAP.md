# Wedlumi roadmap

Each stage is implemented on its own feature branch and pull request. The product owner must explicitly approve every merge. Do not start a later stage until its predecessor has been merged and production-verified.

| Stage | Scope | Milestone |
| --- | --- | --- |
| #00 | Project foundation and bilingual brand experience | Merged foundation available for feature work |
| #01 | Neon Auth and shared wedding projects | Verified accounts can create and share private projects |
| #02 | Multi-day planning, events and venues | Flexible schedules and locations |
| #03 | Invitation list, guests and CSV import | Project owners can manage a private guest list |
| #04 | Digital invitations and RSVP | Guests can respond individually |
| #05 | Budget and financial tracking | Project-scoped budget and actuals |
| #06 | Tasks and suppliers | Shared execution planning |
| #07 | Accommodation and transport | Main wedding-weekend planning can be managed in Wedlumi |
| #08 | Personal wedding website | Only expressly published information is public |
| #09 | Seating and meals | Guest-specific event and meal needs |
| #10 | Design studio and wedding materials | Customer-controlled design and assets |
| #11 | Commercial launch preparation | Readiness, legal, operations and launch decisions |

## Stage #00 closeout carried forward

PR #1 (`21360d4062d4372ecc658f8a9b01bf699bbbd708`) was accepted and merged as `f0940de151f7491d1fbf63882a5d96941ea85c66`. CI run `49271404356` passed; the accepted build had 22 Chromium E2E checks and a successful Cloudflare preview build. Main CI `49278597462` passed and Cloudflare production deployment `382a0b83-c748-471b-9565-fa9cbdc21f76` / version `a4d7238c-7c52-430c-902a-bfc56bfadbef` served 100% of traffic at `https://wedlumi.nin9.workers.dev`. On 2026-12-14, the product owner confirmed production checks for the home page, planning portal, language switching/persistence, direct links, accepted design and mobile layout. The assistant verified GitHub and deployment metadata; direct browser access from the assistant environment was unavailable. No paid service was enabled by #00.

**Stage #01 status: BLOCKED.** The current local feature checkout is the existing branch and PR head `5faceacee00d56104815f3c08adfd5a933595188`. Local simulated suites and earlier anonymous Preview checks are documented separately from database integration and live authenticated API/product acceptance. A/B distinct verified identities were previously confirmed, but shared-project acceptance, Account C negative tests, remaining session/API checks and authenticated Worker CPU comparison are pending. The current RLS runner could not connect because the protected isolated-test URL is not bound in the environment; no database changes were made in this attempt. See `DEVELOPMENT_PLAN.md` for the step-by-step manual protocol and evidence classes. Stage #02 has not started. No merge, production deployment or paid service is authorized. Move to `AWAITING ACCEPTANCE` only after every technical gate has verified evidence and only product-owner review remains.

## Before launch — required

- Configure and verify automatic invitation email delivery in the test environment before launch. Test delivery to the controlled A/B/C addresses, document the sender/provider configuration, and keep production mail settings separate. Do not enable a paid service without approval.
- Invitation links must not authenticate the recipient. They carry only the invite token; the current browser session remains in effect. If a recipient opens a link while signed in as another address, require an explicit account switch/sign-in with the invited verified email before acceptance. Verify this in separate browser contexts.
