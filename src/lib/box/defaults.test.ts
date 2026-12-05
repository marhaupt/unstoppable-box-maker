import { expect, it } from 'vitest';
import { DEFAULT_ADVANCED, boxWidth } from './defaults';

it('boxWidth = sum(depths) + (N + 1) * wall', () => {
	const slots = [
		{ name: '', depth: 8.5 },
		{ name: '', depth: 10 }
	];
	expect(boxWidth({ name: '', slots, advanced: DEFAULT_ADVANCED })).toBeCloseTo(18.5 + 3 * 1.6);
});
