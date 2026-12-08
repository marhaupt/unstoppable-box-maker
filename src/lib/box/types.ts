export type Slot = {
	name: string;
	depth: number; // mm
};

export type Advanced = {
	wall: number;
	floor: number;
	length: number;
	height: number;
	/** Cut-out sizes follow length, height and floor; off: the fields below are the user's. */
	autoCutouts: boolean;
	cutoutDepth: number;
	cutoutWidth: number;
	cutoutChamfer: number;
	topChamfer: number;
	/** Bottom window on/off; its sizes keep their values while off. */
	window: boolean;
	windowHeight: number;
	windowWidth: number;
	windowChamfer: number;
};

/** The numeric (mm) advanced fields. */
export type AdvancedNumberKey = Exclude<keyof Advanced, 'window' | 'autoCutouts'>;

export type Box = {
	name: string;
	slots: Slot[];
	advanced: Advanced;
	/** Id of the loaded preset (`<game>/<preset>`): the baseline of Advanced's "changed" marks. */
	preset?: string;
};
