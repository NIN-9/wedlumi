-- Wedlumi stage #01 review corrections. Run with wedlumi_migrator on the test branch first.
-- No credentials or runtime secrets are stored in this migration.
BEGIN;

ALTER TABLE wedlumi.wedding_member_invites
  DROP CONSTRAINT wedding_member_invites_status_check;
ALTER TABLE wedlumi.wedding_member_invites
  ADD CONSTRAINT wedding_member_invites_status_check
  CHECK (status IN ('pending', 'accepted', 'revoked', 'expired'));

-- Keep expired rows for audit while releasing the one-active-invitation constraint.
UPDATE wedlumi.wedding_member_invites
SET status = 'expired'
WHERE status = 'pending' AND expires_at <= now();

-- The function owner is temporarily selectable only for this transaction's DDL.
GRANT wedlumi_policy TO wedlumi_migrator;
GRANT CREATE ON SCHEMA wedlumi TO wedlumi_policy;
SET ROLE wedlumi_policy;

CREATE FUNCTION wedlumi.create_profile(requested_name text, requested_language text)
RETURNS TABLE (id uuid, display_name text, language_preference text)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, wedlumi, neon_auth
AS $$
DECLARE auth_user RECORD;
BEGIN
  SELECT u."id", u."name", u."email", u."emailVerified" INTO auth_user
  FROM neon_auth."user" AS u
  WHERE u."id" = wedlumi.current_auth_user_id() AND u."emailVerified" = true;
  IF NOT FOUND THEN RAISE EXCEPTION 'verified identity required' USING ERRCODE = '28000'; END IF;

  INSERT INTO wedlumi.profiles (auth_user_id, display_name, language_preference)
  VALUES (auth_user."id", COALESCE(NULLIF(trim(requested_name), ''), auth_user."name"),
          CASE WHEN requested_language IN ('sv', 'en') THEN requested_language ELSE 'sv' END)
  ON CONFLICT (auth_user_id) DO NOTHING;

  RETURN QUERY
  SELECT p.id, p.display_name, p.language_preference
  FROM wedlumi.profiles AS p WHERE p.auth_user_id = auth_user."id";
END
$$;

