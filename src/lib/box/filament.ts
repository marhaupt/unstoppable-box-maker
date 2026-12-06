const PLA_G_PER_MM3 = 1.24 / 1000;
const FILAMENT_AREA_MM2 = Math.PI * 0.875 ** 2; // 1.75 mm filament

/** Weight (g) and length (m) of PLA filament for a solid print of the given volume (mm³). */
export function filamentEstimate(volumeMm3: number): { grams: number; meters: number } {
	return { grams: volumeMm3 * PLA_G_PER_MM3, meters: volumeMm3 / FILAMENT_AREA_MM2 / 1000 };
}
