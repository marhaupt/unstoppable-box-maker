import * as v from 'valibot';
import { expect, it } from 'vitest';
import { DEFAULT_ADVANCED } from '#lib/box/defaults.js';
import { ADVANCED_LIMITS, BoxSchema, MAX_SLOTS, SLOT_DEPTH_RANGE } from '#lib/box/schema.js';
import type { Advanced, AdvancedNumberKey, Box } from '#lib/box/types.js';
import { buildBoxMesh } from './box';

// Deterministic PRNG so a failure is reproducible.
const rng = (seed: number) => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
const keys = Object.keys(ADVANCED_LIMITS) as AdvancedNumberKey[];

/** Closed 2-manifold: every directed edge appears once and has its reverse. */
const isClosed = (indices: Uint32Array) => {
	const edges = new Map<string, number>();
	for (let i = 0; i < indices.length; i += 3)
		for (let j = 0; j < 3; j++) {
			const key = `${indices[i + j]}>${indices[i + ((j + 1) % 3)]}`;
			edges.set(key, (edges.get(key) ?? 0) + 1);
		}
	return [...edges].every(([key, n]) => {
		const [a, b] = key.split('>');
		return n === 1 && edges.get(`${b}>${a}`) === 1;
	});
};

const expectBuilds = async (box: Box) => {
	const r = v.safeParse(BoxSchema, box);
	expect(r.success, JSON.stringify(box.advanced)).toBe(true);
	if (!r.success) return;
	const mesh = await buildBoxMesh(r.output).catch((e: Error) => {
		throw new Error(`${e.message}: ${JSON.stringify(r.output)}`);
	});
	expect(mesh.volume).toBeGreaterThan(0);
	expect(isClosed(mesh.indices)).toBe(true);
};

const NO_CUTOUT = { cutoutDepth: 0, cutoutWidth: 0 };
const NO_WINDOW = { windowHeight: 0, windowWidth: 0 };
const withAdvanced = (advanced: Partial<Advanced>, depth = 8.5): Box => ({
	name: '',
	slots: [{ name: '', depth }],
	advanced: { ...DEFAULT_ADVANCED, autoCutouts: false, ...advanced }
});

it('every schema-valid box builds into a closed solid with positive volume', async () => {
	const rand = rng(42);
	let valid = 0;
	for (let i = 0; i < 6000 && valid < 300; i++) {
		const advanced = { ...DEFAULT_ADVANCED, autoCutouts: false, window: rand() < 0.8 };
		for (const k of keys) {
			const [lo, hi] = ADVANCED_LIMITS[k];
			const r = rand();
			// 20%: feature off (0) where allowed, 15%: default, 10% each: min / max, else the full range.
			advanced[k] =
				lo === 0 && r < 0.2
					? 0
					: r < 0.35
						? DEFAULT_ADVANCED[k]
						: r < 0.45
							? lo
							: r < 0.55
								? hi
								: lo + rand() * (hi - lo);
		}
		const [dLo, dHi] = SLOT_DEPTH_RANGE;
		const box = {
			name: '',
			slots: Array.from({ length: 1 + Math.floor(rand() * MAX_SLOTS) }, () => ({
				name: '',
				depth: dLo + rand() * (dHi - dLo)
			})),
			advanced
		};
		if (!v.safeParse(BoxSchema, box).success) continue;
		valid++;
		await expectBuilds(box);
	}
	expect(valid).toBeGreaterThanOrEqual(100);
}, 240_000);

it('builds the extreme boxes: 30 slots, max depth, max limits', async () => {
	const slots = Array.from({ length: MAX_SLOTS }, () => ({ name: '', depth: SLOT_DEPTH_RANGE[1] }));
	await expectBuilds({ ...withAdvanced({}), slots });
	await expectBuilds({
		...withAdvanced({ wall: 5, floor: 5, length: 300, height: 200 }),
		slots: [{ name: '', depth: SLOT_DEPTH_RANGE[0] }]
	});
	await expectBuilds(
		withAdvanced({ length: 300, height: 200, cutoutDepth: 100, cutoutWidth: 200 })
	);
}, 60_000);

it('builds boxes at the equality of every cross-field check', async () => {
	// bridge: height - cutoutDepth = max(floor, windowHeight) + 1 (the float-trap case first)
	await expectBuilds(withAdvanced({ height: 100, cutoutDepth: 81.4, windowHeight: 17.6 }));
	await expectBuilds(withAdvanced({ ...NO_WINDOW, height: 100, cutoutDepth: 94, floor: 5 }));
	// window top = height - 1
	await expectBuilds(withAdvanced({ ...NO_CUTOUT, height: 50, windowHeight: 49 }));
	// openings fill the length between the walls
	const len = { length: 60, wall: 1.2 };
	await expectBuilds(withAdvanced({ ...NO_WINDOW, ...len, cutoutWidth: 57.6, topChamfer: 0 }));
	await expectBuilds(withAdvanced({ ...NO_CUTOUT, ...len, windowWidth: 57.6, windowChamfer: 0 }));
	await expectBuilds(
		withAdvanced({ ...NO_WINDOW, ...len, cutoutWidth: 50.6, topChamfer: 3.5, cutoutChamfer: 0 })
	);
	// chamfers at exactly half the width / the full depth or height
	await expectBuilds(
		withAdvanced({ ...NO_WINDOW, cutoutWidth: 20, cutoutChamfer: 10, topChamfer: 0 })
	);
	await expectBuilds(
		withAdvanced({ ...NO_WINDOW, cutoutDepth: 20, cutoutChamfer: 15, topChamfer: 5 })
	);
	await expectBuilds(
		withAdvanced({ ...NO_CUTOUT, windowWidth: 20, windowChamfer: 10, windowHeight: 10 })
	);
	await expectBuilds(
		withAdvanced({ ...NO_CUTOUT, windowWidth: 30, windowChamfer: 5, windowHeight: 5 })
	);
});
