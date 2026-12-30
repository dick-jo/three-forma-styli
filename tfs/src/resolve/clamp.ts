import { S_L_POSITIONS } from '../const.js';
import type { SystemInput } from './input.js';
import type { Issues } from './issues.js';
import { checkFinite, checkIncreasing, checkKeys, checkUnit } from './rules.js';

export function checkClamp(issues: Issues, clamp: NonNullable<SystemInput['clamp']>): void {
	checkKeys(issues, 'clamp', clamp, ['unit', ...S_L_POSITIONS]);
	checkUnit(issues, 'clamp.unit', clamp.unit);
	const entries = S_L_POSITIONS.map((position) => [position, clamp[position]] as const);
	const valid = entries.map(
		([position, value]) =>
			checkFinite(issues, `clamp.${position}`, value) &&
			issues.check(value > 0, `clamp.${position}`, `must be more than 0`)
	);
	if (valid.every(Boolean)) checkIncreasing(issues, 'clamp', entries);
}
