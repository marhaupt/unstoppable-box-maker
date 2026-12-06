import type { Box } from '#lib/box/types.js';
import { boxWidth } from '#lib/box/defaults.js';
import { hundredths as h } from '#lib/box/schema.js';
import { getManifold } from './manifold';

export interface BoxMesh {
	positions: Float32Array;
	indices: Uint32Array;
	volume: number;
}

const E = 1; // overshoot so cuts pass cleanly through faces

/** Box with slots, finger cut-out and bottom window. Axes: X width, Y length, Z height (floor at 0). */
export async function buildBoxMesh(box: Box): Promise<BoxMesh> {
	const { Manifold, CrossSection } = await getManifold();
	const a = box.advanced;
	const W = boxWidth(box);
	const { length: L, height: H, wall, floor: fl } = a;

	const cutTop = H - a.cutoutDepth;
	const lo = (L - a.cutoutWidth) / 2;
	const hi = (L + a.cutoutWidth) / 2;
	const wlo = (L - a.windowWidth) / 2;
	const whi = (L + a.windowWidth) / 2;
	if (box.slots.length === 0) throw new Error('Box needs at least one slot');
	// No cut-out / window when depth or width is 0 or the window switch is off (see the schema).
	const hasCutout = a.cutoutDepth > 0 && a.cutoutWidth > 0;
	const hasWindow = a.window && a.windowHeight > 0 && a.windowWidth > 0;
	// Same tolerance as the schema (integer hundredths), so every schema-valid box builds.
	if (
		(hasCutout && h(a.cutoutWidth) + 2 * h(a.topChamfer) > h(L) - 2 * h(wall)) ||
		(hasWindow && h(a.windowWidth) > h(L) - 2 * h(wall))
	)
		throw new Error('Cut-out or window is wider than the slot length');
	if (
		(hasCutout && h(a.cutoutChamfer) * 2 > h(a.cutoutWidth)) ||
		(hasWindow && h(a.windowChamfer) * 2 > h(a.windowWidth))
	)
		throw new Error('Chamfer is larger than half of the cut-out or window width');
	if (hasCutout && hasWindow && h(a.windowHeight) >= h(H) - h(a.cutoutDepth))
		throw new Error('Window reaches the finger cut-out');
	if (
		(hasCutout && (h(H) - h(a.cutoutDepth) <= 0 || h(a.topChamfer) > h(a.cutoutDepth))) ||
		(hasWindow && (h(a.windowHeight) >= h(H) || h(a.windowChamfer) > h(a.windowHeight)))
	)
		throw new Error('Cut-out or window does not fit into the box height');

	const trash: { delete(): void }[] = [];
	const keep = <T extends { delete(): void }>(m: T) => (trash.push(m), m);
	try {
		// Extrude a (y, z) polygon along X over the full width, with margin on both sides.
		const prism = (pts: [number, number][]) =>
			keep(
				keep(keep(keep(new CrossSection([pts])).extrude(W + 2 * E)).rotate([90, 0, 90])).translate([
					-E,
					0,
					0
				])
			);
		const k = a.cutoutChamfer;
		const t = a.topChamfer;
		const cutters = [];
		if (hasCutout)
			cutters.push(
				prism([
					[lo - t - E, H + E],
					[lo, H - t],
					[lo, cutTop + k],
					[lo + k, cutTop],
					[hi - k, cutTop],
					[hi, cutTop + k],
					[hi, H - t],
					[hi + t + E, H + E]
				])
			);
		const wk = a.windowChamfer;
		const wh = a.windowHeight;
		// counter-clockwise, or the cross-section comes out empty
		if (hasWindow)
			cutters.push(
				prism([
					[whi, -E],
					[whi, wh - wk],
					[whi - wk, wh],
					[wlo + wk, wh],
					[wlo, wh - wk],
					[wlo, -E]
				])
			);

		let x = wall;
		const pockets = box.slots.map((s) => {
			const p = keep(Manifold.cube([s.depth, L - 2 * wall, H], false)).translate([x, wall, fl]);
			x += s.depth + wall;
			return keep(p);
		});
		const result = keep(
			Manifold.difference([keep(Manifold.cube([W, L, H], false)), ...pockets, ...cutters])
		);
		const mesh = result.getMesh();
		const n = mesh.numProp;
		const positions = new Float32Array((mesh.vertProperties.length / n) * 3);
		for (let i = 0; i < positions.length / 3; i++)
			for (let c = 0; c < 3; c++) positions[i * 3 + c] = mesh.vertProperties[i * n + c];
		return { positions, indices: Uint32Array.from(mesh.triVerts), volume: result.volume() };
	} finally {
		trash.forEach((m) => m.delete());
	}
}
