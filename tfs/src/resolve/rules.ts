import { LENGTH_UNITS, SIZE_POSITIONS } from '../const.js';
import type { Issues } from './issues.js';

/** Identities become parts of CSS custom-property and class names. */
const IDENTITY = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

export function isFiniteNumber(value: unknown): value is number {
	return typeof value === 'number' && Number.isFinite(value);
}

/** Every key must be a known field: a misspelled one fails instead of being ignored. */
export function checkKeys(
	issues: Issues,
	path: string,
	value: object | undefined,
	allowed: readonly string[]
): void {
	for (const key of Object.keys(value ?? {})) {
		issues.check(
			allowed.includes(key),
			path === '' ? key : `${path}.${key}`,
			`is not one of ${allowed.join(', ')}`
		);
	}
}

export function checkIdentity(issues: Issues, path: string, name: string): void {
	issues.check(
		IDENTITY.test(name),
		path,
		`"${name}" must be lowercase letters, digits and single hyphens, starting with a letter`
	);
}

/**
 * Sized positions (`min / s / base / l / max`): every name is a position, `base` is
 * required, and the ladder is symmetric around it (`min` ⇔ `max`, `s` ⇔ `l`).
 */
export function checkSizeShape(
	issues: Issues,
	path: string,
	sizes: Readonly<Record<string, unknown>>
): void {
	checkKeys(issues, path, sizes, SIZE_POSITIONS);
	const has = (position: string) => sizes[position] !== undefined;
	issues.check(has('base'), path, `needs base`);
	for (const [small, large] of [
		['min', 'max'],
		['s', 'l'],
	] as const) {
		const [present, missing] = has(small) ? [small, large] : [large, small];
		issues.check(
			has(small) === has(large),
			`${path}.${present}`,
			`needs ${missing} as well (sizes are symmetric around base)`
		);
	}
}

export function checkUnit(issues: Issues, path: string, unit: unknown): void {
	issues.check(
		typeof unit === 'string' && (LENGTH_UNITS as readonly string[]).includes(unit),
		path,
		`"${String(unit)}" is not a supported CSS length unit`
	);
}

export function checkFinite(issues: Issues, path: string, value: unknown): value is number {
	return issues.check(
		isFiniteNumber(value),
		path,
		`must be a finite number (got ${String(value)})`
	);
}

export function checkPositiveInteger(issues: Issues, path: string, value: unknown): void {
	issues.check(
		Number.isInteger(value) && (value as number) > 0,
		path,
		`must be a positive whole number (got ${String(value)})`
	);
}

/** Checks that numbers in the given order strictly increase. */
export function checkIncreasing(
	issues: Issues,
	path: string,
	entries: readonly (readonly [string, number])[]
): void {
	for (let index = 1; index < entries.length; index++) {
		const [previousName, previous] = entries[index - 1]!;
		const [name, value] = entries[index]!;
		if (!(value > previous)) {
			issues.add(path, `${name} (${value}) must be greater than ${previousName} (${previous})`);
		}
	}
}
