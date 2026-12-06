import { expect, test } from '@playwright/test';

const docOverflow = (page: import('@playwright/test').Page) =>
	page.evaluate(
		() => document.documentElement.scrollHeight - document.documentElement.clientHeight
	);

test('desktop: the page is a fixed frame and only the form list scrolls', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto('/', { waitUntil: 'networkidle' });
	expect(await docOverflow(page)).toBeLessThanOrEqual(0);
	await expect(page.getByRole('banner')).toBeInViewport();
	await expect(page.getByRole('contentinfo')).toBeInViewport();
	await expect(page.getByRole('button', { name: 'Download STL' })).toBeInViewport();

	const scroller = page.getByTestId('form-scroll');
	const preset = page.getByLabel('Preset');
	const presetTop = (await preset.boundingBox())!.y;
	for (let i = 0; i < 20; i++) await page.getByRole('button', { name: 'Add slot' }).click();
	expect(await scroller.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
	await scroller.evaluate((el) => el.scrollTo(0, el.scrollHeight));
	expect(await scroller.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
	expect(await docOverflow(page)).toBeLessThanOrEqual(0);
	expect((await preset.boundingBox())!.y).toBe(presetTop);
	await expect(page.getByRole('button', { name: 'Download STL' })).toBeInViewport();
	await expect(page.getByRole('contentinfo')).toBeInViewport();
});

test('a short desktop window falls back to a normal page scroll', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 600 });
	await page.goto('/', { waitUntil: 'networkidle' });
	await page.getByRole('button', { name: 'Advanced' }).click();
	expect(await docOverflow(page)).toBeGreaterThan(0);
});

test('phone: the page scrolls normally and the download bar stays', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/', { waitUntil: 'networkidle' });
	expect(await docOverflow(page)).toBeGreaterThan(0);
	await page.mouse.wheel(0, 3000);
	await expect(page.getByRole('contentinfo')).toBeInViewport();
	await expect(page.getByRole('button', { name: 'Download STL' })).toBeInViewport();
});

test('4K: the form column stays narrow, the preview fills the width, nothing overflows', async ({
	page
}) => {
	await page.setViewportSize({ width: 3840, height: 2160 });
	await page.goto('/', { waitUntil: 'networkidle' });
	await expect(page.getByTestId('preview')).toHaveAttribute('data-ready', 'true');
	const form = await page.locator('form').boundingBox();
	const canvas = await page.getByTestId('preview').locator('canvas').boundingBox();
	expect(form!.width).toBeLessThanOrEqual(600);
	expect(canvas!.width).toBeGreaterThan(2000);
	const overflow = await page.evaluate(
		() => document.documentElement.scrollWidth - document.documentElement.clientWidth
	);
	expect(overflow).toBeLessThanOrEqual(0);
	expect(await docOverflow(page)).toBeLessThanOrEqual(0);
});
