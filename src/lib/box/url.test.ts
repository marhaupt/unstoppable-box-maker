import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import { GAMES, presetToBox } from '../presets/presets';
import { DEFAULT_ADVANCED } from './defaults';
import { BoxSchema } from './schema';
import type { Box } from './types';
import { decodeBox, encodeBox } from './url';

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

	it('keeps non-default advanced values', async () => {
		const box = { ...base, advanced: { ...DEFAULT_ADVANCED, wall: 2, height: 80 } };
		expect(await decodeBox(await encodeBox(box))).toEqual({ ok: true, box });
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
		const r = await roundTrip('‮ab\u0000c​ ');
		expect(r.ok && r.box.name).toBe('abc');
		expect(r.ok && r.box.slots[0].name).toBe('abc');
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
	it('rejects NaN / Infinity (JSON turns them into null; raw text is invalid)', async () => {
		expect((await decodeBox(await deflate('{"s":[NaN]}'))).ok).toBe(false);
		expect((await decodeBox(await deflate('{"s":[1e999]}'))).ok).toBe(false);
	});
	it('rejects inconsistent advanced params', async () => {
		expect(await bad({ s: [5], a: { windowHeight: 40 } })).toBe(false);
		expect(await bad({ s: [5], a: { cutoutWidth: 200 } })).toBe(false);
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
	it('rejects zip bombs', async () => {
		const r = await decodeBox(await deflate('{"s":[5],"n":"' + 'a'.repeat(1_000_000) + '"}'));
		expect(r).toEqual({ ok: false, reason: 'too-big' });
	});
	it('rejects long hash, unknown version, bad base64', async () => {
		expect(await decodeBox('v1.' + 'A'.repeat(5000))).toEqual({ ok: false, reason: 'too-long' });
		expect(await decodeBox('v2.abcd')).toEqual({ ok: false, reason: 'version' });
		expect(await decodeBox('')).toEqual({ ok: false, reason: 'version' });
		expect(await decodeBox('v1.a$b')).toEqual({ ok: false, reason: 'base64' });
		expect(await decodeBox('v1.abcde')).toEqual({ ok: false, reason: 'base64' });
	});
	it('fuzz: garbage never throws', async () => {
		const alphabet =
			'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_=+/#.{}[]"\u0000é🎲';
		const rnd = (n: number) =>
			Array.from({ length: n }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join(
				''
			);
		const valid = await encodeBox(base);
		for (let i = 0; i < 300; i++) {
			const mutated = valid.slice(0, 3 + (i % 10)) + rnd(1 + (i % 40));
			for (const h of [rnd(i % 60), 'v1.' + rnd(i % 80), mutated]) {
				const r = await decodeBox(h);
				if (r.ok) expect(v.safeParse(BoxSchema, r.box).success).toBe(true);
			}
		}
		for (const h of [undefined, null, 5, {}] as unknown as string[])
			expect((await decodeBox(h)).ok).toBe(false);
	});
	it('fuzz: random garbage after v1. is rejected', async () => {
		for (let i = 0; i < 200; i++) {
			const bytes = crypto.getRandomValues(new Uint8Array(1 + (i % 60)));
			const h =
				'v1.' +
				btoa(String.fromCharCode(...bytes))
					.replaceAll('+', '-')
					.replaceAll('/', '_')
					.replace(/=+$/, '');
			expect((await decodeBox(h)).ok).toBe(false);
		}
	});
});
