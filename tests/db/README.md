# PostgreSQL integration checks

## Cloud-only execution method

The verified cloud method for stage #01 is Neon SQL transactions through the connected Neon service, with a disposable child branch as the write boundary. Do not require a local Mac environment, `psql`, a shell connection string, GitHub Secrets, or a new Neon Data API. The repository's existing `npm run test:db:rls` command is not yet a suitable cloud runner: it relies on `psql` and assumes a migration-role-to-runtime-role switch that the actual role membership does not permit.

Before creating a test branch, inspect the Neon project's plan, branch cap, current branch count, stored data, and transfer/compute use. For the 2026-12-19 run, project `muddy-paper-83454690` was on `free_v3`, used 1 of 10 branches, stored about 32.7 MB of the 1 GB allowance, and had about 3 MB transfer use; the current compute use was far below 100 CU-hours/month. This left capacity for one temporary branch. Neon Free quotas can change; recheck current project capacity before each branch creation. If capacity is unclear or insufficient, do not create one.

### Transaction and cleanup rules

- Use `@neondatabase/serverless` over HTTPS for independent, noninteractive queries when network access permits; use WebSockets only for interactive sessions. The documented driver mode is suitable in principle, but a direct HTTPS fetch from this Cloud Environment failed (`TypeError: fetch failed`) despite the endpoint being allowlisted. Do not report that direct driver path as tested successfully.
- The connected Neon SQL transaction API was reachable. A benign synthetic `TEMP TABLE`/savepoint probe showed that `ROLLBACK TO SAVEPOINT` removed the marker (`0` rows remained) and the table was dropped in the same transaction. This verifies PostgreSQL savepoint semantics through that API.
- The connector previously committed a batch despite a top-level `ROLLBACK`. Therefore never rely on a top-level `ROLLBACK` for fixture cleanup. Run any write tests only on a disposable child branch; also explicitly delete the exact synthetic fixtures and verify them with a separate fresh read-only query before deleting the child branch.
- Keep role separation explicit across API calls: `wedlumi_migrator` may create/remove only the reserved synthetic fixtures; all app-visible reads and mutations run directly as `wedlumi_app`. Do not issue `SET ROLE wedlumi_app` from the migrator. Catalog evidence shows `set_option=false`, so it correctly fails; do not broaden membership or grants to make the test pass.
- The cleanup check must be independent of the test transaction and use an exact reserved fixture key/prefix. If the count is nonzero, stop, inspect the isolated branch, clean only those exact synthetic records, rerun the fresh count, and only then delete the child branch.
- Keep the concurrency tests on the same disposable child branch and verify each role/identity from the returned rows. The branch itself is the blast-radius boundary if a connector commits unexpectedly.

### Verified 2026-12-19 cloud run

The temporary child branch `codex-stage01-acceptance-20261219` was created only after the Free-plan capacity check, used for synthetic fixtures, then removed after an independent query returned zero remaining fixtures. The final branch list contained only the designated test branch. No production branch, credential, grants, or role membership was changed.

`[DB INTEGRATION]` passed on that isolated branch:

- Profile preference remained stable when the Auth name changed.
- Account A created a synthetic project and invited B and C; B accepted with the correct verified synthetic identity and read the shared members.
- C's expired invitation was rejected; C saw only its own profile and zero projects, members, or active invitations.
- Re-invitation after expiry left one active invite and the prior invite expired.
- Twenty concurrent pooled app-role calls alternating A/B each returned only the caller's own profile (`20/20`).
- A two-request duplicate-invite race produced one success and one expected uniqueness failure; an independent read found one pending invitation.
- Concurrent owner exit produced one allowed and one denied result; an independent read confirmed one owner remained. The final owner was then prevented from leaving.
- A final independent cleanup query returned zero fixture rows; the temporary branch was deleted; a fresh query on the parent test branch also found zero fixtures.

These are real PostgreSQL function/RLS and concurrency integration checks, not Auth browser, e-mail delivery, authenticated HTTP API, session/storage, or Worker CPU acceptance. The prior connector `ROLLBACK` incident remains documented in `DEVELOPMENT_PLAN.md`; this method avoids trusting connector rollback for durable writes.

### Invitation preflight verification — 2026-12-20

Neon project `wedlumi-test` (`muddy-paper-83454690`) is Free and had 1/10 branches before this check. A create request that included an explicit compute override returned `INVALID_ARGUMENT`; the tool gave no field-level detail, so the exact rejected parameter is unconfirmed. Repeating branch creation from the exact parent `br-falling-bar-bhl5agnr` without the optional compute override succeeded, using the project default 0.25 CU endpoint. This demonstrates that capacity was not the blocker; it does not identify the provider's original validation detail.

The isolated branch `wedlumi-invite-preflight-2026-12-20` (`br-shiny-feather-bhn9xiby`) is a copy-on-write child of `main`. It retains the parent’s existing test accounts and projects. Before and after the migration, parent and child both had 3 Auth users, 4 weddings, 5 memberships, and 4 invitations. No parent data was modified. Migration `0003_invitation_preflight.sql` was applied only to the child through Neon SQL transactions.

