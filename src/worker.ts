import { createAuthServer, handleAuthProxyRequest, serializeSetCookie } from '@neon/auth/server';
import type { NeonAuthServer, RequestContext } from '@neon/auth/server';
import { neon, type NeonQueryFunction, type NeonQueryPromise } from '@neondatabase/serverless';
import {
  allowedAuthMethod,
  appendSetCookieHeaders,
  createInvitationSecret,
  hashInvitationToken,
  invitationStoragePayload,
  isJsonContentType,
  isValidIsoDate,
  previewDatabaseTargetIsValid,
  sessionIsCurrent,
  validRedirect,
} from './security';

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  DATABASE_URL: string;
  NEON_AUTH_BASE_URL: string;
  NEON_AUTH_COOKIE_SECRET: string;
  APP_ENV: 'local' | 'preview' | 'production';
  APP_ORIGIN: string;
}

interface UserSession {
  user: { id: string; name: string; email: string; emailVerified: boolean };
  session: { id: string; expiresAt: string };
}

interface RequestState {
  request: Request;
  responseHeaders: Headers;
  auth: NeonAuthServer;
}

type WeddingInput = {
  name: string;
  partnerNames?: string[];
  weddingDate?: string | null;
  timezone?: string;
  currency?: string;
  language?: string;
};

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
};
const APP_LANGUAGE = new Set(['sv', 'en']);
const EXPECTED_ORIGINS = {
  local: 'http://localhost:8787',
  preview: 'https://feat-etapp-01-auth-wedding-projects-wedlumi.nin9.workers.dev',
  production: 'https://wedlumi.nin9.workers.dev',
} as const;

function json(data: unknown, status = 200, headers?: HeadersInit): Response {
  const resultHeaders = new Headers(JSON_HEADERS);
  new Headers(headers).forEach((value, key) => resultHeaders.append(key, value));
  return new Response(JSON.stringify(data), { status, headers: resultHeaders });
}

function fail(status: number, message: string): Response {
  return json({ error: message }, status);
}

function parseBody<T>(request: Request): Promise<T | null> {
  return request.json().catch(() => null) as Promise<T | null>;
}

function normalizeEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const email = value.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return email;
}

function validOrigin(request: Request, env: Env): boolean {
  const origin = request.headers.get('Origin');
  try {
    return Boolean(origin && origin === env.APP_ORIGIN && new URL(origin).origin === env.APP_ORIGIN && new URL(request.url).origin === env.APP_ORIGIN);
  } catch {
    return false;
  }
}

function validEnvironment(env: Env): boolean {
  if (!env.APP_ENV || env.APP_ORIGIN !== EXPECTED_ORIGINS[env.APP_ENV]) return false;
  if (env.APP_ENV === 'local' && !env.NEON_AUTH_BASE_URL && !env.DATABASE_URL) return true;
  try {
    const authUrl = new URL(env.NEON_AUTH_BASE_URL);
    const databaseUrl = new URL(env.DATABASE_URL);
    const sharedAuthTarget = authUrl.protocol === 'https:'
      && authUrl.pathname === '/wedlumi/auth'
      && authUrl.hostname.endsWith('.neonauth.c-10.eu-central-1.aws.neon.tech');
    const sharedDatabaseTarget = databaseUrl.protocol === 'postgresql:'
      && databaseUrl.hostname.endsWith('.c-10.eu-central-1.aws.neon.tech')
      && decodeURIComponent(databaseUrl.username) === 'wedlumi_app'
      && databaseUrl.pathname === '/wedlumi';
    if (env.APP_ENV === 'preview') {
      return authUrl.hostname === 'ep-withered-butterfly-bha4tl8z.neonauth.c-10.eu-central-1.aws.neon.tech'
        && previewDatabaseTargetIsValid(env.DATABASE_URL);
    }
    if (env.APP_ENV === 'local') {
      return authUrl.hostname === 'ep-withered-butterfly-bha4tl8z.neonauth.c-10.eu-central-1.aws.neon.tech'
        && previewDatabaseTargetIsValid(env.DATABASE_URL);
    }
    return sharedAuthTarget && sharedDatabaseTarget
      && authUrl.hostname !== 'ep-withered-butterfly-bha4tl8z.neonauth.c-10.eu-central-1.aws.neon.tech'
      && !databaseUrl.hostname.startsWith('ep-withered-butterfly-bha4tl8z');
  } catch {
    return false;
  }
}

