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

**Stage #01 status: BLOCKED.** Continue on the existing feature branch and PR #2. On 2026-12-19, the Neon Free project capacity was checked before creating a temporary child branch; a cloud-only SQL API run passed synthetic A/B/C RLS and concurrency checks, independently verified cleanup, and deleted the child branch. The project-creation correction is implemented on commit `34572e8`: persistent create action, cancellable form, automatic new-project selection, and clean project switching, with Swedish/English mobile/desktop regression coverage. GitHub Actions run `50686266824` passed. Cloudflare Preview deployment #30 is tagged `34572e8` and has the expected Preview-only bindings and assets; direct runtime HTTP/browser smoke checking remains blocked by Cloud Environment DNS and browser tab timeouts. The HTTPS serverless driver could not connect from this restricted Cloud Environment; the connected Neon SQL transaction API worked. No Actions database workflow or secret was created because the migrator credential's `ADMIN OPTION` creates unacceptable exposure risk in code controlled by the same PR. Authenticated API/session tests, password reset, complete manual A/B/C product acceptance, and authenticated Worker CPU remain outstanding. Stage #02 has not started. No merge, production deployment or paid service is authorized. Move to `AWAITING ACCEPTANCE` only after every technical gate has verified evidence and only product-owner review remains.

**2026-12-20 invitation preflight:** Test 8's wrong-account UX is corrected in code with a server-side read-only eligibility check before enabling Accept, account-bound explicit confirmation, generic error states, and a switch-account path. Regression coverage passes locally: 24 Vitest and 39 mocked Playwright Chromium checks, plus typecheck, lint and build. CI run `50692613865` passed. The stable Preview root and `/planera` returned HTTP 200; the served JS asset hash matches the local build, but live API behavior is unverified. Migration `0003` is present in the feature branch but absent from the Neon database. A disposable Neon child-branch request failed and automatic approval review rejected running schema/privilege changes on the main-named branch. Keep #01 `BLOCKED` until an isolated test target is verified, migration and A/B/C live API checks pass, and the remaining Auth/session/CPU acceptance gates are closed.

**2026-12-20 isolated DB follow-up:** Neon Free project `wedlumi-test` now has 2/10 branches; child `wedlumi-invite-preflight-2026-12-20` (`br-shiny-feather-bhn9xiby`) contains migration 0003 and no test fixtures. The initial `INVALID_ARGUMENT` had no diagnostic; retrying child creation without the optional compute override succeeded. Parent and child retain matching counts (3 Auth users, 4 weddings, 5 memberships, 4 invites). Existing role and ACL snapshots match exactly; only the new function EXECUTE grant to `wedlumi_app` differs. Database preflight and A/B acceptance pass; C denial passes using a synthetic C identity. Independent cleanup found zero fixture rows. Preview bindings were not changed: the Worker’s exact host guard currently targets the parent branch, so child database/Auth host allowlisting and Preview-only secrets require a separate review. Keep #01 `BLOCKED` for actual browser Auth/session/API/OTP/email and Worker CPU acceptance.

## Before launch — required

- Configure and verify automatic invitation email delivery in the test environment before launch. Test delivery to the controlled A/B/C addresses, document the sender/provider configuration, and keep production mail settings separate. Do not enable a paid service without approval.
- Invitation links must not authenticate the recipient. They carry only the invite token; the current browser session remains in effect. If a recipient opens a link while signed in as another address, require an explicit account switch/sign-in with the invited verified email before acceptance. Verify this in separate browser contexts.

**2026-12-20 Preview switch safety review:** cutover to `br-shiny-feather-bhn9xiby` was blocked before mutation. The parent and child each have 4 unexpired Neon Auth sessions, with the same four opaque tokens in a previous read-only comparison. Cloudflare Preview still points to parent; secret values remain uninspected. Wrangler is unauthenticated and the API connector did not expose a documented Preview-only secret update. No config, secret, session or project data changed. The child remains a DB test branch, not the active Preview. Resolve the isolated secret update and session invalidation/re-login checks before live API acceptance; keep #01 `BLOCKED`.

**2026-12-21 verification follow-up:** docs-only commit `ffbdf70` passed CI run `50765948599`. Preview deployment #36 is tagged `ffbdf70`; live anonymous `/` and no-session endpoint checks returned 200, while private profile and weddings endpoints returned 401. This is not authenticated API or invite-preflight evidence. Child branch switch remains blocked on cloned sessions and unavailable secure Preview-secret management.
