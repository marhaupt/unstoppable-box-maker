import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

test('the page runs under its Content-Security-Policy without violations', async ({ page }) => {
	const problems: string[] = [];
	page.on('console', (msg) => {
		if (msg.type() === 'error' || /content security policy/i.test(msg.text())) {
			problems.push(msg.text());
		}
	});
	page.on('pageerror', (err) => problems.push(err.message));
	await page.addInitScript(() =>
		document.addEventListener('securitypolicyviolation', (e) =>
			console.error(`CSP violation: ${e.violatedDirective} ${e.blockedURI}`)
		)
	);

	await page.goto('/', { waitUntil: 'networkidle' });
	expect(await page.locator('meta[http-equiv="content-security-policy"]').count()).toBe(1);

	await expect(page.getByTestId('preview')).toHaveAttribute('data-ready', 'true');
	await expect(page.locator('canvas')).toBeVisible();
	const [download] = await Promise.all([
		page.waitForEvent('download'),
		page.getByRole('button', { name: 'Download STL' }).click()
	]);
	expect((await readFile(await download.path())).length).toBeGreaterThan(84);
	expect(problems).toEqual([]);
});
