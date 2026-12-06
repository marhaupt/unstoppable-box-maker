import { expect, test } from '@playwright/test';

test('enabled buttons show the pointer cursor, disabled ones do not', async ({ page }) => {
	await page.goto('/', { waitUntil: 'networkidle' });
	const cursor = (name: string) =>
		page
			.getByRole('button', { name })
			.first()
			.evaluate((el) => getComputedStyle(el).cursor);
	for (const name of ['How to use', 'Download STL', 'Toggle theme', 'Add slot'])
		expect(await cursor(name), name).toBe('pointer');
	expect(
		await page
			.getByRole('combobox')
			.first()
			.evaluate((el) => getComputedStyle(el).cursor)
	).toBe('pointer');
	// The first slot's "move up" button is disabled.
	const disabled = page.locator('button:disabled').first();
	await expect(disabled).toBeVisible();
	expect(await disabled.evaluate((el) => getComputedStyle(el).cursor)).not.toBe('pointer');
});