async function validateAuthRedirects(request: Request, appOrigin: string): Promise<Request | null> {
  const url = new URL(request.url);
  for (const key of ['callbackURL', 'redirectTo', 'errorCallbackURL', 'newUserCallbackURL']) {
    for (const value of url.searchParams.getAll(key)) if (!validRedirect(value, appOrigin)) return null;
  }
  if (request.method !== 'POST') return request;
  if (!isJsonContentType(request.headers.get('Content-Type'))) return null;
  const body = await request.clone().json().catch(() => null) as Record<string, unknown> | null;
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  for (const key of ['callbackURL', 'redirectTo', 'errorCallbackURL', 'newUserCallbackURL']) {
    if (Object.hasOwn(body, key) && (typeof body[key] !== 'string' || !validRedirect(body[key], appOrigin))) return null;
  }
  return request;
}

function createRequestState(request: Request, env: Env): RequestState {
  const responseHeaders = new Headers();
  const context: RequestContext = {
    getCookies: () => request.headers.get('Cookie') ?? '',
    setCookie: (name, value, options) => responseHeaders.append('Set-Cookie', serializeSetCookie({ name, value, ...options })),
    getHeader: (name) => request.headers.get(name),
    getOrigin: () => request.headers.get('Origin') ?? env.APP_ORIGIN,
    getFramework: () => 'cloudflare-workers',
  };
  return {
    request,
    responseHeaders,
    auth: createAuthServer({
      baseUrl: env.NEON_AUTH_BASE_URL,
      context: () => context,
      cookieSecret: env.NEON_AUTH_COOKIE_SECRET,
      sameSite: 'lax',
      sessionDataTtl: 300,
    }),
  };
}

function withAuthCookies(response: Response, state: RequestState): Response {
  const headers = new Headers(response.headers);
  appendSetCookieHeaders(headers, state.responseHeaders);
  headers.set('Cache-Control', 'no-store');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'no-referrer');
  headers.set('X-Frame-Options', 'DENY');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

async function staticResponse(request: Request, env: Env): Promise<Response> {
  const response = await env.ASSETS.fetch(request);
  const headers = new Headers(response.headers);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'no-referrer');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('Content-Security-Policy', "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self'; script-src 'self'; connect-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'");
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

async function verifiedUser(state: RequestState): Promise<UserSession | null> {
  const result = await state.auth.getSession({ query: { disableCookieCache: 'true' } });
  const data = result.data as UserSession | null;
  if (result.error || !data?.user?.id || !data.session?.id || !sessionIsCurrent(data.session.expiresAt)
    || data.user.emailVerified !== true || !normalizeEmail(data.user.email)) return null;
  return data;
}

async function requestJson<T>(request: Request): Promise<T | null> {
  const data = await parseBody<T>(request);
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  return data;
}

type RowQuery = NeonQueryPromise<false, false, Record<string, unknown>[]>;
type Sql = NeonQueryFunction<false, false>;

async function userQuery<T>(sql: Sql, userId: string, query: RowQuery): Promise<T> {
  const results = await sql.transaction([
    sql`select set_config('app.user_id', ${userId}, true)`,
    query,
  ]);
  return results[1] as T;
}

function validWeddingInput(body: WeddingInput): boolean {
  if (typeof body.name !== 'string' || body.name.trim().length < 1 || body.name.trim().length > 120) return false;
  const partnerNames = body.partnerNames ?? [];
  if (!Array.isArray(partnerNames) || partnerNames.length > 2 || partnerNames.some((name) => typeof name !== 'string' || name.trim().length > 120)) return false;
  if (body.weddingDate != null && !isValidIsoDate(body.weddingDate)) return false;
  try { new Intl.DateTimeFormat('en', { timeZone: body.timezone || 'Europe/Stockholm' }); } catch { return false; }
  const currencyCodes = Intl.supportedValuesOf('currency');
  if (!currencyCodes.includes(body.currency || 'SEK')) return false;
  return APP_LANGUAGE.has(body.language || 'sv');
}

function uuidParam(value: string | undefined): string | null {
  return value && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value) ? value : null;
}