CREATE OR REPLACE FUNCTION wedlumi.create_wedding(
  requested_name text, requested_partner_names text[], requested_date date,
  requested_timezone text, requested_currency text, requested_language text
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, wedlumi
AS $$
DECLARE profile_id uuid;
DECLARE wedding_id uuid;
BEGIN
  SELECT created.id INTO profile_id FROM wedlumi.create_profile(NULL, requested_language) AS created;
  IF profile_id IS NULL THEN RAISE EXCEPTION 'verified identity required' USING ERRCODE = '28000'; END IF;

  INSERT INTO wedlumi.weddings (name, partner_names, wedding_date, timezone, currency, language)
  VALUES (trim(requested_name), COALESCE(requested_partner_names, '{}'), requested_date,
          COALESCE(NULLIF(trim(requested_timezone), ''), 'Europe/Stockholm'),
          COALESCE(requested_currency, 'SEK'),
          CASE WHEN requested_language IN ('sv', 'en') THEN requested_language ELSE 'sv' END)
  RETURNING id INTO wedding_id;

  INSERT INTO wedlumi.wedding_members (wedding_id, profile_id, role)
  VALUES (wedding_id, profile_id, 'owner');
  RETURN wedding_id;
END
$$;

CREATE OR REPLACE FUNCTION wedlumi.get_wedding_members(target_wedding_id uuid)
RETURNS TABLE (
  id uuid,
  "displayName" text,
  "isCurrentUser" boolean,
  role text,
  "joinedAt" timestamptz
)
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = pg_catalog, wedlumi
AS $$
BEGIN
  IF NOT wedlumi.is_wedding_member(target_wedding_id) THEN RETURN; END IF;

  RETURN QUERY
  SELECT p.id, p.display_name, p.auth_user_id = wedlumi.current_auth_user_id(), wm.role, wm.created_at
  FROM wedlumi.wedding_members AS wm
  JOIN wedlumi.profiles AS p ON p.id = wm.profile_id
  WHERE wm.wedding_id = target_wedding_id
  ORDER BY wm.created_at, p.id;
END
$$;

CREATE OR REPLACE FUNCTION wedlumi.accept_wedding_invite(requested_token_hash bytea)
RETURNS text
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, wedlumi
AS $$
DECLARE invite wedlumi.wedding_member_invites%ROWTYPE;
DECLARE profile_id uuid;
BEGIN
  SELECT * INTO invite FROM wedlumi.wedding_member_invites
  WHERE token_hash = requested_token_hash FOR UPDATE;
  IF NOT FOUND THEN RETURN 'invalid_invitation'; END IF;
  IF invite.status = 'expired' OR (invite.status = 'pending' AND invite.expires_at <= now()) THEN
    UPDATE wedlumi.wedding_member_invites SET status = 'expired'
    WHERE id = invite.id AND status = 'pending';
    RETURN 'invitation_expired';
  END IF;
  IF invite.status <> 'pending' THEN RETURN 'invalid_invitation'; END IF;

  -- Only these Auth columns are granted to the policy role. Avoid SELECT * and %ROWTYPE.
  DECLARE
    auth_user RECORD;
  BEGIN
    SELECT u."id", u."name", u."email", u."emailVerified" INTO auth_user
    FROM neon_auth."user" AS u
    WHERE u."id" = wedlumi.current_auth_user_id() AND u."emailVerified" = true;
    IF NOT FOUND THEN RETURN 'verified_identity_required'; END IF;
    IF invite.recipient_email <> lower(trim(auth_user."email")) THEN RETURN 'email_mismatch'; END IF;

    SELECT created.id INTO profile_id FROM wedlumi.create_profile(NULL, NULL) AS created;
    IF profile_id IS NULL THEN RETURN 'verified_identity_required'; END IF;
  END;

  INSERT INTO wedlumi.wedding_members (wedding_id, profile_id, role)
  VALUES (invite.wedding_id, profile_id, 'owner')
  ON CONFLICT ON CONSTRAINT wedding_members_pkey DO NOTHING;

  UPDATE wedlumi.wedding_member_invites SET status = 'accepted', accepted_at = now()
  WHERE id = invite.id AND status = 'pending';
  RETURN 'accepted';
END
$$;

CREATE OR REPLACE FUNCTION wedlumi.revoke_wedding_invite(target_invite_id uuid)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, wedlumi
AS $$
BEGIN
  UPDATE wedlumi.wedding_member_invites AS i
  SET status = 'revoked', revoked_at = now()
  WHERE i.id = target_invite_id AND i.status = 'pending' AND i.expires_at > now()
    AND wedlumi.is_wedding_owner(i.wedding_id);
  RETURN FOUND;
END
$$;

CREATE OR REPLACE FUNCTION wedlumi.create_wedding_invite(target_wedding_id uuid, target_email text, target_token_hash bytea)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, wedlumi
AS $$
DECLARE current_profile_id uuid;
DECLARE recent_invites integer;
DECLARE invite_id uuid;
BEGIN
  SELECT p.id INTO current_profile_id FROM wedlumi.profiles AS p
  WHERE p.auth_user_id = wedlumi.current_auth_user_id();
  IF current_profile_id IS NULL THEN RETURN NULL; END IF;

  -- This project lock serializes expiry cleanup and concurrent invitation creation.
  PERFORM 1 FROM wedlumi.weddings WHERE id = target_wedding_id FOR UPDATE;
  IF NOT FOUND OR NOT wedlumi.is_wedding_owner(target_wedding_id) THEN RETURN NULL; END IF;

  UPDATE wedlumi.wedding_member_invites
  SET status = 'expired'
  WHERE wedding_id = target_wedding_id AND status = 'pending' AND expires_at <= now();

  SELECT count(*) INTO recent_invites FROM wedlumi.wedding_member_invites
  WHERE wedding_id = target_wedding_id AND created_at > now() - interval '1 hour';
  IF recent_invites >= 10 THEN RAISE EXCEPTION 'invite rate exceeded' USING ERRCODE = 'P0001'; END IF;

  INSERT INTO wedlumi.wedding_member_invites
    (wedding_id, recipient_email, token_hash, created_by_profile_id)
  VALUES (target_wedding_id, lower(trim(target_email)), target_token_hash, current_profile_id)
  RETURNING id INTO invite_id;
  RETURN invite_id;
END
$$;

DROP FUNCTION wedlumi.ensure_profile(text, text);
REVOKE ALL ON FUNCTION wedlumi.create_profile(text, text), wedlumi.get_wedding_members(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION wedlumi.create_profile(text, text), wedlumi.get_wedding_members(uuid) TO wedlumi_app;
REVOKE ALL ON FUNCTION wedlumi.create_wedding(text, text[], date, text, text, text),
  wedlumi.accept_wedding_invite(bytea), wedlumi.revoke_wedding_invite(uuid),
  wedlumi.create_wedding_invite(uuid, text, bytea) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION wedlumi.create_wedding(text, text[], date, text, text, text),
  wedlumi.accept_wedding_invite(bytea), wedlumi.revoke_wedding_invite(uuid),
  wedlumi.create_wedding_invite(uuid, text, bytea) TO wedlumi_app;

RESET ROLE;
REVOKE CREATE ON SCHEMA wedlumi FROM wedlumi_policy;
REVOKE wedlumi_policy FROM wedlumi_migrator;

COMMIT;
