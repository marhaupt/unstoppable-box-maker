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

test('phone: the sticky bar never covers a focused field or the footer', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/', { waitUntil: 'networkidle' });
	const barTop = () =>
		page.getByRole('button', { name: 'Download STL' }).evaluate((el) => {
			let bar = el.parentElement;
			while (bar && getComputedStyle(bar).position !== 'fixed') bar = bar.parentElement;
			return bar!.getBoundingClientRect().top;
		});
	await page.getByRole('button', { name: 'Advanced' }).click();
	await page.getByLabel('Window corner chamfer').focus();
	const field = await page.getByLabel('Window corner chamfer').boundingBox();
	expect(field!.y + field!.height).toBeLessThanOrEqual(await barTop());
	await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
	const textBottom = await page.getByText(/Unofficial fan tool/).evaluate((el) => {
		const r = el.getBoundingClientRect();
		return r.bottom - parseFloat(getComputedStyle(el).paddingBottom);
	});
	expect(textBottom).toBeLessThanOrEqual(await barTop());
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

test('footer links to the source on GitHub in a new tab', async ({ page }) => {
	await page.goto('/');
	const link = page.getByRole('link', { name: 'Source on GitHub' });
	await expect(link).toHaveAttribute('href', 'https://github.com/marhaupt/unstoppable-inserts');
	await expect(link).toHaveAttribute('target', '_blank');
	await expect(link).toHaveAttribute('rel', /noopener/);
});

test('the footer version opens the release list and Escape returns focus to it', async ({
	page
}) => {
	await page.goto('/', { waitUntil: 'networkidle' });
	const version = page.getByRole('contentinfo').getByRole('button', { name: /^v\d+\.\d+\.\d+$/ });
	await version.click();
	const dialog = page.getByRole('dialog');
	await expect(dialog.getByRole('heading', { name: /^Version 0\.1 · / })).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(dialog).toBeHidden();
	await expect(version).toBeFocused();
});
