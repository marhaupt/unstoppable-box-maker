import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
	await page.goto('/', { waitUntil: 'networkidle' });
});

test('download gives a named STL whose size matches its triangle count', async ({ page }) => {
	const [download] = await Promise.all([
		page.waitForEvent('download'),
		page.getByRole('button', { name: 'Download STL' }).click()
	]);
	expect(download.suggestedFilename()).toBe('dcc-floor-1-19mm.stl');
	const bytes = await readFile(await download.path());
	const triangles = bytes.readUInt32LE(80);
	expect(triangles).toBeGreaterThan(0);
	expect(bytes.length).toBe(84 + 50 * triangles);
});

test('download is disabled while the form is invalid', async ({ page }) => {
	const button = page.getByRole('button', { name: 'Download STL' });
	await expect(button).toBeEnabled();
	await page.getByLabel('Depth of slot 1 in mm').fill('0.1');
	await expect(button).toBeDisabled();
	await page.getByLabel('Depth of slot 1 in mm').fill('10');
	await expect(button).toBeEnabled();
});

test('the supports note is shown next to the download', async ({ page }) => {
	await expect(page.getByText('The bottom cut-out roof needs supports.')).toBeVisible();
});

test('copy link is disabled while the form is invalid', async ({ page }) => {
	const button = page.getByRole('button', { name: 'Copy link' });
	await expect(button).toBeEnabled();
	await page.getByLabel('Depth of slot 1 in mm').fill('0.1');
	await expect(button).toBeDisabled();
});
