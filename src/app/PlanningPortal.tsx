import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { auth, captureInviteFromFragment, clearInviteReopenReminder, clearPendingInvite, consumeInviteReopenReminder, setInviteReopenReminder } from '../auth/client';

type Wedding = {
  id: string;
  name: string;
  partnerNames: string[];
  weddingDate: string | null;
  timezone: string;
  currency: string;
  language: 'sv' | 'en';
};
type Member = { id: string; displayName: string; isCurrentUser: boolean; role: string; joinedAt: string };
type Invite = { id: string; email: string; createdAt: string; expiresAt: string; status: string };
type Profile = { id: string; display_name: string; language_preference: 'sv' | 'en' };

async function api<T>(url: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch(url, {
    method,
    credentials: 'same-origin',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store',
  });
  const result = await response.json().catch(() => ({})) as T & { error?: string };
  if (!response.ok) throw new Error(result.error ?? 'request_failed');
  return result;
}

function errorKey(error: unknown): string {
  const message = error instanceof Error ? error.message : '';
  return ['request_failed', 'not_found', 'invalid_wedding', 'invalid_profile', 'invalid_email', 'invitation_already_pending', 'invalid_invitation', 'invitation_expired', 'email_mismatch', 'last_owner_or_not_member', 'verified_account_required'].includes(message) ? message : 'request_failed';
}

export function AccountPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const session = auth.useSession();
  const [mode, setMode] = useState<'login' | 'register' | 'verify' | 'forgot' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (session.data?.user?.emailVerified) navigate('/planera', { replace: true });
  }, [navigate, session.data?.user]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(''); setNotice('');
    try {
      if (mode === 'register') {
        await auth.signUp.email({ email, password, name });
        setMode('verify'); setNotice('verification_sent');
      } else if (mode === 'login') {
        await auth.signIn.email({ email, password });
        navigate('/planera', { replace: true });
      } else if (mode === 'verify') {
        await api('/api/auth/email-otp/verify-email', 'POST', { email, otp: code });
        setMode('login'); setNotice('email_verified');
      } else if (mode === 'forgot') {
        await api('/api/auth/email-otp/send-verification-otp', 'POST', { email, type: 'forget-password' });
        setMode('reset'); setNotice('reset_code_sent');
      } else {
        await api('/api/auth/email-otp/reset-password', 'POST', { email, otp: code, password });
        setMode('login'); setPassword(''); setCode(''); setNotice('password_reset');
      }
    } catch {
      setError('auth_request_failed');
    } finally { setBusy(false); }
  }

  async function resendVerification() {
    setBusy(true); setError(''); setNotice('');
    try {
      await api('/api/auth/email-otp/send-verification-otp', 'POST', { email, type: 'email-verification' });
      setMode('verify'); setNotice('verification_sent');
    } catch { setError('auth_request_failed'); }
    finally { setBusy(false); }
  }

  const title = mode === 'login' ? t('accountLoginTitle') : mode === 'register' ? t('accountRegisterTitle') : mode === 'verify' ? t('accountVerifyTitle') : mode === 'forgot' ? t('accountForgotTitle') : t('accountResetTitle');
  return (
    <main className="account-page">
      <header className="account-header"><Link to="/">Wedlumi</Link><span>{t('accountSecure')}</span></header>
      <section className="account-panel" aria-labelledby="account-title">
        <p className="eyebrow">{t('portalWorkspace')}</p>
        <h1 id="account-title">{title}</h1>
        {session.isPending ? <p role="status">{t('loading')}</p> : (
          <form onSubmit={(event) => void submit(event)}>
            {mode === 'register' && <label>{t('profileName')}<input autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} required maxLength={120} /></label>}
            <label>{t('email')}<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={254} /></label>
            {['login', 'register', 'reset'].includes(mode) && <label>{mode === 'reset' ? t('newPassword') : t('password')}<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} maxLength={128} /></label>}
            {['verify', 'reset'].includes(mode) && <label>{t('verificationCode')}<input inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(event) => setCode(event.target.value)} required maxLength={12} /></label>}
            {error && <p className="form-error" role="alert">{t(error)}</p>}
            {notice && <p className="form-success" role="status">{t(notice)}</p>}
            <button className="button button-dark" type="submit" disabled={busy}>{busy ? t('saving') : mode === 'login' ? t('accountLogin') : mode === 'register' ? t('accountCreate') : mode === 'verify' ? t('verifyEmail') : mode === 'forgot' ? t('sendCode') : t('resetPassword')}</button>
          </form>
        )}
        <nav className="account-actions" aria-label={t('accountActions')}>
          {mode === 'login' && <><button type="button" className="text-button" onClick={() => { setError(''); setNotice(''); setMode('register'); }}>{t('accountNeed')}</button><button type="button" className="text-button" onClick={() => { setError(''); setNotice(''); setMode('forgot'); }}>{t('accountForgot')}</button><button type="button" className="text-button" onClick={() => void resendVerification()} disabled={busy}>{t('resendVerification')}</button></>}
          {mode !== 'login' && <button type="button" className="text-button" onClick={() => { setError(''); setNotice(''); setMode('login'); }}>{t('accountBackToLogin')}</button>}
        </nav>
      </section>
    </main>
  );
}

