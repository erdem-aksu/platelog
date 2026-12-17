import { expect, expectNoOverflow, storedThemes, test } from './helpers';

const PAGES = [
  { path: '/', heading: 'Workout' },
  { path: '/history/', heading: 'History' },
  { path: '/nutrition/', heading: /Nutrition/ },
  { path: '/profile/', heading: /Profile/ },
  { path: '/exercises/', heading: /Exercise/ },
  { path: '/routines/new/', heading: /Routine/ },
];

for (const { path, heading } of PAGES) {
  test(`page ${path} renders cleanly`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    await page.waitForLoadState('networkidle');
    await expectNoOverflow(page);
  });
}

test('dark mode stays on across pages', async ({ page }, testInfo) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  // Both modes save the theme in the background; leaving the page before that finishes loses it.
  const saved =
    testInfo.project.name === 'self-hosted'
      ? page.waitForResponse((r) => r.url().includes('/api/profiles') && r.request().method() !== 'GET')
      : null;
  await page.getByTitle('Switch to Dark Theme').click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  if (saved) await saved;
  else await expect.poll(() => storedThemes(page)).toContain('dark');

  for (const { path } of PAGES) {
    await page.goto(path);
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.waitForLoadState('networkidle');
    await expectNoOverflow(page);
  }

  // The server project shares one database, so put the theme back.
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.getByTitle('Switch to Light Theme').click();
  await expect(page.locator('html')).not.toHaveClass(/dark/);
  await page.waitForLoadState('networkidle');
});
