import { expect, test } from '@playwright/test';

const copy = {
  sv: {
    homeTitle: 'Ert bröllop. På ert sätt.',
    homeMetaTitle: 'Wedlumi — Ert bröllop. På ert sätt.',
    homeMetaDescription: 'Från första planeringen till sista dansen. Wedlumi samlar gäster, inbjudningar och bröllopets ögonblick på en plats.',
    homeLink: 'Wedlumi – startsida', mainNavigation: 'Huvudnavigation', languageGroup: 'Välj språk',
    portalTitle: 'Planera tillsammans', portalBody: 'Logga in eller skapa ett konto för att öppna dina bröllopsprojekt.',
    login: 'Logga in', accountTitle: 'Logga in', email: 'E-postadress', password: 'Lösenord',
    createAccount: 'Skapa ett konto', forgotPassword: 'Glömt lösenordet?', notFound: 'Den här sidan finns inte',
  },
  en: {
    homeTitle: 'Your wedding. Your way.',
    homeMetaTitle: 'Wedlumi — Your wedding. Your way.',
    homeMetaDescription: 'From the first plans to the last dance. Wedlumi is being made to bring guests, invitations and every wedding moment together in one place.',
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

test('keyboard navigation exposes a visible focus indicator', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: copy.sv.homeLink })).toBeFocused();
  expect(await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle)).toBe('solid');
});

for (const width of [320, 375, 390, 768, 1024, 1440]) {
  test(`home, private portal and account fit ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ['/', '/planera', '/konto']) {
      await page.goto(route);
      const dimensions = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth, body: document.body.scrollWidth }));
      expect(dimensions.document, `${route} overflows at ${width}px`).toBeLessThanOrEqual(dimensions.viewport);
      expect(dimensions.body, `${route} body overflows at ${width}px`).toBeLessThanOrEqual(dimensions.viewport);
    }
  });
}
