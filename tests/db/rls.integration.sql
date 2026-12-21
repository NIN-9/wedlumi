-- Reproducible Neon/PostgreSQL integration check for the stage #01 policy role.
-- Run only on an isolated Neon child branch. This scenario uses SET LOCAL ROLE;
-- the current migrator membership cannot switch to wedlumi_app, so cloud tests
-- must execute per-role statements and use explicit cleanup plus an independent
-- follow-up fixture query rather than running this whole file as migrator.
BEGIN;

INSERT INTO neon_auth."user" (id, name, email, "emailVerified") VALUES
  ('10000000-0000-4000-8000-000000000001', 'Fixture Alice', 'fixture-a@example.test', true),
  ('10000000-0000-4000-8000-000000000002', 'Fixture Bea', 'fixture-b@example.test', true),
  ('10000000-0000-4000-8000-000000000003', 'Fixture Casey', 'fixture-c@example.test', true);

SET LOCAL ROLE wedlumi_app;
SELECT set_config('app.user_id', '10000000-0000-4000-8000-000000000001', true);
SELECT * FROM wedlumi.create_profile('Alice Preferred', 'sv');
SELECT * FROM wedlumi.create_profile('A later Auth name must not replace this', 'en');

CREATE TEMP TABLE fixture_project AS
SELECT wedlumi.create_wedding(
  'Stage 01 RLS integration fixture', ARRAY['Alice', 'Bea']::text[],
  '2027-06-12'::date, 'Europe/Stockholm', 'SEK', 'sv'
) AS id;
GRANT SELECT ON fixture_project TO wedlumi_app;

SELECT wedlumi.create_wedding_invite(
  (SELECT id FROM fixture_project), 'fixture-b@example.test', decode(repeat('a', 64), 'hex')
);
SELECT wedlumi.create_wedding_invite(
  (SELECT id FROM fixture_project), 'fixture-c@example.test', decode(repeat('b', 64), 'hex')
);

RESET ROLE;
UPDATE wedlumi.wedding_member_invites
SET created_at = now() - interval '8 days', expires_at = now() - interval '1 day'
WHERE token_hash = decode(repeat('b', 64), 'hex');
SET LOCAL ROLE wedlumi_app;

SELECT set_config('app.user_id', '10000000-0000-4000-8000-000000000001', true);
SELECT wedlumi.create_wedding_invite(
  (SELECT id FROM fixture_project), 'fixture-c@example.test', decode(repeat('c', 64), 'hex')
);

RESET ROLE;
DO $$
DECLARE invite_status text;
        active_invites integer;
BEGIN
  SELECT status INTO invite_status FROM wedlumi.wedding_member_invites
  WHERE token_hash = decode(repeat('b', 64), 'hex');
  IF invite_status <> 'expired' THEN RAISE EXCEPTION 'expired invitation state is %', invite_status; END IF;

  SELECT count(*) INTO active_invites FROM wedlumi.wedding_member_invites
  WHERE wedding_id = (SELECT id FROM fixture_project)
    AND recipient_email = 'fixture-c@example.test' AND status = 'pending' AND expires_at > now();
  IF active_invites <> 1 THEN RAISE EXCEPTION 're-invitation expected one active row, got %', active_invites; END IF;
END $$;

SET LOCAL ROLE wedlumi_app;

SELECT set_config('app.user_id', '10000000-0000-4000-8000-000000000002', true);
SELECT wedlumi.create_profile('Bea Preferred', 'en');
DO $$
DECLARE check_result text;
BEGIN
  SELECT wedlumi.check_wedding_invite(decode(repeat('a', 64), 'hex')) INTO check_result;
  IF check_result <> 'eligible' THEN RAISE EXCEPTION 'correct account preflight returned %', check_result; END IF;
END $$;

SELECT set_config('app.user_id', '10000000-0000-4000-8000-000000000003', true);
DO $$
DECLARE check_result text;
BEGIN
  SELECT wedlumi.check_wedding_invite(decode(repeat('a', 64), 'hex')) INTO check_result;
  IF check_result <> 'email_mismatch' THEN RAISE EXCEPTION 'wrong account preflight returned %', check_result; END IF;
END $$;

-- A mismatch preflight must not consume the invitation; the correct identity can still accept it.
SELECT set_config('app.user_id', '10000000-0000-4000-8000-000000000002', true);
DO $$
DECLARE check_result text;
BEGIN
  SELECT wedlumi.check_wedding_invite(decode(repeat('a', 64), 'hex')) INTO check_result;
  IF check_result <> 'eligible' THEN RAISE EXCEPTION 'preflight consumed or changed invitation: %', check_result; END IF;
END $$;
SELECT wedlumi.accept_wedding_invite(decode(repeat('a', 64), 'hex'));

SELECT set_config('app.user_id', '10000000-0000-4000-8000-000000000001', true);
DO $$
DECLARE profile_name text;
        member_count integer;
BEGIN
  SELECT display_name INTO profile_name FROM wedlumi.profiles;
  IF profile_name <> 'Alice Preferred' THEN RAISE EXCEPTION 'preferred name was overwritten: %', profile_name; END IF;

  SELECT count(*) INTO member_count
  FROM wedlumi.get_wedding_members((SELECT id FROM fixture_project));
  IF member_count <> 2 THEN RAISE EXCEPTION 'member list expected 2 rows, got %', member_count; END IF;
END $$;

SELECT set_config('app.user_id', '10000000-0000-4000-8000-000000000003', true);
SELECT wedlumi.create_profile('Casey Outsider', 'sv');

DO $$
DECLARE visible_profiles integer;
        visible_weddings integer;
        visible_members integer;
        active_c_invites integer;
        expired_result text;
BEGIN
  SELECT wedlumi.accept_wedding_invite(decode(repeat('b', 64), 'hex')) INTO expired_result;
  IF expired_result <> 'invitation_expired' THEN RAISE EXCEPTION 'expired invitation returned %', expired_result; END IF;

  SELECT count(*) INTO visible_profiles FROM wedlumi.profiles;
  IF visible_profiles <> 1 THEN RAISE EXCEPTION 'outsider profile RLS expected 1 row, got %', visible_profiles; END IF;

  SELECT count(*) INTO visible_weddings FROM wedlumi.weddings;
  IF visible_weddings <> 0 THEN RAISE EXCEPTION 'outsider wedding RLS expected 0 rows, got %', visible_weddings; END IF;

  SELECT count(*) INTO visible_members
  FROM wedlumi.get_wedding_members((SELECT id FROM fixture_project));
  IF visible_members <> 0 THEN RAISE EXCEPTION 'outsider member function expected 0 rows, got %', visible_members; END IF;

  SELECT count(*) INTO active_c_invites FROM wedlumi.wedding_member_invites
  WHERE wedding_id = (SELECT id FROM fixture_project)
    AND recipient_email = 'fixture-c@example.test' AND status = 'pending' AND expires_at > now();
  IF active_c_invites <> 0 THEN RAISE EXCEPTION 'outsider invitation visibility expected 0 rows, got %', active_c_invites; END IF;

END $$;

RESET ROLE;
ROLLBACK;
