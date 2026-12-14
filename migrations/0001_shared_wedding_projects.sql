-- Wedlumi stage #01. Run as the separately managed wedlumi_migrator role.
-- No role passwords or connection secrets are stored in this migration.
BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'wedlumi_policy') THEN
    CREATE ROLE wedlumi_policy NOLOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'wedlumi_app') THEN
    CREATE ROLE wedlumi_app LOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
  END IF;
  IF EXISTS (
    SELECT 1 FROM pg_roles WHERE rolname IN ('wedlumi_policy', 'wedlumi_app')
      AND (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls OR rolinherit)
  ) THEN
    RAISE EXCEPTION 'Wedlumi runtime/policy roles have unsafe attributes';
  END IF;
  IF pg_has_role('wedlumi_app', 'wedlumi_migrator', 'MEMBER')
     OR pg_has_role('wedlumi_app', 'wedlumi_policy', 'MEMBER') THEN
    RAISE EXCEPTION 'Wedlumi runtime role has unsafe role membership';
  END IF;
END
$$;

CREATE SCHEMA IF NOT EXISTS wedlumi;

CREATE TABLE wedlumi.profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id uuid NOT NULL UNIQUE REFERENCES neon_auth."user" (id) ON DELETE RESTRICT,
  display_name text NOT NULL CHECK (length(trim(display_name)) BETWEEN 1 AND 120),
  language_preference text NOT NULL DEFAULT 'sv' CHECK (language_preference IN ('sv', 'en')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE wedlumi.weddings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120),
  partner_names text[] NOT NULL DEFAULT '{}',
  wedding_date date,
  timezone text NOT NULL DEFAULT 'Europe/Stockholm',
  currency text NOT NULL DEFAULT 'SEK' CHECK (currency ~ '^[A-Z]{3}$'),
  language text NOT NULL DEFAULT 'sv' CHECK (language IN ('sv', 'en')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (cardinality(partner_names) <= 2),
  CHECK (array_position(partner_names, NULL) IS NULL)
);

CREATE TABLE wedlumi.wedding_members (
  wedding_id uuid NOT NULL REFERENCES wedlumi.weddings (id) ON DELETE RESTRICT,
  profile_id uuid NOT NULL REFERENCES wedlumi.profiles (id) ON DELETE RESTRICT,
  role text NOT NULL DEFAULT 'owner' CHECK (role = 'owner'),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (wedding_id, profile_id)
);
CREATE INDEX wedding_members_by_profile ON wedlumi.wedding_members (profile_id, wedding_id);

CREATE TABLE wedlumi.wedding_member_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id uuid NOT NULL REFERENCES wedlumi.weddings (id) ON DELETE RESTRICT,
  recipient_email text NOT NULL CHECK (recipient_email = lower(trim(recipient_email))),
  token_hash bytea NOT NULL UNIQUE CHECK (octet_length(token_hash) = 32),
  created_by_profile_id uuid NOT NULL REFERENCES wedlumi.profiles (id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '7 days'),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'revoked')),
  accepted_at timestamptz,
  revoked_at timestamptz,
  CHECK (expires_at = created_at + interval '7 days'),
  CHECK ((status = 'accepted') = (accepted_at IS NOT NULL)),
  CHECK ((status = 'revoked') = (revoked_at IS NOT NULL))
);
CREATE INDEX wedding_invites_pending_by_project
  ON wedlumi.wedding_member_invites (wedding_id, created_at DESC)
  WHERE status = 'pending';
CREATE UNIQUE INDEX wedding_invites_one_pending_address
  ON wedlumi.wedding_member_invites (wedding_id, recipient_email)
  WHERE status = 'pending';
CREATE INDEX wedding_invites_expiry ON wedlumi.wedding_member_invites (expires_at)
  WHERE status = 'pending';

CREATE FUNCTION wedlumi.current_auth_user_id() RETURNS uuid
LANGUAGE sql STABLE PARALLEL SAFE
SET search_path = pg_catalog
AS $$ SELECT NULLIF(current_setting('app.user_id', true), '')::uuid $$;

CREATE FUNCTION wedlumi.is_wedding_member(target_wedding_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, wedlumi
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM wedlumi.wedding_members AS wm
    JOIN wedlumi.profiles AS p ON p.id = wm.profile_id
    WHERE wm.wedding_id = target_wedding_id
      AND p.auth_user_id = wedlumi.current_auth_user_id()
  )
$$;

