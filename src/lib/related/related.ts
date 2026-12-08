/** Related inserts shown in the header dialog. Titles and descriptions are content, not UI copy. */
export interface RelatedInsert {
	title: string;
	description: string;
	/** Absent while the insert is work in progress. */
	url: string | null;
	status: 'published' | 'wip';
}

export const RELATED: RelatedInsert[] = [
	{
		title: "Unstoppable: Tyrant's End insert",
		description: 'The full insert for the game box, on MakerWorld.',
		url: 'https://makerworld.com/en/models/3294709-unstoppable-tyrant-s-end-insert',
		status: 'published'
	},
	{
		title: 'Dungeon Crawler Carl: Unstoppable expansions insert',
		description:
			'The full insert for the Dungeon Crawler Carl edition and its expansions, on MakerWorld.',
		url: 'https://makerworld.com/en/models/3770286-dcc-unstoppable-expansions-insert',
		status: 'published'
	}
];
