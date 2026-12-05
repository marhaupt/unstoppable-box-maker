import { MAX_SLOTS } from './schema';
import type { Slot } from './types';

export const moveSlot = (slots: Slot[], i: number, dir: -1 | 1): Slot[] => {
	const j = i + dir;
	if (j < 0 || j >= slots.length) return slots;
	const out = [...slots];
	[out[i], out[j]] = [out[j], out[i]];
	return out;
};

export const removeSlot = (slots: Slot[], i: number): Slot[] =>
	slots.length > 1 ? slots.filter((_, k) => k !== i) : slots;

/** Appends a slot with the last slot's depth. */
export const addSlot = (slots: Slot[]): Slot[] =>
	slots.length >= MAX_SLOTS ? slots : [...slots, { name: '', depth: slots.at(-1)?.depth ?? 10 }];
