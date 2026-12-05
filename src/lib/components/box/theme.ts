import { Color } from 'three';

let ctx: CanvasRenderingContext2D | null = null;

/** Resolves a CSS custom property (any colour syntax, e.g. oklch) to a three.js Color. */
export const cssColor = (token: string): Color => {
	const css = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
	ctx ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
	if (!ctx || !css) return new Color('#888');
	ctx.clearRect(0, 0, 1, 1);
	ctx.fillStyle = css;
	ctx.fillRect(0, 0, 1, 1);
	const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
	return new Color().setRGB(r / 255, g / 255, b / 255, 'srgb');
};
