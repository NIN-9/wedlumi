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
    setInviteReopenReminder();
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}`);
  }
  return pendingInviteToken;
}

export function clearPendingInvite(): void {
  pendingInviteToken = null;
}

const inviteReopenReminderKey = 'wedlumi-invite-reopen-required';

export function setInviteReopenReminder(): void {
  if (typeof window !== 'undefined') window.sessionStorage.setItem(inviteReopenReminderKey, '1');
}

export function consumeInviteReopenReminder(): boolean {
  if (typeof window === 'undefined') return false;
  const required = window.sessionStorage.getItem(inviteReopenReminderKey) === '1';
  window.sessionStorage.removeItem(inviteReopenReminderKey);
  return required;
}

export function clearInviteReopenReminder(): void {
  if (typeof window !== 'undefined') window.sessionStorage.removeItem(inviteReopenReminderKey);
}
