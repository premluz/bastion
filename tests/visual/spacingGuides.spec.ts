import { test, expect, type Locator, type Page } from '@playwright/test';

// Home's two side guides on every screen (design-system.md, Layout; 2026-11-20 spacing pass): panes on the outer guide
// (--page-pane-edge), everything else, a pane's contents included, on the inner one (--page-inset); a flow's close
// button on the dock's (--dock-edge-inset). Guides are read from the theme, so a theme that moves them (Cobalt square)
// is held to its own lines.

const WIDTH = 393;
const TOLERANCE = 1.5;
const THEMES = ['bastion', 'bastion-cobalt-square'];
const QUICK_ACTIONS = 'Open quick actions';

interface Guides { outer: number; inner: number; dock: number }

async function guides(page: Page): Promise<Guides> {
  return page.evaluate(() => {
    // On the root, fixed: a modal story leaves the body without layout width.
    const probe = document.createElement('div');
    probe.style.setProperty('position', 'fixed');
    document.documentElement.append(probe);
    const px = (token: string) => {
      probe.style.setProperty('width', `var(${token})`);
      return probe.getBoundingClientRect().width;
    };
    const result = { outer: px('--page-pane-edge'), inner: px('--page-inset'), dock: px('--dock-edge-inset') };
    probe.remove();
    return result;
  });
}

async function left(locator: Locator): Promise<number> {
  const box = await locator.boundingBox();
  if (!box) throw new Error(`No box for ${locator.toString()}`);
  return box.x;
}

/** Left edge of the first line of a text node inside the element, not of the element's (possibly padded) box. */
async function textLeft(locator: Locator): Promise<number> {
  return locator.evaluate((element) => {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT, { acceptNode: (node) => (node.textContent?.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP) });
    const node = walker.nextNode();
    if (!node) throw new Error(`No text inside ${element.outerHTML.slice(0, 80)}`);
    const range = document.createRange();
    range.selectNodeContents(node);
    return range.getBoundingClientRect().left;
  });
}

const near = (actual: number, expected: number, what: string) =>
  expect(Math.abs(actual - expected), `${what}: ${actual.toFixed(1)} vs guide ${expected.toFixed(1)}`).toBeLessThanOrEqual(TOLERANCE);

async function open(page: Page, theme: string, story = 'shell-mobileframe--tabs-home') {
  await page.setViewportSize({ width: WIDTH, height: 852 });
  await page.goto(`/iframe.html?id=${story}&globals=theme:${theme}`);
}

async function quickAction(page: Page, name: string) {
  await page.getByRole('button', { name: QUICK_ACTIONS }).click();
  await page.getByText(name, { exact: true }).last().click();
}

for (const theme of THEMES) {
  test.describe(theme, () => {
    test('Trade: sides on the outer guide, their labels and the close on theirs', async ({ page }) => {
      await open(page, theme);
      await quickAction(page, 'Trade');
      const g = await guides(page);
      const pay = page.getByText('You pay', { exact: true });
      await expect(pay).toBeVisible();
      near(await textLeft(pay), g.inner, 'You pay label');
      near(await left(pay.locator('xpath=ancestor::*[contains(@class, "_side_")][1]')), g.outer, 'pay side pane');
      near(await left(page.getByRole('button', { name: 'Close' }).filter({ visible: true }).last()), g.dock, 'close button');
    });

    test('Receive: network panes on the outer guide, their marks on the inner', async ({ page }) => {
      await open(page, theme);
      await quickAction(page, 'Receive');
      const g = await guides(page);
      const card = page.getByRole('listitem').filter({ hasText: 'Ethereum' }).first();
      await expect(card).toBeVisible();
      near(await left(card), g.outer, 'network pane');
      near(await left(card.locator(':scope > *').first()), g.inner, 'network mark');
    });

    test('Send: field, first chip and asset marks on the inner guide', async ({ page }) => {
      await open(page, theme);
      await quickAction(page, 'Send');
      const g = await guides(page);
      const field = page.getByRole('searchbox').or(page.getByPlaceholder('Search')).first();
      await expect(field).toBeVisible();
      const fieldLeft = await left(field.locator('xpath=ancestor-or-self::*[contains(@class, "astryx-text-input") or contains(@class, "_field_")][1]'));
      near(fieldLeft, g.inner, 'search field');
      near(await left(page.getByRole('link', { name: 'All', exact: true })), fieldLeft, 'first network chip');
    });

    test('Asset detail: position pane on the outer guide, its title on the inner', async ({ page }) => {
      await open(page, theme);
      await page.getByText('Investments', { exact: true }).first().click();
      await page.getByText('ETH', { exact: true }).first().click();
      const g = await guides(page);
      const position = page.getByRole('region', { name: 'Your position' });
      await expect(position).toBeVisible();
      near(await left(position), g.outer, 'position pane');
      near(await textLeft(position), g.inner, 'position title');
    });

    test('Settings: theme switcher fits, rows on the guides', async ({ page }) => {
      await open(page, theme);
      await page.getByRole('button', { name: 'Open account menu' }).click();
      await page.getByRole('button', { name: 'Settings' }).click();
      const g = await guides(page);
      const switcher = page.locator('.astryx-segmented-control').first();
      await expect(switcher).toBeVisible();
      const overflow = await switcher.evaluate((element) => element.scrollWidth - element.clientWidth);
      expect(overflow, 'theme switcher overflows').toBeLessThanOrEqual(0);
      const reset = page.getByText('Reset demo data', { exact: true });
      near(await textLeft(reset), g.inner, 'Reset demo data');
    });

    // The avatar itself overhangs Astryx's 16 px icon slot by 10 px each side; the button's content start is held instead.
    test('Your accounts: account panes on the outer guide, their content on the inner', async ({ page }) => {
      await open(page, theme, 'shell-mobileframe--your-accounts');
      const row = page.locator('[class*="_accountRow_"]').first();
      await expect(row).toBeVisible();
      const g = await guides(page);
      near(await left(row), g.outer, 'account pane');
      const contentStart = await row.locator('.astryx-button').first().evaluate((element) =>
        element.getBoundingClientRect().left + parseFloat(getComputedStyle(element).paddingLeft));
      near(contentStart, g.inner, 'account button content');
    });

    test('History: day panes on the outer guide, entries on the inner', async ({ page }) => {
      await open(page, theme, 'shell-mobileframe--history');
      const rows = page.locator('[class*="_historyRows_"]').first();
      await expect(rows).toBeVisible();
      const g = await guides(page);
      near(await left(rows), g.outer, 'history day pane');
      // Where an entry's content starts: its box plus its own padding (the leading mark comes first).
      const entryStart = await rows.locator('.astryx-item').first().evaluate((element) =>
        element.getBoundingClientRect().left + parseFloat(getComputedStyle(element).paddingLeft));
      near(entryStart, g.inner, 'first history entry');
    });
  });
}
