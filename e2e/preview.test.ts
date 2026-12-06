import { expect, test } from '@playwright/test';

test('preview builds, follows the form and survives invalid input', async ({ page }) => {
	const errors: string[] = [];
	page.on('pageerror', (e) => errors.push(e.message));
	await page.goto('/', { waitUntil: 'networkidle' });

	const preview = page.getByTestId('preview');
	await expect(preview).toHaveAttribute('data-ready', 'true');
	await expect(preview).toHaveAttribute('data-slots', '2');
	await expect(preview.locator('canvas')).toBeVisible();

	await page.getByRole('button', { name: 'Add slot' }).click();
	await expect(preview).toHaveAttribute('data-slots', '3');

	// Invalid input keeps the last mesh; hovering a row (slot highlight) does not break it.
	await page.getByLabel('Depth of slot 1 in mm').fill('0');
	await page.getByRole('button', { name: 'Remove slot 3' }).hover();
	await page.getByRole('button', { name: 'Remove slot 3' }).click();
	await expect(preview).toHaveAttribute('data-slots', '3'); // still the last valid mesh
	await page.getByLabel('Depth of slot 1 in mm').fill('5');
	await expect(preview).toHaveAttribute('data-slots', '2');
	await expect(preview.locator('canvas')).toBeVisible();
	expect(errors).toEqual([]);
});

test('readout estimates filament from the mesh', async ({ page }) => {
	await page.goto('/', { waitUntil: 'networkidle' });
	await expect(page.getByTestId('filament')).toHaveText(
		/≈ \d+ g PLA · \d+\.\d m of 1\.75 mm filament/
	);
});

test('slot labels show number and name as text and can be hidden', async ({ page }) => {
	await page.goto('/', { waitUntil: 'networkidle' });
	const preview = page.getByTestId('preview');
	const labels = preview.getByTestId('slot-label');
	await expect(preview).toHaveAttribute('data-ready', 'true');
	await expect(labels).toHaveCount(2);
	await expect(labels.nth(0)).toHaveText(/^1/);
	await expect(labels.nth(1)).toHaveText(/^2/);

	await page.getByLabel('Depth of slot 1 in mm').fill('30');
	const name = '<b>x</b>';
	await page.getByLabel('Name of slot 1', { exact: true }).fill(name);
	await expect(labels.nth(0)).toHaveText(`1 ${name}`);
	await expect(labels.nth(0).locator('b')).toHaveCount(0);

	const toggle = preview.getByRole('button', { name: 'Slot labels' });
	await toggle.click();
	await expect(labels).toHaveCount(0);
	await toggle.click();
	await expect(labels).toHaveCount(2);
});
