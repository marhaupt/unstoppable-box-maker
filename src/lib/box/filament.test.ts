import { describe, expect, it } from 'vitest';
import { filamentEstimate } from './filament.js';

describe('filamentEstimate', () => {
	it('converts a volume to PLA grams and filament metres', () => {
		const { grams, meters } = filamentEstimate(22641.9);
		expect(grams).toBeCloseTo(28.08, 2);
		expect(meters).toBeCloseTo(9.41, 2);
	});
});
