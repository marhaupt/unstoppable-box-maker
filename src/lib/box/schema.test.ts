import * as v from 'valibot';
import { expect, it } from 'vitest';
import { DEFAULT_ADVANCED } from './defaults';
import { AdvancedSchema } from './schema';

const NO_CUTOUT = { cutoutDepth: 0, cutoutWidth: 0 };
const NO_WINDOW = { windowHeight: 0, windowWidth: 0 };
// These tests set the cut-out fields by hand, so auto is off.
const ok = (a: object) =>
	v.safeParse(AdvancedSchema, { ...DEFAULT_ADVANCED, autoCutouts: false, ...a }).success;

it('cross-field checks are exact at the boundary despite float arithmetic', () => {
	// 100 - 81.4 = 18.599999999999994 in floats; the bridge is exactly 1 mm.
	expect(ok({ height: 100, cutoutDepth: 81.4, windowHeight: 17.6 })).toBe(true);
	expect(ok({ height: 100, cutoutDepth: 81.5, windowHeight: 17.6 })).toBe(false);
	expect(ok({ ...NO_CUTOUT, height: 50, windowHeight: 49 })).toBe(true);
	expect(ok({ ...NO_CUTOUT, height: 50, windowHeight: 49.01 })).toBe(false);
	expect(ok({ ...NO_WINDOW, length: 60, wall: 1.2, cutoutWidth: 57.6, topChamfer: 0 })).toBe(true);
	expect(ok({ ...NO_WINDOW, length: 60, wall: 1.2, cutoutWidth: 57.61, topChamfer: 0 })).toBe(
		false
	);
	expect(ok({ ...NO_CUTOUT, length: 60, wall: 1.2, windowWidth: 57.6, windowChamfer: 0 })).toBe(
		true
	);
	expect(ok({ ...NO_CUTOUT, length: 60, wall: 1.2, windowWidth: 57.61, windowChamfer: 0 })).toBe(
		false
	);
	expect(ok({ ...NO_WINDOW, cutoutDepth: 20, cutoutChamfer: 15, topChamfer: 5 })).toBe(true);
	expect(ok({ ...NO_WINDOW, cutoutDepth: 20, cutoutChamfer: 15, topChamfer: 5.01 })).toBe(false);
	expect(ok({ ...NO_CUTOUT, windowWidth: 20, windowChamfer: 10, windowHeight: 10 })).toBe(true);
	expect(ok({ ...NO_CUTOUT, windowWidth: 20, windowChamfer: 10.01, windowHeight: 11 })).toBe(false);
});

it('window checks are skipped while the window switch is off', () => {
	expect(ok({ windowHeight: 99, windowChamfer: 99 })).toBe(false);
	expect(ok({ window: false, windowHeight: 99, windowWidth: 400, windowChamfer: 99 })).toBe(false); // range still applies
	expect(ok({ window: false, windowHeight: 99, windowChamfer: 99 })).toBe(true);
	expect(ok({ window: 'false' })).toBe(false);
});
