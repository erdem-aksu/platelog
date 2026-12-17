import { expect, expectNoOverflow, setButtons, startNewRoutine, test } from './helpers';

test('an empty workout can be started', async ({ page }) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: 'Start Empty Workout' }).click();
  await page.waitForURL('**/workout**');
  await expect(page.getByRole('button', { name: 'Finish' })).toBeVisible();
  await expectNoOverflow(page);
});

test('a finished workout shows up in history', async ({ page }) => {
  await startNewRoutine(page, 'Smoke finish', 1);
  await expect(setButtons(page)).toHaveCount(2);
  await setButtons(page).nth(0).click();
  await setButtons(page).nth(1).click();
  // A finished exercise collapses.
  await expect(setButtons(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Finish' }).first().click();
  await page.getByRole('button', { name: 'Save Workout' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/workout'));
  await page.goto('/history/');
  await expect(page.getByText('Smoke finish').first()).toBeVisible();
});

test('the tapped set stays put when a skipped exercise above collapses', async ({ page }) => {
  await startNewRoutine(page, 'Smoke skip', 4);
  const total = await setButtons(page).count();
  const perExercise = total / 4;
  const target = setButtons(page).nth(perExercise);
  const top = () => target.evaluate((el) => el.getBoundingClientRect().top);

  await target.evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().top - 300));
  const before = await top();
  await target.click();
  // The first exercise collapses, so its sets leave the page.
  await expect(setButtons(page)).toHaveCount(total - perExercise);
  const pressed = page.getByRole('button', { name: 'Complete set', pressed: true });
  const after = await pressed.evaluate((el) => el.getBoundingClientRect().top);
  expect(Math.abs(after - before)).toBeLessThan(2);
});
