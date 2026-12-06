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

const focusedLabel = (page: import('@playwright/test').Page) =>
	page.evaluate(
		() => (document.activeElement as HTMLInputElement | null)?.labels?.[0]?.textContent
	);

test('typing keeps focus in the edited field while an error appears on another one', async ({
	page
}) => {
	await page.goto('/', { waitUntil: 'networkidle' });
	await page.getByRole('button', { name: /^Advanced/ }).click();

	// Window width 6 makes the window chamfer (8) too big; the error lands on the chamfer field.
	const width = page.getByLabel('Window width', { exact: true });
	await width.fill('');
	await width.pressSequentially('6');
	await expect(page.getByText('The chamfer does not fit its opening.').first()).toBeVisible();
	await expect(width).toBeFocused();
	await expect(width).toHaveValue('6');
	expect(await focusedLabel(page)).toContain('Window width');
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
