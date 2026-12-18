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
const projectName = `Disposable concurrency test ${randomUUID()}`;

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

  const recipient = `collision-${randomUUID()}@example.test`;
  const tokenHashes = [randomBytes(32).toString('hex'), randomBytes(32).toString('hex')];
  const inviteRaces = await Promise.allSettled(tokenHashes.map((hash) => asUser(accountA, app`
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

  console.log('Database concurrency integration passed: one active invite and one remaining owner.');
} finally {
  if (weddingId) {
    const cleanup = [
      migrator`delete from wedlumi.wedding_member_invites where wedding_id = ${weddingId}::uuid`,
      migrator`delete from wedlumi.wedding_members where wedding_id = ${weddingId}::uuid`,
      migrator`delete from wedlumi.weddings where id = ${weddingId}::uuid`,
    ];
    if (!accountAHadProfile) cleanup.push(migrator`delete from wedlumi.profiles where auth_user_id = ${accountA}::uuid`);
    if (!accountBHadProfile) cleanup.push(migrator`delete from wedlumi.profiles where auth_user_id = ${accountB}::uuid`);
    await migrator.transaction(cleanup);
  }
}