export function PlanningPortal() {
  const { t } = useTranslation();
  const session = auth.useSession();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [weddings, setWeddings] = useState<Wedding[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [members, setMembers] = useState<Member[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [inviteToken, setInviteToken] = useState<string | null>(() => captureInviteFromFragment());
  const [inviteConfirmedKey, setInviteConfirmedKey] = useState('');
  const [inviteCheckResult, setInviteCheckResult] = useState<{ key: string; status: 'eligible' | 'email_mismatch' | 'unavailable' | 'request_failed' }>({ key: '', status: 'unavailable' });
  const [inviteCheckRetry, setInviteCheckRetry] = useState(0);
  const [inviteReopenRequired, setInviteReopenRequired] = useState(() => inviteToken ? false : consumeInviteReopenReminder());
  const [forceSignedOut, setForceSignedOut] = useState(false);
  const [inviteUrl, setInviteUrl] = useState('');
  const currentUser = session.data?.user;
  const inviteCheckKey = `${inviteToken ?? ''}:${currentUser?.id ?? ''}:${currentUser?.emailVerified ? 'verified' : 'unverified'}:${inviteCheckRetry}`;
  const inviteCheckStatus = !inviteToken || forceSignedOut ? 'idle' : !currentUser ? 'checking' : !currentUser.emailVerified ? 'unavailable' : inviteCheckResult.key === inviteCheckKey ? inviteCheckResult.status : 'checking';
  const inviteConfirmed = inviteConfirmedKey === inviteCheckKey;
  const [profileOwnerId, setProfileOwnerId] = useState('');
  const previousUserId = useRef<string | null>(null);
  const inviteLinkInput = useRef<HTMLInputElement>(null);
  const selected = useMemo(() => weddings.find((wedding) => wedding.id === selectedId) ?? null, [selectedId, weddings]);

  useEffect(() => {
    function resumeInviteFromLink() {
      const token = captureInviteFromFragment();
      if (token) {
        setInviteToken(token);
        setInviteConfirmedKey('');
        setInviteReopenRequired(false);
      }
    }
    window.addEventListener('hashchange', resumeInviteFromLink);
    return () => window.removeEventListener('hashchange', resumeInviteFromLink);
  }, []);

  useEffect(() => {
    let active = true;
    const user = currentUser;
    if (!inviteToken || !user || forceSignedOut) {
      return () => { active = false; };
    }
    if (!user.emailVerified) return () => { active = false; };

    void api<{ eligible: boolean; reason: string | null }>('/api/invitations/check', 'POST', { token: inviteToken })
      .then((result) => {
        if (active) setInviteCheckResult({ key: inviteCheckKey, status: result.eligible ? 'eligible' : result.reason === 'email_mismatch' ? 'email_mismatch' : 'unavailable' });
      })
      .catch(() => { if (active) setInviteCheckResult({ key: inviteCheckKey, status: 'request_failed' }); });
    return () => { active = false; };
  }, [currentUser, forceSignedOut, inviteCheckKey, inviteCheckRetry, inviteToken]);

  const reload = useCallback(async (initialDisplayName = '') => {
    const [profileResult, weddingResult] = await Promise.all([
      api<{ profile: Profile | null }>('/api/profile'),
      api<{ weddings: Wedding[] }>('/api/weddings'),
    ]);
    const profile = profileResult.profile ?? (await api<{ profile: Profile }>('/api/profile', 'POST', { displayName: initialDisplayName })).profile;
    setProfile(profile);
    setWeddings(weddingResult.weddings);
    setSelectedId((current) => weddingResult.weddings.some((wedding) => wedding.id === current) ? current : weddingResult.weddings[0]?.id ?? '');
  }, []);

  useEffect(() => {
    const user = session.data?.user;
    const userId = user?.id ?? null;
    if (previousUserId.current && previousUserId.current !== userId) {
      void Promise.resolve().then(() => {
        clearPendingInvite(); setInviteToken(null); setInviteUrl(''); setProfileOwnerId('');
        setProfile(null); setWeddings([]); setMembers([]); setInvites([]);
      });
    }
    previousUserId.current = userId;
    if (user && !forceSignedOut) {
      // Start after this effect completes; reload updates React state after its network requests.
      void Promise.resolve().then(() => reload(user.name)).then(() => setProfileOwnerId(user.id)).catch((caught) => setError(errorKey(caught)));
    }
    else {
      void Promise.resolve().then(() => { setProfileOwnerId(''); setProfile(null); setWeddings([]); setMembers([]); setInvites([]); });
    }
  }, [forceSignedOut, reload, session.data?.user]);

  useEffect(() => {
    if (!selectedId) {
      void Promise.resolve().then(() => { setMembers([]); setInvites([]); });
      return;
    }
    let active = true;
    void Promise.all([
      api<{ members: Member[] }>(`/api/weddings/${selectedId}/members`),
      api<{ invitations: Invite[] }>(`/api/weddings/${selectedId}/invitations`),
    ]).then(([memberResult, inviteResult]) => {
      if (active) { setMembers(memberResult.members); setInvites(inviteResult.invitations); }
    }).catch((caught) => { if (active) setError(errorKey(caught)); });
    return () => { active = false; };
  }, [selectedId, weddings]);

  async function signOut() {
    setBusy(true);
    try {
      const reopeningInvite = Boolean(inviteToken);
      const signOutResult = await auth.signOut();
      if (signOutResult.error) throw signOutResult.error;
      clearPendingInvite(); setInviteToken(null); setInviteConfirmedKey('');
      setInviteUrl(''); setProfile(null); setWeddings([]); setMembers([]); setInvites([]);
      setForceSignedOut(true);
      if (reopeningInvite) { setInviteReopenReminder(); setInviteReopenRequired(true); }
    }
    catch { setError('auth_request_failed'); }
    finally { setBusy(false); }
  }

  async function createWedding(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError('');
    const form = new FormData(event.currentTarget);
    try {
      const created = await api<{ id: string }>('/api/weddings', 'POST', {
        name: form.get('name'), partnerNames: [form.get('partnerOne'), form.get('partnerTwo')].filter(Boolean),
        weddingDate: form.get('weddingDate') || null, timezone: form.get('timezone'), currency: form.get('currency'), language: form.get('language'),
      });
      await reload(); setSelectedId(created.id); setShowCreateForm(false); setMembers([]); setInvites([]); setInviteUrl(''); setNotice('projectCreated');
    } catch (caught) { setError(errorKey(caught)); }
    finally { setBusy(false); }
  }

  function selectWedding(id: string) {
    setSelectedId(id);
    setShowCreateForm(false);
    setMembers([]);
    setInvites([]);
    setInviteUrl('');
    setError('');
    setNotice('');
  }

  async function saveWedding(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!selected) return;
    setBusy(true); setError('');
    const form = new FormData(event.currentTarget);
    try {
      await api(`/api/weddings/${selected.id}`, 'PATCH', {
        name: form.get('name'), partnerNames: [form.get('partnerOne'), form.get('partnerTwo')].filter(Boolean),
        weddingDate: form.get('weddingDate') || null, timezone: form.get('timezone'), currency: form.get('currency'), language: form.get('language'),
      });
      await reload(); setNotice('saved');
    } catch (caught) { setError(errorKey(caught)); }
    finally { setBusy(false); }
  }

  async function acceptInvite() {
    if (!inviteToken || inviteCheckStatus !== 'eligible' || !inviteConfirmed) return; setBusy(true); setError('');
    try { await api('/api/invitations/accept', 'POST', { token: inviteToken }); clearPendingInvite(); clearInviteReopenReminder(); setInviteReopenRequired(false); setInviteToken(null); setInviteConfirmedKey(''); await reload(); setNotice('invitationAccepted'); }
    catch (caught) {
      const key = errorKey(caught);
      setError(key === 'email_mismatch' ? '' : key);
      if (key === 'email_mismatch') { setInviteCheckResult({ key: inviteCheckKey, status: 'email_mismatch' }); setInviteConfirmedKey(''); }
    }
    finally { setBusy(false); }
  }

  async function createInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!selected) return; setBusy(true); setError('');
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const result = await api<{ invitation: { id: string; inviteUrl: string } }>(`/api/weddings/${selected.id}/invitations`, 'POST', { email: form.get('email') });
      setInviteUrl(result.invitation.inviteUrl);
      let copied = false;
      try { await navigator.clipboard.writeText(result.invitation.inviteUrl); copied = true; } catch { /* The link remains available in the read-only field below. */ }
      await reload(); setNotice(copied ? 'invitationCopied' : 'invitationCreated'); formElement.reset();
    } catch (caught) { setError(errorKey(caught)); }
    finally { setBusy(false); }
  }

  async function copyInviteLink() {
    if (!inviteUrl) return;
    setError('');
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setNotice('invitationCopied');
    } catch {
      inviteLinkInput.current?.focus();
      inviteLinkInput.current?.select();
      setNotice('copyLinkFallback');
    }
  }

  async function revokeInvite(id: string) {
    if (!selected) return; setBusy(true); setError('');
    try { await api(`/api/weddings/${selected.id}/invitations?id=${encodeURIComponent(id)}`, 'DELETE'); setInviteUrl(''); await reload(); setNotice('invitationRevoked'); }
    catch (caught) { setError(errorKey(caught)); }
    finally { setBusy(false); }
  }

  async function leaveWedding() {
    if (!selected) return; setBusy(true); setError('');
    try { await api(`/api/weddings/${selected.id}/leave`, 'POST', {}); await reload(); setNotice('projectLeft'); }
    catch (caught) { setError(errorKey(caught)); }
    finally { setBusy(false); }
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError('');
    const form = new FormData(event.currentTarget);
    try {
      const result = await api<{ profile: Profile }>('/api/profile', 'PATCH', { displayName: form.get('displayName') });
      setProfile(result.profile); setNotice('profileSaved');
    } catch (caught) { setError(errorKey(caught)); }
    finally { setBusy(false); }
  }

  if (session.isPending || (!forceSignedOut && session.data?.user && profileOwnerId !== session.data.user.id)) return <main className="portal-loading" role="status">{t('loading')}</main>;
  if (forceSignedOut || !session.data?.user) return <main className="portal-loading"><h1>{t('portalPrivateTitle')}</h1><p>{t('portalPrivateBody')}</p>{inviteToken && <p role="status">{t('inviteSignInResume')}</p>}{inviteReopenRequired && <p role="status">{t('inviteReopenAfterSwitch')}</p>}<Link className="button button-dark" to="/konto">{t('accountLogin')}</Link></main>;
  if (!session.data.user.emailVerified) return <main className="portal-loading"><h1>{t('verifyBeforePlanning')}</h1><p>{t('verifyBeforePlanningBody')}</p><Link className="button button-dark" to="/konto">{t('accountLogin')}</Link></main>;

  return (
    <main className="planning-app">
      <header className="planning-header">
        <Link to="/" className="planning-brand">Wedlumi</Link>
        <div className="planning-user"><span>{profile?.display_name || session.data.user.name}<small className="account-email">{session.data.user.email}</small></span><button className="text-button" type="button" onClick={() => void signOut()} disabled={busy}>{t('signOut')}</button></div>
      </header>
      <section className="planning-content">
        <div className="planning-heading"><div><p className="eyebrow">{t('portalWorkspace')}</p><h1>{t('portalTitle')}</h1></div></div>
        {!inviteToken && inviteReopenRequired && <p role="status">{t('inviteReopenAfterSwitch')}</p>}
        {inviteToken && <aside className="invite-banner"><div><strong>{t('pendingInvitationTitle')}</strong><p>{t('pendingInvitationBody')}</p><p><strong>{t('signedInAccount')}</strong> {session.data.user.email}</p>
          {inviteCheckStatus === 'checking' && <p role="status">{t('checkingInvitation')}</p>}
          {inviteCheckStatus === 'email_mismatch' && <p role="alert">{t('inviteWrongAccount')}</p>}
          {inviteCheckStatus === 'email_mismatch' && <button className="text-button" type="button" onClick={() => void signOut()} disabled={busy}>{t('switchAccount')}</button>}
          {inviteCheckStatus === 'unavailable' && <p role="alert">{t('inviteUnavailable')}</p>}
          {inviteCheckStatus === 'request_failed' && <><p role="alert">{t('inviteCheckFailed')}</p><button className="text-button" type="button" onClick={() => setInviteCheckRetry((value) => value + 1)} disabled={busy}>{t('retryInviteCheck')}</button></>}
          {inviteCheckStatus === 'eligible' && <label className="invite-confirm"><input type="checkbox" checked={inviteConfirmed} onChange={(event) => setInviteConfirmedKey(event.target.checked ? inviteCheckKey : '')} />{t('confirmInviteAccount')}</label>}
        </div><button className="button button-dark" type="button" onClick={() => void acceptInvite()} disabled={busy || inviteCheckStatus !== 'eligible' || !inviteConfirmed}>{t('acceptInvitation')}</button></aside>}
        {error && <p className="form-error" role="alert">{t(error)}</p>}{notice && <p className="form-success" role="status">{t(notice)}</p>}
        <section className="planning-section profile-editor"><h2>{t('profileSettings')}</h2><form className="invite-form" onSubmit={(event) => void saveProfile(event)}><label>{t('profileName')}<input name="displayName" required maxLength={120} defaultValue={profile?.display_name || session.data.user.name} /></label><button className="button button-dark" type="submit" disabled={busy}>{t('saveSettings')}</button></form></section>
        {weddings.length > 0 && <div className="project-controls">
          <div className="project-switcher"><label htmlFor="project-select">{t('selectProject')}</label><select id="project-select" value={selectedId} onChange={(event) => selectWedding(event.target.value)}>{weddings.map((wedding) => <option value={wedding.id} key={wedding.id}>{wedding.name}</option>)}</select></div>
          <button className="button button-dark project-create-toggle" type="button" onClick={() => { setShowCreateForm(true); setError(''); setNotice(''); }} disabled={busy}>{t('createNewProject')}</button>
        </div>}
        {showCreateForm || !selected ? (
          <section className="planning-section" aria-labelledby="create-project-title"><h2 id="create-project-title">{t('createProjectTitle')}</h2><p>{t('createProjectBody')}</p>
            <WeddingForm submit={createWedding} busy={busy} t={t} />
            {weddings.length > 0 && <button className="text-button project-create-cancel" type="button" onClick={() => { setShowCreateForm(false); setError(''); }} disabled={busy}>{t('cancelProjectCreation')}</button>}
          </section>
        ) : <>
          <section className="planning-section"><h2>{t('sharedSettings')}</h2><p>{t('sharedSettingsBody')}</p><WeddingForm key={selected.id} wedding={selected} submit={saveWedding} busy={busy} t={t} /></section>
          <div className="planning-columns">
            <section className="planning-section"><h2>{t('projectMembers')}</h2><ul className="member-list">{members.map((member) => <li key={member.id}><span>{member.displayName}{member.isCurrentUser ? ` · ${t('you')}` : ''}</span><span>{t('ownerRole')}</span></li>)}</ul>
              <form className="invite-form" onSubmit={(event) => void createInvite(event)}><label>{t('inviteEmail')}<input type="email" name="email" required maxLength={254} autoComplete="email" /></label><button className="button button-dark" type="submit" disabled={busy}>{t('createInvite')}</button></form>
              {inviteUrl && <div className="invite-link"><label>{t('invitationLink')}<input ref={inviteLinkInput} readOnly value={inviteUrl} onFocus={(event) => event.currentTarget.select()} /></label><button className="button button-dark" type="button" onClick={() => void copyInviteLink()}>{t('copyLink')}</button></div>}
              <ul className="invite-list">{invites.map((invite) => <li key={invite.id}><span>{invite.email}<small>{t('expires')} {new Date(invite.expiresAt).toLocaleDateString()}</small></span><button className="text-button" type="button" disabled={busy} onClick={() => void revokeInvite(invite.id)}>{t('revokeInvite')}</button></li>)}</ul>
            </section>
            <section className="planning-section leave-section"><h2>{t('leaveProjectTitle')}</h2><p>{t('leaveProjectBody')}</p><button className="text-button danger-button" type="button" disabled={busy || members.length < 2} onClick={() => void leaveWedding()}>{t('leaveProject')}</button></section>
          </div>
        </>}
      </section>
    </main>
  );
}

