import { LAYER_BEHIND, LAYER_LIMIT, LO_HI_X_POSITIONS } from '../const.js';
import type { SystemInput } from './input.js';
import type { Issues } from './issues.js';
import { checkIncreasing, checkKeys } from './rules.js';

export function checkLayers(issues: Issues, layers: NonNullable<SystemInput['layers']>): void {
	checkKeys(issues, 'layers', layers, LO_HI_X_POSITIONS);
	const entries = LO_HI_X_POSITIONS.map((position) => [position, layers[position]] as const);
	const valid = entries.map(([position, value]) =>
		position === 'min'
			? issues.check(
					value === LAYER_BEHIND,
					'layers.min',
					`must be ${LAYER_BEHIND}, just behind the page (0)`
				)
			: issues.check(
					Number.isInteger(value) && value! > 0 && value! <= LAYER_LIMIT,
					`layers.${position}`,
					`is required and must be a whole number 1–${LAYER_LIMIT}, above the page (0)`
				)
	);
	if (valid.every(Boolean))
		checkIncreasing(issues, 'layers', entries as unknown as [string, number][]);
}
