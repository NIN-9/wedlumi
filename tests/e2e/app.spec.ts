import { expect, test } from '@playwright/test';

const languageContent = {
  sv: {
    homeTitle: 'Ert bröllop. På ert sätt.',
    homeMetaTitle: 'Wedlumi — Ert bröllop. På ert sätt.',
    homeMetaDescription: 'Från första planeringen till sista dansen. Wedlumi samlar gäster, inbjudningar och bröllopets ögonblick på en plats.',
    homeCopy: [
      'Från första planeringen till sista dansen. Wedlumi utvecklas för att samla gäster, inbjudningar, budget och alla bröllopets ögonblick på en plats.',
      'Ett helt bröllop, samlat på en plats.',
      'Funktionerna utvecklas stegvis och är inte tillgängliga ännu.',
      'Planera tillsammans',
      'Budget, uppgifter, leverantörer och hela bröllopshelgens program.',
      'Samla era gäster',
      'Inbjudningar, OSA, boende och alla människor ni vill fira med.',
      'Gör det till ert',
      'En personlig bröllopshemsida och en visuell identitet som speglar er.',
      'Allt börjar med ett löfte.',
      'En genomtänkt plats för allt ni vill skapa tillsammans.',
      'En idé i utveckling',
    ],
    portalTitle: 'Planeringsportalen',
    portalMetaTitle: 'Planeringsportalen — Wedlumi',
    portalCopy: [
      'En helg att samlas kring',
      'En framtida översikt kan samla dagar, platser och gemensamma anteckningar när planeringsfunktionerna finns på plats.',
      'Det här är en designförhandsvisning med syntetiskt innehåll. Funktioner för planering, gäster och budget är ännu inte tillgängliga.',
      'Helgens program', 'Fredag–söndag', 'Fredag 11 juni 2027', 'Välkomstkväll', 'Lördag 12 juni 2027', 'Ceremoni och middag', 'Söndag 13 juni 2027', 'Brunch', 'Kommer senare',
    ],
    homeLink: 'Wedlumi – startsida',
    mainNavigation: 'Huvudnavigation',
    languageGroup: 'Välj språk',
    portalNavigation: 'Portalnavigation',
    portalMetaDescription: 'En designförhandsvisning av Wedlumis planeringsportal med syntetiskt innehåll.',
    notFoundTitle: 'Den här sidan finns inte',
  },
  en: {
    homeTitle: 'Your wedding. Your way.',
    homeMetaTitle: 'Wedlumi — Your wedding. Your way.',
    homeMetaDescription: 'From the first plans to the last dance. Wedlumi is being made to bring guests, invitations and every wedding moment together in one place.',
    homeCopy: [
      'From the first plans to the last dance. Wedlumi is being made to bring guests, invitations, the budget and every wedding moment together in one place.',
      'A whole wedding, gathered in one place.',
      'Features are being developed step by step and are not available yet.',
      'Plan together',
      'Budget, tasks, suppliers and the full wedding-weekend schedule.',
      'Bring your guests together',
      'Invitations, RSVPs, accommodation and everyone you want to celebrate with.',
      'Make it yours',
      'A personal wedding website and a visual identity that reflects you.',
      'It all starts with a promise.',
      'A thoughtful place for everything you want to create together.',
      'An idea in the making',
    ],
    portalTitle: 'Planning portal',
    portalMetaTitle: 'Planning portal — Wedlumi',
    portalCopy: [
      'A weekend to gather around',
      'A future overview could bring days, places and shared notes together once planning features are in place.',
      'This is a design preview with synthetic content. Planning, guest and budget features are not available yet.',
      'Weekend outline', 'Friday–Sunday', 'Friday, June 11, 2027', 'Welcome evening', 'Saturday, June 12, 2027', 'Ceremony and dinner', 'Sunday, June 13, 2027', 'Brunch', 'Coming later',
    ],
    homeLink: 'Wedlumi — home page',
    mainNavigation: 'Main navigation',
    languageGroup: 'Choose language',
    portalNavigation: 'Portal navigation',
    portalMetaDescription: 'A design preview of the Wedlumi planning portal with synthetic content.',
    notFoundTitle: 'This page is not here',
  },
} as const;

