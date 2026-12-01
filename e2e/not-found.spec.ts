import { expect, test } from '@playwright/test';

test.describe('unknown routes', () => {
  test('shows a 404 message for a route that does not exist', async ({ page }) => {
    await page.goto('/this-page-does-not-exist');

    await expect(page.getByText('404 Not Found')).toBeVisible();
  });
});
