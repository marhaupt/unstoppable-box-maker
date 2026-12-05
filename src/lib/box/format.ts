import { boxWidth } from './defaults';
import type { Box } from './types';

export const formatMm = (mm: number) => mm.toFixed(1);
export const formatInches = (mm: number) => (mm / 25.4).toFixed(2);

/** Outer size in mm: width, length, height. */
export const boxSize = (box: Box): [number, number, number] => [
	boxWidth(box),
	box.advanced.length,
	box.advanced.height
];
