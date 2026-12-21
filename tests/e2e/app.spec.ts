import { expect, test } from '@playwright/test';

const copy = {
  sv: {
    homeTitle: 'Ert bröllop. På ert sätt.',
    homeMetaTitle: 'Wedlumi — Ert bröllop. På ert sätt.',
    homeMetaDescription: 'Från första planeringen till sista dansen. Wedlumi samlar gäster, inbjudningar och bröllopets ögonblick på en plats.',
    homeCopy: [
      'Från första planeringen till sista dansen. Wedlumi utvecklas för att samla gäster, inbjudningar, budget och alla bröllopets ögonblick på en plats.',
      'Ett helt bröllop, samlat på en plats.', 'Funktionerna utvecklas stegvis och är inte tillgängliga ännu.',
      'Planera tillsammans', 'Budget, uppgifter, leverantörer och hela bröllopshelgens program.',
      'Samla era gäster', 'Inbjudningar, OSA, boende och alla människor ni vill fira med.',
      'Gör det till ert', 'En personlig bröllopshemsida och en visuell identitet som speglar er.',
      'Allt börjar med ett löfte.', 'En genomtänkt plats för allt ni vill skapa tillsammans.', 'En idé i utveckling',
    ],
    homeLink: 'Wedlumi – startsida', mainNavigation: 'Huvudnavigation', languageGroup: 'Välj språk',
    portalTitle: 'Planera tillsammans', portalBody: 'Logga in eller skapa ett konto för att öppna dina bröllopsprojekt.',
    login: 'Logga in', accountTitle: 'Logga in', email: 'E-postadress', password: 'Lösenord',
    createAccount: 'Skapa ett konto', forgotPassword: 'Glömt lösenordet?', notFound: 'Den här sidan finns inte',
  },
  en: {
    homeTitle: 'Your wedding. Your way.',
    homeMetaTitle: 'Wedlumi — Your wedding. Your way.',
    homeMetaDescription: 'From the first plans to the last dance. Wedlumi is being made to bring guests, invitations and every wedding moment together in one place.',
    homeCopy: [
      'From the first plans to the last dance. Wedlumi is being made to bring guests, invitations, the budget and every wedding moment together in one place.',
      'A whole wedding, gathered in one place.', 'Features are being developed step by step and are not available yet.',
      'Plan together', 'Budget, tasks, suppliers and the full wedding-weekend schedule.',
      'Bring your guests together', 'Invitations, RSVPs, accommodation and everyone you want to celebrate with.',
      'Make it yours', 'A personal wedding website and a visual identity that reflects you.',
      'It all starts with a promise.', 'A thoughtful place for everything you want to create together.', 'An idea in the making',
    ],
    homeLink: 'Wedlumi — home page', mainNavigation: 'Main navigation', languageGroup: 'Choose language',
    portalTitle: 'Plan together', portalBody: 'Sign in or create an account to open your wedding projects.',
    login: 'Sign in', accountTitle: 'Sign in', email: 'Email address', password: 'Password',
    createAccount: 'Create an account', forgotPassword: 'Forgot password?', notFound: 'This page is not here',
  },
} as const;

test.beforeEach(async ({ page }) => {
  await page.route('**/api/auth/get-session**', (route) => route.fulfill({ json: { data: null, error: null } }));
});

