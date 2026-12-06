import { m } from '#lib/paraglide/messages.js';

export interface Release {
	/** Minor release, e.g. '0.1'. */
	version: string;
	date: string;
	notes: { title: () => string; body: () => string }[];
}

const n = (title: () => string, body: () => string) => ({ title, body });

/** Features per release, newest first. Add one entry per minor release (see AGENTS.md). */
export const RELEASES: Release[] = [
	{
		version: '0.3',
		date: '2026-12-06',
		notes: [
			n(m.whatsnew_0_3_1_title, m.whatsnew_0_3_1_body),
			n(m.whatsnew_0_3_2_title, m.whatsnew_0_3_2_body)
		]
	},
	{
		version: '0.2',
		date: '2026-12-06',
		notes: [
			n(m.whatsnew_0_2_1_title, m.whatsnew_0_2_1_body),
			n(m.whatsnew_0_2_2_title, m.whatsnew_0_2_2_body),
			n(m.whatsnew_0_2_3_title, m.whatsnew_0_2_3_body),
			n(m.whatsnew_0_2_4_title, m.whatsnew_0_2_4_body)
		]
	},
	{
		version: '0.1',
		date: '2026-12-06',
		notes: [
			n(m.whatsnew_0_1_1_title, m.whatsnew_0_1_1_body),
			n(m.whatsnew_0_1_2_title, m.whatsnew_0_1_2_body),
			n(m.whatsnew_0_1_3_title, m.whatsnew_0_1_3_body),
			n(m.whatsnew_0_1_4_title, m.whatsnew_0_1_4_body),
			n(m.whatsnew_0_1_5_title, m.whatsnew_0_1_5_body),
			n(m.whatsnew_0_1_6_title, m.whatsnew_0_1_6_body),
			n(m.whatsnew_0_1_7_title, m.whatsnew_0_1_7_body)
		]
	}
];
