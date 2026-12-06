import { expect, test } from '@playwright/test';

test('page loads and theme toggle switches dark class', async ({ page }) => {
	await page.goto('/', { waitUntil: 'networkidle' }); // hydrated, so the click handler exists
	await expect(page.getByRole('heading', { name: 'Unstoppable Box Maker' })).toBeVisible();
	const isDark = () => page.evaluate(() => document.documentElement.classList.contains('dark'));
	const before = await isDark();
	await page.getByRole('button', { name: 'Toggle theme' }).click();
	await expect.poll(isDark).toBe(!before);
});