for (const language of ['sv', 'en'] as const) {
  test(`home content, metadata and language controls use ${language}`, async ({ page }) => {
    const text = copy[language];
    await page.goto('/');
    if (language === 'en') await page.getByRole('button', { name: 'EN' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', language);
    await expect(page).toHaveTitle(text.homeMetaTitle);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', text.homeMetaDescription);
    await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName(text.homeTitle);
    await expect(page.getByRole('link', { name: text.homeLink })).toBeVisible();
    await expect(page.getByRole('navigation', { name: text.mainNavigation })).toBeVisible();
    await expect(page.getByRole('group', { name: text.languageGroup })).toBeVisible();
    const body = await page.locator('body').innerText();
    for (const phrase of text.homeCopy) expect(body).toContain(phrase);
  });

  test(`private portal and account entry are localized in ${language}`, async ({ page }) => {
    const text = copy[language];
    await page.goto('/');
    if (language === 'en') await page.getByRole('button', { name: 'EN' }).click();
    await page.goto('/planera');
    await expect(page.locator('html')).toHaveAttribute('lang', language);
    await expect(page.getByRole('heading', { level: 1, name: text.portalTitle })).toBeVisible();
    await expect(page.getByText(text.portalBody)).toBeVisible();
    await expect(page.getByRole('link', { name: text.login })).toHaveAttribute('href', '/konto');
    await page.getByRole('link', { name: text.login }).click();
    await expect(page).toHaveURL(/\/konto$/);
    await expect(page.getByRole('heading', { level: 1, name: text.accountTitle })).toBeVisible();
    await expect(page.getByLabel(text.email)).toBeVisible();
    await expect(page.getByLabel(text.password)).toBeVisible();
    await expect(page.getByRole('button', { name: text.createAccount })).toBeVisible();
    await expect(page.getByRole('button', { name: text.forgotPassword })).toBeVisible();
  });
}

test('language choice persists and the not-found route follows it', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'EN' }).click();
  await page.reload();
  await page.goto('/missing-page');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { level: 1, name: copy.en.notFound })).toBeVisible();
});

test('navigation, direct routes, and browser console work', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto('/');
  await page.getByRole('navigation', { name: copy.sv.mainNavigation }).getByRole('link', { name: 'Se planeringsvyn' }).click();
  await expect(page).toHaveURL(/\/planera\/?$/);
  await expect(page.getByRole('heading', { level: 1, name: copy.sv.portalTitle })).toBeVisible();
  await page.goto('/konto');
  await expect(page.getByRole('heading', { level: 1, name: copy.sv.accountTitle })).toBeVisible();
  await page.goto('/missing-page');
  await expect(page.getByRole('heading', { level: 1, name: copy.sv.notFound })).toBeVisible();
  expect(errors).toEqual([]);
});

test('invitation fragment is removed from the address bar and browser storage', async ({ page }) => {
  await page.goto('/planera/#invite=abcdefghijklmnopqrstuvwxyz0123456789ABCDEFG');
  await expect(page).toHaveURL(/\/planera\/?$/);
  expect(await page.evaluate(() => location.hash)).toBe('');
  expect(await page.evaluate(() => JSON.stringify([localStorage, sessionStorage].map((storage) => Object.entries(storage))))).not.toContain('abcdefghijklmnopqrstuvwxyz0123456789ABCDEFG');
});

async function mockInviteAccount(page: import('@playwright/test').Page, email: string) {
  await page.route('**/api/auth/get-session**', (route) => route.fulfill({ json: {
    user: { id: `user-${email}`, name: 'Syntetiskt konto', email, emailVerified: true },
    session: { id: `session-${email}`, userId: `user-${email}`, expiresAt: '2099-01-01T00:00:00.000Z' },
  } }));
  await page.route('**/api/profile', (route) => route.fulfill({ json: { profile: { id: 'synthetic-profile', display_name: 'Syntetiskt konto', language_preference: 'sv' } } }));
  await page.route('**/api/weddings', (route) => route.fulfill({ json: { weddings: [] } }));
  await page.route('**/api/invitations/check', (route) => route.fulfill({ json: { eligible: true, reason: null } }));
}

