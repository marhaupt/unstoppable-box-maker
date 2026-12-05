import * as v from 'valibot';
import { expect, it } from 'vitest';
import { boxWidth } from '../box/defaults';
import { BoxSchema } from '../box/schema';
import { GAMES, presetToBox } from './presets';

const widths = (id: string) =>
	GAMES.find((g) => g.id === id)!.presets.map((p) =>
		boxWidth(
			presetToBox(
				GAMES.find((g) => g.id === id)!,
				p
			)
		)
	);

it('every preset passes the schema', () => {
	for (const g of GAMES)
		for (const p of g.presets) {
			const r = v.safeParse(BoxSchema, presetToBox(g, p));
			expect(r.success, `${g.id}/${p.id}`).toBe(true);
		}
});

it('ids are unique', () => {
	expect(new Set(GAMES.map((g) => g.id)).size).toBe(GAMES.length);
	for (const g of GAMES) expect(new Set(g.presets.map((p) => p.id)).size).toBe(g.presets.length);
});

it('DCC widths', () => {
	const w = widths('dcc-unstoppable');
	[76.6, 95.8, 19.0, 20.3, 26.1, 19.0].forEach((e, i) =>
		expect(Math.round(w[i] * 10) / 10).toBeCloseTo(e, 9)
	);
});

it('Unstoppable widths', () => {
	const w = widths('unstoppable');
	[70.4, 95.6, 34.0, 40.6, 13.8].forEach((e, i) =>
		expect(Math.round(w[i] * 10) / 10).toBeCloseTo(e, 9)
	);
});
