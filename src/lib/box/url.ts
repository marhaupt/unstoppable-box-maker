import * as v from 'valibot';
import { CUTOUT_KEYS } from './cutouts';
import { DEFAULT_ADVANCED } from './defaults';
import { PRESET_IDS } from '../presets/presets';
import { BoxSchema } from './schema';
import type { Advanced, Box } from './types';

// Format v1: see docs/SPEC.md ("State in URL").
const PREFIX = 'v1.';
export const MAX_HASH_LENGTH = 8192;
export const MAX_INFLATED_BYTES = 16 * 1024;

export type DecodeResult = { ok: true; box: Box } | { ok: false; reason: string };

const ADVANCED_KEYS = Object.keys(DEFAULT_ADVANCED) as (keyof Advanced)[];

const pipeThrough = async (
	bytes: Uint8Array<ArrayBuffer>,
	stream: CompressionStream | DecompressionStream,
	cap: number
) => {
	const writer = stream.writable.getWriter();
	// Not awaited: writes only settle once the readable side is drained below.
	writer.write(bytes).catch(() => {});
	writer.close().catch(() => {});
	const reader = stream.readable.getReader();
	const chunks: Uint8Array[] = [];
	let size = 0;
	for (;;) {
		const { done, value } = await reader.read();
		if (done) break;
		size += value.length;
		if (size > cap) {
			await reader.cancel().catch(() => {});
			throw new RangeError('too big');
		}
		chunks.push(value);
	}
	const out = new Uint8Array(size);
	let at = 0;
	for (const c of chunks) {
		out.set(c, at);
		at += c.length;
	}
	return out;
};

const toBase64Url = (bytes: Uint8Array) =>
	btoa(String.fromCharCode(...bytes))
		.replaceAll('+', '-')
		.replaceAll('/', '_')
		.replace(/=+$/, '');

const fromBase64Url = (s: string) => {
	const bin = atob(s.replaceAll('-', '+').replaceAll('_', '/'));
	return Uint8Array.from(bin, (c) => c.charCodeAt(0));
};

export const encodeBox = async (box: Box): Promise<string> => {
	const a: Record<string, number | boolean> = {};
	for (const k of ADVANCED_KEYS) {
		// Auto cut-outs are derived from the box size, so they are not written.
		if (box.advanced.autoCutouts && (CUTOUT_KEYS as readonly string[]).includes(k)) continue;
		if (box.advanced[k] !== DEFAULT_ADVANCED[k]) a[k] = box.advanced[k];
	}
	const compact = {
		...(box.name && { n: box.name }),
		...(box.preset && { p: box.preset }),
		s: box.slots.map((s) => (s.name ? [s.depth, s.name] : s.depth)),
		...(Object.keys(a).length && { a })
	};
	const bytes = new TextEncoder().encode(JSON.stringify(compact));
	const packed = await pipeThrough(bytes, new CompressionStream('deflate-raw'), Infinity);
	return PREFIX + toBase64Url(packed);
};

const isObject = (x: unknown): x is Record<string, unknown> =>
	typeof x === 'object' && x !== null && !Array.isArray(x);

/** Untrusted input: never throws. */
export const decodeBox = async (hash: string): Promise<DecodeResult> => {
	try {
		if (typeof hash !== 'string') return { ok: false, reason: 'type' };
		const h = hash.startsWith('#') ? hash.slice(1) : hash;
		if (h.length > MAX_HASH_LENGTH) return { ok: false, reason: 'too-long' };
		if (!h.startsWith(PREFIX)) return { ok: false, reason: 'version' };
		const b64 = h.slice(PREFIX.length);
		if (!/^[A-Za-z0-9_-]*$/.test(b64) || b64.length % 4 === 1)
			return { ok: false, reason: 'base64' };

		let json: string;
		try {
			const bytes = await pipeThrough(
				fromBase64Url(b64.padEnd(Math.ceil(b64.length / 4) * 4, '=')),
				new DecompressionStream('deflate-raw'),
				MAX_INFLATED_BYTES
			);
			json = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
		} catch (e) {
			return { ok: false, reason: e instanceof RangeError ? 'too-big' : 'inflate' };
		}

		const raw: unknown = JSON.parse(json);
		if (!isObject(raw) || !Array.isArray(raw.s)) return { ok: false, reason: 'shape' };
		if (raw.a !== undefined && !isObject(raw.a)) return { ok: false, reason: 'shape' };

		// Only known keys are copied, so __proto__ / constructor never reach the result.
		const advanced: Record<string, unknown> = { ...DEFAULT_ADVANCED };
		for (const k of ADVANCED_KEYS) if (raw.a && Object.hasOwn(raw.a, k)) advanced[k] = raw.a[k];
		// Links from before auto cut-outs carry their own cut-out sizes: keep them.
		if (
			raw.a &&
			!Object.hasOwn(raw.a, 'autoCutouts') &&
			CUTOUT_KEYS.some((k) => Object.hasOwn(raw.a!, k))
		)
			advanced.autoCutouts = false;

		const parsed = v.safeParse(BoxSchema, {
			name: raw.n ?? '',
			slots: raw.s.map((e: unknown) =>
				Array.isArray(e)
					? { depth: (e as unknown[])[0], name: (e as unknown[])[1] ?? '' }
					: { depth: e, name: '' }
			),
			advanced,
			// Untrusted: only an exact preset id counts, anything else means no preset baseline.
			preset: typeof raw.p === 'string' && PRESET_IDS.includes(raw.p) ? raw.p : undefined
		});
		return parsed.success ? { ok: true, box: parsed.output } : { ok: false, reason: 'invalid' };
	} catch {
		return { ok: false, reason: 'invalid' };
	}
};
