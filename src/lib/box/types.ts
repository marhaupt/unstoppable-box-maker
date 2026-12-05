export interface Slot {
	name: string;
	depth: number; // mm
}

export interface Advanced {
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
}

export interface Box {
	name: string;
	slots: Slot[];
	advanced: Advanced;
}
