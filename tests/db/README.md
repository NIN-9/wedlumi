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

## GitHub Actions assessment

No database workflow or secret was created. GitHub-hosted minutes for public repositories are free, but that does not make the current workflow safe: the migration credential was observed with `ADMIN OPTION` on `wedlumi_app`, and same-repository branch code could access a configured secret. A workflow guard cannot constrain use of a leaked DB credential outside its code. A dispatch-only workflow defined solely on this unmerged feature branch also cannot provide a reliable pre-merge gate. Reconsider Actions only after the test credential is reduced to an independently verified least-privilege scope, a trusted workflow source is selected, and independent cleanup verification is built in.

## Evidence classes

- `[SIMULATED]` unit/mocked browser checks; no live service behavior established.
- `[DB INTEGRATION]` PostgreSQL functions, RLS, isolation and concurrency with synthetic fixtures on an isolated Neon test branch.
- `[REAL API]` live authenticated Preview HTTP calls using the intended Auth session.
- `[MANUAL PRODUCT]` owner-observed browser behavior, including OTP/password handling and invitation e-mail.

Do not treat one evidence class as a substitute for another. Keep stage #01 `BLOCKED` until every technical acceptance gate, including authenticated API/session and Worker CPU, has evidence.
