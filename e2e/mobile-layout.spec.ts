import { expect, test } from '@playwright/test';
import { mockTmdb } from './fixtures/tmdb';

// This check only makes sense on the mobile project, so desktop skips it.
test.describe('mobile layout', () => {
  test.skip(({ isMobile }) => !isMobile, 'Horizontal scroll is checked on the mobile project only');

  async function hasHorizontalScroll(page: import('@playwright/test').Page): Promise<boolean> {
    return page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  }

  test('home page has no horizontal scroll', async ({ page }) => {
    await mockTmdb(page);

    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Night Harbor' })).toBeVisible();

    expect(await hasHorizontalScroll(page)).toBe(false);
  });

  test('movie detail page has no horizontal scroll', async ({ page }) => {
    await mockTmdb(page);

    await page.goto('/movie/101');
    await expect(page.getByRole('heading', { name: 'Night Harbor', level: 2 })).toBeVisible();

    expect(await hasHorizontalScroll(page)).toBe(false);
  });
});
