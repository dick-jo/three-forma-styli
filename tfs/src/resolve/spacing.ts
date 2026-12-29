import { SIZE_POSITIONS, S_L_POSITIONS } from '../const.js';
import type { SpacingRef, SystemInput } from './input.js';
import type { Issues } from './issues.js';
import { allowedKeys, checkModes, selectedEntries, type Selection } from './modes.js';
import {
	checkFinite,
	checkIdentity,
	checkKeys,
	checkPositiveInteger,
	checkSizeShape,
	checkUnit,
} from './rules.js';

type SpacingInput = NonNullable<SystemInput['spacing']>;
type PicksInput = NonNullable<SystemInput['gap']>;
type WidthInput = NonNullable<SystemInput['border']>['width'];

export type ResolvedSpacing = {
	readonly unit: string;
	readonly count: number;
	readonly min: number;
	readonly step: number;
};
export type ResolvedPicks = Readonly<Record<'min' | 's' | 'l' | 'max', SpacingRef>>;
export type ResolvedWidth = { readonly unit: string; readonly value: number };

// ---- Spacing ----

export function checkSpacing(
	issues: Issues,
	spacing: SpacingInput,
	axes: SystemInput['axes']
): void {
	checkKeys(issues, 'spacing', spacing, ['unit', 'min', 'step', 'count', 'ranges', 'modes']);
	checkUnit(issues, 'spacing.unit', spacing.unit);
	checkPositiveInteger(issues, 'spacing.count', spacing.count);
	checkModes(issues, 'spacing', spacing.modes, axes, (entry, path) =>
		allowedKeys(issues, path, entry, ['min', 'step'])
	);
	for (const [name, range] of Object.entries(spacing.ranges ?? {})) {
		const path = `spacing.ranges.${name}`;
		checkIdentity(issues, path, name);
		checkSizeShape(issues, path, range);
		// Picks and count never change with modes, so one check covers every mode.
		const present = SIZE_POSITIONS.filter((position) => range[position] !== undefined);
		checkSpacingRefs(issues, path, present, range, spacing.count);
	}
}

/**
 * Each position present is `'min'` or an existing Spacing number, and they strictly
 * increase. Shared by named ranges, Gap and Radius.
 */
function checkSpacingRefs(
	issues: Issues,
	path: string,
	positions: readonly string[],
	refs: Readonly<Record<string, SpacingRef>>,
	count: number,
	where = ''
): void {
	let previous = -1;
	for (const position of positions) {
		const ref = refs[position]!;
		const valid = ref === 'min' || (Number.isInteger(ref) && ref >= 1 && ref <= count);
		if (
			!issues.check(
				valid,
				`${path}.${position}${where}`,
				`must be 'min' or a Spacing position 1–${count} (got ${String(ref)})`
			)
		) {
			return;
		}
		const index = ref === 'min' ? 0 : ref;
		issues.check(
			index > previous,
			`${path}.${position}${where}`,
			`must point past the previous position`
		);
		previous = index;
	}
}

export function resolveSpacing(spacing: SpacingInput, selection: Selection): ResolvedSpacing {
	const values = Object.assign(
		{ min: spacing.min, step: spacing.step },
		...selectedEntries(spacing.modes, selection)
	);
	return { unit: spacing.unit, count: spacing.count, min: values.min, step: values.step };
}

export function checkResolvedSpacing(
	issues: Issues,
	spacing: ResolvedSpacing,
	where: string
): void {
	const ok =
		checkFinite(issues, `spacing.min${where}`, spacing.min) &&
		checkFinite(issues, `spacing.step${where}`, spacing.step);
	if (!ok) return;
	issues.check(
		spacing.step > 0,
		`spacing.step${where}`,
		`must be greater than 0 (got ${spacing.step})`
	);
	issues.check(
		spacing.min >= 0 && spacing.min < spacing.step,
		`spacing.min${where}`,
		`must be at least 0 and less than step ${spacing.step} (got ${spacing.min})`
	);
}

// ---- Gap and Radius: four references into Spacing ----

export function checkPicks(
	issues: Issues,
	path: string,
	picks: PicksInput,
	axes: SystemInput['axes']
): void {
	checkKeys(issues, path, picks, [...S_L_POSITIONS, 'modes']);
	checkModes(issues, path, picks.modes, axes, (entry, entryPath) =>
		allowedKeys(issues, entryPath, entry, S_L_POSITIONS)
	);
}

export function resolvePicks(picks: PicksInput, selection: Selection): ResolvedPicks {
	const { modes: _modes, ...ordinary } = picks;
	return Object.assign({}, ordinary, ...selectedEntries(picks.modes, selection));
}

export function checkResolvedPicks(
	issues: Issues,
	path: string,
	picks: ResolvedPicks,
	spacing: ResolvedSpacing,
	where: string
): void {
	checkSpacingRefs(issues, path, S_L_POSITIONS, picks, spacing.count, where);
}

// ---- Width ----

export function checkWidth(issues: Issues, width: WidthInput, axes: SystemInput['axes']): void {
	checkKeys(issues, 'border.width', width, ['unit', 'value', 'modes']);
	checkUnit(issues, 'border.width.unit', width.unit);
	checkModes(issues, 'border.width', width.modes, axes, (entry, path) =>
		allowedKeys(issues, path, entry, ['value'])
	);
}

export function resolveWidth(width: WidthInput, selection: Selection): ResolvedWidth {
	const values = Object.assign({ value: width.value }, ...selectedEntries(width.modes, selection));
	return { unit: width.unit, value: values.value };
}

export function checkResolvedWidth(issues: Issues, width: ResolvedWidth, where: string): void {
	if (checkFinite(issues, `border.width.value${where}`, width.value)) {
		issues.check(width.value >= 0, `border.width.value${where}`, `must be 0 or more`);
	}
}