for (const language of ['sv', 'en'] as const) {
  const copy = languageContent[language];

  test(`all home content, metadata, and accessible navigation use ${language}`, async ({ page }) => {
    await page.goto('/');
    if (language === 'en') await page.getByRole('button', { name: 'EN' }).click();

    await expect(page.locator('html')).toHaveAttribute('lang', language);
    await expect(page).toHaveTitle(copy.homeMetaTitle);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', copy.homeMetaDescription);
    await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName(copy.homeTitle);
    await expect(page.getByRole('link', { name: copy.homeLink })).toBeVisible();
    await expect(page.getByRole('navigation', { name: copy.mainNavigation })).toBeVisible();
    await expect(page.getByRole('group', { name: copy.languageGroup })).toBeVisible();
    await expect(page.locator('.hero-copy .eyebrow')).toHaveText(language === 'sv' ? 'För allt som leder fram till ert ja' : 'For everything leading to your yes');
    const body = await page.locator('body').innerText();
    for (const phrase of copy.homeCopy) expect(body).toContain(phrase);

    if (language === 'sv') {
      expect(body).not.toContain('Plan together');
      expect(body).not.toContain('It all starts with a promise');
      expect(body).not.toContain('One love. Many moments.');
    } else {
      expect(body).not.toContain('Planera tillsammans');
      expect(body).not.toContain('Allt börjar med ett löfte');
      expect(body).not.toContain('Vår idé');
    }
  });

  test(`planning portal content and future navigation use ${language}`, async ({ page }) => {
    await page.goto('/');
    if (language === 'en') await page.getByRole('button', { name: 'EN' }).click();
    await page.goto('/planera');

    await expect(page.locator('html')).toHaveAttribute('lang', language);
    await expect(page).toHaveTitle(copy.portalMetaTitle);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', copy.portalMetaDescription);
    await expect(page.getByRole('heading', { level: 1, name: copy.portalTitle })).toBeVisible();
    await expect(page.getByRole('navigation', { name: copy.portalNavigation })).toBeVisible();
    await expect(page.getByRole('group', { name: copy.languageGroup })).toBeVisible();
    await expect(page.getByRole('note')).toBeVisible();
    const body = await page.locator('body').innerText();
    for (const phrase of copy.portalCopy) expect(body).toContain(phrase);

    if (language === 'sv') {
      expect(body).not.toContain('Example only');
      expect(body).not.toContain('Coming later');
    } else {
      expect(body).not.toContain('Endast exempel');
      expect(body).not.toContain('Kommer senare');
    }
    await expect(page.locator('.sidebar-item.disabled').first()).toHaveAttribute('aria-disabled', 'true');

    await page.getByRole('button', { name: language === 'sv' ? 'EN' : 'SV' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', language === 'sv' ? 'en' : 'sv');
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', language === 'sv' ? languageContent.en.portalMetaDescription : languageContent.sv.portalMetaDescription);
  });
}

test('language choice persists and the not-found route follows it', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'EN' }).click();
  await page.reload();
  await page.goto('/missing-page');
  await expect(page).toHaveTitle('Page not found — Wedlumi');
  await expect(page.getByRole('heading', { level: 1, name: languageContent.en.notFoundTitle })).toBeVisible();
  await expect(page.getByRole('button', { name: 'EN' })).toHaveAttribute('aria-pressed', 'true');
});

test('header navigation, direct routes, and browser console work', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });

  await page.goto('/');
  await page.getByRole('navigation', { name: languageContent.sv.mainNavigation }).getByRole('link', { name: 'Se planeringsvyn' }).click();
  await expect(page).toHaveURL(/\/planera$/);
  await expect(page.getByRole('heading', { level: 1, name: languageContent.sv.portalTitle })).toBeVisible();
  await page.getByRole('navigation', { name: languageContent.sv.mainNavigation }).getByRole('link', { name: 'Till startsidan' }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto('/planera');
  await expect(page.getByRole('heading', { level: 1, name: languageContent.sv.portalTitle })).toBeVisible();
  await page.goto('/missing-page');
  await expect(page.getByRole('heading', { level: 1, name: languageContent.sv.notFoundTitle })).toBeVisible();
  expect(consoleErrors).toEqual([]);
});

test('keyboard navigation exposes a visible focus indicator', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: languageContent.sv.homeLink })).toBeFocused();
  const outlineStyle = await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle);
  expect(outlineStyle).toBe('solid');
});

for (const width of [320, 375, 390, 768, 1024, 1440]) {
  for (const language of ['sv', 'en'] as const) {
    test(`home, portal, and not-found fit ${width}px in ${language}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      if (language === 'en') await page.getByRole('button', { name: 'EN' }).click();
      for (const route of ['/', '/planera', '/missing-page']) {
        await page.goto(route);
        const dimensions = await page.evaluate(() => ({
          viewport: window.innerWidth,
          document: document.documentElement.scrollWidth,
          body: document.body.scrollWidth,
        }));
        expect(dimensions.document, `${route} overflows at ${width}px (${language}): ${JSON.stringify(dimensions)}`).toBeLessThanOrEqual(dimensions.viewport);
        expect(dimensions.body, `${route} body overflows at ${width}px (${language}): ${JSON.stringify(dimensions)}`).toBeLessThanOrEqual(dimensions.viewport);

        if (route === '/planera') {
          const componentOverflows = await page.evaluate(() => {
            const selectors = [
              '.portal-shell', '.portal-sidebar', '.sidebar-heading', '.sidebar-heading h1',
              '.portal-sidebar nav', '.portal-nav-list', '.portal-nav-list li', '.sidebar-item',
              '.coming-soon', '.portal-main', '.portal-main > h2', '.portal-intro',
              '.preview-warning', '.preview-warning p', '.agenda', '.agenda-heading',
              '.day-list', '.day-row', '.day-date', '.day-name', '.day-time',
            ];
            return selectors.flatMap((selector) => [...document.querySelectorAll(selector)].flatMap((element, index) => {
              const rect = element.getBoundingClientRect();
              const style = getComputedStyle(element);
              if (style.display === 'none') return [];
              if (element.scrollWidth <= element.clientWidth + 1 && rect.left >= -1 && rect.right <= innerWidth + 1) return [];
              return [{ selector, index, clientWidth: element.clientWidth, scrollWidth: element.scrollWidth, left: rect.left, right: rect.right }];
            }));
          });
          expect(componentOverflows, `/planera components overflow at ${width}px (${language})`).toEqual([]);
        }
      }
    });
  }
}

for (const width of [390, 768, 1440]) {
  test(`approved seal is centered and proportionate at ${width}px`, async ({ page }) => {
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
