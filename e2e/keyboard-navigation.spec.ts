import type { Locator, Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { mockTmdb } from './fixtures/tmdb';

// Moves the focus with Tab until the target element has it.
async function tabTo(page: Page, target: Locator, maxTabs = 25): Promise<void> {
  for (let i = 0; i < maxTabs; i++) {
    if (await target.evaluate((el) => el === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  throw new Error(`The element was not reached with Tab after ${maxTabs} presses`);
}

test.describe('keyboard navigation', () => {
  test('the search input is reachable with Tab and takes focus', async ({ page }) => {
    await mockTmdb(page);

    await page.goto('/');
    await tabTo(page, page.getByRole('textbox', { name: 'Search movies' }));

    await expect(page.getByRole('textbox', { name: 'Search movies' })).toBeFocused();
  });

  test('a genre button can be activated with Enter', async ({ page }) => {
    const mock = await mockTmdb(page);

    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Night Harbor' })).toBeVisible();

    await tabTo(page, page.getByRole('button', { name: 'Action' }));
    await page.keyboard.press('Enter');

    await expect.poll(() => mock.requests.at(-1)?.get('with_genres')).toBe('28');
  });
});
