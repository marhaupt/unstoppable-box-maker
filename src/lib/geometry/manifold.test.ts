import { expect, it } from 'vitest';
import { getManifold } from './manifold';

it('loads manifold WASM and computes a cube volume', async () => {
	const { Manifold } = await getManifold();
	expect(Manifold.cube([1, 1, 1]).volume()).toBeCloseTo(1);
});
