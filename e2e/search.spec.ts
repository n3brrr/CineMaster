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

  test('says when a search has no results', async ({ page }) => {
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
