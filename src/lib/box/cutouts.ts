import { DEFAULT_ADVANCED } from './defaults';
import type { Advanced } from './types';

/** The stored cut-out fields that "Auto cut-outs" derives from length, height and floor. */
export const CUTOUT_KEYS = [
	'cutoutDepth',
	'cutoutWidth',
	'cutoutChamfer',
	'topChamfer',
	'windowHeight',
	'windowWidth',
	'windowChamfer'
] as const;
export type Cutouts = Pick<Advanced, (typeof CUTOUT_KEYS)[number]>;

// From the Fusion model (see docs/SPEC.md, "Automatic cut-outs").
const OFFSET_FACTOR = 2.42; // cut-out opening sits 2.42 chamfers in from each end
const MIN_TOP_MARGIN = 6; // ...but at least this much material at each end of the top edge
const MIN_FLAT = 14; // flat bottom of the finger cut-out
const MIN_BRIDGE = 16.2; // material between the finger cut-out and the bottom cut-out
const FINGER_DEPTH_MAX = 38;
const WINDOW_ABOVE_FLOOR = 16;
const CHAMFERS = [8, 6, 4, 2];

const endOffset = (c: number) => Math.max(OFFSET_FACTOR * c, c + MIN_TOP_MARGIN);
// Values have at most 2 decimals; round every intermediate so exact boundaries compare exactly.
const r2 = (x: number) => Math.round(x * 100) / 100;

/** No cut-outs: depth/width 0 switch both openings off in the schema and the geometry. */
export const NO_CUTOUTS: Cutouts = {
	cutoutDepth: 0,
	cutoutWidth: 0,
	cutoutChamfer: 0,
	topChamfer: 0,
	windowHeight: 0,
	windowWidth: 0,
	windowChamfer: 0
};

/** Cut-out sizes for a box, or null when the box is too small for any chamfer. */
export const computeCutouts = (length: number, height: number, floor: number): Cutouts | null => {
	const windowHeight = r2(WINDOW_ABOVE_FLOOR + floor);
	const depth = r2(Math.min(FINGER_DEPTH_MAX, height - windowHeight - MIN_BRIDGE));
	const widthFor = (c: number) => r2(length - 2 * endOffset(c));
	const c = CHAMFERS.find(
		(c) => r2(widthFor(c) - 2 * c) >= MIN_FLAT && c <= depth / 4 && c <= windowHeight / 2
	);
	if (c === undefined) return null;
	const width = widthFor(c);
	return {
		cutoutDepth: depth,
		cutoutWidth: width,
		cutoutChamfer: c,
		topChamfer: c,
		windowHeight,
		windowWidth: width,
		windowChamfer: c
	};
};

const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

/** What the cut-out fields are in auto mode (also tolerates half-typed, non-number inputs). */
export const autoCutouts = (a: Pick<Advanced, 'length' | 'height' | 'floor'>): Cutouts | null =>
	isNum(a.length) && isNum(a.height) && isNum(a.floor)
		? computeCutouts(a.length, a.height, a.floor)
		: DEFAULT_ADVANCED_CUTOUTS;

const DEFAULT_ADVANCED_CUTOUTS = Object.fromEntries(
	CUTOUT_KEYS.map((k) => [k, DEFAULT_ADVANCED[k]])
) as Cutouts;

/** The single place that turns "auto" into stored values; geometry, URL and form all see the result. */
export const resolveAdvanced = (a: Advanced): Advanced =>
	a.autoCutouts ? { ...a, ...(autoCutouts(a) ?? NO_CUTOUTS) } : a;

/** Baseline for the "changed" marks and resets: `base` (the loaded preset), with auto cut-outs following the box size. */
export const advancedDefaults = (a: Advanced, base: Advanced = DEFAULT_ADVANCED): Advanced => ({
	...base,
	...(base.autoCutouts ? (autoCutouts(a) ?? NO_CUTOUTS) : {})
});
