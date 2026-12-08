import { expect, test, type Page } from '@playwright/test';

const open = async (page: Page, url = '/') => {
	await page.goto(url, { waitUntil: 'networkidle' });
	const header = page.getByRole('button', { name: /^Advanced/ });
	if ((await header.getAttribute('aria-expanded')) !== 'true') await header.click();
	return header;
};
const auto = (page: Page) => page.getByRole('switch', { name: 'Auto cut-outs' });
const label = (page: Page, name: string) => page.getByLabel(name, { exact: true });

test('auto cut-outs are on by default: read-only fields with the default values, no badge', async ({
	page
}) => {
	const header = await open(page);
	await expect(auto(page)).toBeChecked();
	await expect(header).not.toContainText('changed');
	for (const [name, value] of [
		['Finger cut-out depth', '38.0'],
		['Finger cut-out width', '63.28'],
		['Finger cut-out corner chamfer', '8.0'],
		['Top edge chamfer', '8.0'],
		['Bottom cut-out height', '17.6'],
		['Bottom cut-out width', '63.28'],
		['Bottom cut-out corner chamfer', '8.0']
	]) {
		const f = label(page, name);
		await expect(f).toHaveValue(value);
		await expect(f).toHaveAttribute('readonly', '');
		await expect(f).toBeEnabled();
	}
	await expect(page.getByRole('button', { name: /^Reset .* to default$/ })).toHaveCount(0);
});

test('changing the length resizes the cut-outs, keeps the box in view and survives reload', async ({
	page
}) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	const header = await open(page);
	await label(page, 'Length').fill('80');
	await expect(label(page, 'Finger cut-out width')).toHaveValue('41.28');
	await expect(label(page, 'Bottom cut-out width')).toHaveValue('41.28');
	await expect(header).toContainText('1 changed'); // only Length
	await expect(page.getByTestId('preview')).toHaveAttribute('data-ready', 'true');
	const overlay = page.getByTestId('preview-overlay');
	await expect
		.poll(async () => {
			const el = await overlay.elementHandle();
			const [x0, y0, x1, y1] = (await el.getAttribute('data-bbox'))!.split(',').map(Number);
			const r = await el.evaluate((e) => ({ w: e.clientWidth, h: e.clientHeight }));
			return x1 > x0 && x0 >= 0 && y0 >= 0 && x1 <= r.w && y1 <= r.h;
		})
		.toBe(true);

	await expect.poll(() => new URL(page.url()).hash.length).toBeGreaterThan(5);
	await page.waitForTimeout(400);
	await page.reload({ waitUntil: 'networkidle' });
	await expect(label(page, 'Length')).toHaveValue('80.0');
	await expect(auto(page)).toBeChecked();
	await expect(label(page, 'Finger cut-out width')).toHaveValue('41.28');
	await expect(header).toContainText('1 changed');
});

test('switching auto off makes the fields editable from the computed values; on recomputes', async ({
	page
}) => {
	const header = await open(page);
	await label(page, 'Length').fill('80');
	const width = label(page, 'Finger cut-out width');
	await expect(width).toHaveValue('41.28');
	await auto(page).click();
	await expect(width).not.toHaveAttribute('readonly', '');
	await expect(width).toHaveValue('41.28');
	await expect(header).toContainText('2 changed'); // length + the switch

	await width.fill('40');
	await expect(header).toContainText('3 changed');
	await expect(page.getByText('Default 41.28')).toBeVisible();
	await expect.poll(() => new URL(page.url()).hash.length).toBeGreaterThan(5);
	await page.waitForTimeout(400);
	await page.reload({ waitUntil: 'networkidle' });
	await expect(auto(page)).not.toBeChecked();
	await expect(width).toHaveValue('40.0');
	await expect(header).toContainText('3 changed');

	await auto(page).click();
	await expect(width).toHaveValue('41.28');
	await expect(width).toHaveAttribute('readonly', '');
	await expect(header).toContainText('1 changed');
});

test('a box too small for cut-outs shows a notice and still downloads', async ({ page }) => {
	await open(page);
	await label(page, 'Height').fill('40');
	await expect(page.getByText('Box too small for cut-outs.')).toBeVisible();
	await expect(label(page, 'Finger cut-out width')).toHaveValue('0.0');
	const [download] = await Promise.all([
		page.waitForEvent('download'),
		page.getByRole('button', { name: /Download STL/ }).click()
	]);
	expect(download.suggestedFilename()).toMatch(/\.stl$/);
	await label(page, 'Height').fill('71.8');
	await expect(page.getByText('Box too small for cut-outs.')).toHaveCount(0);
	await expect(label(page, 'Finger cut-out width')).toHaveValue('63.28');
});

test('the Class + race preset sizes its cut-outs automatically', async ({ page }) => {
	await page.goto('/', { waitUntil: 'networkidle' });
	await page.getByRole('combobox', { name: 'Preset' }).click();
	await page.getByRole('option', { name: 'Class + race' }).click();
	await expect(page.getByTestId('size-mm')).toContainText('97.0 × 57.8 × 71.8');
	const header = page.getByRole('button', { name: /^Advanced/ });
	if ((await header.getAttribute('aria-expanded')) !== 'true') await header.click();
	await expect(auto(page)).toBeChecked();
	await expect(label(page, 'Finger cut-out width')).toHaveValue('28.76');
});
