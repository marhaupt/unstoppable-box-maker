import { expect, test } from '@playwright/test';

test('theme toggle switches between light and dark', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'light' });
	await page.goto('/', { waitUntil: 'networkidle' });
	const html = page.locator('html');
	await expect(html).not.toHaveClass(/dark/);
	await page.getByRole('button', { name: 'Toggle theme' }).click();
	await expect(html).toHaveClass(/dark/);
	await page.getByRole('button', { name: 'Toggle theme' }).click();
	await expect(html).not.toHaveClass(/dark/);
});

test('phone viewport has no horizontal scroll and a sticky download bar', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/', { waitUntil: 'networkidle' });
	await page.getByRole('button', { name: 'Advanced' }).click();
	const overflow = await page.evaluate(
		() => document.documentElement.scrollWidth - document.documentElement.clientWidth
	);
	expect(overflow).toBeLessThanOrEqual(0);
	await expect(page.getByRole('button', { name: 'Download STL' })).toBeInViewport();
	await page.mouse.wheel(0, 2000);
	await expect(page.getByRole('button', { name: 'Download STL' })).toBeInViewport();
});

test('phone: the sticky bar never covers a focused field or the footer', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/', { waitUntil: 'networkidle' });
	const barTop = () =>
		page.getByRole('button', { name: 'Download STL' }).evaluate((el) => {
			let bar = el.parentElement;
			while (bar && getComputedStyle(bar).position !== 'fixed') bar = bar.parentElement;
			return bar!.getBoundingClientRect().top;
		});
	await page.getByRole('button', { name: 'Advanced' }).click();
	await page.getByLabel('Bottom cut-out corner chamfer').focus();
	const field = await page.getByLabel('Bottom cut-out corner chamfer').boundingBox();
	expect(field!.y + field!.height).toBeLessThanOrEqual(await barTop());
	await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
	const textBottom = await page.getByText(/Unofficial fan tool/).evaluate((el) => {
		const r = el.getBoundingClientRect();
		return r.bottom - parseFloat(getComputedStyle(el).paddingBottom);
	});
	expect(textBottom).toBeLessThanOrEqual(await barTop());
});

test('page has a title and description', async ({ page }) => {
	await page.goto('/');
	await expect(page).toHaveTitle('Unstoppable Box Maker');
	await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /STL/);
	await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
		'content',
		'Unstoppable Box Maker'
	);
});

test('footer links to the source on GitHub in a new tab', async ({ page }) => {
	await page.goto('/');
	const link = page.getByRole('link', { name: 'Source on GitHub' });
	await expect(link).toHaveAttribute('href', 'https://github.com/marhaupt/unstoppable-box-maker');
	await expect(link).toHaveAttribute('target', '_blank');
	await expect(link).toHaveAttribute('rel', /noopener/);
});

test('the footer version opens the release list and Escape returns focus to it', async ({
	page
}) => {
	await page.goto('/', { waitUntil: 'networkidle' });
	const version = page.getByRole('contentinfo').getByRole('button', { name: /^v\d+\.\d+\.\d+$/ });
	await version.click();
	const dialog = page.getByRole('dialog');
	await expect(dialog.getByRole('heading', { name: /^Version 1\.0 · / })).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(dialog).toBeHidden();
	await expect(version).toBeFocused();
});

for (const width of [1280, 390]) {
	for (const scheme of ['light', 'dark'] as const) {
		test(`slot row items share the input centre line (${width}px, ${scheme})`, async ({ page }) => {
			await page.emulateMedia({ colorScheme: scheme });
			await page.setViewportSize({ width, height: 844 });
			await page.goto('/', { waitUntil: 'networkidle' });
			// An error under the depth field must not move the other items off the input line.
			const row = page.locator('ol > li').first();
			await page.getByLabel('Depth of slot 1 in mm').fill('0.1');
			await expect(row.getByText('Value is out of the allowed range.')).toBeVisible();
			const m = await row.evaluate((li) => {
				const box = (el: Element) => {
					const r = el.getBoundingClientRect();
					return { c: r.top + r.height / 2, h: r.height };
				};
				return {
					badge: box(li.querySelector('span')!),
					name: box(li.querySelector('input[name$="name"]')!),
					depth: box(li.querySelector('[data-slot-depth]')!),
					buttons: [...li.querySelectorAll('button')].map(box)
				};
			});
			console.log(width, scheme, JSON.stringify(m));
			expect(m.badge.h).toBeCloseTo(m.name.h, 1);
			// Phones put the buttons on a second line under the fields; they still share one centre line.
			const phone = width < 640;
			for (const item of [m.badge, m.depth, ...(phone ? [] : m.buttons)]) {
				expect(Math.abs(item.c - m.name.c)).toBeLessThanOrEqual(0.5);
			}
			for (const b of m.buttons) {
				expect(Math.abs(b.c - m.buttons[0].c)).toBeLessThanOrEqual(0.5);
				if (phone) expect(b.c).toBeGreaterThan(m.name.c + m.name.h / 2);
				expect(b.h).toBeGreaterThanOrEqual(40);
			}
		});
	}
}

