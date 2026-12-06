import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const scan = async (page: Page) => {
	// axe samples colours; a running transition (focus highlight of the slot row) gives a blend
	await page.evaluate(() =>
		Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {})))
	);
	const { violations } = await new AxeBuilder({ page }).analyze();
	expect(
		violations
			.filter((v) => v.impact === 'serious' || v.impact === 'critical')
			.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)
	).toEqual([]);
};

for (const scheme of ['light', 'dark'] as const) {
	for (const width of [1440, 390]) {
		test.describe(`${scheme} ${width}px`, () => {
			test.beforeEach(async ({ page }) => {
				await page.emulateMedia({ colorScheme: scheme });
				await page.setViewportSize({ width, height: width > 600 ? 900 : 844 });
				await page.goto('/', { waitUntil: 'networkidle' });
				await expect(page.getByTestId('preview')).toHaveAttribute('data-ready', 'true');
			});

			test('main page', async ({ page }) => scan(page));

			test('advanced open', async ({ page }) => {
				await page.getByRole('button', { name: 'Advanced' }).click();
				await scan(page);
			});

			test('validation error shown', async ({ page }) => {
				await page.getByLabel('Depth of slot 1 in mm').fill('0.1');
				await expect(page.locator('[aria-invalid="true"]').first()).toBeVisible();
				await scan(page);
			});

			test('how to use dialog open', async ({ page }) => {
				await page.getByRole('button', { name: 'How to use' }).click();
				await expect(page.getByRole('dialog')).toBeVisible();
				await scan(page);
			});

			test('inserts dialog open', async ({ page }) => {
				await page.getByRole('button', { name: 'Inserts' }).click();
				await expect(page.getByRole('dialog')).toBeVisible();
				await scan(page);
			});

			test('features dialog open', async ({ page }) => {
				await page.getByRole('button', { name: /^v?\d+\.\d+\.\d+/ }).click();
				await expect(page.getByRole('dialog')).toBeVisible();
				await scan(page);
			});
		});
	}
}
