import * as v from 'valibot';
import { PRESET_IDS } from '../presets/presets';
import { resolveAdvanced } from './cutouts';
import type { AdvancedNumberKey } from './types';

export { boxWidth } from './defaults';

/** Warn (never block) above this width: a common print bed size. */
export const WIDTH_WARNING_MM = 256;
export const MAX_SLOTS = 30;
export const SLOT_NAME_MAX = 40;
export const BOX_NAME_MAX = 60;
export const SLOT_DEPTH_RANGE = [0.5, 100] as const;
/** Minimum material kept between the cut-out bottom and the window top / floor. */
export const MIN_BRIDGE_MM = 1;

/** [min, max] in mm per advanced field; the UI shows them next to `err_out_of_range`. */
export const ADVANCED_LIMITS: Record<AdvancedNumberKey, readonly [number, number]> = {
	wall: [0.8, 5],
	floor: [0.8, 5],
	length: [40, 300],
	height: [20, 200],
	cutoutDepth: [0, 200],
	cutoutWidth: [0, 300],
	cutoutChamfer: [0, 100],
	topChamfer: [0, 100],
	windowHeight: [0, 200],
	windowWidth: [0, 300],
	windowChamfer: [0, 100]
};

/** Integer hundredths: all advanced values have at most 2 decimals, so cross-field checks compare exactly. */
export const hundredths = (x: number) => Math.round(x * 100);

// Control, line/paragraph separators, bidi controls and BOM. ZWJ/ZWNJ stay: emoji and Persian/Indic text need them.
const UNSAFE_CHARS = /[\p{Cc}\p{Zl}\p{Zp}\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/gu;

const text = (max: number) =>
	v.pipe(
		v.string('err_invalid'),
		v.transform((s) => s.replace(UNSAFE_CHARS, '').trim()),
		v.maxLength(max, 'err_name_too_long')
	);

const num = (min: number, max: number, decimals: number) => {
	const k = 10 ** decimals;
	return v.pipe(
		v.number('err_invalid'),
		v.finite('err_invalid'),
		v.transform((n) => Math.round(n * k) / k),
		v.minValue(min, 'err_out_of_range'),
		v.maxValue(max, 'err_out_of_range')
	);
};

const L = ADVANCED_LIMITS;

export const SlotSchema = v.object({
	name: text(SLOT_NAME_MAX),
	depth: num(...SLOT_DEPTH_RANGE, 1)
});

const h = hundredths;
const BRIDGE = h(MIN_BRIDGE_MM);
const hasCutout = (a: { cutoutDepth: number; cutoutWidth: number }) =>
	a.cutoutDepth > 0 && a.cutoutWidth > 0;
// An off switch ignores the window fields (they keep their values), so no window check applies.
const hasWindow = (a: { window: boolean; windowHeight: number; windowWidth: number }) =>
	a.window && a.windowHeight > 0 && a.windowWidth > 0;

export const AdvancedSchema = v.pipe(
	v.object({
		wall: num(...L.wall, 2),
		floor: num(...L.floor, 2),
		length: num(...L.length, 2),
		height: num(...L.height, 2),
		autoCutouts: v.boolean('err_invalid'),
		cutoutDepth: num(...L.cutoutDepth, 2),
		cutoutWidth: num(...L.cutoutWidth, 2),
		cutoutChamfer: num(...L.cutoutChamfer, 2),
		topChamfer: num(...L.topChamfer, 2),
		window: v.boolean('err_invalid'),
		windowHeight: num(...L.windowHeight, 2),
		windowWidth: num(...L.windowWidth, 2),
		windowChamfer: num(...L.windowChamfer, 2)
	}),
	// Auto cut-outs replace the cut-out fields first, so every check below sees the resolved box.
	v.transform(resolveAdvanced),
	// Cut-out bottom stays above the window top and the floor. The window may cut the floor.
	v.forward(
		v.partialCheck(
			[
				['height'],
				['floor'],
				['cutoutDepth'],
				['cutoutWidth'],
				['window'],
				['windowHeight'],
				['windowWidth']
			],
			(a) =>
				!hasCutout(a) ||
				h(a.height) - h(a.cutoutDepth) >=
					Math.max(h(a.floor), hasWindow(a) ? h(a.windowHeight) : 0) + BRIDGE,
			'err_cutout_vs_window'
		),
		['cutoutDepth']
	),
	// The window stays below the top edge, also when there is no cut-out.
	v.forward(
		v.partialCheck(
			[['height'], ['window'], ['windowHeight'], ['windowWidth']],
			(a) => !hasWindow(a) || h(a.windowHeight) + BRIDGE <= h(a.height),
			'err_window_too_tall'
		),
		['windowHeight']
	),
	// Openings fit between the end walls (the top chamfer widens the cut-out opening).
	v.forward(
		v.partialCheck(
			[['length'], ['wall'], ['cutoutDepth'], ['cutoutWidth'], ['topChamfer']],
			(a) => !hasCutout(a) || h(a.cutoutWidth) + 2 * h(a.topChamfer) <= h(a.length) - 2 * h(a.wall),
			'err_opening_too_wide'
		),
		['cutoutWidth']
	),
	v.forward(
		v.partialCheck(
			[['length'], ['wall'], ['window'], ['windowHeight'], ['windowWidth']],
			(a) => !hasWindow(a) || h(a.windowWidth) <= h(a.length) - 2 * h(a.wall),
			'err_opening_too_wide'
		),
		['windowWidth']
	),
	// Chamfers fit their openings.
	v.forward(
		v.partialCheck(
			[['cutoutDepth'], ['cutoutWidth'], ['cutoutChamfer'], ['topChamfer']],
			(a) =>
				!hasCutout(a) ||
				(2 * h(a.cutoutChamfer) <= h(a.cutoutWidth) &&
					h(a.cutoutChamfer) + h(a.topChamfer) <= h(a.cutoutDepth)),
			'err_chamfer_too_big'
		),
		['cutoutChamfer']
	),
	v.forward(
		v.partialCheck(
			[['window'], ['windowHeight'], ['windowWidth'], ['windowChamfer']],
			(a) =>
				!hasWindow(a) ||
				(2 * h(a.windowChamfer) <= h(a.windowWidth) && h(a.windowChamfer) <= h(a.windowHeight)),
			'err_chamfer_too_big'
		),
		['windowChamfer']
	)
);

export const BoxSchema = v.object({
	name: text(BOX_NAME_MAX),
	slots: v.pipe(
		v.array(SlotSchema, 'err_invalid'),
		v.minLength(1, 'err_slots_count'),
		v.maxLength(MAX_SLOTS, 'err_slots_count')
	),
	advanced: AdvancedSchema,
	preset: v.optional(v.picklist(PRESET_IDS, 'err_invalid'))
});
