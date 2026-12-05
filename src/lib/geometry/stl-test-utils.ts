/** Test helper: read a binary STL into one flat array of vertex coordinates (9 per triangle). */
export function parseBinaryStl(bytes: Uint8Array) {
	const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	const count = dv.getUint32(80, true);
	const coords = new Float32Array(count * 9);
	for (let t = 0; t < count; t++)
		for (let i = 0; i < 9; i++) coords[t * 9 + i] = dv.getFloat32(84 + t * 50 + 12 + i * 4, true);
	return { count, coords };
}
