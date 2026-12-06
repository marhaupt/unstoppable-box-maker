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

test('the readout keeps its height from first paint to the loaded preview', async ({ page }) => {
	await page.addInitScript(() =>
		document.addEventListener('DOMContentLoaded', () => {
			const el = document.querySelector('.scoreboard');
			(window as unknown as { firstHeight: number }).firstHeight =
				el?.getBoundingClientRect().height ?? -1;
		})
	);
	await page.goto('/', { waitUntil: 'domcontentloaded' });
	await expect(page.getByTestId('preview')).toHaveAttribute('data-ready', 'true');
	await expect(page.getByTestId('filament')).toHaveText(/≈ \d+ g PLA/);
	const first = await page.evaluate(
		() => (window as unknown as { firstHeight: number }).firstHeight
	);
	const last = await page
		.locator('.scoreboard')
		.evaluate((el) => el.getBoundingClientRect().height);
	expect(first).toBeGreaterThan(0);
	// 1 px of slack: the heading font may swap in between; a missing filament block would be ~37 px.
	expect(Math.abs(last - first)).toBeLessThanOrEqual(1);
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

for (const [width, height] of [
	[1440, 900],
	[3840, 2160],
	[390, 844]
]) {
	test(`slot labels of Core + upgrades never overlap (${width}px)`, async ({ page }) => {
		await page.setViewportSize({ width, height });
		await page.goto('/', { waitUntil: 'networkidle' });
		await page.getByRole('combobox', { name: 'Preset' }).click();
		await page.getByRole('option', { name: 'Core + upgrades' }).first().click();
		const preview = page.getByTestId('preview');
		const labels = preview.getByTestId('slot-label');
		await expect(labels).toHaveCount(9);
		await expect(labels.nth(8)).toHaveText('9 Stairs');
		await expect(labels.nth(7)).toHaveText(/^8 Addition/);

		// Camera and label layout settle over a few frames; poll until the overlap is zero.
		await expect
			.poll(async () => {
				const boxes = await labels.evaluateAll((els) =>
					els.map((e) => {
						const r = e.getBoundingClientRect();
						return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
					})
				);
				const frame = await preview.evaluate((e) => {
					const r = e.getBoundingClientRect();
					return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
				});
				let area = 0;
				for (const [i, p] of boxes.entries()) {
					if (p.left < frame.left || p.right > frame.right) area += 1;
					if (p.top < frame.top || p.bottom > frame.bottom) area += 1;
					for (const q of boxes.slice(i + 1)) {
						const w = Math.min(p.right, q.right) - Math.max(p.left, q.left);
						const h = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top);
						if (w > 0 && h > 0) area += w * h;
					}
				}
				return area;
			})
			.toBe(0);
	});
}

for (const [width, height] of [
	[390, 844],
	[1280, 800],
	[1920, 1080],
	[2560, 1440],
	[3840, 2160]
]) {
	for (const preset of ['Floor 1', 'Core + upgrades']) {
		test(`the whole box fits the 3D view (${preset}, ${width}x${height})`, async ({ page }) => {
			await page.setViewportSize({ width, height });
			await page.goto('/', { waitUntil: 'networkidle' });
			await page.getByRole('combobox', { name: 'Preset' }).click();
			await page.getByRole('option', { name: preset }).first().click();
			await expect(page.getByTestId('preview')).toHaveAttribute(
				'data-slots',
				preset === 'Floor 1' ? '2' : '9'
			);
			const overlay = page.getByTestId('preview-overlay');
			const inside = async () => {
				const el = await overlay.elementHandle();
				const [x0, y0, x1, y1] = (await el.getAttribute('data-bbox'))!.split(',').map(Number);
				const r = await el.evaluate((e) => ({ w: e.clientWidth, h: e.clientHeight }));
				const mx = r.w * 0.02;
				const my = r.h * 0.02;
				return x1 > x0 && x0 >= mx && y0 >= my && x1 <= r.w - mx && y1 <= r.h - my;
			};
			await expect.poll(inside).toBe(true);
			await page.getByRole('button', { name: 'Reset view' }).click();
			await expect.poll(inside).toBe(true);
			await page.getByRole('button', { name: 'Slot labels' }).click();
			await expect.poll(inside).toBe(true);
		});
	}
}
