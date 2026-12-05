import { expect, it } from 'vitest';
import { DEFAULT_ADVANCED } from './defaults';
import { boxSize, formatInches, formatMm } from './format';

it('formats mm with one decimal and inches with two', () => {
	expect(formatMm(19)).toBe('19.0');
	expect(formatMm(76.64)).toBe('76.6');
	expect(formatInches(102)).toBe('4.02');
	expect(formatInches(71.8)).toBe('2.83');
});

it('gives width, length, height', () => {
	const box = { name: '', slots: [{ name: '', depth: 10 }], advanced: DEFAULT_ADVANCED };
	expect(boxSize(box)).toEqual([13.2, 102, 71.8]);
});
