import { spawnSync } from 'node:child_process';
import { assertIsolatedTestDatabaseTarget } from './test-db-target.mjs';

const urlString = process.env.WEDLUMI_TEST_DATABASE_URL;
if (!urlString) throw new Error('Set WEDLUMI_TEST_DATABASE_URL in the isolated test environment.');
const [{ url }] = assertIsolatedTestDatabaseTarget([
  ['WEDLUMI_TEST_DATABASE_URL', urlString, 'wedlumi_migrator'],
]);

const psqlEnv = {
  ...process.env,
  PGHOST: url.hostname,
  PGPORT: url.port || '5432',
  PGUSER: decodeURIComponent(url.username),
  PGPASSWORD: decodeURIComponent(url.password),
  PGDATABASE: decodeURIComponent(url.pathname.slice(1)),
  PGSSLMODE: 'require',
  PGAPPNAME: 'wedlumi-isolated-rls-test',
};
delete psqlEnv.WEDLUMI_TEST_DATABASE_URL;

const fixtureCountSql = `
  SELECT
    (SELECT count(*) FROM neon_auth."user"
     WHERE id IN (
       '10000000-0000-4000-8000-000000000001'::uuid,
       '10000000-0000-4000-8000-000000000002'::uuid,
       '10000000-0000-4000-8000-000000000003'::uuid
     ) OR email IN ('fixture-a@example.test', 'fixture-b@example.test', 'fixture-c@example.test'))
    + (SELECT count(*) FROM wedlumi.profiles WHERE auth_user_id IN (
       '10000000-0000-4000-8000-000000000001'::uuid,
       '10000000-0000-4000-8000-000000000002'::uuid,
       '10000000-0000-4000-8000-000000000003'::uuid
     ))
    + (SELECT count(*) FROM wedlumi.weddings
       WHERE name = 'Stage 01 RLS integration fixture'
         AND partner_names = ARRAY['Alice', 'Bea']::text[]
         AND wedding_date = DATE '2027-06-12'
         AND timezone = 'Europe/Stockholm' AND currency = 'SEK' AND language = 'sv')
    + (SELECT count(*) FROM wedlumi.wedding_members WHERE wedding_id IN (
       SELECT id FROM wedlumi.weddings
       WHERE name = 'Stage 01 RLS integration fixture'
         AND partner_names = ARRAY['Alice', 'Bea']::text[]
         AND wedding_date = DATE '2027-06-12'
         AND timezone = 'Europe/Stockholm' AND currency = 'SEK' AND language = 'sv'
     ))
    + (SELECT count(*) FROM wedlumi.wedding_member_invites WHERE token_hash IN (
       decode(repeat('a', 64), 'hex'), decode(repeat('b', 64), 'hex'), decode(repeat('c', 64), 'hex')
     ))::integer;
`;

const cleanupSql = `
  BEGIN;
  DELETE FROM wedlumi.wedding_member_invites
  WHERE wedding_id IN (SELECT id FROM wedlumi.weddings
    WHERE name = 'Stage 01 RLS integration fixture'
      AND partner_names = ARRAY['Alice', 'Bea']::text[]
      AND wedding_date = DATE '2027-06-12'
      AND timezone = 'Europe/Stockholm' AND currency = 'SEK' AND language = 'sv')
     OR token_hash IN (decode(repeat('a', 64), 'hex'), decode(repeat('b', 64), 'hex'), decode(repeat('c', 64), 'hex'));
  DELETE FROM wedlumi.wedding_members
  WHERE wedding_id IN (SELECT id FROM wedlumi.weddings
    WHERE name = 'Stage 01 RLS integration fixture'
      AND partner_names = ARRAY['Alice', 'Bea']::text[]
      AND wedding_date = DATE '2027-06-12'
      AND timezone = 'Europe/Stockholm' AND currency = 'SEK' AND language = 'sv');
  DELETE FROM wedlumi.profiles WHERE auth_user_id IN (
    SELECT id FROM neon_auth."user" WHERE (id, email) IN (
      ('10000000-0000-4000-8000-000000000001'::uuid, 'fixture-a@example.test'),
      ('10000000-0000-4000-8000-000000000002'::uuid, 'fixture-b@example.test'),
      ('10000000-0000-4000-8000-000000000003'::uuid, 'fixture-c@example.test')
    )
  );
  DELETE FROM wedlumi.weddings
  WHERE name = 'Stage 01 RLS integration fixture'
    AND partner_names = ARRAY['Alice', 'Bea']::text[]
    AND wedding_date = DATE '2027-06-12'
    AND timezone = 'Europe/Stockholm' AND currency = 'SEK' AND language = 'sv';
  DELETE FROM neon_auth."user"
  WHERE (id, email) IN (
    ('10000000-0000-4000-8000-000000000001'::uuid, 'fixture-a@example.test'),
    ('10000000-0000-4000-8000-000000000002'::uuid, 'fixture-b@example.test'),
    ('10000000-0000-4000-8000-000000000003'::uuid, 'fixture-c@example.test')
  );
  COMMIT;
`;

function runPsql(args, { quiet = false } = {}) {
  const result = spawnSync('psql', ['-X', '--set=ON_ERROR_STOP=1', ...args], {
    env: psqlEnv,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  if (result.error) throw new Error(`Could not run psql: ${result.error.message}`);
  if (result.status !== 0) {
    throw new Error(`psql exited ${result.status}: ${result.stderr.trim() || result.stdout.trim()}`);
  }
  if (!quiet && result.stdout.trim()) process.stdout.write(result.stdout);
  return result.stdout.trim();
}

function fixtureCount() {
  const value = runPsql(['--tuples-only', '--no-align', '-c', fixtureCountSql], { quiet: true });
  const count = Number(value);
  if (!Number.isInteger(count)) throw new Error('Could not verify the RLS test fixture count.');
  return count;
}

const role = runPsql(['--tuples-only', '--no-align', '-c', 'SELECT current_user'], { quiet: true });
if (role !== 'wedlumi_migrator') throw new Error('The SQL test must connect as wedlumi_migrator.');

if (fixtureCount() !== 0) {
  runPsql(['-c', cleanupSql], { quiet: true });
  if (fixtureCount() !== 0) throw new Error('Stale synthetic fixtures could not be removed; refusing to run.');
}

const testFile = new URL('../tests/db/rls.integration.sql', import.meta.url).pathname;
let testFailure;
try {
  runPsql(['--file', testFile]);
} catch (error) {
  testFailure = error;
}

const remaining = fixtureCount();
if (remaining !== 0) {
  runPsql(['-c', cleanupSql], { quiet: true });
  if (fixtureCount() !== 0) throw new Error('RLS fixtures remain after cleanup; inspect the isolated test branch before retrying.');
  if (!testFailure) testFailure = new Error('RLS integration test committed fixture rows; the runner removed them and verified cleanup.');
}

if (testFailure) throw testFailure;
console.log('RLS integration passed on the pinned Neon test endpoint; independent post-run check found zero synthetic fixture rows.');
