export type Slot = {
	name: string;
	depth: number; // mm
};

export type Advanced = {
	wall: number;
	floor: number;
	length: number;
	height: number;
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
export type AdvancedNumberKey = Exclude<keyof Advanced, 'window'>;

export type Box = {
	name: string;
	slots: Slot[];
	advanced: Advanced;
};
