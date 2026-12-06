import { expect, test, type Page } from '@playwright/test';

// Average luminance (0-255) of the viewport, decoded in a blank page.
const luminance = async (page: Page, png: Buffer) => {
	const blank = await page.context().newPage();
	const value = await blank.evaluate(async (b64) => {
		const img = new Image();
		img.src = `data:image/png;base64,${b64}`;
		await img.decode();
		const c = document.createElement('canvas');
		c.width = 32;
		c.height = 20;
		const x = c.getContext('2d')!;
		x.drawImage(img, 0, 0, 32, 20);
		const d = x.getImageData(0, 0, 32, 20).data;
		let sum = 0;
		for (let i = 0; i < d.length; i += 4)
			sum += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
		return sum / (d.length / 4);
	}, png.toString('base64'));
	await blank.close();
	return value;
};

for (const scheme of ['dark', 'light'] as const) {
	test.describe(`${scheme} system theme`, () => {
		test.use({ colorScheme: scheme });

		test(`a reload never paints the other theme (${scheme})`, async ({ page }) => {
			await page.goto('/', { waitUntil: 'networkidle' });
			// Screenshot as fast as possible from the moment the reload starts until the app is ready.
			const frames: number[] = [];
			let done = false;
			const shooter = (async () => {
				while (!done) frames.push(await luminance(page, await page.screenshot({ scale: 'css' })));
			})();
			await page.reload({ waitUntil: 'commit' });
			await expect(page.getByTestId('preview')).toHaveAttribute('data-ready', 'true');
			done = true;
			await shooter;
			expect(frames.length).toBeGreaterThan(0);
			for (const lum of frames) {
				if (scheme === 'dark') expect(lum).toBeLessThan(80);
				else expect(lum).toBeGreaterThan(120);
			}
		});
	});
}
