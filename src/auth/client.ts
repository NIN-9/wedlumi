import { createAuthClient } from '@neon/auth';
import { BetterAuthReactAdapter } from '@neon/auth/react/adapters';

export const auth = createAuthClient(new URL('/api/auth', window.location.origin).toString(), {
  adapter: BetterAuthReactAdapter(),
});

let pendingInviteToken: string | null = null;

export function captureInviteFromFragment(): string | null {
  if (typeof window === 'undefined') return pendingInviteToken;
  const fragment = new URLSearchParams(window.location.hash.slice(1));
  const token = fragment.get('invite');
  if (token) {
    pendingInviteToken = token;
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}`);
  }
  return pendingInviteToken;
}

export function clearPendingInvite(): void {
  pendingInviteToken = null;
}
