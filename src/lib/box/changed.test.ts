import { expect, it } from 'vitest';
import { changedKeys } from './changed';
import { DEFAULT_ADVANCED } from './defaults';

it('changedKeys counts the window switch as one changed value', () => {
	expect(changedKeys({ ...DEFAULT_ADVANCED, window: false })).toEqual(['window']);
});

it('changedKeys compares by rounded hundredths, not raw floats', () => {
	expect(changedKeys(DEFAULT_ADVANCED)).toEqual([]);
	expect(
		changedKeys({ ...DEFAULT_ADVANCED, wall: 1.6000001, height: 71.8 + 0.1 + 0.2 - 0.3 })
	).toEqual([]);
	expect(changedKeys({ ...DEFAULT_ADVANCED, cutoutDepth: 38.01, floor: 2 })).toEqual([
		'floor',
		'cutoutDepth'
	]);
	expect(changedKeys({ ...DEFAULT_ADVANCED, wall: null as never })).toEqual(['wall']);
});
