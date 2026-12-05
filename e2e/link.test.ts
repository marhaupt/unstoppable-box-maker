import { expect, test } from '@playwright/test';

const size = (page: import('@playwright/test').Page) => page.getByTestId('size-mm');
// The hash is written debounced; wait until it differs from `before`.
const hashChanged = (page: import('@playwright/test').Page, before: string) =>
	page.waitForFunction((h) => location.hash !== h, before);
const hashOf = (page: import('@playwright/test').Page) => page.evaluate(() => location.hash);
const name = (page: import('@playwright/test').Page) => page.getByLabel('Box name');

test('URL round trip: change, reload, same state', async ({ page }) => {
	await page.goto('/', { waitUntil: 'networkidle' });
	await expect(page).toHaveURL(/#v1\./);
	const before = await hashOf(page);
	await page.getByRole('button', { name: 'Add slot' }).click();
	await page.getByLabel('Depth of slot 3 in mm').fill('7.5');
	await name(page).fill('My <b>bold</b> box');
	await page.waitForTimeout(600);
	await hashChanged(page, before);
	await page.reload({ waitUntil: 'networkidle' });
	await expect(page.getByLabel('Depth of slot 3 in mm')).toHaveValue('7.5');
	await expect(name(page)).toHaveValue('My <b>bold</b> box');
	await expect(page.locator('main b')).toHaveCount(0); // names are text, never markup
	await expect(size(page)).toContainText('28.1 ×');
});

test('non-default advanced values open the Advanced section', async ({ page }) => {
	await page.goto('/', { waitUntil: 'networkidle' });
	await expect(page).toHaveURL(/#v1\./);
	const before = await hashOf(page);
	await page.getByRole('button', { name: 'Advanced' }).click();
	await page.getByLabel('Wall', { exact: true }).fill('2');
	await hashChanged(page, before);
	await page.waitForTimeout(400);
	await page.reload({ waitUntil: 'networkidle' });
	await expect(page.getByLabel('Wall', { exact: true })).toHaveValue('2.0');
});

test('unreadable link falls back to the default box with a notice', async ({ page }) => {
	await page.goto('/#v1.%%%$$$notbase64', { waitUntil: 'networkidle' });
	await expect(
		page.getByText('This link could not be read. Showing the default box.')
	).toBeVisible();
	await expect(size(page)).toContainText('19.0 × 102.0 × 71.8');
});

test('hashchange loads another box', async ({ page }) => {
	await page.goto('/', { waitUntil: 'networkidle' });
	await expect(page).toHaveURL(/#v1\./);
	const before = await hashOf(page);
	await page.getByRole('button', { name: 'Add slot' }).click();
	await hashChanged(page, before);
	await page.waitForTimeout(400);
	const link = page.url();
	await page.getByRole('button', { name: 'Remove slot 3' }).click();
	await hashChanged(page, new URL(link).hash);
	await expect(size(page)).toContainText('19.0 ×');
	await page.evaluate((u) => (location.hash = new URL(u).hash), link);
	await expect(size(page)).toContainText('24.8 ×');
});

test('copy link puts the current URL on the clipboard', async ({ page, context }) => {
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	await page.goto('/', { waitUntil: 'networkidle' });
	await page.getByRole('button', { name: 'Add slot' }).click();
	await page.getByRole('button', { name: 'Copy link' }).click();
	await expect(page.getByText('Link copied')).toBeVisible();
	const clip = await page.evaluate(() => navigator.clipboard.readText());
	expect(clip).toBe(page.url());
	expect(clip).toMatch(/#v1\./);
});

test('unreadable link stays in the address bar until the user edits', async ({ page }) => {
	await page.goto('/#v1.%%%$$$notbase64', { waitUntil: 'networkidle' });
	await page.waitForTimeout(600);
	expect(await hashOf(page)).toBe('#v1.%%%$$$notbase64');
	await page.getByRole('button', { name: 'Add slot' }).click();
	await hashChanged(page, '#v1.%%%$$$notbase64');
	await expect(page).toHaveURL(/#v1\.[A-Za-z0-9_-]+$/);
});
