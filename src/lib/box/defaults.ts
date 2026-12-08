import type { Advanced, Box } from './types';

export const DEFAULT_ADVANCED: Advanced = {
	wall: 1.6,
	floor: 1.6,
	length: 102,
	height: 71.8,
	autoCutouts: true,
	cutoutDepth: 38,
	cutoutWidth: 63.28,
	cutoutChamfer: 8,
	topChamfer: 8,
	window: true,
	windowHeight: 17.6,
	windowWidth: 63.28,
	windowChamfer: 8
};

/** Outer box width in mm: all slot depths plus (N + 1) walls. */
export const boxWidth = (box: Box) =>
	box.slots.reduce((sum, s) => sum + s.depth, 0) + (box.slots.length + 1) * box.advanced.wall;
