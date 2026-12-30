import type { SystemInput } from './input.js';
import type { Issues } from './issues.js';
import { checkIdentity, checkKeys } from './rules.js';

export function checkAnatomy(
	issues: Issues,
	anatomy: NonNullable<SystemInput['anatomy']>,
	groups: Readonly<Record<string, readonly string[]>>
): void {
	const { rank, clrway, fit } = anatomy;
	checkKeys(issues, 'anatomy', anatomy, ['rank', 'clrway', 'fit']);
	if (rank !== undefined) {
		issues.check(rank.length > 0, 'anatomy.rank', 'needs at least one rank');
		issues.check(new Set(rank).size === rank.length, 'anatomy.rank', 'lists a rank twice');
		for (const name of rank) checkIdentity(issues, 'anatomy.rank', name);
	}
	if (clrway !== undefined)
		issues.check(
			Object.hasOwn(groups, clrway),
			'anatomy.clrway',
			`"${clrway}" is not a colour group`
		);
	if (fit !== undefined)
		issues.check(typeof fit === 'boolean', 'anatomy.fit', 'must be true or false');
}
