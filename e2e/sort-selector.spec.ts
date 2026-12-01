import { expect, test } from '@playwright/test';
import { mockTmdb } from './fixtures/tmdb';

test.describe('sort selector', () => {
  test('sends the chosen sort order to the API', async ({ page }) => {
    const mock = await mockTmdb(page);

    await page.goto('/');
    await page.getByRole('combobox').selectOption('vote_average.desc');

    await expect.poll(() => mock.requests.at(-1)?.get('sort_by')).toBe('vote_average.desc');
    await expect(page.getByRole('combobox')).toHaveValue('vote_average.desc');
  });
});
