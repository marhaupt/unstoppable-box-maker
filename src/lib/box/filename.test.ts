import { expect, it } from 'vitest';
import { DEFAULT_ADVANCED } from './defaults';
import { stlFilename } from './filename';
import type { Box } from './types';

const box = (name: string, depths = [8.5]): Box => ({
	name,
	slots: depths.map((depth) => ({ name: '', depth })),
	advanced: DEFAULT_ADVANCED
});

it('slugifies with width', () => {
	expect(stlFilename(box('DCC – Characters + starting', [5.5, 5.5]))).toBe(
		'dcc-characters-starting-15.8mm.stl'
	);
	expect(stlFilename(box('Příliš žluťoučký kůň'))).toBe('prilis-zlutoucky-kun-11.7mm.stl');
});

it('falls back to slot count', () => {
	expect(stlFilename(box('', [8.5, 8.5]))).toBe('2-slots-21.8mm.stl');
	expect(stlFilename(box('日本語 ///'))).toBe('1-slots-11.7mm.stl');
});

it('is always safe', () => {
	for (const name of ['../../etc/passwd', '.hidden', 'a:b*c?"<>|\\x\u0000‮', 'x'.repeat(500)]) {
		const f = stlFilename(box(name));
		expect(f).toMatch(/^[a-z0-9][a-z0-9.-]*\.stl$/);
		expect(f.length).toBeLessThanOrEqual(60 + 20);
	}
});
