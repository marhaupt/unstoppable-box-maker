import * as v from 'valibot';
import { expect, it } from 'vitest';
import { buildBoxMesh } from '../geometry/box';
import { computeCutouts, NO_CUTOUTS, resolveAdvanced } from './cutouts';
import { DEFAULT_ADVANCED } from './defaults';
import { ADVANCED_LIMITS, BoxSchema } from './schema';

const rng = (seed: number) => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;

it('reproduces the default cut-outs for the default box', () => {
	expect(computeCutouts(102, 71.8, 1.6)).toEqual({
		cutoutDepth: 38,
		cutoutWidth: 63.28,
		cutoutChamfer: 8,
		topChamfer: 8,
		windowHeight: 17.6,
		windowWidth: 63.28,
		windowChamfer: 8
	});
	expect(resolveAdvanced(DEFAULT_ADVANCED)).toEqual(DEFAULT_ADVANCED);
});

it('a short box gets a smaller chamfer and a narrower cut-out', () => {
	expect(computeCutouts(57.8, 71.8, 1.6)).toMatchObject({ cutoutChamfer: 6, cutoutWidth: 28.76 });
});

it('a low box keeps the 16.2 mm bridge, or gets no cut-outs when the chamfer does not fit', () => {
	const c = computeCutouts(102, 60, 1.6)!;
	expect(c.cutoutDepth).toBe(26.2);
	expect(60 - c.cutoutDepth - c.windowHeight).toBeCloseTo(16.2, 5);
	expect(c.cutoutChamfer).toBe(6); // 26.2 / 4 < 8
	// depth 16.2: 6 would need 24, 4 fits with offset 10
	expect(computeCutouts(102, 50, 1.6)).toMatchObject({
		cutoutDepth: 16.2,
		cutoutChamfer: 4,
		cutoutWidth: 82
	});
});

it('the smallest box with cut-outs is H 41.8 (depth 8, c 2) and L 34 (offset 8, flat 14)', () => {
	expect(computeCutouts(102, 41.8, 1.6)).toMatchObject({ cutoutDepth: 8, cutoutChamfer: 2 });
	expect(computeCutouts(102, 41.7, 1.6)).toBeNull();
	expect(computeCutouts(34, 71.8, 1.6)).toMatchObject({ cutoutChamfer: 2, cutoutWidth: 18 });
	expect(computeCutouts(33.9, 71.8, 1.6)).toBeNull();
});

it('a tiny box falls back to no cut-outs; auto off keeps the user values', () => {
	expect(computeCutouts(40, 20, 1.6)).toBeNull();
	expect(resolveAdvanced({ ...DEFAULT_ADVANCED, length: 40, height: 20 })).toMatchObject(
		NO_CUTOUTS
	);
	const manual = { ...DEFAULT_ADVANCED, autoCutouts: false, cutoutDepth: 20 };
	expect(resolveAdvanced(manual)).toBe(manual);
});

it('every auto result passes the schema and builds; chamfers 8, 6, 4 and 2 all occur', async () => {
	const rand = rng(7);
	const seen = new Set<number | null>();
	for (let i = 0; i < 400; i++) {
		const [lL, lH] = ADVANCED_LIMITS.length;
		const [hL, hH] = ADVANCED_LIMITS.height;
		const pick = (lo: number, hi: number) => lo + rand() * (hi - lo);
		const advanced = {
			...DEFAULT_ADVANCED,
			wall: pick(...ADVANCED_LIMITS.wall),
			floor: pick(...ADVANCED_LIMITS.floor),
			length: pick(lL, Math.min(lH, 140)),
			height: pick(hL, hH)
		};
		const r = v.safeParse(BoxSchema, { name: '', slots: [{ name: '', depth: 8.5 }], advanced });
		expect(r.success, JSON.stringify(advanced)).toBe(true);
		if (!r.success) continue;
		seen.add(r.output.advanced.cutoutDepth ? r.output.advanced.cutoutChamfer : null);
		if (i % 8 === 0) expect((await buildBoxMesh(r.output)).volume).toBeGreaterThan(0);
	}
	expect([...seen].sort()).toEqual([2, 4, 6, 8, null]);
}, 120_000);
