import { m } from '#lib/paraglide/messages.js';

/** Schema issues carry message keys (`err_*`); unknown keys fall back to the generic message. */
export const errorText = (key: string) => {
	const fn = key.startsWith('err_')
		? (m as unknown as Record<string, () => string>)[key]
		: undefined;
	return fn ? fn() : m.err_invalid();
};
