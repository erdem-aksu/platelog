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
export async function startNewRoutine(page: Page, title: string, exercises: number) {
  await page.goto('/');
  // Clicks before hydration do nothing.
  await page.waitForLoadState('networkidle');
  await page.getByRole('link', { name: 'New Routine' }).click();
  await page.getByPlaceholder(/Routine title/i).fill(title);
  await page.getByRole('button', { name: 'Add Exercise' }).click();
  for (let i = 0; i < exercises; i++) await page.getByTestId('exercise-option').nth(i).click();
  await page.getByRole('button', { name: /^Add \d+ Exercises?$/ }).click();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  // Two sets each, so ticking one set does not move on to the next exercise.
  await page.waitForURL('**/routines/edit**');
  const addSet = page.getByRole('button', { name: '+ Add Set' });
  await expect(addSet).toHaveCount(exercises);
  for (let i = 0; i < exercises; i++) await addSet.nth(i).click();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.waitForLoadState('networkidle');
  await page.goto('/');
  await expect(page.getByText(title)).toBeVisible();
  await page.getByRole('button', { name: `Start ${title}` }).click();
  await page.waitForURL('**/workout**');
  await expect(setButtons(page).first()).toBeVisible();
}
