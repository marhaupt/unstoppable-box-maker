import { expect, test } from '@playwright/test';

test('changed advanced values are highlighted, hinted, counted and resettable', async ({
	page
}) => {
	await page.goto('/', { waitUntil: 'networkidle' });
	const header = page.getByRole('button', { name: /^Advanced/ });
	await expect(header).not.toContainText('changed');
	await header.click();
	await expect(page.getByRole('note')).toContainText('may not fit Unstoppable games');

	const field = page.getByLabel('Cut-out depth', { exact: true });
	await expect(page.getByText(/^Default /)).toHaveCount(0);
	await field.fill('40');
	await expect(field).toHaveClass(/border-primary/);
	await expect(page.getByText('Default 38.0')).toBeVisible();
	await expect(header).toContainText('1 changed');

	// The badge stays while the section is collapsed.
	await header.click();
	await expect(header).toContainText('1 changed');
	await header.click();

	await page.getByRole('button', { name: 'Reset Cut-out depth to default' }).click();
	await expect(field).toHaveValue('38.0');
	await expect(field).not.toHaveClass(/border-primary/);
	await expect(page.getByText(/^Default /)).toHaveCount(0);
	await expect(header).not.toContainText('changed');
});