CREATE FUNCTION wedlumi.is_wedding_owner(target_wedding_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, wedlumi
AS $$ SELECT wedlumi.is_wedding_member(target_wedding_id) $$;

CREATE FUNCTION wedlumi.ensure_profile(requested_name text, requested_language text)
RETURNS TABLE (id uuid, display_name text, language_preference text)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, wedlumi, neon_auth
AS $$
DECLARE auth_user neon_auth."user"%ROWTYPE;
BEGIN
  SELECT * INTO auth_user FROM neon_auth."user"
    WHERE "id" = wedlumi.current_auth_user_id() AND "emailVerified" = true;
  IF NOT FOUND THEN RAISE EXCEPTION 'verified identity required' USING ERRCODE = '28000'; END IF;

  RETURN QUERY
  INSERT INTO wedlumi.profiles (auth_user_id, display_name, language_preference)
  VALUES (auth_user."id", COALESCE(NULLIF(trim(requested_name), ''), auth_user."name"),
          CASE WHEN requested_language IN ('sv', 'en') THEN requested_language ELSE 'sv' END)
  ON CONFLICT (auth_user_id) DO UPDATE SET
    display_name = COALESCE(NULLIF(trim(requested_name), ''), wedlumi.profiles.display_name),
    language_preference = CASE WHEN requested_language IN ('sv', 'en') THEN requested_language
                               ELSE wedlumi.profiles.language_preference END,
    updated_at = now()
  RETURNING wedlumi.profiles.id, wedlumi.profiles.display_name,
            wedlumi.profiles.language_preference;
END
$$;

CREATE FUNCTION wedlumi.create_wedding(
  requested_name text, requested_partner_names text[], requested_date date,
  requested_timezone text, requested_currency text, requested_language text
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, wedlumi, neon_auth
AS $$
DECLARE auth_user neon_auth."user"%ROWTYPE;
DECLARE profile_id uuid;
DECLARE wedding_id uuid;
BEGIN
  SELECT * INTO auth_user FROM neon_auth."user"
    WHERE "id" = wedlumi.current_auth_user_id() AND "emailVerified" = true;
  IF NOT FOUND THEN RAISE EXCEPTION 'verified identity required' USING ERRCODE = '28000'; END IF;

  INSERT INTO wedlumi.profiles (auth_user_id, display_name, language_preference)
  VALUES (auth_user."id", auth_user."name", CASE WHEN requested_language IN ('sv', 'en') THEN requested_language ELSE 'sv' END)
  ON CONFLICT (auth_user_id) DO UPDATE SET updated_at = now()
  RETURNING id INTO profile_id;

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

CREATE FUNCTION wedlumi.accept_wedding_invite(requested_token_hash bytea)
RETURNS text
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, wedlumi, neon_auth
AS $$
DECLARE auth_user neon_auth."user"%ROWTYPE;
DECLARE invite wedlumi.wedding_member_invites%ROWTYPE;
DECLARE profile_id uuid;
BEGIN
  SELECT * INTO auth_user FROM neon_auth."user"
    WHERE "id" = wedlumi.current_auth_user_id() AND "emailVerified" = true;
  IF NOT FOUND THEN RETURN 'verified_identity_required'; END IF;

  SELECT * INTO invite FROM wedlumi.wedding_member_invites
    WHERE token_hash = requested_token_hash FOR UPDATE;
  IF NOT FOUND OR invite.status <> 'pending' THEN RETURN 'invalid_invitation'; END IF;
  IF invite.expires_at <= now() THEN RETURN 'invitation_expired'; END IF;
  IF invite.recipient_email <> lower(trim(auth_user."email")) THEN RETURN 'email_mismatch'; END IF;

  INSERT INTO wedlumi.profiles (auth_user_id, display_name)
  VALUES (auth_user."id", auth_user."name")
  ON CONFLICT (auth_user_id) DO UPDATE SET updated_at = now()
  RETURNING id INTO profile_id;

  INSERT INTO wedlumi.wedding_members (wedding_id, profile_id, role)
  VALUES (invite.wedding_id, profile_id, 'owner')
  ON CONFLICT (wedding_id, profile_id) DO NOTHING;

  UPDATE wedlumi.wedding_member_invites SET status = 'accepted', accepted_at = now()
    WHERE id = invite.id AND status = 'pending';
  RETURN 'accepted';
END
$$;

CREATE FUNCTION wedlumi.leave_wedding(target_wedding_id uuid)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, wedlumi
AS $$
DECLARE current_profile_id uuid;
DECLARE owner_count integer;
BEGIN
  SELECT id INTO current_profile_id FROM wedlumi.profiles
    WHERE auth_user_id = wedlumi.current_auth_user_id();
  IF current_profile_id IS NULL THEN RETURN false; END IF;

  -- The project row serializes all departures so concurrent exits cannot remove the last owner.
  PERFORM 1 FROM wedlumi.weddings WHERE id = target_wedding_id FOR UPDATE;
  IF NOT FOUND OR NOT wedlumi.is_wedding_member(target_wedding_id) THEN RETURN false; END IF;
  SELECT count(*) INTO owner_count FROM wedlumi.wedding_members
    WHERE wedding_id = target_wedding_id AND role = 'owner';
  IF owner_count < 2 THEN RETURN false; END IF;

  DELETE FROM wedlumi.wedding_members
    WHERE wedding_id = target_wedding_id AND profile_id = current_profile_id;
  RETURN FOUND;
END
$$;

CREATE FUNCTION wedlumi.revoke_wedding_invite(target_invite_id uuid)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, wedlumi
AS $$
BEGIN
  UPDATE wedlumi.wedding_member_invites AS i
    SET status = 'revoked', revoked_at = now()
    WHERE i.id = target_invite_id AND i.status = 'pending'
      AND wedlumi.is_wedding_owner(i.wedding_id);
  RETURN FOUND;
END
$$;

CREATE FUNCTION wedlumi.create_wedding_invite(target_wedding_id uuid, target_email text, target_token_hash bytea)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, wedlumi
AS $$
DECLARE current_profile_id uuid;
DECLARE recent_invites integer;
DECLARE invite_id uuid;
BEGIN
  SELECT p.id INTO current_profile_id FROM wedlumi.profiles p
    WHERE p.auth_user_id = wedlumi.current_auth_user_id();
  IF current_profile_id IS NULL THEN RETURN NULL; END IF;

  PERFORM 1 FROM wedlumi.weddings WHERE id = target_wedding_id FOR UPDATE;
  IF NOT FOUND OR NOT wedlumi.is_wedding_owner(target_wedding_id) THEN RETURN NULL; END IF;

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

-- Runtime and function-owner roles have no ownership, BYPASSRLS, or membership in the
-- migrator/Neon roles. Provisioned separately with NOINHERIT, NOBYPASSRLS, NOSUPERUSER.
ALTER TABLE wedlumi.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE wedlumi.profiles FORCE ROW LEVEL SECURITY;
ALTER TABLE wedlumi.weddings ENABLE ROW LEVEL SECURITY;
ALTER TABLE wedlumi.weddings FORCE ROW LEVEL SECURITY;
ALTER TABLE wedlumi.wedding_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE wedlumi.wedding_members FORCE ROW LEVEL SECURITY;
ALTER TABLE wedlumi.wedding_member_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE wedlumi.wedding_member_invites FORCE ROW LEVEL SECURITY;

CREATE POLICY profiles_select ON wedlumi.profiles FOR SELECT USING (
  current_user = 'wedlumi_policy' OR auth_user_id = wedlumi.current_auth_user_id()
);
CREATE POLICY profiles_insert ON wedlumi.profiles FOR INSERT WITH CHECK (current_user = 'wedlumi_policy');
CREATE POLICY profiles_update ON wedlumi.profiles FOR UPDATE USING (
  current_user = 'wedlumi_policy' OR auth_user_id = wedlumi.current_auth_user_id()
) WITH CHECK (current_user = 'wedlumi_policy' OR auth_user_id = wedlumi.current_auth_user_id());
CREATE POLICY profiles_delete ON wedlumi.profiles FOR DELETE USING (current_user = 'wedlumi_policy');

CREATE POLICY weddings_select ON wedlumi.weddings FOR SELECT USING (
  current_user = 'wedlumi_policy' OR wedlumi.is_wedding_member(id)
);
CREATE POLICY weddings_insert ON wedlumi.weddings FOR INSERT WITH CHECK (current_user = 'wedlumi_policy');
CREATE POLICY weddings_update ON wedlumi.weddings FOR UPDATE USING (
  current_user = 'wedlumi_policy' OR wedlumi.is_wedding_owner(id)
) WITH CHECK (current_user = 'wedlumi_policy' OR wedlumi.is_wedding_owner(id));
CREATE POLICY weddings_delete ON wedlumi.weddings FOR DELETE USING (current_user = 'wedlumi_policy');

CREATE POLICY members_select ON wedlumi.wedding_members FOR SELECT USING (
  current_user = 'wedlumi_policy' OR wedlumi.is_wedding_member(wedding_id)
);
CREATE POLICY members_insert ON wedlumi.wedding_members FOR INSERT WITH CHECK (current_user = 'wedlumi_policy');
CREATE POLICY members_update ON wedlumi.wedding_members FOR UPDATE USING (current_user = 'wedlumi_policy')
  WITH CHECK (current_user = 'wedlumi_policy');
CREATE POLICY members_delete ON wedlumi.wedding_members FOR DELETE USING (current_user = 'wedlumi_policy');

CREATE POLICY invites_select ON wedlumi.wedding_member_invites FOR SELECT USING (
  current_user = 'wedlumi_policy' OR wedlumi.is_wedding_owner(wedding_id)
);
CREATE POLICY invites_insert ON wedlumi.wedding_member_invites FOR INSERT WITH CHECK (current_user = 'wedlumi_policy');
CREATE POLICY invites_update ON wedlumi.wedding_member_invites FOR UPDATE USING (
  current_user = 'wedlumi_policy' OR wedlumi.is_wedding_owner(wedding_id)
) WITH CHECK (current_user = 'wedlumi_policy' OR wedlumi.is_wedding_owner(wedding_id));
CREATE POLICY invites_delete ON wedlumi.wedding_member_invites FOR DELETE USING (current_user = 'wedlumi_policy');

REVOKE ALL ON SCHEMA wedlumi FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA wedlumi FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA wedlumi FROM PUBLIC;
GRANT USAGE ON SCHEMA wedlumi TO wedlumi_app, wedlumi_policy;
GRANT USAGE ON SCHEMA neon_auth TO wedlumi_policy;
GRANT SELECT ON wedlumi.profiles, wedlumi.weddings, wedlumi.wedding_members,
  wedlumi.wedding_member_invites TO wedlumi_policy;
GRANT INSERT, UPDATE, DELETE ON wedlumi.profiles, wedlumi.weddings,
  wedlumi.wedding_members, wedlumi.wedding_member_invites TO wedlumi_policy;
GRANT SELECT, UPDATE (display_name, language_preference, updated_at) ON wedlumi.profiles TO wedlumi_app;
GRANT SELECT, UPDATE (name, partner_names, wedding_date, timezone, currency, language, updated_at)
  ON wedlumi.weddings TO wedlumi_app;
GRANT SELECT ON wedlumi.wedding_members TO wedlumi_app;
GRANT SELECT ON wedlumi.wedding_member_invites TO wedlumi_app;
GRANT SELECT (id, name, email, "emailVerified") ON neon_auth."user" TO wedlumi_policy;

-- PostgreSQL requires the migration role to be a member of the new owner role
-- and the target role needs CREATE on the schema during the ownership transfer.
-- Remove both temporary privileges below.
GRANT wedlumi_policy TO wedlumi_migrator;
GRANT CREATE ON SCHEMA wedlumi TO wedlumi_policy;
ALTER FUNCTION wedlumi.current_auth_user_id() OWNER TO wedlumi_policy;
ALTER FUNCTION wedlumi.is_wedding_member(uuid) OWNER TO wedlumi_policy;
ALTER FUNCTION wedlumi.is_wedding_owner(uuid) OWNER TO wedlumi_policy;
ALTER FUNCTION wedlumi.ensure_profile(text, text) OWNER TO wedlumi_policy;
ALTER FUNCTION wedlumi.create_wedding(text, text[], date, text, text, text) OWNER TO wedlumi_policy;
ALTER FUNCTION wedlumi.accept_wedding_invite(bytea) OWNER TO wedlumi_policy;
ALTER FUNCTION wedlumi.leave_wedding(uuid) OWNER TO wedlumi_policy;
ALTER FUNCTION wedlumi.revoke_wedding_invite(uuid) OWNER TO wedlumi_policy;
ALTER FUNCTION wedlumi.create_wedding_invite(uuid, text, bytea) OWNER TO wedlumi_policy;
REVOKE CREATE ON SCHEMA wedlumi FROM wedlumi_policy;
GRANT EXECUTE ON FUNCTION wedlumi.current_auth_user_id() TO wedlumi_app, wedlumi_policy;
GRANT EXECUTE ON FUNCTION wedlumi.is_wedding_member(uuid), wedlumi.is_wedding_owner(uuid) TO wedlumi_app, wedlumi_policy;
GRANT EXECUTE ON FUNCTION wedlumi.ensure_profile(text, text) TO wedlumi_app;
GRANT EXECUTE ON FUNCTION wedlumi.create_wedding(text, text[], date, text, text, text) TO wedlumi_app;
GRANT EXECUTE ON FUNCTION wedlumi.accept_wedding_invite(bytea) TO wedlumi_app;
GRANT EXECUTE ON FUNCTION wedlumi.leave_wedding(uuid) TO wedlumi_app;
GRANT EXECUTE ON FUNCTION wedlumi.revoke_wedding_invite(uuid) TO wedlumi_app;
GRANT EXECUTE ON FUNCTION wedlumi.create_wedding_invite(uuid, text, bytea) TO wedlumi_app;
REVOKE wedlumi_policy FROM wedlumi_migrator;

COMMIT;