test('invite acceptance shows the signed-in identity and requires confirmation', async ({ page }) => {
  const token = 'abcdefghijklmnopqrstuvwxyz0123456789ABCDEFG';
  await mockInviteAccount(page, 'account-b@example.test');
  let checkRequests = 0;
  let acceptanceRequests = 0;
  await page.route('**/api/invitations/check', async (route) => {
    checkRequests += 1;
    expect(route.request().postDataJSON()).toEqual({ token });
    const response = { eligible: true, reason: null };
    expect(Object.keys(response)).toEqual(['eligible', 'reason']);
    await route.fulfill({ json: response });
  });
  let acceptRequests = 0;
  await page.route('**/api/invitations/accept', async (route) => {
    acceptRequests += 1;
    acceptanceRequests += 1;
    await route.fulfill({ json: { result: 'accepted' } });
  });
  await page.goto(`/planera/#invite=${token}`);
  await expect(page.locator('.account-email')).toHaveText('account-b@example.test');
  await expect(page.getByRole('checkbox', { name: /Jag bekräftar/ })).toBeVisible();
  const accept = page.getByRole('button', { name: 'Acceptera inbjudan' });
  await expect(accept).toBeDisabled();
  expect(checkRequests).toBe(1);
  expect(acceptanceRequests).toBe(0);
  await page.getByRole('checkbox', { name: /Jag bekräftar/ }).check();
  await expect(accept).toBeEnabled();
  await accept.click();
  await expect(page.getByRole('status')).toContainText('Du har gått med i projektet.');
  expect(acceptRequests).toBe(1);
});

test('wrong account can switch and must reopen the invitation link', async ({ page }) => {
  await mockInviteAccount(page, 'account-a@example.test');
  let acceptRequests = 0;
  await page.route('**/api/invitations/check', (route) => route.fulfill({ json: { eligible: false, reason: 'email_mismatch' } }));
  await page.route('**/api/invitations/accept', (route) => { acceptRequests += 1; return route.fulfill({ status: 403, json: { error: 'email_mismatch' } }); });
  await page.route('**/api/auth/sign-out**', (route) => route.fulfill({ json: { success: true } }));
  const token = 'abcdefghijklmnopqrstuvwxyz0123456789ABCDEFG';
  await page.goto(`/planera/#invite=${token}`);
  const accept = page.getByRole('button', { name: 'Acceptera inbjudan' });
  await expect(accept).toBeDisabled();
  await expect(page.getByRole('alert').first()).toContainText('Det här verifierade kontot matchar inte inbjudan.');
  await expect(page.locator('.account-email')).toHaveText('account-a@example.test');
  await expect(page.getByText('account-b@example.test')).toHaveCount(0);
  await expect(page.getByText(/Test Wedding/)).toHaveCount(0);
  expect(acceptRequests).toBe(0);
  await page.getByRole('button', { name: 'Byt konto' }).click();
  await expect(page.getByText(/Öppna den ursprungliga inbjudningslänken igen/)).toBeVisible();
  expect(await page.evaluate(() => JSON.stringify([localStorage, sessionStorage].map((storage) => Object.entries(storage))))).not.toContain(token);
});

test('English wrong-account preflight disables acceptance on a mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.addInitScript(() => localStorage.setItem('wedlumi-language', 'en'));
  await mockInviteAccount(page, 'account-c@example.test');
  await page.route('**/api/invitations/check', (route) => route.fulfill({ json: { eligible: false, reason: 'email_mismatch' } }));
  await page.goto('/planera/#invite=abcdefghijklmnopqrstuvwxyz0123456789ABCDEFG');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('alert')).toContainText('This verified account does not match the invitation.');
  await expect(page.getByRole('button', { name: 'Switch account' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Accept invitation' })).toBeDisabled();
  const dimensions = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport);
});

