import { test, expect, type Page } from '@playwright/test';

const story = '/iframe.html?id=shell-actionlauncher--default&viewMode=story';

const kinds = (page: Page) => page.getByRole('navigation', { name: 'Action kinds', exact: true });
const predictions = (page: Page) => page.locator('[data-flip-key]');

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 402, height: 874 });
  await page.goto(story);
  await expect(page.getByPlaceholder('Search actions')).toBeVisible();
});

// 2026-11-26, Prem: typing fades the kinds away and stands the predictions at the bottom, by the field.
test('typing folds the kinds away and drops the predictions to the field', async ({ page }) => {
  const field = page.getByPlaceholder('Search actions');
  await expect(kinds(page)).toBeVisible();
  await field.pressSequentially('send', { delay: 60 });
  const wrapper = page.locator('[inert]').filter({ has: kinds(page) });
  await expect(wrapper).toHaveCount(1);
  await expect(wrapper).toHaveCSS('opacity', '0');
  await expect.poll(async () => (await wrapper.boundingBox())?.height).toBe(0);
  await expect(predictions(page)).toHaveCount(1);
  const fieldBox = await field.boundingBox();
  const rowBox = await predictions(page).last().boundingBox();
  if (!fieldBox || !rowBox) throw new Error('The field or the prediction has no box.');
  // Within the short prediction fade plus the bar's padding: not the home page's tall fade.
  expect(fieldBox.y - (rowBox.y + rowBox.height)).toBeLessThan(48);
});

test('typing searches every kind, and clearing brings the kinds and the chosen kind back', async ({ page }) => {
  await kinds(page).getByText('Invest', { exact: true }).click();
  const investOnly = await predictions(page).count();
  await page.getByPlaceholder('Search actions').fill('send');
  await expect(predictions(page).first()).toHaveAttribute('data-flip-key', 'send');
  await page.getByPlaceholder('Search actions').fill('');
  await expect(kinds(page)).toBeVisible();
  await expect(page.locator('[inert]').filter({ has: kinds(page) })).toHaveCount(0);
  await expect(predictions(page)).toHaveCount(investOnly);
});

test('rows that stay glide to their new place as letters come in', async ({ page }) => {
  const field = page.getByPlaceholder('Search actions');
  await field.pressSequentially('s');
  await field.pressSequentially('e');
  const gliding = await page.evaluate(() => [...document.querySelectorAll('[data-flip-key]')]
    .some((row) => row.getAnimations().some((animation) => animation.playState === 'running'
      && animation.effect instanceof KeyframeEffect && animation.effect.getKeyframes().some((frame) => 'translate' in frame))));
  expect(gliding).toBe(true);
});
