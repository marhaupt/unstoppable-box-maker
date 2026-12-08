import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { DEFAULT_ADVANCED, boxWidth } from '#lib/box/defaults.js';
import type { Advanced, Box } from '#lib/box/types.js';
import { buildBoxMesh } from './box';
import { getManifold } from './manifold';
import { toBinaryStl } from './stl';
import { parseBinaryStl } from './stl-test-utils';

const REFS: [string, number, number, number[], Partial<Advanced>?][] = [
	['CHARACTERS+STARTING', 752, 79275.2, [5.5, 5.5, 5.5, 5.5, 5.5, 5.5, 10.6, 8.5, 8.5]],
	['CORE+UPGRADES', 752, 84777.8, [8.5, 10.5, 9.0, 8.5, 8.6, 6.3, 17.9, 8.1, 2.4]],
	['FLOOR_1', 220, 22641.9, [10.0, 4.2]],
	['FLOOR_2', 220, 23014.5, [8.1, 7.4]],
	['FLOOR_3', 220, 24676.7, [10.0, 11.3]],
	['FLOOR_4', 220, 22641.9, [10.7, 3.5]],
	[
		'CLASS+RACE',
		372,
		44320,
		[12, 12, 32.5, 32.5],
		// the Fusion model's hand-sized cut-outs; the preset itself uses auto cut-outs
		{ length: 57.8, autoCutouts: false, cutoutWidth: 30, windowWidth: 30 }
	]
];

const mkBox = (depths: number[], advanced: Partial<Advanced> = {}): Box => ({
	name: '',
	slots: depths.map((depth) => ({ name: '', depth })),
	advanced: { ...DEFAULT_ADVANCED, ...advanced }
});

function bbox(pos: ArrayLike<number>) {
	const min = [Infinity, Infinity, Infinity];
	const max = [-Infinity, -Infinity, -Infinity];
	for (let i = 0; i < pos.length; i++) {
		min[i % 3] = Math.min(min[i % 3], pos[i]);
		max[i % 3] = Math.max(max[i % 3], pos[i]);
	}
	return { min, max };
}

/** Load a Fusion (Y-up) reference STL into our axes as a Manifold. */
async function loadRef(name: string) {
	const { Manifold, Mesh } = await getManifold();
	const { count, coords } = parseBinaryStl(
		new Uint8Array(readFileSync(`tests/fixtures/reference/DCC_${name}.stl`))
	);
	const verts = new Float32Array(count * 9);
	const tri = new Uint32Array(count * 3);
	for (let t = 0; t < count; t++) {
		for (let v = 0; v < 3; v++) {
			const [x, y, z] = [0, 1, 2].map((c) => coords[t * 9 + v * 3 + c]);
			// reflection (x, z, y + 1.6): flip winding by swapping vertices 1 and 2
			const dst = v === 0 ? 0 : 3 - v;
			verts.set([x, z, y + 1.6], t * 9 + dst * 3);
			tri[t * 3 + dst] = t * 3 + dst;
		}
	}
	const mesh = new Mesh({ numProp: 3, vertProperties: verts, triVerts: tri });
	mesh.merge();
	return { m: new Manifold(mesh), count, verts };
}

it.each(REFS)('%s matches the Fusion reference', async (name, tris, vol, depths, advanced) => {
	const { Manifold } = await getManifold();
	const box = mkBox(depths, advanced);
	const ours = await buildBoxMesh(box);
	const ref = await loadRef(name);
	expect(ref.count).toBe(tris);

	const a = bbox(ours.positions);
	const b = bbox(ref.verts);
	for (let i = 0; i < 3; i++) {
		expect(a.min[i]).toBeCloseTo(b.min[i], 3);
		expect(a.max[i]).toBeCloseTo(b.max[i], 3);
	}
	expect(a.max[0]).toBeCloseTo(boxWidth(box), 3);
	expect(Math.abs(ours.volume - vol)).toBeLessThan(0.05);
	expect(Math.abs(ref.m.volume() - vol)).toBeLessThan(0.05);

	const m = new Manifold(
		new (await getManifold()).Mesh({
			numProp: 3,
			vertProperties: ours.positions,
			triVerts: ours.indices
		})
	);
	const xor = Manifold.difference(m, ref.m).volume() + Manifold.difference(ref.m, m).volume();
	expect(xor).toBeLessThan(0.05);
});

it('exports watertight STL with floor at Z = 0 and round-trips', async () => {
	const { Manifold, Mesh } = await getManifold();
	const mesh = await buildBoxMesh(mkBox([10, 4.2]));
	const m = new Manifold(
		new Mesh({ numProp: 3, vertProperties: mesh.positions, triVerts: mesh.indices })
	);
	expect(m.status()).toBe('NoError');
	expect(bbox(mesh.positions).min[2]).toBe(0);
	const { count, coords } = parseBinaryStl(toBinaryStl(mesh));
	expect(count).toBe(mesh.indices.length / 3);
	const bb = bbox(coords);
	const orig = bbox(mesh.positions);
	for (let i = 0; i < 3; i++) {
		expect(bb.min[i]).toBeCloseTo(orig.min[i], 4);
		expect(bb.max[i]).toBeCloseTo(orig.max[i], 4);
	}
});

it('rejects a cut-out that reaches the window', async () => {
	const box = mkBox([10]);
	box.advanced = { ...DEFAULT_ADVANCED, cutoutDepth: 60 };
	await expect(buildBoxMesh(box)).rejects.toThrow(/Window/);
});

it('a box without window has a closed floor and the same bbox', async () => {
	const { Manifold, Mesh } = await getManifold();
	const box = mkBox([8.5]);
	const on = await buildBoxMesh(box);
	const off = await buildBoxMesh({ ...box, advanced: { ...DEFAULT_ADVANCED, window: false } });
	const a = DEFAULT_ADVANCED;
	// Window volume: the full width under the floor top, the (N + 1) walls above it.
	const area = a.windowWidth * a.windowHeight - a.windowChamfer ** 2;
	const walls = 2 * a.wall;
	const expected =
		boxWidth(box) * a.windowWidth * a.floor + walls * (area - a.windowWidth * a.floor);
	expect(off.volume - on.volume).toBeCloseTo(expected, 1);
	expect(bbox(off.positions)).toEqual(bbox(on.positions));
	const m = new Manifold(
		new Mesh({ numProp: 3, vertProperties: off.positions, triVerts: off.indices })
	);
	expect(m.status()).toBe('NoError');
});
