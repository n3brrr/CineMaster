import { expect, test } from '@playwright/test';
import { mockTmdb } from './fixtures/tmdb';

test.describe('movie detail', () => {
  test('opens the detail page from a movie card', async ({ page }) => {
    await mockTmdb(page);

    await page.goto('/');
    await page.getByRole('link', { name: /Night Harbor/ }).click();

    await expect(page).toHaveURL(/\/movie\/101$/);
    await expect(page.getByRole('heading', { name: 'Night Harbor', level: 1 })).toBeVisible();
    await expect(page.getByText('2h 5min')).toBeVisible();
  });

  test('returns to the previous page with the back button', async ({ page }) => {
    await mockTmdb(page);

    await page.goto('/');
    await page.getByRole('link', { name: /Night Harbor/ }).click();
    await expect(page).toHaveURL(/\/movie\/101$/);

    await page.getByRole('button', { name: '← Back to Home' }).click();

    await expect(page).toHaveURL(/\/$/);
  });

  test('shows an error when the movie cannot be loaded', async ({ page }) => {
    await mockTmdb(page, { status: { detail: 500 } });

    await page.goto('/movie/101');

    await expect(page.getByRole('alert')).toHaveText('Error al cargar la película');
    await expect(page.getByRole('link', { name: '← Back to Home' })).toHaveAttribute('href', '/');
  });

  test('shows an error for a movie id that does not exist', async ({ page }) => {
    await mockTmdb(page);

    await page.goto('/movie/999');

    await expect(page.getByRole('alert')).toHaveText('Error al cargar la película');
  });
});
