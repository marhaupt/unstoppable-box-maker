import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

test('changed advanced values are highlighted, hinted, counted and resettable', async ({
	page
}) => {
	await page.goto('/', { waitUntil: 'networkidle' });
	const header = page.getByRole('button', { name: /^Advanced/ });
	await expect(header).not.toContainText('changed');
	await header.click();
	await expect(page.getByRole('note')).toContainText('may not fit Unstoppable games');
	await page.getByRole('switch', { name: 'Auto cut-outs' }).click();
	await expect(header).toContainText('1 changed'); // the switch itself

	const field = page.getByLabel('Finger cut-out depth', { exact: true });
	await expect(page.getByText(/^Default /)).toHaveCount(0);
	await field.fill('40');
	await expect(field).toHaveClass(/border-edge/);
	await expect(page.getByText('Default 38.0')).toBeVisible();
	await expect(header).toContainText('2 changed');

	// The badge stays while the section is collapsed.
	await header.click();
	await expect(header).toContainText('2 changed');
	await header.click();

	await page.getByRole('button', { name: 'Reset Finger cut-out depth to default' }).click();
	await expect(field).toHaveValue('38.0');
	await expect(field).not.toHaveClass(/border-edge/);
	await expect(page.getByText(/^Default /)).toHaveCount(0);
	await expect(header).toContainText('1 changed');
});

const focusedLabel = (page: import('@playwright/test').Page) =>
	page.evaluate(
		() => (document.activeElement as HTMLInputElement | null)?.labels?.[0]?.textContent
	);

test('typing keeps focus in the edited field while an error appears on another one', async ({
	page
}) => {
	await page.goto('/', { waitUntil: 'networkidle' });
	await page.getByRole('button', { name: /^Advanced/ }).click();
	await page.getByRole('switch', { name: 'Auto cut-outs' }).click();

	// Bottom cut-out width 6 makes its chamfer (8) too big; the error lands on the chamfer field.
	const width = page.getByLabel('Bottom cut-out width', { exact: true });
	await width.fill('');
	await width.pressSequentially('6');
	await expect(page.getByText('The chamfer does not fit its opening.').first()).toBeVisible();
	await expect(width).toBeFocused();
	await expect(width).toHaveValue('6');
	expect(await focusedLabel(page)).toContain('Bottom cut-out width');
	await page.keyboard.type('0');
	await expect(width).toBeFocused();
	await expect(width).toHaveValue('60');

	// A slot depth typed to an invalid value keeps focus too.
	const depth = page.locator('[data-slot-depth="0"]');
	await depth.fill('');
	await depth.pressSequentially('0');
	await expect(page.getByText(/between|out of range|Enter a/i).first()).toBeVisible();
	await expect(depth).toBeFocused();
	await expect(depth).toHaveValue('0');
});

test('switching the bottom cut-out off drops an invalid value so Download is never blocked unseen', async ({
	page
}) => {
	await page.goto('/', { waitUntil: 'networkidle' });
	await page.getByRole('button', { name: /^Advanced/ }).click();
	await page.getByRole('switch', { name: 'Auto cut-outs' }).click();
	const height = page.getByLabel('Bottom cut-out height', { exact: true });
	await height.fill('0.1'); // chamfer 8 no longer fits: an error on the chamfer field
	await expect(page.getByText('The chamfer does not fit its opening.')).toBeVisible();
	await expect(page.getByRole('button', { name: /Download STL/ })).toBeDisabled();
	await page.getByRole('switch', { name: 'Bottom cut-out' }).click();
	await expect(page.getByRole('button', { name: /Download STL/ })).toBeEnabled();
	await expect(page.getByText('The chamfer does not fit its opening.')).toHaveCount(0);
	await page.getByRole('switch', { name: 'Bottom cut-out' }).click();
	await expect(height).toHaveValue('17.6');
	await expect(page.getByText('The chamfer does not fit its opening.')).toHaveCount(0);
});

test('the bottom cut-out switch hides its fields and the supports note, and survives reload', async ({
	page
}) => {
	await page.goto('/', { waitUntil: 'networkidle' });
	const header = page.getByRole('button', { name: /^Advanced/ });
	await header.click();
	const sizes = async () => {
		const [download] = await Promise.all([
			page.waitForEvent('download'),
			page.getByRole('button', { name: /Download STL/ }).click()
		]);
		return (await readFile(await download.path())).length;
	};
	const withCutout = await sizes();
	await page.getByRole('switch', { name: 'Auto cut-outs' }).click();

	const height = page.getByLabel('Bottom cut-out height', { exact: true });
	await height.fill('20');
	const note = page.getByText('The bottom cut-out roof needs supports.');
	await expect(note).toBeVisible();
	const sw = page.getByRole('switch', { name: 'Bottom cut-out' });
	await expect(sw).toBeChecked();
	await sw.click();
	await expect(height).toBeHidden();
	await expect(page.getByLabel('Bottom cut-out width', { exact: true })).toBeHidden();
	await expect(note).toHaveCount(0);
	await expect(header).toContainText('3 changed'); // height 20 + window switch + auto switch

	await page.getByRole('button', { name: 'Reset Bottom cut-out to default' }).click();
	await expect(sw).toBeChecked();
	await page.getByRole('button', { name: 'Reset to defaults' }).click();
	await expect(header).not.toContainText('changed');

	// Off alone: badge, URL round trip, different file.
	const before = new URL(page.url()).hash;
	await sw.click();
	await expect(header).toContainText('1 changed');
	await expect.poll(() => new URL(page.url()).hash).not.toBe(before);
	await page.reload({ waitUntil: 'networkidle' }); // a non-default value opens Advanced itself
	await expect(page.getByRole('switch', { name: 'Bottom cut-out' })).not.toBeChecked();
	await expect(header).toContainText('1 changed');
	expect(await sizes()).not.toBe(withCutout);

	await page.getByRole('switch', { name: 'Bottom cut-out' }).click();
	await expect(height).toBeVisible();
	await expect(height).toHaveValue('17.6');
	await expect(note).toBeVisible();
});

test('a loaded preset is the baseline of the changed marks', async ({ page }) => {
	await page.goto('/', { waitUntil: 'networkidle' });
	const pick = async (name: string) => {
		await page.getByRole('combobox', { name: 'Preset' }).click();
		await page.getByRole('option', { name, exact: true }).click();
	};
	const header = page.getByRole('button', { name: /^Advanced/ });
	const length = page.getByLabel('Length', { exact: true });

	await pick('Class + race');
	await expect(page.getByTestId('size-mm')).toContainText('97.0 × 57.8 × 71.8');
	if ((await header.getAttribute('aria-expanded')) !== 'true') await header.click();
	await expect(header).not.toContainText('changed');
	await expect(length).not.toHaveClass(/border-edge/);
	await expect(page.getByText(/^Default /)).toHaveCount(0);

	await length.fill('60');
	await expect(header).toContainText('1 changed');
	await expect(page.getByText('Default 57.8')).toBeVisible();
	await page.getByRole('button', { name: 'Reset Length to default' }).click();
	await expect(length).toHaveValue('57.8');
	await expect(header).not.toContainText('changed');

	await expect.poll(() => new URL(page.url()).hash).not.toBe('');
	await page.reload({ waitUntil: 'networkidle' });
	await expect(length).toHaveValue('57.8');
	await expect(header).not.toContainText('changed');

	await pick('Floor 1');
	await expect(length).toHaveValue('102.0');
	await expect(header).not.toContainText('changed');
	await length.fill('57.8');
	await expect(header).toContainText('1 changed');
	await expect(page.getByText('Default 102.0')).toBeVisible();
});
