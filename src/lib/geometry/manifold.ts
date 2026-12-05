import Module from 'manifold-3d';
import wasmUrl from 'manifold-3d/manifold.wasm?url';

let ready: ReturnType<typeof load> | undefined;

async function load() {
	// Browser needs the bundled wasm URL; in Node (vitest) Emscripten finds the file itself.
	const wasm = await Module(
		typeof window === 'undefined' ? undefined : { locateFile: () => wasmUrl }
	);
	wasm.setup();
	return wasm;
}

/** Lazily initialised manifold-3d module (one instance per page). */
export const getManifold = () => (ready ??= load());
