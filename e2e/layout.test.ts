import { expect, test } from '@playwright/test';

test('theme toggle switches between light and dark', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'light' });
	await page.goto('/', { waitUntil: 'networkidle' });
	const html = page.locator('html');
	await expect(html).not.toHaveClass(/dark/);
	await page.getByRole('button', { name: 'Toggle theme' }).click();
	await expect(html).toHaveClass(/dark/);
	await page.getByRole('button', { name: 'Toggle theme' }).click();
	await expect(html).not.toHaveClass(/dark/);
});

test('phone viewport has no horizontal scroll and a sticky download bar', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/', { waitUntil: 'networkidle' });
	await page.getByRole('button', { name: 'Advanced' }).click();
	const overflow = await page.evaluate(
		() => document.documentElement.scrollWidth - document.documentElement.clientWidth
	);
	expect(overflow).toBeLessThanOrEqual(0);
	await expect(page.getByRole('button', { name: 'Download STL' })).toBeInViewport();
	await page.mouse.wheel(0, 2000);
	await expect(page.getByRole('button', { name: 'Download STL' })).toBeInViewport();
});

test('page has a title and description', async ({ page }) => {
	await page.goto('/');
	await expect(page).toHaveTitle('Unstoppable Inserts');
	await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /STL/);
	await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
		'content',
		'Unstoppable Inserts'
	);
});
