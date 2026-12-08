import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import { GAMES, presetToBox } from '../presets/presets';
import { DEFAULT_ADVANCED } from './defaults';
import { BoxSchema, MAX_SLOTS } from './schema';
import type { Box } from './types';
import {
	decodeBox,
	encodeBox,
	type DecodeResult,
	MAX_HASH_LENGTH,
	MAX_INFLATED_BYTES
} from './url';

const inflate = async (hash: string): Promise<unknown> => {
	const b = Uint8Array.from(
		atob(
			hash.slice(3).replaceAll('-', '+').replaceAll('_', '/') +
				'='.repeat(3 - ((hash.length - 3 + 3) % 4))
		),
		(c) => c.charCodeAt(0)
	);
	const s = new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
	return JSON.parse(await new Response(s).text()) as unknown;
};

const deflate = async (text: string) => {
	const s = new Blob([text]).stream().pipeThrough(new CompressionStream('deflate-raw'));
	const bytes = new Uint8Array(await new Response(s).arrayBuffer());
	return (
		'v1.' +
		btoa(String.fromCharCode(...bytes))
			.replaceAll('+', '-')
			.replaceAll('/', '_')
			.replace(/=+$/, '')
	);
};

const base: Box = {
	name: 'Test',
	slots: [{ name: 'a', depth: 8.5 }],
	advanced: { ...DEFAULT_ADVANCED }
};

describe('round trip', () => {
	for (const g of GAMES)
		for (const p of g.presets)
			it(`${g.id}/${p.id}`, async () => {
				const box = presetToBox(g, p);
				const r = await decodeBox(await encodeBox(box));
				expect(r).toEqual({ ok: true, box });
			});

	it('accepts a leading #', async () => {
		expect((await decodeBox('#' + (await encodeBox(base)))).ok).toBe(true);
	});

	it('keeps the window switch off, and writes the key only then', async () => {
		const box = {
			...base,
			advanced: { ...DEFAULT_ADVANCED, autoCutouts: false, window: false, windowHeight: 20 }
		};
		const hash = await encodeBox(box);
		expect(await inflate(hash)).toMatchObject({ a: { window: false, windowHeight: 20 } });
		expect(await decodeBox(hash)).toEqual({ ok: true, box });
		expect(await inflate(await encodeBox(base))).not.toHaveProperty('a');
	});

	it('writes autoCutouts only when off and derives the cut-outs while on', async () => {
		const on = { ...base, advanced: { ...DEFAULT_ADVANCED, length: 80 } };
		const decodedOn = await decodeBox(await encodeBox(on));
		expect(await inflate(await encodeBox(on))).toEqual({
			n: 'Test',
			s: [[8.5, 'a']],
			a: { length: 80 }
		});
		expect(decodedOn).toMatchObject({
			ok: true,
			box: { advanced: { autoCutouts: true, cutoutWidth: 41.28 } }
		});

		const off = { ...base, advanced: { ...DEFAULT_ADVANCED, length: 100, autoCutouts: false } };
		const hash = await encodeBox(off);
		expect(await inflate(hash)).toMatchObject({ a: { length: 100, autoCutouts: false } });
		expect(await decodeBox(hash)).toEqual({ ok: true, box: off });
		const custom = { ...off, advanced: { ...off.advanced, cutoutDepth: 30 } };
		expect(await decodeBox(await encodeBox(custom))).toEqual({ ok: true, box: custom });
	});

	it('decodes an old link with custom cut-out values as auto off, values kept', async () => {
		const hash = await deflate(JSON.stringify({ s: [5], a: { cutoutDepth: 30 } }));
		expect(await decodeBox(hash)).toMatchObject({
			ok: true,
			box: { advanced: { autoCutouts: false, cutoutDepth: 30, cutoutWidth: 63.28 } }
		});
		// A link without cut-out keys (or only a window switch) is auto.
		for (const a of [{ wall: 2 }, { window: false }, undefined])
			expect(await decodeBox(await deflate(JSON.stringify({ s: [5], a })))).toMatchObject({
				ok: true,
				box: { advanced: { autoCutouts: true } }
			});
	});

	it('keeps non-default advanced values', async () => {
		const box = { ...base, advanced: { ...DEFAULT_ADVANCED, wall: 2, height: 80 } };
		expect(await decodeBox(await encodeBox(box))).toEqual({ ok: true, box });
	});
});

