import { encodeBox } from './url';
import type { Box } from './types';

/** Puts the box into the URL hash without adding a history entry. */
export const writeHash = async (box: Box) =>
	history.replaceState(history.state, '', `#${await encodeBox(box)}`);