async function handleAuthenticatedApi(request: Request, env: Env, state: RequestState): Promise<Response> {
  const session = await verifiedUser(state);
  if (!session) return withAuthCookies(fail(401, 'authentication_required'), state);
  const url = new URL(request.url);
  const method = request.method;
  const path = url.pathname;
  const sql = neon(env.DATABASE_URL);

  if (path === '/api/profile' && method === 'GET') {
    const rows = await userQuery<Array<{ id: string; display_name: string; language_preference: string }>>(sql, session.user.id, sql`
      select id, display_name, language_preference from wedlumi.profiles
      where auth_user_id = ${session.user.id}::uuid`);
    return withAuthCookies(json({ profile: rows[0] ?? null }), state);
  }

  if (path === '/api/profile' && method === 'POST') {
    const body = await requestJson<{ displayName?: string; language?: string }>(request);
    if (!body || (body.displayName !== undefined && (typeof body.displayName !== 'string' || body.displayName.trim().length < 1 || body.displayName.trim().length > 120))
      || (body.language !== undefined && (typeof body.language !== 'string' || !APP_LANGUAGE.has(body.language)))) {
      return withAuthCookies(fail(400, 'invalid_profile'), state);
    }
    const rows = await userQuery<Array<{ id: string; display_name: string; language_preference: string }>>(sql, session.user.id, sql`
      select * from wedlumi.create_profile(${body.displayName ?? session.user.name}, ${body.language ?? null})`);
    return withAuthCookies(json({ profile: rows[0] ?? null }, 201), state);
  }

  if (path === '/api/profile' && method === 'PATCH') {
    const body = await requestJson<{ displayName?: string; language?: string }>(request);
    if (!body || (body.displayName !== undefined && (typeof body.displayName !== 'string' || body.displayName.trim().length < 1 || body.displayName.trim().length > 120)) || (body.language !== undefined && (typeof body.language !== 'string' || !APP_LANGUAGE.has(body.language)))) {
      return withAuthCookies(fail(400, 'invalid_profile'), state);
    }
    const rows = await userQuery<Array<{ id: string; display_name: string; language_preference: string }>>(sql, session.user.id, sql`
      update wedlumi.profiles
      set display_name = coalesce(${body.displayName ?? null}, display_name),
          language_preference = coalesce(${body.language ?? null}, language_preference), updated_at = now()
      where auth_user_id = ${session.user.id}::uuid
      returning id, display_name, language_preference`);
    if (!rows.length) return withAuthCookies(fail(404, 'not_found'), state);
    return withAuthCookies(json({ profile: rows[0] }), state);
  }

  if (path === '/api/weddings' && method === 'GET') {
    const rows = await userQuery<Array<Record<string, unknown>>>(sql, session.user.id, sql`
      select w.id, w.name, w.partner_names as "partnerNames", w.wedding_date as "weddingDate",
             w.timezone, w.currency, w.language, w.updated_at as "updatedAt"
      from wedlumi.weddings w join wedlumi.wedding_members wm on wm.wedding_id = w.id
      join wedlumi.profiles p on p.id = wm.profile_id
      where p.auth_user_id = ${session.user.id}::uuid order by w.created_at desc`);
    return withAuthCookies(json({ weddings: rows }), state);
  }

  if (path === '/api/weddings' && method === 'POST') {
    const body = await requestJson<WeddingInput>(request);
    if (!body || !validWeddingInput(body)) return withAuthCookies(fail(400, 'invalid_wedding'), state);
    const names = [body.partnerNames?.[0]?.trim() ?? '', body.partnerNames?.[1]?.trim() ?? ''];
    const rows = await userQuery<Array<{ id: string }>>(sql, session.user.id, sql`
      select wedlumi.create_wedding(
        ${body.name.trim()}, ARRAY[${names[0]}, ${names[1]}]::text[],
        ${body.weddingDate || null}::date, ${body.timezone || 'Europe/Stockholm'},
        ${body.currency || 'SEK'}, ${body.language || 'sv'}) as id`);
    return withAuthCookies(json({ id: rows[0]?.id }, 201), state);
  }

  const inviteAcceptMatch = path === '/api/invitations/accept' && method === 'POST';
  if (path === '/api/invitations/check' && method === 'POST') {
    const body = await requestJson<{ token?: string }>(request);
    if (!body?.token || body.token.length > 128 || !/^[A-Za-z0-9_-]{43}$/.test(body.token)) return withAuthCookies(fail(400, 'invalid_invitation'), state);
    const tokenHash = await hashInvitationToken(body.token);
    if (!tokenHash) return withAuthCookies(fail(400, 'invalid_invitation'), state);
    const rows = await userQuery<Array<{ result: string }>>(sql, session.user.id, sql`
      select wedlumi.check_wedding_invite(decode(${tokenHash}, 'hex')) as result`);
    const result = rows[0]?.result;
    return withAuthCookies(json({
      eligible: result === 'eligible',
      reason: result === 'email_mismatch' ? 'email_mismatch' : result === 'eligible' ? null : 'unavailable',
    }), state);
  }

  if (inviteAcceptMatch) {
    const body = await requestJson<{ token?: string }>(request);
    if (!body?.token || body.token.length > 128 || !/^[A-Za-z0-9_-]{43}$/.test(body.token)) return withAuthCookies(fail(400, 'invalid_invitation'), state);
    const tokenHash = await hashInvitationToken(body.token);
    if (!tokenHash) return withAuthCookies(fail(400, 'invalid_invitation'), state);
    const rows = await userQuery<Array<{ result: string }>>(sql, session.user.id, sql`
      select wedlumi.accept_wedding_invite(decode(${tokenHash}, 'hex')) as result`);
    const result = rows[0]?.result;
    const status = result === 'accepted' ? 200 : result === 'email_mismatch' ? 403 : 400;
    return withAuthCookies(json({ result: result ?? 'invalid_invitation' }, status), state);
  }

  const weddingMatch = path.match(/^\/api\/weddings\/([^/]+)(?:\/(members|invitations|leave))?$/);
  if (!weddingMatch) return withAuthCookies(fail(404, 'not_found'), state);
  const weddingId = uuidParam(weddingMatch[1]);
  const resource = weddingMatch[2] ?? '';
  if (!weddingId) return withAuthCookies(fail(404, 'not_found'), state);

  if (!resource && method === 'GET') {
    const rows = await userQuery<Array<Record<string, unknown>>>(sql, session.user.id, sql`
      select id, name, partner_names as "partnerNames", wedding_date as "weddingDate",
             timezone, currency, language, created_at as "createdAt", updated_at as "updatedAt"
      from wedlumi.weddings where id = ${weddingId}::uuid`);
    if (!rows.length) return withAuthCookies(fail(404, 'not_found'), state);
    return withAuthCookies(json({ wedding: rows[0] }), state);
  }

  if (!resource && method === 'PATCH') {
    const body = await requestJson<WeddingInput>(request);
    if (!body || !validWeddingInput(body)) return withAuthCookies(fail(400, 'invalid_wedding'), state);
    const names = [body.partnerNames?.[0]?.trim() ?? '', body.partnerNames?.[1]?.trim() ?? ''];
    const rows = await userQuery<Array<Record<string, unknown>>>(sql, session.user.id, sql`
      update wedlumi.weddings set name = ${body.name.trim()},
        partner_names = ARRAY[${names[0]}, ${names[1]}]::text[],
        wedding_date = ${body.weddingDate || null}::date,
        timezone = ${body.timezone || 'Europe/Stockholm'}, currency = ${body.currency || 'SEK'},
        language = ${body.language || 'sv'}, updated_at = now()
      where id = ${weddingId}::uuid returning id`);
    return rows.length ? withAuthCookies(json({ saved: true }), state) : withAuthCookies(fail(404, 'not_found'), state);
  }

  if (resource === 'members' && method === 'GET') {
    const members = await userQuery<Array<Record<string, unknown>>>(sql, session.user.id, sql`
      select * from wedlumi.get_wedding_members(${weddingId}::uuid)`);
    if (!members.length) return withAuthCookies(fail(404, 'not_found'), state);
    return withAuthCookies(json({ members }), state);
  }

  if (resource === 'invitations' && method === 'GET') {
    const invitations = await userQuery<Array<Record<string, unknown>>>(sql, session.user.id, sql`
      select id, recipient_email as email, created_at as "createdAt", expires_at as "expiresAt", status
      from wedlumi.wedding_member_invites where wedding_id = ${weddingId}::uuid
        and status = 'pending' and expires_at > now() order by created_at desc`);
    return withAuthCookies(json({ invitations }), state);
  }

  if (resource === 'invitations' && method === 'POST') {
    const body = await requestJson<{ email?: string }>(request);
    const email = normalizeEmail(body?.email);
    if (!email) return withAuthCookies(fail(400, 'invalid_email'), state);
    const secret = await createInvitationSecret();
    const storedInvite = invitationStoragePayload(email, secret);
    try {
      const rows = await userQuery<Array<{ id: string }>>(sql, session.user.id, sql`
        select wedlumi.create_wedding_invite(${weddingId}::uuid, ${storedInvite.recipientEmail}, decode(${storedInvite.tokenHash}, 'hex')) as id`);
      if (!rows[0]?.id) return withAuthCookies(fail(404, 'not_found'), state);
      const inviteUrl = `${env.APP_ORIGIN}/planera/#invite=${secret.token}`;
      return withAuthCookies(json({ invitation: { id: rows[0].id, email, inviteUrl, expiresInDays: 7 } }, 201), state);
    } catch (error) {
      const errorText = error instanceof Error ? error.message : '';
      if (/unique|duplicate/i.test(errorText)) return withAuthCookies(fail(409, 'invitation_already_pending'), state);
      if (/invite rate exceeded/i.test(errorText)) return withAuthCookies(fail(429, 'invite_rate_limited'), state);
      return withAuthCookies(fail(500, 'request_failed'), state);
    }
  }

  if (resource === 'invitations' && method === 'DELETE') {
    const inviteId = uuidParam(url.searchParams.get('id') ?? undefined);
    if (!inviteId) return withAuthCookies(fail(400, 'invalid_invitation'), state);
    const rows = await userQuery<Array<{ revoked: boolean }>>(sql, session.user.id, sql`
      select wedlumi.revoke_wedding_invite(${inviteId}::uuid) as revoked`);
    return withAuthCookies(rows[0]?.revoked ? json({ revoked: true }) : fail(404, 'not_found'), state);
  }

  if (resource === 'leave' && method === 'POST') {
    const rows = await userQuery<Array<{ left_project: boolean }>>(sql, session.user.id, sql`
      select wedlumi.leave_wedding(${weddingId}::uuid) as left_project`);
    return withAuthCookies(rows[0]?.left_project ? json({ left: true }) : fail(409, 'last_owner_or_not_member'), state);
  }

  return withAuthCookies(fail(405, 'method_not_allowed'), state);
}

