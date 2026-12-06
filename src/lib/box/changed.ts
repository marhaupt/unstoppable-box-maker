import { DEFAULT_ADVANCED } from './defaults';
import { hundredths } from './schema';
import type { Advanced } from './types';

/** Compared as integer hundredths, like the schema rounds; a half-typed (non-number) value counts as changed. */
export const isChanged = (value: unknown, def: number) =>
	typeof value !== 'number' || hundredths(value) !== hundredths(def);

export const changedKeys = (a: Advanced) =>
	(Object.keys(DEFAULT_ADVANCED) as (keyof Advanced)[]).filter((k) => {
		const d = DEFAULT_ADVANCED[k];
		return typeof d === 'boolean' ? a[k] !== d : isChanged(a[k], d);
	});
