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
		version: '1.1',
		date: '2026-12-08',
		notes: [
			n(m.whatsnew_1_1_1_title, m.whatsnew_1_1_1_body),
			n(m.whatsnew_1_1_2_title, m.whatsnew_1_1_2_body)
		]
	},
	{
		version: '1.0',
		date: '2026-12-06',
		notes: [
			n(m.whatsnew_1_0_1_title, m.whatsnew_1_0_1_body),
			n(m.whatsnew_1_0_2_title, m.whatsnew_1_0_2_body),
			n(m.whatsnew_1_0_3_title, m.whatsnew_1_0_3_body),
			n(m.whatsnew_1_0_4_title, m.whatsnew_1_0_4_body),
			n(m.whatsnew_1_0_5_title, m.whatsnew_1_0_5_body),
			n(m.whatsnew_1_0_6_title, m.whatsnew_1_0_6_body),
			n(m.whatsnew_1_0_7_title, m.whatsnew_1_0_7_body),
			n(m.whatsnew_1_0_8_title, m.whatsnew_1_0_8_body),
			n(m.whatsnew_1_0_9_title, m.whatsnew_1_0_9_body)
		]
	}
];
