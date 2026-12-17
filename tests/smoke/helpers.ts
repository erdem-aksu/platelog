import { expect, test as base, type Page } from '@playwright/test';

/** Every test fails on a page error or a console error. */
export const test = base.extend<{ noErrors: void }>({
  noErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(`console: ${msg.text()} (${msg.location().url})`);
      });
      await use();
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

export const setButtons = (page: Page) => page.getByRole('button', { name: 'Complete set' });

export async function expectNoOverflow(page: Page) {
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width, 'horizontal overflow').toBeLessThanOrEqual(412);
}

/** Creates a routine through the editor and starts a workout from it. */
export async function startNewRoutine(page: Page, name: string, exercises: number) {
  // The server project shares one database, so a repeated or retried test needs its own title.
  const title = `${name} ${Date.now()}`;
  await page.goto('/');
  // Clicks before hydration do nothing.
  await page.waitForLoadState('networkidle');
  await page.getByRole('link', { name: 'New Routine' }).click();
  await page.getByPlaceholder(/Routine title/i).fill(title);
  await page.getByRole('button', { name: 'Add Exercise' }).click();
  for (let i = 0; i < exercises; i++) await page.getByTestId('exercise-option').nth(i).click();
  await page.getByRole('button', { name: /^Add \d+ Exercises?$/ }).click();
  // Two sets each, so ticking one set does not move on to the next exercise.
  const addSet = page.getByRole('button', { name: '+ Add Set' });
  await expect(addSet).toHaveCount(exercises);
  for (let i = 0; i < exercises; i++) await addSet.nth(i).click();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  // Leaving before the confirmation can cut the save short.
  await expect(page.getByText('New routine created.')).toBeVisible();
  await page.goto('/');
  await expect(page.getByText(title)).toBeVisible();
  await page.getByRole('button', { name: `Start ${title}` }).click();
  await page.waitForURL('**/workout**');
  await expect(setButtons(page).first()).toBeVisible();
  return title;
}

/** Profile themes as saved in the browser mode database. */
export const storedThemes = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<string[]>((resolve, reject) => {
        const open = indexedDB.open('platelog_local_db');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const read = db.transaction('kv', 'readonly').objectStore('kv').get('state_v1');
          read.onsuccess = () => {
            db.close();
            resolve(read.result?.profiles?.map((p: { theme: string }) => p.theme) ?? []);
          };
        };
      })
  );