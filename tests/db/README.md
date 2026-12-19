# PostgreSQL integration checks

## Run from the owner's Mac

Use the existing pinned Neon **test** project/branch only (`muddy-paper-83454690` / `br-falling-bar-bhl5agnr`, database `wedlumi`). Do not use a production URL. The current RLS script requires `wedlumi_migrator`, which has previously been observed with `ADMIN OPTION` on `wedlumi_app`; handle that credential as highly privileged and do not add it to GitHub Secrets. Prefer running in a private local terminal on a trusted Mac. Never paste connection strings into chat, commit them, put them in `.env`, or type them directly into a command line that is saved in shell history.

Install the prerequisites and enter the repository:

```sh
brew install node@24 libpq
export PATH="$(brew --prefix node@24)/bin:$(brew --prefix libpq)/bin:$PATH"
npm ci
psql --version
```

For the RLS test, paste the test-branch `wedlumi_migrator` connection URL only into the hidden prompt. It is not echoed or placed in shell history. Keep this in one terminal session, and unset the variable as soon as the test ends:

```sh
export WEDLUMI_TEST_BRANCH_ID=br-falling-bar-bhl5agnr
printf 'Paste isolated Neon test URL for wedlumi_migrator (input hidden): '
IFS= read -rs WEDLUMI_TEST_DATABASE_URL
printf '\n'
export WEDLUMI_TEST_DATABASE_URL
npm run test:db:rls
unset WEDLUMI_TEST_DATABASE_URL WEDLUMI_TEST_BRANCH_ID
```

The runner rejects another branch ID, host, database or role; requires TLS; checks the reserved fixture count before it starts; runs the SQL with `psql -X --set=ON_ERROR_STOP=1`; and performs cleanup plus a new-connection zero-fixture check afterward. Review the final output. If cleanup verification fails, stop and inspect the isolated test branch before any retry.

The concurrency test requires the runtime URL (`wedlumi_app`), migrator cleanup URL (`wedlumi_migrator`), branch ID, and IDs/email for the already verified synthetic A/B test accounts. Keep both URLs and identifiers only in the local shell environment. In the same terminal, run:

```sh
export WEDLUMI_TEST_BRANCH_ID=br-falling-bar-bhl5agnr
printf 'Paste isolated Neon test URL for wedlumi_app (input hidden): '
IFS= read -rs WEDLUMI_TEST_DATABASE_URL
printf '\nPaste isolated Neon test URL for wedlumi_migrator cleanup (input hidden): '
IFS= read -rs WEDLUMI_TEST_MIGRATOR_DATABASE_URL
printf '\nAccount A Auth user UUID: '
IFS= read -r WEDLUMI_TEST_ACCOUNT_A_ID
printf 'Account B Auth user UUID: '
IFS= read -r WEDLUMI_TEST_ACCOUNT_B_ID
printf 'Controlled Account B test email: '
IFS= read -r WEDLUMI_TEST_ACCOUNT_B_EMAIL
export WEDLUMI_TEST_DATABASE_URL WEDLUMI_TEST_MIGRATOR_DATABASE_URL
export WEDLUMI_TEST_ACCOUNT_A_ID WEDLUMI_TEST_ACCOUNT_B_ID WEDLUMI_TEST_ACCOUNT_B_EMAIL
npm run test:db:concurrency
unset WEDLUMI_TEST_DATABASE_URL WEDLUMI_TEST_MIGRATOR_DATABASE_URL
unset WEDLUMI_TEST_ACCOUNT_A_ID WEDLUMI_TEST_ACCOUNT_B_ID WEDLUMI_TEST_ACCOUNT_B_EMAIL
unset WEDLUMI_TEST_BRANCH_ID
```

The script pins both URLs/roles to the same test endpoint, creates synthetic-only rows and removes them in `finally`; it also opens a separate Neon client/transaction to verify zero remaining project, invite and newly created profile fixtures. An interrupted or forcibly killed process can bypass `finally`; inspect the test branch before retrying if a run was interrupted.

**Do not run** `rls.integration.sql` directly through Neon MCP's SQL transaction connector or a UI SQL editor. That connector committed the test batch despite its explicit `ROLLBACK`.


Historical connector deviation: a prior Neon MCP SQL transaction call committed the RLS fixture batch despite the file's explicit `ROLLBACK`. We removed the exact synthetic Auth rows, project, memberships and invitations, then verified zero fixture rows using read-only queries. A catalog check found the `wedlumi_migrator → wedlumi_app` membership already had `admin_option=true`; the SQL test's global `GRANT` was removed. Use only the psql runner described above for future writes.


The December 14 review correction also ran disposable A/B/C SQL fixtures directly against the Neon test branch. The results confirmed two visible project members for A/B, zero project/member rows for C, accepted non-expired invitations, expired-token rejection, re-invitation after expiry, one winner for duplicate concurrent invitations, and one successful/one blocked concurrent owner exit. These were PostgreSQL function/RLS checks using fixture identities; they were not browser Auth or email acceptance tests.
