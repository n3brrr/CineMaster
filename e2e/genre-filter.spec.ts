import { expect, test } from '@playwright/test';
import { mockTmdb } from './fixtures/tmdb';

test.describe('genre filter', () => {
  test('sends the genre id when a genre is selected', async ({ page }) => {
    const mock = await mockTmdb(page);

    await page.goto('/');
    await page.getByRole('button', { name: 'Action' }).click();

    await expect.poll(() => mock.requests.at(-1)?.get('with_genres')).toBe('28');
    expect(mock.requests.at(-1)?.get('path')).toBe('discover/movie');
    expect(mock.requests.at(-1)?.has('query')).toBe(false);
  });

  test('restores the default list when the title is clicked', async ({ page }) => {
    const mock = await mockTmdb(page);

    await page.goto('/');
    await page.getByRole('button', { name: 'Action' }).click();
    await expect.poll(() => mock.requests.at(-1)?.get('with_genres')).toBe('28');

    await page.getByRole('heading', { name: 'CineMaster', level: 1 }).click();

    await expect.poll(() => mock.requests.at(-1)?.has('with_genres')).toBe(false);
    expect(mock.requests.at(-1)?.get('sort_by')).toBe('popularity.desc');
  });
});