Before/after catalog snapshots matched exactly for Wedlumi role attributes, role memberships (including grantor/options), schema ACLs, relation ACLs, Auth-column grants, and all pre-existing routine ACLs. The only new app permission is `EXECUTE` for `wedlumi_app` on `wedlumi.check_wedding_invite(bytea)`. The function is owned by non-login `wedlumi_policy`; `PUBLIC` has no execute grant. Its temporary `wedlumi_policy`/`wedlumi_migrator` SET membership and temporary schema CREATE grant were removed. The previously existing `cloud_admin` membership stayed byte-for-byte unchanged. No permissions were added to Auth columns.

On that child, actual verified Account A and B identities were used through the `wedlumi_app` role; a synthetic verified C identity existed only as a database fixture. The tests passed: A and C preflight attempts against B’s token returned only `email_mismatch`; B returned `eligible`; wrong-account accept attempts were rejected and left the invitation pending; B accepted; A and B each saw the fixture project and its two owners/members; C saw zero project, member, or invite rows. The preflight returned no recipient email or project fields. This is live PostgreSQL/RLS evidence, not an authenticated browser/API session test. No browser password or OTP was used.

The disposable Auth C user, fixture project, memberships, and two token-hash rows were explicitly deleted. An independent fresh query found zero rows for each exact fixture key. A second parent/child count check confirmed the original test-data counts still match. The child branch is intentionally retained, migration applied, with no test fixtures; Neon now reports 2/10 branches. It can support a separately reviewed Preview configuration.

### Preview binding plan (not applied)

Do not point the current Preview at the child until a separate binding review is approved. `src/worker.ts` and `src/security.ts` currently hard-code the parent test database host and parent Neon Auth host, so the child endpoint fails the Preview environment guard. The child compute host is `ep-proud-cherry-bhpoi6fh.c-10.eu-central-1.aws.neon.tech` (pooler disabled); its Auth base URL is `https://ep-proud-cherry-bhpoi6fh.neonauth.c-10.eu-central-1.aws.neon.tech/wedlumi/auth`. Preview would need a narrowly allowlisted child database host and Auth hostname, plus a Preview-only `DATABASE_URL` secret for the `wedlumi_app` role and a Preview-only `NEON_AUTH_BASE_URL`. Never change the production bindings or reuse the parent endpoint for child tests. Keep the existing test project/parent unchanged. Before rebinding, review cloned Auth sessions/cookie behavior and have the owner sign in again in an isolated browser context; no child Auth session has been manually verified. The branch’s copied A/B account and wedding data are present, but that alone does not establish a working Preview Auth session. No binding or code allowlist was changed in this task.

### Preview switch security review — 2026-12-20

The requested Preview-only cutover to `br-shiny-feather-bhn9xiby` was reviewed and **not applied**. Read-only Neon counts confirm 4 unexpired `neon_auth.session` rows in both the current parent (`br-falling-bar-bhl5agnr`) and child; an earlier read-only comparison confirmed that the four opaque session tokens are identical across the branches. Their values were not selected or logged. Because the child Auth branch would recognize those copied tokens, switching Auth/database bindings without first invalidating the child's sessions could allow a browser cookie from the current environment to authenticate there.

Cloudflare's latest Preview deployment was read without inspecting secret values. It remains tag `4ecb010` with the parent Auth URL and has secret bindings named `DATABASE_URL` and `NEON_AUTH_COOKIE_SECRET`. The Cloudflare connector can inspect the Preview deployment but provides no documented operation here to securely replace an individual Preview secret. Wrangler documents `preview secret put`, but this environment's Wrangler is not authenticated. No secrets, bindings, Worker configuration, parent data, or child data were changed. The child still contains migration 0003 and 3 Auth users; both test branches remain intact.

The exact child DB/Auth hosts and app role have been recorded above, but this is not an active Preview environment. Do not mark the cutover complete until a supported Preview-only secret update path is available, the child session table is independently verified empty (without deleting parent sessions), the cookie secret is rotated for Preview, and an old cookie is shown to fail safely while a fresh intended test session succeeds. Then verify Preview assets/runtime and invitation preflight. Stage #01 remains `BLOCKED`.

## GitHub Actions assessment

No database workflow or secret was created. GitHub-hosted minutes for public repositories are free, but that does not make the current workflow safe: the migration credential was observed with `ADMIN OPTION` on `wedlumi_app`, and same-repository branch code could access a configured secret. A workflow guard cannot constrain use of a leaked DB credential outside its code. A dispatch-only workflow defined solely on this unmerged feature branch also cannot provide a reliable pre-merge gate. Reconsider Actions only after the test credential is reduced to an independently verified least-privilege scope, a trusted workflow source is selected, and independent cleanup verification is built in.

## Evidence classes

- `[SIMULATED]` unit/mocked browser checks; no live service behavior established.
- `[DB INTEGRATION]` PostgreSQL functions, RLS, isolation and concurrency with synthetic fixtures on an isolated Neon test branch.
- `[REAL API]` live authenticated Preview HTTP calls using the intended Auth session.
- `[MANUAL PRODUCT]` owner-observed browser behavior, including OTP/password handling and invitation e-mail.

Do not treat one evidence class as a substitute for another. Keep stage #01 `BLOCKED` until every technical acceptance gate, including authenticated API/session and Worker CPU, has evidence.

After the security review, docs-only PR head `ffbdf70` passed CI run `50765948599`. Cloudflare Preview deployment #36 matches the head; anonymous HTTP checks returned 200 for `/` and no-session `/api/auth/get-session`, and 401 for `/api/profile` and `/api/weddings`. These are anonymous/runtime checks only. The active Preview remains on parent Auth/DB bindings and no invite preflight with a real session has been run.
