export const INVITATION_TOKEN_BYTES = 32;
export const INVITATION_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

const AUTH_ENDPOINT_METHODS = new Map<string, string>([
  ['get-session', 'GET'],
  ['sign-up/email', 'POST'],
  ['sign-in/email', 'POST'],
  ['sign-out', 'POST'],
  ['email-otp/send-verification-otp', 'POST'],
  ['email-otp/verify-email', 'POST'],
  ['email-otp/reset-password', 'POST'],
]);

export type InvitationSecret = { token: string; hash: string };

function encodeBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function decodeCanonicalToken(token: string): Uint8Array | null {
  if (!INVITATION_TOKEN_PATTERN.test(token)) return null;
  try {
    const base64 = token.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - token.length % 4) % 4);
    const binary = atob(base64);
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    return bytes.length === INVITATION_TOKEN_BYTES && encodeBase64Url(bytes) === token ? bytes : null;
  } catch {
    return null;
  }
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function hashInvitationToken(token: string): Promise<string | null> {
  const tokenBytes = decodeCanonicalToken(token);
  if (!tokenBytes) return null;
  const digestInput = new Uint8Array(tokenBytes.length);
  digestInput.set(tokenBytes);
  return toHex(new Uint8Array(await crypto.subtle.digest('SHA-256', digestInput)));
}

export async function createInvitationSecret(randomBytes = crypto.getRandomValues(new Uint8Array(INVITATION_TOKEN_BYTES))): Promise<InvitationSecret> {
  if (randomBytes.length !== INVITATION_TOKEN_BYTES) throw new Error('invalid_token_entropy');
  const token = encodeBase64Url(randomBytes);
  const hash = await hashInvitationToken(token);
  if (!hash) throw new Error('invalid_token_encoding');
  return { token, hash };
}

export function invitationStoragePayload(recipientEmail: string, secret: InvitationSecret): { recipientEmail: string; tokenHash: string } {
  return { recipientEmail, tokenHash: secret.hash };
}

export function allowedAuthMethod(path: string, method: string): boolean {
  return AUTH_ENDPOINT_METHODS.get(path) === method.toUpperCase();
}

export function isJsonContentType(contentType: string | null): boolean {
  return Boolean(contentType && /^application\/json(?:\s*;|\s*$)/i.test(contentType.trim()));
}

export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function validRedirect(rawValue: string, appOrigin: string): boolean {
  if (!rawValue || rawValue.length > 2048 || [...rawValue].some((char) => {
    const code = char.charCodeAt(0);
    return code < 32 || code === 127 || char === '\\';
  })) return false;
  try {
    const base = new URL(appOrigin);
    let candidate = rawValue;
    for (let depth = 0; depth < 6; depth += 1) {
      if (candidate.startsWith('//')) return false;
      const target = new URL(candidate, base);
      if (target.origin !== base.origin || target.username || target.password) return false;
      if (!candidate.includes('%')) return true;
      const decoded = decodeURIComponent(candidate);
      if (decoded === candidate) return true;
      candidate = decoded;
    }
    return false;
  } catch {
    return false;
  }
}

export function sessionIsCurrent(expiresAt: string | Date | null | undefined, now = Date.now()): boolean {
  const expiry = expiresAt instanceof Date ? expiresAt.getTime() : typeof expiresAt === 'string' ? Date.parse(expiresAt) : NaN;
  return Number.isFinite(expiry) && expiry > now;
}

export function appendSetCookieHeaders(target: Headers, source: Headers): void {
  for (const cookie of source.getSetCookie()) target.append('Set-Cookie', cookie);
}

export function previewDatabaseTargetIsValid(databaseUrl: string, database = 'wedlumi'): boolean {
  try {
    const url = new URL(databaseUrl);
    return url.protocol === 'postgresql:'
      && url.hostname === 'ep-withered-butterfly-bha4tl8z-pooler.c-10.eu-central-1.aws.neon.tech'
      && decodeURIComponent(url.username) === 'wedlumi_app'
      && url.pathname === `/${database}`;
  } catch {
    return false;
  }
}
