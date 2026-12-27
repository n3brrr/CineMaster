import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { mockTmdb } from './fixtures/tmdb';

test.describe('accessibility', () => {
  test('home page has no accessibility violations', async ({ page }) => {
    await mockTmdb(page);

    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Night Harbor' })).toBeVisible();

    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });

  test('movie detail page has no accessibility violations', async ({ page }) => {
    await mockTmdb(page);

    await page.goto('/movie/101');
    await expect(page.getByRole('heading', { name: 'Night Harbor', level: 1 })).toBeVisible();

    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });

  test('not-found page has no accessibility violations', async ({ page }) => {
    await page.goto('/this-page-does-not-exist');
    await expect(page.getByText('404 Not Found')).toBeVisible();

    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });
});
