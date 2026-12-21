-- Read-only invitation eligibility check. It returns no invitation or project details.
-- Apply only to the isolated Wedlumi test branch before deploying the Preview change.
BEGIN;

-- Add only a temporary SET-capable membership. This creates a separate grant
-- from the migrator, preserving the existing cloud_admin-granted membership.
GRANT wedlumi_policy TO wedlumi_migrator WITH SET TRUE;
GRANT CREATE ON SCHEMA wedlumi TO wedlumi_policy;
SET ROLE wedlumi_policy;

CREATE OR REPLACE FUNCTION wedlumi.check_wedding_invite(requested_token_hash bytea)
RETURNS text
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = pg_catalog, wedlumi, neon_auth
AS $$
DECLARE auth_user RECORD;
        invitation RECORD;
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
END;
$$;

REVOKE ALL ON FUNCTION wedlumi.check_wedding_invite(bytea) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION wedlumi.check_wedding_invite(bytea) TO wedlumi_app;

RESET ROLE;
REVOKE CREATE ON SCHEMA wedlumi FROM wedlumi_policy;
REVOKE wedlumi_policy FROM wedlumi_migrator;

COMMIT;
