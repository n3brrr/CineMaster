import { expect, test } from '@playwright/test';
import { mockTmdb } from './fixtures/tmdb';

test.describe('home discovery', () => {
  test('shows the first page of popular movies', async ({ page }) => {
    const mock = await mockTmdb(page);

    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'Night Harbor' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Laser Kitchen' })).toBeVisible();
    expect(mock.requests[0].get('path')).toBe('discover/movie');
    expect(mock.requests[0].get('sort_by')).toBe('popularity.desc');
  });

  test('loads the next page when the end of the list is reached', async ({ page }) => {
    const mock = await mockTmdb(page);

    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Night Harbor' })).toBeVisible();

    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));

    await expect.poll(() => mock.requests.some((params) => params.get('page') === '2')).toBe(true);
    await expect(page.getByRole('heading', { name: 'Little Moth' })).toBeVisible();
  });

  test('shows an error when the popular movies cannot be loaded', async ({ page }) => {
    await mockTmdb(page, { status: { discover: 500 } });

    await page.goto('/');

    await expect(
      page.getByText('Hubo un problema al cargar las películas, intenta de nuevo'),
    ).toBeVisible();
  });
});
