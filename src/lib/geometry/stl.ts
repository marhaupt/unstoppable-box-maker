import type { BoxMesh } from './box';

/** Binary STL (little endian): 80-byte header, triangle count, 50 bytes per triangle. */
export function toBinaryStl(mesh: BoxMesh, header = 'Unstoppable Box Maker'): Uint8Array {
	const { positions: p, indices: idx } = mesh;
	const count = idx.length / 3;
	const out = new Uint8Array(84 + count * 50);
	const dv = new DataView(out.buffer);
	out.set(new TextEncoder().encode(header).subarray(0, 80));
	dv.setUint32(80, count, true);
	let o = 84;
	for (let t = 0; t < count; t++) {
		const v = [0, 1, 2].map((i) => idx[t * 3 + i] * 3);
		const u = [0, 1, 2].map((c) => p[v[1] + c] - p[v[0] + c]);
		const w = [0, 1, 2].map((c) => p[v[2] + c] - p[v[0] + c]);
		const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
		const len = Math.hypot(...n) || 1;
		n.forEach((c, i) => dv.setFloat32(o + i * 4, c / len, true));
		v.forEach((vi, i) =>
			[0, 1, 2].forEach((c) => dv.setFloat32(o + 12 + i * 12 + c * 4, p[vi + c], true))
		);
		o += 50;
	}
	return out;
}
