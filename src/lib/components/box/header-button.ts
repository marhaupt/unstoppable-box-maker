/** Colours of an outline Button on the dark masthead (edge 3:1 on the stone, open state stays dark). */
export const headerSurface =
	'border-white/50 bg-transparent text-inherit hover:bg-white/10 hover:text-inherit aria-expanded:bg-white/15 aria-expanded:text-inherit';
/** A header link button; below the app layout the links share the second header row evenly. */
export const headerButton = `gap-2 noapp:flex-1 ${headerSurface}`;
