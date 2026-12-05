import { expect, it } from 'vitest';
import { MAX_SLOTS } from './schema';
import { addSlot, moveSlot, removeSlot } from './slots';

const s = (...d: number[]) => d.map((depth) => ({ name: '', depth }));
const depths = (x: { depth: number }[]) => x.map((e) => e.depth);

it('moves a slot and ignores moves past the ends', () => {
	expect(depths(moveSlot(s(1, 2, 3), 0, 1))).toEqual([2, 1, 3]);
	expect(depths(moveSlot(s(1, 2, 3), 2, -1))).toEqual([1, 3, 2]);
	expect(depths(moveSlot(s(1, 2, 3), 0, -1))).toEqual([1, 2, 3]);
	expect(depths(moveSlot(s(1, 2, 3), 2, 1))).toEqual([1, 2, 3]);
});

it('never removes the last slot', () => {
	expect(depths(removeSlot(s(1, 2, 3), 1))).toEqual([1, 3]);
	expect(depths(removeSlot(s(5), 0))).toEqual([5]);
});

it('adds a slot with the last depth, up to the maximum', () => {
	expect(depths(addSlot(s(1, 7)))).toEqual([1, 7, 7]);
	expect(addSlot(s(...Array<number>(MAX_SLOTS).fill(1)))).toHaveLength(MAX_SLOTS);
});
