import * as v from 'valibot';
import { expect, it } from 'vitest';
import { DEFAULT_ADVANCED } from '#lib/box/defaults.js';
import { ADVANCED_LIMITS, BoxSchema } from '#lib/box/schema.js';
import type { Advanced } from '#lib/box/types.js';
import { buildBoxMesh } from './box';

// Deterministic PRNG so a failure is reproducible.
const rng = (seed: number) => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;

it('every schema-valid box builds into a solid with positive volume', async () => {
	const rand = rng(42);
	const keys = Object.keys(ADVANCED_LIMITS) as (keyof Advanced)[];
	let valid = 0;
	for (let i = 0; i < 3000 && valid < 300; i++) {
		const advanced = { ...DEFAULT_ADVANCED };
		for (const k of keys) {
			const [lo, hi] = ADVANCED_LIMITS[k];
			const r = rand();
			// 30%: feature off (0) where allowed, 20%: default, else random in the lower half.
			advanced[k] =
				lo === 0 && r < 0.3 ? 0 : r < 0.5 ? DEFAULT_ADVANCED[k] : lo + rand() * (hi - lo) * 0.5;
		}
		const box = {
			name: '',
			slots: Array.from({ length: 1 + Math.floor(rand() * 6) }, () => ({
				name: '',
				depth: 0.5 + rand() * 30
			})),
			advanced
		};
		const r = v.safeParse(BoxSchema, box);
		if (!r.success) continue;
		valid++;
		const mesh = await buildBoxMesh(r.output).catch((e: Error) => {
			throw new Error(`${e.message}: ${JSON.stringify(r.output.advanced)}`);
		});
		expect(mesh.volume).toBeGreaterThan(0);
	}
	expect(valid).toBeGreaterThanOrEqual(100);
}, 120_000);
