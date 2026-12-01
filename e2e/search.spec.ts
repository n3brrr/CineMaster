import { expect, test } from '@playwright/test';
import { fakeMovies, mockTmdb } from './fixtures/tmdb';

test.describe('search', () => {
  test('shows only the movies that match the search', async ({ page }) => {
    const mock = await mockTmdb(page, { searchResults: [fakeMovies[0]] });

    await page.goto('/');
    await page.getByRole('textbox', { name: 'Search movies' }).fill('harbor');
    await page.getByRole('textbox', { name: 'Search movies' }).press('Enter');

    await expect.poll(() => mock.requests.at(-1)?.get('path')).toBe('search/movie');
    expect(mock.requests.at(-1)?.get('query')).toBe('harbor');
    await expect(page.getByRole('heading', { name: 'Night Harbor' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Laser Kitchen' })).toHaveCount(0);
  });

  // Known bug: after a search with no results, the infinite-scroll observer in
  // Home.tsx calls fetchMovies(true). That clears the error and sets loading to
  // true, and doFetch returns early without resetting it, so the loader stays on
  // screen and the message never shows. Enable this test once that is fixed.
  test.fixme('says when a search has no results', async ({ page }) => {
    await mockTmdb(page, { searchResults: [] });

    await page.goto('/');
    await page.getByRole('textbox', { name: 'Search movies' }).fill('zzz');
    await page.getByRole('textbox', { name: 'Search movies' }).press('Enter');

    await expect(page.getByText('No se encontraron películas para esta búsqueda')).toBeVisible();
  });

  test('shows an error when the search request fails', async ({ page }) => {
    await mockTmdb(page, { status: { search: 500 } });

    await page.goto('/');
    await page.getByRole('textbox', { name: 'Search movies' }).fill('harbor');
    await page.getByRole('textbox', { name: 'Search movies' }).press('Enter');

    await expect(
      page.getByText('Hubo un problema al cargar las películas, intenta de nuevo'),
    ).toBeVisible();
  });
});
