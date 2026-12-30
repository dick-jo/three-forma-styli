import type { SystemInput } from './input.js';
import { resolveSystem, type ResolvedSystem } from './index.js';
import { Issues, TfsError } from './issues.js';

/**
 * Everything an app can refer to, by authored path. A name maps to `true`; a count
 * or attribute maps to its value. Parents come before their children.
 */
function namesOf({ input, groups }: ResolvedSystem): Map<string, string | number | true> {
	const names = new Map<string, string | number | true>();
	const add = (path: string, keys: Iterable<string>) => {
		for (const key of keys) names.set(`${path}.${key}`, true);
	};
	for (const [domain, value] of Object.entries(input))
		if (value && domain !== 'purposes') names.set(domain, true);

	for (const [axis, { modes, activation }] of Object.entries(input.axes)) {
		names.set(`axes.${axis}`, true);
		add(`axes.${axis}.modes`, modes);
		names.set(`axes.${axis}.activation.attribute`, activation.attribute);
		add(`axes.${axis}.activation.media`, Object.keys(activation.media ?? {}));
	}
	add('alpha.scales', Object.keys(input.alpha?.scales ?? {}));
	add('colors.tokens', Object.keys(input.colors?.tokens ?? {}));
	for (const [group, members] of Object.entries(groups)) {
		names.set(`colors.groups.${group}`, true);
		add(`colors.groups.${group}`, members);
	}
	if (input.spacing) names.set('spacing.count', input.spacing.count);
	for (const [range, sizes] of Object.entries(input.spacing?.ranges ?? {})) {
		names.set(`spacing.ranges.${range}`, true);
		add(`spacing.ranges.${range}`, Object.keys(sizes));
	}
	if (input.shadows?.min) names.set('shadows.min', true);
	add('shadows.directions', input.shadows?.directions ?? []);
	for (const [range, set] of Object.entries(input.shadows?.ranges ?? {})) {
		names.set(`shadows.ranges.${range}`, true);
		add(
			`shadows.ranges.${range}.directions`,
			(set as { directions?: readonly string[] }).directions ?? []
		);
	}
	add('time.scales', Object.keys(input.time?.scales ?? {}));
	add('easings', Object.keys(input.easings ?? {}));
	if (input.fontSize) names.set('fontSize.count', input.fontSize.count);
	add('fonts', Object.keys(input.fonts ?? {}));
	for (const [role, { sizes, weights, styles }] of Object.entries(input.textRoles ?? {})) {
		names.set(`textRoles.${role}`, true);
		add(`textRoles.${role}.sizes`, Object.keys(sizes));
		add(`textRoles.${role}.weights`, typeof weights === 'number' ? [] : Object.keys(weights));
		add(`textRoles.${role}.styles`, styles ?? ['normal']);
	}
	const { rank, clrway, fit } = input.anatomy ?? {};
	if (rank) names.set('anatomy.rank', true);
	add('anatomy.rank', rank ?? []);
	if (clrway) names.set('anatomy.clrway', clrway);
	if (fit) names.set('anatomy.fit', true);
	return names;
}

/**
 * A theme (`extends`), checked. Names come first: purposes and anatomy are inherited and refer to
 * colours and groups, so a forgotten one would otherwise be reported as their problem.
 */
export function resolveTheme(base: ResolvedSystem, system: SystemInput): ResolvedSystem {
	const { purposes: _purposes, anatomy, ...values } = system;
	const named = resolveSystem(values);
	checkSameNames(base, { ...named, input: { ...values, ...(anatomy ? { anatomy } : {}) } });
	return resolveSystem(system);
}

/** A theme must offer exactly its base's names, so one app fits both. */
function checkSameNames(base: ResolvedSystem, theme: ResolvedSystem): void {
	const issues = new Issues();
	const expected = namesOf(base);
	const actual = namesOf(theme);
	const reported: string[] = [];
	const report = (path: string, message: string) => {
		// A missing role is one problem, not one per size, weight and style.
		if (reported.some((parent) => path.startsWith(`${parent}.`))) return;
		reported.push(path);
		issues.add(path, message);
	};
	for (const [path, value] of expected) {
		if (!actual.has(path)) report(path, 'is missing; the config it extends has it');
		else if (actual.get(path) !== value)
			report(path, `must be ${value}, as in the config it extends`);
	}
	for (const path of actual.keys())
		if (!expected.has(path))
			report(path, 'is not in the config it extends; a theme changes values, not names');
	if (issues.list.length > 0) throw new TfsError(issues.list);
}
