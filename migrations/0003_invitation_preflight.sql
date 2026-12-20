-- Read-only invitation eligibility check. It returns no invitation or project details.
-- Apply only to the isolated Wedlumi test branch before deploying the Preview change.
BEGIN;

-- Preserve the exact existing migrator-to-policy membership options, if present.
SELECT set_config(
  'wedlumi.invite_preflight_prior_policy_membership',
  COALESCE((
    SELECT concat(m.admin_option, ',', m.inherit_option, ',', m.set_option)
    FROM pg_auth_members AS m
    JOIN pg_roles AS granted ON granted.oid = m.roleid
    JOIN pg_roles AS member ON member.oid = m.member
    WHERE granted.rolname = 'wedlumi_policy' AND member.rolname = 'wedlumi_migrator'
  ), 'absent'),
  true
);

GRANT wedlumi_policy TO wedlumi_migrator WITH ADMIN TRUE, INHERIT FALSE, SET TRUE;
GRANT CREATE ON SCHEMA wedlumi TO wedlumi_policy;
SET ROLE wedlumi_policy;

CREATE FUNCTION wedlumi.check_wedding_invite(requested_token_hash bytea)
RETURNS text
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = pg_catalog, wedlumi, neon_auth
AS $$
DECLARE auth_user RECORD;
DECLARE invitation RECORD;
BEGIN
  SELECT u."email", u."emailVerified" INTO auth_user
  FROM neon_auth."user" AS u
  WHERE u."id" = wedlumi.current_auth_user_id() AND u."emailVerified" = true;
  IF NOT FOUND THEN RETURN 'verified_identity_required'; END IF;

  SELECT i.recipient_email, i.status, i.expires_at INTO invitation
  FROM wedlumi.wedding_member_invites AS i
  WHERE i.token_hash = requested_token_hash;
  IF NOT FOUND OR invitation.status <> 'pending' OR invitation.expires_at <= now() THEN
    RETURN 'unavailable';
  END IF;
  IF invitation.recipient_email <> lower(trim(auth_user."email")) THEN
    RETURN 'email_mismatch';
  END IF;
  RETURN 'eligible';
END
$$;

RESET ROLE;
REVOKE CREATE ON SCHEMA wedlumi FROM wedlumi_policy;
DO $$
DECLARE prior_membership text := current_setting('wedlumi.invite_preflight_prior_policy_membership');
BEGIN
  IF prior_membership = 'absent' THEN
    EXECUTE 'REVOKE wedlumi_policy FROM wedlumi_migrator';
  ELSE
    EXECUTE format(
      'GRANT wedlumi_policy TO wedlumi_migrator WITH ADMIN %s, INHERIT %s, SET %s',
      split_part(prior_membership, ',', 1),
      split_part(prior_membership, ',', 2),
      split_part(prior_membership, ',', 3)
    );
  END IF;
END
$$;
REVOKE ALL ON FUNCTION wedlumi.check_wedding_invite(bytea) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION wedlumi.check_wedding_invite(bytea) TO wedlumi_app;

COMMIT;
