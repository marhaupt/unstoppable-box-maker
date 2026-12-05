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
	windowHeight: number;
	windowWidth: number;
	windowChamfer: number;
};

export type Box = {
	name: string;
	slots: Slot[];
	advanced: Advanced;
};