test('the How to use dialog opens, traps focus, closes on Escape and returns focus', async ({
	page
}) => {
	await page.goto('/', { waitUntil: 'networkidle' });
	const button = page.getByRole('button', { name: 'How to use' });
	await button.click();
	const dialog = page.getByRole('dialog', { name: 'How to use' });
	await expect(dialog).toBeVisible();
	await expect(dialog.getByRole('listitem')).toHaveCount(6);
	await page.keyboard.press('Tab');
	await page.keyboard.press('Tab');
	expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true);
	await page.keyboard.press('Escape');
	await expect(dialog).toBeHidden();
	await expect(button).toBeFocused();
});

test('the Inserts dialog links both inserts to MakerWorld', async ({ page }) => {
	await page.goto('/', { waitUntil: 'networkidle' });
	await page.getByRole('button', { name: 'Inserts' }).click();
	const dialog = page.getByRole('dialog', { name: 'Related inserts' });
	const link = dialog.getByRole('link', { name: /Tyrant's End insert/ });
	await expect(link).toHaveAttribute(
		'href',
		'https://makerworld.com/en/models/3294709-unstoppable-tyrant-s-end-insert'
	);
	await expect(link).toHaveAttribute('target', '_blank');
	await expect(link).toHaveAttribute('rel', /noopener/);
	await expect(dialog.getByRole('link', { name: /expansions insert/ })).toHaveAttribute(
		'href',
		'https://makerworld.com/en/models/3770286-dcc-unstoppable-expansions-insert'
	);
	await expect(dialog.getByRole('link')).toHaveCount(2);
});

for (const width of [360, 390, 768]) {
	test(`phone header keeps the wordmark on one line with labelled links (${width}px)`, async ({
		page
	}) => {
		await page.setViewportSize({ width, height: 800 });
		await page.goto('/', { waitUntil: 'networkidle' });
		const header = page.locator('header');
		const h1 = header.getByRole('heading', { level: 1 });
		const { h, lineHeight } = await h1.evaluate((e) => ({
			h: e.getBoundingClientRect().height,
			lineHeight:
				parseFloat(getComputedStyle(e).lineHeight) || parseFloat(getComputedStyle(e).fontSize)
		}));
		expect(h).toBeLessThanOrEqual(lineHeight + 14); // one line (the logo is taller than the text)
		expect(await h1.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
		const overflow = await header.evaluate((e) => e.scrollWidth - e.clientWidth);
		expect(overflow).toBeLessThanOrEqual(0);
		for (const name of ['How to use', 'Inserts']) {
			const b = header.getByRole('button', { name });
			await expect(b).toBeVisible();
			await expect(b).toContainText(name);
			expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(40);
		}
		// The links sit on a second row below the wordmark.
		const row2 = (await header.getByRole('button', { name: 'Inserts' }).boundingBox())!.y;
		const row1 = (await h1.boundingBox())!;
		expect(row2).toBeGreaterThanOrEqual(row1.y + row1.height);
	});
}

test('the skip link moves focus to the form without touching the box link', async ({ page }) => {
	await page.goto('/', { waitUntil: 'networkidle' });
	const before = page.url();
	await page.keyboard.press('Tab');
	const skip = page.getByRole('link', { name: 'Skip to the form' });
	await expect(skip).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(page.locator('#form :focus')).toHaveCount(1);
	expect(page.url()).toBe(before);
	await expect(page.getByText('This link could not be read', { exact: false })).toHaveCount(0);
});
