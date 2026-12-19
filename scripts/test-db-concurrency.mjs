import { randomBytes, randomUUID } from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import { assertIsolatedTestDatabaseTarget } from './test-db-target.mjs';

const required = [
  'WEDLUMI_TEST_DATABASE_URL',
  'WEDLUMI_TEST_MIGRATOR_DATABASE_URL',
  'WEDLUMI_TEST_BRANCH_ID',
  'WEDLUMI_TEST_ACCOUNT_A_ID',
  'WEDLUMI_TEST_ACCOUNT_B_ID',
  'WEDLUMI_TEST_ACCOUNT_B_EMAIL',
];
const missing = required.filter((name) => !process.env[name]);
if (missing.length) {
  console.error(`Missing required environment variables: ${missing.join(', ')}`);
  process.exit(1);
}

assertIsolatedTestDatabaseTarget([
  ['WEDLUMI_TEST_DATABASE_URL', process.env.WEDLUMI_TEST_DATABASE_URL, 'wedlumi_app'],
  ['WEDLUMI_TEST_MIGRATOR_DATABASE_URL', process.env.WEDLUMI_TEST_MIGRATOR_DATABASE_URL, 'wedlumi_migrator'],
]);

const app = neon(process.env.WEDLUMI_TEST_DATABASE_URL);
const migrator = neon(process.env.WEDLUMI_TEST_MIGRATOR_DATABASE_URL);
const accountA = process.env.WEDLUMI_TEST_ACCOUNT_A_ID;
const accountB = process.env.WEDLUMI_TEST_ACCOUNT_B_ID;
const accountBEmail = process.env.WEDLUMI_TEST_ACCOUNT_B_EMAIL.trim().toLowerCase();
const testRunId = randomUUID();
const projectName = `Disposable concurrency test ${testRunId}`;
const recipient = `collision-${testRunId}@example.test`;
const invitationHashes = [randomBytes(32).toString('hex'), randomBytes(32).toString('hex')];

async function asUser(userId, query) {
  const [, result] = await app.transaction([
    app`select set_config('app.user_id', ${userId}, true)`,
    query,
  ]);
  return result;
}

const accountAHadProfile = (await asUser(accountA, app`
  select exists(select 1 from wedlumi.profiles where auth_user_id = ${accountA}::uuid) as present
`))[0].present;
const accountBHadProfile = (await asUser(accountB, app`
  select exists(select 1 from wedlumi.profiles where auth_user_id = ${accountB}::uuid) as present
`))[0].present;