async function handleRequest(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  if (url.pathname.startsWith('/api/')) {
    if (!['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'].includes(request.method)) return fail(405, 'method_not_allowed');
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store', 'Allow': 'GET, POST, PATCH, DELETE, OPTIONS' } });
    if (!env.APP_ENV || !env.APP_ORIGIN || !validEnvironment(env)) return fail(503, 'service_not_configured');
    if (request.method !== 'GET' && !validOrigin(request, env)) return fail(403, 'origin_not_allowed');

    if (url.pathname.startsWith('/api/auth/')) {
      if (!env.NEON_AUTH_BASE_URL || !env.NEON_AUTH_COOKIE_SECRET || env.NEON_AUTH_COOKIE_SECRET.length < 32) return fail(503, 'service_not_configured');
      const path = url.pathname.slice('/api/auth/'.length);
      if (!allowedAuthMethod(path, request.method)) return fail(404, 'not_found');
      if (request.method === 'POST' && !isJsonContentType(request.headers.get('Content-Type'))) return fail(415, 'content_type_not_allowed');
      const safeRequest = await validateAuthRedirects(request, env.APP_ORIGIN);
      if (!safeRequest) return fail(400, 'redirect_not_allowed');
      const state = createRequestState(safeRequest, env);
      if (path === 'get-session') {
        const sessionUrl = new URL(safeRequest.url);
        sessionUrl.searchParams.set('disableCookieCache', 'true');
        const uncachedSessionRequest = new Request(sessionUrl, safeRequest);
        const response = await handleAuthProxyRequest({
          request: uncachedSessionRequest,
          path,
          baseUrl: env.NEON_AUTH_BASE_URL,
          cookieSecret: env.NEON_AUTH_COOKIE_SECRET,
          sessionDataTtl: 300,
          sameSite: 'lax',
        });
        return withAuthCookies(response, state);
      }
      const response = await handleAuthProxyRequest({
        request: safeRequest,
        path,
        baseUrl: env.NEON_AUTH_BASE_URL,
        cookieSecret: env.NEON_AUTH_COOKIE_SECRET,
        sessionDataTtl: 300,
        sameSite: 'lax',
      });
      return withAuthCookies(response, state);
    }

    if (!env.DATABASE_URL || !env.NEON_AUTH_BASE_URL || !env.NEON_AUTH_COOKIE_SECRET || env.NEON_AUTH_COOKIE_SECRET.length < 32) {
      return fail(503, 'service_not_configured');
    }
    const state = createRequestState(request, env);
    try {
      return await handleAuthenticatedApi(request, env, state);
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      const status = /verified identity|required/i.test(message) ? 403 : /23503|23514|22P02/.test(message) ? 400 : 500;
      return withAuthCookies(fail(status, status === 400 ? 'invalid_request' : status === 403 ? 'verified_account_required' : 'request_failed'), state);
    }
  }

  return staticResponse(request, env);
}

export default {
  fetch(request: Request, env: Env): Promise<Response> {
    return handleRequest(request, env);
  },
};