function WeddingForm({ wedding, submit, busy, t }: { wedding?: Wedding; submit: (event: FormEvent<HTMLFormElement>) => void; busy: boolean; t: (key: string) => string }) {
  const partners = wedding?.partnerNames ?? [];
  return <form className="wedding-form" onSubmit={(event) => void submit(event)}>
    <label>{t('projectName')}<input name="name" required maxLength={120} defaultValue={wedding?.name ?? ''} /></label>
    <div className="form-row"><label>{t('partnerNameOne')}<input name="partnerOne" maxLength={120} defaultValue={partners[0] ?? ''} /></label><label>{t('partnerNameTwo')}<input name="partnerTwo" maxLength={120} defaultValue={partners[1] ?? ''} /></label></div>
    <div className="form-row"><label>{t('weddingDate')}<input type="date" name="weddingDate" defaultValue={wedding?.weddingDate?.slice(0, 10) ?? ''} /></label><label>{t('timezone')}<input name="timezone" required defaultValue={wedding?.timezone ?? 'Europe/Stockholm'} /></label></div>
    <div className="form-row"><label>{t('currency')}<input name="currency" required minLength={3} maxLength={3} defaultValue={wedding?.currency ?? 'SEK'} /></label><label>{t('projectLanguage')}<select name="language" defaultValue={wedding?.language ?? 'sv'}><option value="sv">Svenska</option><option value="en">English</option></select></label></div>
    <button className="button button-dark" type="submit" disabled={busy}>{busy ? t('saving') : wedding ? t('saveSettings') : t('createProject')}</button>
  </form>;
}