test('invite preflight failure keeps acceptance disabled and can be retried', async ({ page }) => {
  await mockInviteAccount(page, 'account-b@example.test');
  let checks = 0;
  await page.route('**/api/invitations/check', async (route) => {
    checks += 1;
    if (checks === 1) await route.fulfill({ status: 500, json: { error: 'request_failed' } });
    else await route.fulfill({ json: { eligible: true, reason: null } });
  });
  await page.goto('/planera/#invite=abcdefghijklmnopqrstuvwxyz0123456789ABCDEFG');
  await expect(page.getByRole('alert')).toContainText('Det gick inte att kontrollera kontot just nu.');
  await expect(page.getByRole('button', { name: 'Acceptera inbjudan' })).toBeDisabled();
  await page.getByRole('button', { name: 'Försök igen' }).click();
  await expect(page.getByRole('checkbox', { name: /Jag bekräftar/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Acceptera inbjudan' })).toBeDisabled();
  expect(checks).toBe(2);
});

test('signed-out invitation shows no recipient or project information', async ({ page }) => {
  await page.goto('/planera/#invite=abcdefghijklmnopqrstuvwxyz0123456789ABCDEFG');
  await expect(page.getByRole('heading', { name: 'Planera tillsammans' })).toBeVisible();
  await expect(page.getByText(/Logga in med det verifierade konto/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Logga in' })).toHaveAttribute('href', '/konto');
  await expect(page.getByText(/account-[abc]@example\.test/)).toHaveCount(0);
  await expect(page.getByText(/Test Wedding/)).toHaveCount(0);
});

test('reopening a fresh invitation link restores the invitation prompt for the current account', async ({ page }) => {
  await mockInviteAccount(page, 'account-b@example.test');
  const token = 'abcdefghijklmnopqrstuvwxyz0123456789ABCDEFG';
  await page.goto(`/planera/#invite=${token}`);
  await expect(page.getByText('Du har en projektinbjudan', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Planeringsportalen' })).toBeVisible();
  await expect(page.getByText('Du har en projektinbjudan', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('status')).toContainText('Öppna den ursprungliga inbjudningslänken igen');
  await page.goto(`/planera/#invite=${token}`);
  await expect(page.getByText('Du har en projektinbjudan', { exact: true })).toBeVisible();
  await expect(page.locator('.account-email')).toHaveText('account-b@example.test');
  await expect(page.getByText(/Öppna den ursprungliga inbjudningslänken igen/)).toHaveCount(0);
});

test('invite link copy is separate from the required email form', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: (text: string) => { localStorage.setItem('copied-invite-test', text); return Promise.resolve(); } },
    });
  });
  await page.route('**/api/auth/get-session**', (route) => route.fulfill({ json: {
    user: { id: 'synthetic-user-a', name: 'Test Account A', email: 'account-a@example.test', emailVerified: true },
    session: { id: 'synthetic-session-a', userId: 'synthetic-user-a', expiresAt: '2099-01-01T00:00:00.000Z' },
  } }));
  await page.route('**/api/profile', (route) => route.fulfill({ json: { profile: { id: 'synthetic-profile-a', display_name: 'Test Account A', language_preference: 'sv' } } }));
  await page.route('**/api/weddings', (route) => route.fulfill({ json: { weddings: [{
    id: 'synthetic-wedding-a', name: 'Test Wedding A', partnerNames: [], weddingDate: null,
    timezone: 'Europe/Stockholm', currency: 'SEK', language: 'sv', updatedAt: '2099-01-01T00:00:00.000Z',
  }] } }));
  await page.route('**/api/weddings/synthetic-wedding-a/members', (route) => route.fulfill({ json: { members: [{
    id: 'synthetic-profile-a', displayName: 'Test Account A', isCurrentUser: true, role: 'owner', joinedAt: '2099-01-01T00:00:00.000Z',
  }] } }));
  await page.route('**/api/weddings/synthetic-wedding-a/invitations', async (route) => {
    if (route.request().method() === 'POST') {
      await route.fulfill({ json: { invitation: {
        id: 'synthetic-invite-a-b', inviteUrl: 'https://example.test/planera/#invite=synthetic-token',
      } } });
    } else {
      await route.fulfill({ json: { invitations: [] } });
    }
  });

  await page.goto('/planera');
  await expect(page.getByRole('heading', { level: 1, name: 'Planeringsportalen' })).toBeVisible();
  await page.getByLabel('Bjud in via e-postadress').fill('account-b@example.test');
  await page.getByRole('button', { name: 'Skapa inbjudan' }).click();

  const linkField = page.getByLabel('Inbjudningslänk');
  const copyButton = page.getByRole('button', { name: 'Kopiera länken' });
  await expect(linkField).toHaveValue('https://example.test/planera/#invite=synthetic-token');
  await expect(copyButton).toBeVisible();
  await expect(page.getByLabel('Bjud in via e-postadress')).toHaveValue('');
  await copyButton.click();
  await expect(page.getByRole('status')).toContainText('Inbjudningslänken har kopierats.');
  expect(await page.evaluate(() => localStorage.getItem('copied-invite-test'))).toBe('https://example.test/planera/#invite=synthetic-token');
  const linkBox = await linkField.boundingBox();
  const copyBox = await copyButton.boundingBox();
  expect(linkBox).not.toBeNull();
  expect(copyBox).not.toBeNull();
  expect(copyBox!.y).toBeGreaterThanOrEqual(linkBox!.y + linkBox!.height);
});

async function mockProjectPortal(page: import('@playwright/test').Page) {
  let projects = [{
    id: 'wedding-a', name: 'Wedding A', partnerNames: ['Alice'], weddingDate: null,
    timezone: 'Europe/Stockholm', currency: 'SEK', language: 'sv', updatedAt: '2026-01-01T00:00:00.000Z',
  }];
  await page.route('**/api/auth/get-session**', (route) => route.fulfill({ json: {
    user: { id: 'synthetic-user-a', name: 'Account A', email: 'account-a@example.test', emailVerified: true },
    session: { id: 'synthetic-session-a', userId: 'synthetic-user-a', expiresAt: '2099-01-01T00:00:00.000Z' },
  } }));
  await page.route('**/api/profile', (route) => route.fulfill({ json: { profile: { id: 'profile-a', display_name: 'Account A', language_preference: 'sv' } } }));
  await page.route('**/api/weddings', async (route) => {
    if (route.request().method() === 'POST') {
      const body = route.request().postDataJSON() as { name: string; partnerNames: string[]; language: string };
      const id = 'wedding-b';
      projects = [...projects, { id, name: body.name, partnerNames: body.partnerNames, weddingDate: null, timezone: 'Europe/Stockholm', currency: 'SEK', language: body.language, updatedAt: '2026-01-02T00:00:00.000Z' }];
      await route.fulfill({ status: 201, json: { id } });
    } else await route.fulfill({ json: { weddings: projects } });
  });
  await page.route('**/api/weddings/*/members', async (route) => {
    const projectId = new URL(route.request().url()).pathname.split('/')[3];
    await route.fulfill({ json: { members: [{
      id: `owner-${projectId}`, displayName: projectId === 'wedding-a' ? 'Owner A' : 'Owner B', isCurrentUser: true, role: 'owner', joinedAt: '2026-01-01T00:00:00.000Z',
    }] } });
  });
  await page.route('**/api/weddings/*/invitations', async (route) => {
    const projectId = new URL(route.request().url()).pathname.split('/')[3];
    await route.fulfill({ json: { invitations: [{
      id: `invite-${projectId}`, email: projectId === 'wedding-a' ? 'invite-a@example.test' : 'invite-b@example.test', expiresAt: '2099-01-01T00:00:00.000Z',
    }] } });
  });
}

test('existing project can be cancelled or a second project created and selected without cross-project details', async ({ page }) => {
  await mockProjectPortal(page);
  await page.goto('/planera');
  await expect(page.getByRole('combobox', { name: 'Välj projekt' })).toHaveValue('wedding-a');
  await expect(page.getByRole('button', { name: 'Skapa nytt bröllopsprojekt' })).toBeVisible();
  await expect(page.getByText('Owner A')).toBeVisible();
  await expect(page.getByText('invite-a@example.test')).toBeVisible();

  await page.getByRole('button', { name: 'Skapa nytt bröllopsprojekt' }).click();
  await expect(page.getByRole('heading', { name: 'Skapa ett bröllopsprojekt' })).toBeVisible();
  await page.getByRole('button', { name: 'Avbryt' }).click();
  await expect(page.getByRole('heading', { name: 'Gemensamma inställningar' })).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Välj projekt' })).toHaveValue('wedding-a');

  await page.getByRole('button', { name: 'Skapa nytt bröllopsprojekt' }).click();
  await page.getByLabel('Projektnamn').fill('Wedding B');
  await page.getByLabel('Projektspråk').selectOption('en');
  await page.getByRole('button', { name: 'Skapa projekt' }).click();
  await expect(page.getByRole('status')).toContainText('Bröllopsprojektet har skapats.');
  await expect(page.getByRole('combobox', { name: 'Välj projekt' })).toHaveValue('wedding-b');
  await expect(page.getByLabel('Projektnamn')).toHaveValue('Wedding B');
  await expect(page.getByText('Owner B')).toBeVisible();
  await expect(page.getByText('invite-b@example.test')).toBeVisible();
  await expect(page.getByText('invite-a@example.test')).toHaveCount(0);

  await page.getByRole('combobox', { name: 'Välj projekt' }).selectOption('wedding-a');
  await expect(page.getByLabel('Projektnamn')).toHaveValue('Wedding A');
  await expect(page.getByText('Owner A')).toBeVisible();
  await expect(page.getByText('invite-a@example.test')).toBeVisible();
  await expect(page.getByText('invite-b@example.test')).toHaveCount(0);
});

for (const width of [320, 390, 768, 1440]) {
  for (const language of ['sv', 'en'] as const) {
    test(`project creation controls fit ${width}px in ${language}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.addInitScript((lng) => localStorage.setItem('wedlumi-language', lng), language);
      await mockProjectPortal(page);
      await page.goto('/planera');
      await expect(page.locator('html')).toHaveAttribute('lang', language);
      const createName = language === 'sv' ? 'Skapa nytt bröllopsprojekt' : 'Create new wedding project';
      await expect(page.getByRole('button', { name: createName })).toBeVisible();
      await page.getByRole('button', { name: createName }).click();
      const cancelName = language === 'sv' ? 'Avbryt' : 'Cancel';
      await expect(page.getByRole('button', { name: cancelName })).toBeVisible();
      const dimensions = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth, body: document.body.scrollWidth }));
      expect(dimensions.document, `project creation overflows at ${width}px (${language})`).toBeLessThanOrEqual(dimensions.viewport);
      expect(dimensions.body, `project creation body overflows at ${width}px (${language})`).toBeLessThanOrEqual(dimensions.viewport);
    });
  }
}

test('keyboard navigation exposes a visible focus indicator', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: copy.sv.homeLink })).toBeFocused();
  expect(await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle)).toBe('solid');
});

for (const width of [320, 375, 390, 768, 1024, 1440]) {
  for (const language of ['sv', 'en'] as const) {
    test(`home, private portal and account fit ${width}px in ${language}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      if (language === 'en') await page.getByRole('button', { name: 'EN' }).click();
      for (const route of ['/', '/planera', '/konto', '/missing-page']) {
        await page.goto(route);
        await expect(page.locator('html')).toHaveAttribute('lang', language);
        const dimensions = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth, body: document.body.scrollWidth }));
        expect(dimensions.document, `${route} overflows at ${width}px (${language})`).toBeLessThanOrEqual(dimensions.viewport);
        expect(dimensions.body, `${route} body overflows at ${width}px (${language})`).toBeLessThanOrEqual(dimensions.viewport);
      }
    });
  }
}

for (const width of [390, 768, 1440]) {
  test(`approved seal remains centered and proportionate at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const geometry = await page.locator('.seal-field').evaluate((field) => {
      const fieldRect = field.getBoundingClientRect();
      const imageRect = field.querySelector('img')!.getBoundingClientRect();
      return {
        ratio: imageRect.width / fieldRect.width,
        centerOffsetX: imageRect.left + imageRect.width / 2 - (fieldRect.left + fieldRect.width / 2),
        centerOffsetY: imageRect.top + imageRect.height / 2 - (fieldRect.top + fieldRect.height / 2),
      };
    });
    expect(geometry.ratio).toBeCloseTo(0.64, 2);
    expect(Math.abs(geometry.centerOffsetX)).toBeLessThanOrEqual(1);
    expect(Math.abs(geometry.centerOffsetY)).toBeLessThanOrEqual(1);
  });
}
