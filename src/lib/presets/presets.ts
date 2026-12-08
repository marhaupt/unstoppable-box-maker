import { DEFAULT_ADVANCED } from '../box/defaults';
import { resolveAdvanced } from '../box/cutouts';
import type { Advanced, Box } from '../box/types';

// To add a game or expansion: append ONE object to GAMES below. Ids are kebab-case and unique;
// `short` prefixes box names; depths are card-stack thicknesses measured in mm; slot names are optional.
// A preset may set `advanced` (e.g. a different length or hand-sized cut-outs); it overrides the defaults.
// `autoCutouts` is part of it and defaults to true: set `autoCutouts: false` plus the cut-out sizes for hand-sized ones.
// Advanced compares with these values (not the global defaults) for its "changed" marks and resets.

export interface Preset {
	id: string;
	name: string;
	slots: { depth: number; name?: string }[];
	advanced?: Partial<Advanced>;
}
export interface Game {
	id: string;
	name: string;
	short: string;
	presets: Preset[];
}

const slots = (depths: number[]) => depths.map((depth) => ({ depth }));
const named = (list: [string, number][]) => list.map(([name, depth]) => ({ name, depth }));

export const GAMES: Game[] = [
	{
		id: 'dcc-unstoppable',
		name: 'Dungeon Crawler Carl: Unstoppable',
		short: 'DCC',
		presets: [
			{
				id: 'characters-starting',
				name: 'Characters + starting',
				slots: named([
					...[1, 2, 3, 4, 5, 6].map((i): [string, number] => [`Character ${i}`, 5.5]),
					['Build your own', 10.6],
					['Starting 1', 8.5],
					['Starting 2', 8.5]
				])
			},
			{
				id: 'class-race',
				name: 'Class + race',
				slots: named([
					['Class', 12.0],
					['Race', 12.0],
					['Spare', 32.5],
					['Spare', 32.5]
				]),
				advanced: { length: 57.8 }
			},
			{
				id: 'core-upgrades',
				name: 'Core + upgrades',
				slots: named([
					['Core 1', 8.5],
					['Core 2', 10.5],
					['Core 3', 9.0],
					['Core 4', 8.5],
					['Core 5', 8.6],
					['Core 6', 6.3],
					['Upgrades', 17.9],
					['Additional thread', 8.1],
					['Stairs', 2.4]
				])
			},
			{
				id: 'floor-1',
				name: 'Floor 1',
				slots: named([
					['Thread 1', 10.0],
					['Boss 1', 4.2]
				])
			},
			{
				id: 'floor-2',
				name: 'Floor 2',
				slots: named([
					['Thread 2', 8.1],
					['Boss 2', 7.4]
				])
			},
			{
				id: 'floor-3',
				name: 'Floor 3',
				slots: named([
					['Thread 3', 10.0],
					['Quest 3', 11.3]
				])
			},
			{
				id: 'floor-4',
				name: 'Floor 4',
				slots: named([
					['Thread 4', 10.7],
					['Boss 4', 3.5]
				])
			}
		]
	},
	{
		id: 'unstoppable',
		name: 'Unstoppable (original)',
		short: 'Unstoppable',
		presets: [
			{
				id: 'characters-starting',
				name: 'Characters + starting',
				slots: slots([6.5, 6.5, 6.5, 6.5, 6.5, 6.5, 8.5, 8.5])
			},
			{
				id: 'core-upgrades',
				name: 'Core + upgrades',
				slots: slots([11.3, 12.6, 11.3, 11.3, 9.1, 9.3, 17.9])
			},
			{ id: 'threats', name: 'Threats', slots: slots([9.2, 9.2, 9.2]) },
			{ id: 'boss', name: 'Boss', slots: slots([15.2, 9.5, 9.5]) },
			{ id: 'extra', name: 'Extra', slots: slots([10.6]) }
		]
	}
];

/** Ids as `<game>/<preset>`, the value of the picker and of the `p` key in the URL. */
const ALL = GAMES.flatMap((g) => g.presets.map((p) => ({ id: `${g.id}/${p.id}`, preset: p })));
export const PRESET_IDS = ALL.map((x) => x.id);

/** The advanced values a preset starts from (unresolved: auto cut-outs follow the current size). */
export const presetAdvanced = (preset: Preset): Advanced => ({
	...DEFAULT_ADVANCED,
	...preset.advanced
});

/** Baseline for Advanced: the loaded preset's values, or the global defaults without (or with an unknown) preset. */
export const baselineFor = (id: string | undefined): Advanced => {
	const found = ALL.find((x) => x.id === id);
	return found ? presetAdvanced(found.preset) : DEFAULT_ADVANCED;
};

export const presetToBox = (game: Game, preset: Preset): Box => ({
	name: `${game.short} – ${preset.name}`,
	slots: preset.slots.map((s) => ({ name: s.name ?? '', depth: s.depth })),
	// resolve auto cut-outs so a preset with another length gets its derived sizes right away
	advanced: resolveAdvanced(presetAdvanced(preset)),
	preset: `${game.id}/${preset.id}`
});
