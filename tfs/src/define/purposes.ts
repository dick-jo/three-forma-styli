import type { Register } from './axes.js';
import type { ColorIdentity, Oklch } from './color.js';

/** The project's colours once registered; any names before that. */
type Colors = Register extends { readonly colors: infer C } ? C : { tokens: Record<string, Oklch> };
type ColorGroups = Colors extends { readonly groups: infer G } ? keyof G & string : string;

type Purposes<Name extends string = string> = { readonly [N in Name]?: string };

/**
 * What each name you chose is for, one short line each. TFS words its own names (gap,
 * layers, …). Agents and people read these in generated/guide.md and tokens.css.
 */
type PurposesDraft = {
	readonly colors?: Purposes<ColorIdentity<Colors>>;
	readonly colorGroups?: Purposes<ColorGroups>;
	/** Alpha scales. */
	readonly alpha?: Purposes;
	/** Spacing ranges. */
	readonly spacing?: Purposes;
	/** Shadow ranges. */
	readonly shadows?: Purposes;
	/** Time scales. */
	readonly time?: Purposes;
	readonly easings?: Purposes;
	readonly textRoles?: Purposes;
};

export function definePurposes(purposes: PurposesDraft): PurposesDraft {
	return purposes;
}
