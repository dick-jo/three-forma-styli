import type { SystemInput } from './input.js';
import type { Issues } from './issues.js';
import { checkKeys } from './rules.js';

/** The names an author chooses, by section of `purposes`. */
function authoredNames(
	input: SystemInput,
	groups: Readonly<Record<string, readonly string[]>>
): Record<string, string[]> {
	return {
		colors: Object.keys(input.colors?.tokens ?? {}),
		colorGroups: Object.keys(groups),
		alpha: Object.keys(input.alpha?.scales ?? {}),
		spacing: Object.keys(input.spacing?.ranges ?? {}),
		shadows: Object.keys(input.shadows?.ranges ?? {}),
		time: Object.keys(input.time?.scales ?? {}),
		easings: Object.keys(input.easings ?? {}),
		textRoles: Object.keys(input.textRoles ?? {}),
		rank: [...(input.anatomy?.rank ?? [])],
	};
}

/** Every purpose belongs to a name that exists. A name without one is allowed. */
export function checkPurposes(
	issues: Issues,
	input: SystemInput,
	groups: Readonly<Record<string, readonly string[]>>
): void {
	const names = authoredNames(input, groups);
	checkKeys(issues, 'purposes', input.purposes, Object.keys(names));
	for (const [section, purposes] of Object.entries(input.purposes ?? {})) {
		for (const [name, purpose] of Object.entries(purposes)) {
			const path = `purposes.${section}.${name}`;
			issues.check(names[section]?.includes(name) ?? true, path, `there is no "${name}"`);
			issues.check(
				typeof purpose === 'string' && purpose.trim() !== '' && !/[\r\n]|\*\//.test(purpose),
				path,
				`must be one line of text`
			);
		}
	}
}

/** Names nobody has said the purpose of, as `colors.brand`. */
export function missingPurposes(
	input: SystemInput,
	groups: Readonly<Record<string, readonly string[]>>
): string[] {
	return Object.entries(authoredNames(input, groups)).flatMap(([section, names]) =>
		names
			.filter((name) => input.purposes?.[section]?.[name] === undefined)
			.map((name) => `${section}.${name}`)
	);
}
