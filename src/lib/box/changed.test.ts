import { expect, it } from 'vitest';
import { changedKeys } from './changed';
import { resolveAdvanced } from './cutouts';
import { DEFAULT_ADVANCED } from './defaults';
import { baselineFor, GAMES, presetToBox } from '../presets/presets';

it('changedKeys counts the window switch as one changed value', () => {
	expect(changedKeys({ ...DEFAULT_ADVANCED, window: false })).toEqual(['window']);
});

it('changedKeys compares by rounded hundredths, not raw floats', () => {
	expect(changedKeys(DEFAULT_ADVANCED)).toEqual([]);
	expect(
		changedKeys({ ...DEFAULT_ADVANCED, wall: 1.6000001, height: 71.8 + 0.1 + 0.2 - 0.3 })
	).toEqual([]);
	expect(
		changedKeys({ ...DEFAULT_ADVANCED, autoCutouts: false, cutoutDepth: 38.01, floor: 2 })
	).toEqual(['floor', 'autoCutouts', 'cutoutDepth', 'windowHeight']);
	expect(changedKeys({ ...DEFAULT_ADVANCED, wall: null as never })).toEqual(['wall']);
});

it('cut-outs are compared with the computed values, not the static ones', () => {
	const a = resolveAdvanced({ ...DEFAULT_ADVANCED, length: 80 }); // as the form keeps it
	expect(changedKeys(a)).toEqual(['length']);
	// 41.28 is the computed width for length 80; off, it is not a change, the static 63.28 is.
	const off = { ...a, autoCutouts: false, cutoutWidth: 41.28, windowWidth: 41.28 };
	expect(changedKeys(off)).toEqual(['length', 'autoCutouts']);
	expect(changedKeys({ ...off, cutoutWidth: 63.28 })).toEqual([
		'length',
		'autoCutouts',
		'cutoutWidth'
	]);
});

it('a loaded preset is the baseline: its own values are not changes', () => {
	const game = GAMES[0];
	const preset = game.presets.find((p) => p.id === 'class-race')!;
	const box = presetToBox(game, preset);
	const base = baselineFor(box.preset);
	expect(base.length).toBe(57.8);
	expect(changedKeys(box.advanced)).toEqual(['length']); // against the global defaults
	expect(changedKeys(box.advanced, base)).toEqual([]);
	expect(changedKeys(resolveAdvanced({ ...box.advanced, length: 60 }), base)).toEqual(['length']);
	// no / unknown preset: the global defaults
	expect(baselineFor(undefined)).toBe(DEFAULT_ADVANCED);
	expect(baselineFor('nope/nope')).toBe(DEFAULT_ADVANCED);
});