describe('worst case', () => {
	// Distinct 3-byte (CJK) chars defeat deflate; 40 UTF-16 units each is the longest valid name.
	const name = (i: number) =>
		Array.from({ length: 40 }, (_, j) =>
			String.fromCharCode(0x4e00 + (((i * 40 + j) * 37) % 20000))
		).join('');
	it('a schema-max box fits the hash limit and round-trips', async () => {
		const box: Box = {
			name: name(99).slice(0, 60),
			slots: Array.from({ length: MAX_SLOTS }, (_, i) => ({ name: name(i), depth: 99.9 })),
			advanced: { ...DEFAULT_ADVANCED, wall: 1.1, floor: 1.1, windowHeight: 17.1 } // auto: 16 + floor
		};
		const hash = await encodeBox(box);
		expect(hash.length).toBeLessThanOrEqual(MAX_HASH_LENGTH);
		expect(JSON.stringify(await inflate(hash)).length).toBeLessThan(MAX_INFLATED_BYTES);
		expect(await decodeBox(hash)).toEqual({ ok: true, box });
	});
});

describe('compact format', () => {
	it('omits defaults', async () => {
		const j = await inflate(
			await encodeBox({
				name: '',
				slots: [{ name: '', depth: 8.5 }],
				advanced: { ...DEFAULT_ADVANCED }
			})
		);
		expect(j).toEqual({ s: [8.5] });
	});
	it('only differing advanced fields', async () => {
		const j = await inflate(
			await encodeBox({ ...base, advanced: { ...DEFAULT_ADVANCED, wall: 2 } })
		);
		expect(j).toEqual({ n: 'Test', s: [[8.5, 'a']], a: { wall: 2 } });
	});
});

describe('names', () => {
	const roundTrip = async (name: string) =>
		decodeBox(await encodeBox({ ...base, name, slots: [{ name, depth: 5 }] }));
	it('keeps script text and emoji as plain text', async () => {
		const r = await roundTrip('<script>alert(1)</script> 🎲');
		expect(r.ok && r.box.name).toBe('<script>alert(1)</script> 🎲');
	});
	it('strips RTL overrides and control chars', async () => {
		const r = await roundTrip('‮ab\u0000c ');
		expect(r.ok && r.box.name).toBe('abc');
		expect(r.ok && r.box.slots[0].name).toBe('abc');
	});
	it('keeps joined emoji and ZWNJ words', async () => {
		for (const name of ['👨‍👩‍👧', 'می‌خواهم']) {
			const r = await roundTrip(name);
			expect(r.ok && r.box.name).toBe(name);
		}
	});
	it('strips all bidi controls and BOM', async () => {
		const r = await roundTrip(
			'a\u200E\u200F\u202A\u202B\u202C\u202D\u202E\u2066\u2067\u2068\u2069\uFEFFb'
		);
		expect(r.ok && r.box.name).toBe('ab');
	});
	it('rejects 10k char names', async () => {
		expect((await roundTrip('x'.repeat(10_000))).ok).toBe(false);
	});
});

describe('untrusted values', () => {
	const bad = async (obj: unknown) => (await decodeBox(await deflate(JSON.stringify(obj)))).ok;
	it('rejects out-of-range and wrong types', async () => {
		for (const s of [[0], [0.1], [101], [-5], ['8'], [null], [[8, 5]], [{}], []])
			expect(await bad({ s })).toBe(false);
		expect(await bad({ s: Array(31).fill(5) })).toBe(false);
		expect(await bad({ s: [5], a: { wall: 99 } })).toBe(false);
		expect(await bad({ s: [5], a: { wall: 'x' } })).toBe(false);
		expect(await bad({ s: [5], a: [] })).toBe(false);
		expect(await bad({ s: [5], n: 5 })).toBe(false);
		expect(await bad([])).toBe(false);
		expect(await bad(null)).toBe(false);
	});
	it('rejects non-boolean window values and never throws', async () => {
		for (const window of ['false', 'true', 0, 1, null, {}, [], [false]])
			expect(await bad({ s: [5], a: { window } })).toBe(false);
		expect(await bad({ s: [5], a: { window: false } })).toBe(true);
	});
	it('ignores window checks while the window is off', async () => {
		expect(await bad({ s: [5], a: { window: false, windowHeight: 40, windowChamfer: 40 } })).toBe(
			true
		);
	});
	it('rejects NaN / Infinity (JSON turns them into null; raw text is invalid)', async () => {
		expect((await decodeBox(await deflate('{"s":[NaN]}'))).ok).toBe(false);
		expect((await decodeBox(await deflate('{"s":[1e999]}'))).ok).toBe(false);
	});
	it('rejects inconsistent advanced params', async () => {
		expect(await bad({ s: [5], a: { windowHeight: 40 } })).toBe(false);
		expect(await bad({ s: [5], a: { cutoutWidth: 200 } })).toBe(false);
		expect(await bad({ s: [5], a: { autoCutouts: 'yes' } })).toBe(false);
		expect(await bad({ s: [5], a: { autoCutouts: 0 } })).toBe(false);
		expect(await bad({ s: [5], a: { autoCutouts: null } })).toBe(false);
		expect(await bad({ s: [5], a: { windowChamfer: 40 } })).toBe(false);
	});
	it('drops unknown keys and ignores __proto__', async () => {
		const text =
			'{"s":[5],"x":1,"__proto__":{"polluted":1},"a":{"__proto__":{"wall":3},"constructor":{"wall":3},"wall":1.6}}';
		const r = await decodeBox(await deflate(text));
		expect(r.ok && r.box).toEqual({
			name: '',
			slots: [{ name: '', depth: 5 }],
			advanced: DEFAULT_ADVANCED
		});
		expect(({} as Record<string, unknown>).polluted).toBeUndefined();
	});
	it('rounds depths to 0.1', async () => {
		const r = await decodeBox(await deflate('{"s":[8.46]}'));
		expect(r.ok && r.box.slots[0].depth).toBe(8.5);
	});
});

