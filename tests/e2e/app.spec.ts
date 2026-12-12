import { expect, test } from '@playwright/test';

test('home, portal preview, language preference, and not found routes work directly', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Ert bröllop. På ert sätt.' })).toBeVisible();
  await page.getByRole('button', { name: 'EN' }).click();
  await expect(page.getByRole('heading', { name: 'Your wedding. Your way.' })).toBeVisible();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { name: 'Your wedding. Your way.' })).toBeVisible();

  await page.goto('/planera');
  await expect(page.getByRole('heading', { name: 'Planning portal' })).toBeVisible();
  await expect(page.getByRole('note')).toContainText('not implemented yet');
  await expect(page.getByText('Example only').first()).toBeVisible();

  await page.goto('/missing-page');
  await expect(page.getByRole('heading', { name: 'This page is not here' })).toBeVisible();
  expect(consoleErrors).toEqual([]);
});

test('keyboard navigation exposes a visible focus indicator', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Wedlumi — startsida' })).toBeFocused();
  const outlineStyle = await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle);
  expect(outlineStyle).toBe('solid');
});

for (const width of [320, 375, 390, 768, 1440]) {
  for (const language of ['sv', 'en']) {
    test(`home and portal preview have no horizontal overflow at ${width}px (${language})`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      if (language === 'en') await page.getByRole('button', { name: 'EN' }).click();
      for (const route of ['/', '/planera']) {
        await page.goto(route);
        const overflows = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
        expect(overflows, `${route} overflows at ${width}px (${language})`).toBe(false);
      }
    });
  }
}
