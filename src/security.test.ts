// @vitest-environment node
import { describe, expect, it } from 'vitest';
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

const APP_ORIGIN = 'https://feat-etapp-01-auth-wedding-projects-wedlumi.nin9.workers.dev';

describe('invitation token handling', () => {
  it('creates a canonical 256-bit URL token that hashes identically at creation and acceptance', async () => {
    const bytes = Uint8Array.from({ length: 32 }, (_, index) => index);
    const issued = await createInvitationSecret(bytes);
    expect(issued.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(issued.hash).toMatch(/^[a-f0-9]{64}$/);
    await expect(hashInvitationToken(issued.token)).resolves.toBe(issued.hash);
  });

  it('hashes a changed token to a different value and rejects noncanonical tokens', async () => {
    const issued = await createInvitationSecret(Uint8Array.from({ length: 32 }, (_, index) => index + 1));
    const changed = `${issued.token[0] === 'A' ? 'B' : 'A'}${issued.token.slice(1)}`;
    await expect(hashInvitationToken(changed)).resolves.not.toBe(issued.hash);
    await expect(hashInvitationToken(`${issued.token}=`)).resolves.toBeNull();
  });

  it('projects only the hash into the database insert payload', async () => {
    const issued = await createInvitationSecret(Uint8Array.from({ length: 32 }, (_, index) => 255 - index));
    const payload = invitationStoragePayload('recipient@example.test', issued);
    expect(payload).toEqual({ recipientEmail: 'recipient@example.test', tokenHash: issued.hash });
    expect(payload).not.toHaveProperty('token');
    expect(JSON.stringify(payload)).not.toContain(issued.token);
  });
});

describe('Auth proxy boundary', () => {
  it('allows only the specific Auth endpoint and HTTP method pairs', () => {
    expect(allowedAuthMethod('get-session', 'GET')).toBe(true);
    expect(allowedAuthMethod('sign-out', 'POST')).toBe(true);
    expect(allowedAuthMethod('delete-user', 'POST')).toBe(false);
    expect(allowedAuthMethod('get-session', 'POST')).toBe(false);
    expect(allowedAuthMethod('sign-in/email', 'PUT')).toBe(false);
  });

  it('accepts JSON media types and rejects form and lookalike content types', () => {
    expect(isJsonContentType('application/json')).toBe(true);
    expect(isJsonContentType('Application/JSON; charset=utf-8')).toBe(true);
    expect(isJsonContentType('application/jsonp')).toBe(false);
    expect(isJsonContentType('application/x-www-form-urlencoded')).toBe(false);
    expect(isJsonContentType(null)).toBe(false);
  });

  it('accepts real ISO calendar dates and rejects impossible dates', () => {
    expect(isValidIsoDate('2028-02-29')).toBe(true);
    expect(isValidIsoDate('2027-02-29')).toBe(false);
    expect(isValidIsoDate('2027-13-01')).toBe(false);
    expect(isValidIsoDate('June 12, 2027')).toBe(false);
  });

  it.each(['/planera', '/konto?from=invite', `${APP_ORIGIN}/planera`])('accepts same-origin redirect %s', (value) => {
    expect(validRedirect(value, APP_ORIGIN)).toBe(true);
  });

  it.each([
    '//evil.example/path',
    String.raw`\\evil.example\path`,
    '/%5c%5cevil.example/path',
    '/%252f%252fevil.example/path',
    'https://user:password@feat-etapp-01-auth-wedding-projects-wedlumi.nin9.workers.dev/konto',
    'https://evil.example/path',
    'https%3A%2F%2Fevil.example/path',
    '/%E0%A4%A',
  ])('rejects unsafe or malformed redirect %s', (value) => {
    expect(validRedirect(value, APP_ORIGIN)).toBe(false);
  });
});

describe('session and cookie handling', () => {
  it('requires a valid future Auth session expiry', () => {
    const now = Date.parse('2026-12-14T12:00:00.000Z');
    expect(sessionIsCurrent('2026-12-14T12:00:01.000Z', now)).toBe(true);
    expect(sessionIsCurrent('2026-12-14T12:00:00.000Z', now)).toBe(false);
    expect(sessionIsCurrent('not-a-date', now)).toBe(false);
    expect(sessionIsCurrent(undefined, now)).toBe(false);
  });

  it('preserves multiple Set-Cookie headers as separate values', () => {
    const source = new Headers();
    source.append('Set-Cookie', 'session=one; HttpOnly; Secure');
    source.append('Set-Cookie', 'session_data=two; HttpOnly; Secure');
    const target = new Headers();
    appendSetCookieHeaders(target, source);
    expect(target.getSetCookie()).toEqual(['session=one; HttpOnly; Secure', 'session_data=two; HttpOnly; Secure']);
  });
});

describe('preview database isolation', () => {
  it('matches only the configured pooled test branch and app role', () => {
    expect(previewDatabaseTargetIsValid('postgresql://wedlumi_app:secret@ep-withered-butterfly-bha4tl8z-pooler.c-10.eu-central-1.aws.neon.tech/wedlumi?sslmode=require')).toBe(true);
    expect(previewDatabaseTargetIsValid('postgresql://wedlumi_app:secret@ep-withered-butterfly-bha4tl8z-pooler.c-10.eu-central-1.aws.neon.tech.evil.example/wedlumi')).toBe(false);
    expect(previewDatabaseTargetIsValid('postgresql://owner:secret@ep-withered-butterfly-bha4tl8z-pooler.c-10.eu-central-1.aws.neon.tech/wedlumi')).toBe(false);
    expect(previewDatabaseTargetIsValid('postgresql://wedlumi_app:secret@ep-other-pooler.c-10.eu-central-1.aws.neon.tech/wedlumi')).toBe(false);
  });
});