describe('hostile hashes', () => {
	it('round-trips the preset id and ignores unknown or garbage ones', async () => {
		const id = 'dcc-unstoppable/class-race';
		const box = { ...base, preset: id };
		expect(await inflate(await encodeBox(box))).toMatchObject({ p: id });
		expect(await inflate(await encodeBox(base))).not.toHaveProperty('p');
		const r = await decodeBox(await encodeBox(box));
		expect(r.ok && r.box.preset).toBe(id);
		for (const p of ['x'.repeat(10_000), 'nope/nope', {}, ['a'], 5, null, '__proto__']) {
			const r = await decodeBox(await deflate(JSON.stringify({ s: [5], p })));
			expect(r.ok && r.box.preset).toBeUndefined();
			expect(r.ok).toBe(true);
		}
		const raw = await decodeBox(await deflate('{"s":[5],"p":{"__proto__":{"x":1}}}'));
		expect(raw.ok && raw.box.preset).toBeUndefined();
	});
	it('rejects zip bombs', async () => {
		const r = await decodeBox(await deflate('{"s":[5],"n":"' + 'a'.repeat(1_000_000) + '"}'));
		expect(r).toEqual({ ok: false, reason: 'too-big' });
	});
	it('rejects long hash, unknown version, bad base64', async () => {
		expect(await decodeBox('v1.' + 'A'.repeat(MAX_HASH_LENGTH))).toEqual({
			ok: false,
			reason: 'too-long'
		});
		expect(await decodeBox('v2.abcd')).toEqual({ ok: false, reason: 'version' });
		expect(await decodeBox('')).toEqual({ ok: false, reason: 'version' });
		expect(await decodeBox('v1.a$b')).toEqual({ ok: false, reason: 'base64' });
		expect(await decodeBox('v1.abcde')).toEqual({ ok: false, reason: 'base64' });
	});
	// Deterministic PRNG so a failure is reproducible.
	const rng = (seed: number) => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
	const shape = (r: unknown) => {
		expect(r).toSatisfy((x: DecodeResult) =>
			x.ok
				? v.safeParse(BoxSchema, x.box).success
				: typeof x.reason === 'string' && x.reason.length > 0
		);
	};
	it('fuzz: garbage never throws and always has a valid shape', async () => {
		const rand = rng(7);
		const alphabet =
			'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_=+/#.{}[]"\u0000é🎲';
		const rnd = (n: number) =>
			Array.from({ length: n }, () => alphabet[Math.floor(rand() * alphabet.length)]).join('');
		const valid = await encodeBox(base);
		for (let i = 0; i < 300; i++) {
			const mutated = valid.slice(0, 3 + (i % 10)) + rnd(1 + (i % 40));
			for (const h of [rnd(i % 60), 'v1.' + rnd(i % 80), mutated]) shape(await decodeBox(h));
		}
		for (const h of [undefined, null, 5, {}] as unknown as string[])
			expect((await decodeBox(h)).ok).toBe(false);
	});
	it('fuzz: random garbage after v1. is rejected', async () => {
		const rand = rng(11);
		for (let i = 0; i < 200; i++) {
			const bytes = Uint8Array.from({ length: 1 + (i % 60) }, () => Math.floor(rand() * 256));
			const h =
				'v1.' +
				btoa(String.fromCharCode(...bytes))
					.replaceAll('+', '-')
					.replaceAll('/', '_')
					.replace(/=+$/, '');
			const r = await decodeBox(h);
			shape(r);
			expect(r.ok).toBe(false);
		}
	});
});
