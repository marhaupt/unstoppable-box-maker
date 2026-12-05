import { boxWidth } from './defaults';
import type { Box } from './types';

const slug = (s: string) =>
	s
		.normalize('NFKD')
		.replace(/\p{M}/gu, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.slice(0, 60)
		.replace(/^-+|-+$/g, '');

/** Download name from the box name; ASCII [a-z0-9.-] only, so nothing path-like or hidden. */
export const stlFilename = (box: Box): string => {
	const width = `${Math.round(boxWidth(box) * 10) / 10}mm`;
	return `${slug(box.name) || `${box.slots.length}-slots`}-${width}.stl`;
};