let weddingId;
let testFailure;
try {
  const [created] = await asUser(accountA, app`
    select wedlumi.create_wedding(
      ${projectName}, array['Synthetic owner A', 'Synthetic owner B']::text[],
      '2027-06-12'::date, 'Europe/Stockholm', 'SEK', 'sv'
    ) as id
  `);
  weddingId = created.id;

  const invitationHash = randomBytes(32).toString('hex');
  await asUser(accountA, app`
    select wedlumi.create_wedding_invite(
      ${weddingId}::uuid, ${accountBEmail}, decode(${invitationHash}, 'hex')
    )
  `);
  const [accepted] = await asUser(accountB, app`
    select wedlumi.accept_wedding_invite(decode(${invitationHash}, 'hex')) as result
  `);
  if (accepted.result !== 'accepted') throw new Error('test_account_b_did_not_join');

  const inviteRaces = await Promise.allSettled(invitationHashes.map((hash) => asUser(accountA, app`
    select wedlumi.create_wedding_invite(
      ${weddingId}::uuid, ${recipient}, decode(${hash}, 'hex')
    )
  `)));
  const inviteSuccesses = inviteRaces.filter((result) => result.status === 'fulfilled').length;
  const inviteRejections = inviteRaces.filter((result) => result.status === 'rejected').length;
  if (inviteSuccesses !== 1 || inviteRejections !== 1) throw new Error('concurrent_invite_uniqueness_failed');

  const ownerExits = await Promise.all([
    asUser(accountA, app`select wedlumi.leave_wedding(${weddingId}::uuid) as left`),
    asUser(accountB, app`select wedlumi.leave_wedding(${weddingId}::uuid) as left`),
  ]);
  const exitResults = ownerExits.map((rows) => rows[0].left);
  if (exitResults.filter(Boolean).length !== 1 || exitResults.filter((left) => !left).length !== 1) {
    throw new Error('concurrent_last_owner_protection_failed');
  }

} catch (error) {
  testFailure = error;
} finally {
  const cleanup = [
    migrator`delete from wedlumi.wedding_member_invites
      where wedding_id in (select id from wedlumi.weddings
        where name = ${projectName}
          and partner_names = array['Synthetic owner A', 'Synthetic owner B']::text[]
          and wedding_date = '2027-06-12'::date
          and timezone = 'Europe/Stockholm' and currency = 'SEK' and language = 'sv')
         or recipient_email = ${recipient}
         or token_hash in (decode(${invitationHashes[0]}, 'hex'), decode(${invitationHashes[1]}, 'hex'))`,
    migrator`delete from wedlumi.wedding_members
      where wedding_id in (select id from wedlumi.weddings
        where name = ${projectName}
          and partner_names = array['Synthetic owner A', 'Synthetic owner B']::text[]
          and wedding_date = '2027-06-12'::date
          and timezone = 'Europe/Stockholm' and currency = 'SEK' and language = 'sv')`,
    migrator`delete from wedlumi.weddings
      where name = ${projectName}
             and partner_names = array['Synthetic owner A', 'Synthetic owner B']::text[]
             and wedding_date = '2027-06-12'::date
             and timezone = 'Europe/Stockholm' and currency = 'SEK' and language = 'sv'`,
  ];
  if (!accountAHadProfile) cleanup.push(migrator`delete from wedlumi.profiles where auth_user_id = ${accountA}::uuid`);
  if (!accountBHadProfile) cleanup.push(migrator`delete from wedlumi.profiles where auth_user_id = ${accountB}::uuid`);
  try {
    await migrator.transaction(cleanup);
  } catch (error) {
    testFailure ??= error;
  }

  // Verify cleanup through a new query client/transaction, independently of the cleanup transaction.
  try {
    const verifier = neon(process.env.WEDLUMI_TEST_MIGRATOR_DATABASE_URL);
    const remaining = await verifier`
      select
        (select count(*) from wedlumi.weddings
         where name = ${projectName}
           and partner_names = array['Synthetic owner A', 'Synthetic owner B']::text[]
           and wedding_date = '2027-06-12'::date
           and timezone = 'Europe/Stockholm' and currency = 'SEK' and language = 'sv')
        + (select count(*) from wedlumi.wedding_members
           where wedding_id in (select id from wedlumi.weddings where name = ${projectName}))
        + (select count(*) from wedlumi.wedding_member_invites
           where recipient_email = ${recipient}
              or wedding_id in (select id from wedlumi.weddings where name = ${projectName})
              or token_hash in (decode(${invitationHashes[0]}, 'hex'), decode(${invitationHashes[1]}, 'hex')))
        + case when ${accountAHadProfile} then 0 else
            (select count(*) from wedlumi.profiles where auth_user_id = ${accountA}::uuid) end
        + case when ${accountBHadProfile} then 0 else
            (select count(*) from wedlumi.profiles where auth_user_id = ${accountB}::uuid) end
        as fixture_count
    `;
    if (Number(remaining[0].fixture_count) !== 0) {
      testFailure ??= new Error('Concurrency fixture cleanup was not independently verified as empty.');
    }
  } catch (error) {
    testFailure ??= new Error(`Independent concurrency fixture cleanup check failed: ${error.message}`);
  }
}

if (testFailure) throw testFailure;
console.log('Database concurrency integration passed: one active invite, one remaining owner, and independent cleanup verification found zero fixtures.');
