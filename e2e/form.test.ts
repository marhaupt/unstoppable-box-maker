import { expect, test } from '@playwright/test';

const size = (page: import('@playwright/test').Page) => page.getByTestId('size-mm');
const depth = (page: import('@playwright/test').Page, n: number) =>
	page.getByLabel(`Depth of slot ${n} in mm`);

test.beforeEach(async ({ page }) => {
	await page.goto('/', { waitUntil: 'networkidle' }); // hydrated, so handlers exist
});

test('default box is DCC Floor 1', async ({ page }) => {
	await expect(size(page)).toContainText('19.0 × 102.0 × 71.8');
	await expect(page.getByTestId('size-in')).toHaveText('0.75 × 4.02 × 2.83 in');
});

test('preset load and undo', async ({ page }) => {
	await page.getByRole('combobox', { name: 'Preset' }).click();
	await page.getByRole('option', { name: 'Floor 2' }).click();
	await expect(size(page)).toContainText('20.3 ×');
	await page.getByRole('button', { name: 'Undo' }).click();
	await expect(size(page)).toContainText('19.0 ×');
});

test('add, remove and reorder slots', async ({ page }) => {
	await page.getByRole('button', { name: 'Add slot' }).click();
	await expect(depth(page, 3)).toBeFocused();
	await expect(depth(page, 3)).toHaveValue('4.2');
	await expect(size(page)).toContainText('24.8 ×');

	await page.getByRole('button', { name: 'Move slot 3 up' }).click();
	await expect(depth(page, 2)).toHaveValue('4.2');
	await expect(page.getByRole('button', { name: 'Move slot 2 up' })).toBeFocused();
	await page.getByRole('button', { name: 'Move slot 1 down' }).click();
	await expect(depth(page, 1)).toHaveValue('4.2');
	await expect(depth(page, 2)).toHaveValue('10.0');

	await page.getByRole('button', { name: 'Remove slot 3' }).click();
	await expect(size(page)).toContainText('19.0 ×');
	await page.getByRole('button', { name: 'Remove slot 2' }).click();
	await expect(page.getByRole('button', { name: 'Remove slot 1' })).toBeDisabled();
});

test('invalid depth shows the error', async ({ page }) => {
	await depth(page, 1).fill('0.1');
	await expect(page.getByText('Value is out of the allowed range.')).toBeVisible();
	await depth(page, 1).fill('');
	await expect(page.getByText('Enter a valid value.')).toBeVisible();
	await depth(page, 1).fill('10');
	await expect(page.getByText('Enter a valid value.')).toBeHidden();
});

test('advanced section: cross-field error and reset', async ({ page }) => {
	await page.getByRole('button', { name: 'Advanced' }).click();
	await page.getByRole('switch', { name: 'Auto cut-outs' }).click();
	await page.getByLabel('Bottom cut-out height').fill('40');
	await expect(page.getByText(/cut-out is too deep/)).toBeVisible();
	await page.getByRole('button', { name: 'Reset to defaults' }).click();
	await expect(page.getByText(/cut-out is too deep/)).toBeHidden();
	await expect(page.getByLabel('Bottom cut-out height')).toHaveValue('17.6');
});

test('mm values show one decimal with a dot and accept a comma', async ({ page }) => {
	await expect(depth(page, 1)).toHaveValue('10.0');
	await expect(depth(page, 2)).toHaveValue('4.2');
	await depth(page, 2).fill('5,5');
	await expect(size(page)).toContainText('20.3 ×');
	await depth(page, 2).blur();
	await expect(depth(page, 2)).toHaveValue('5.5');
	await depth(page, 1).fill('abc');
	await expect(page.getByText('Enter a valid value.')).toBeVisible();
	await page.getByRole('button', { name: 'Advanced' }).click();
	await expect(page.getByLabel('Wall', { exact: true })).toHaveValue('1.6');
});
