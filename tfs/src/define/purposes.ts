import type { ColorGroupName, ColorIdentity, RegisteredColors } from './color.js';

type Purposes<Name extends string = string> = { readonly [N in Name]?: string };

/**
 * What each name you chose is for, one short line each. TFS words its own names (gap,
 * layers, …). Agents and people read these in generated/guide.md and tokens.css.
 */
type PurposesDraft = {
	readonly colors?: Purposes<ColorIdentity<RegisteredColors>>;
	readonly colorGroups?: Purposes<ColorGroupName>;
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
	/** Ranks from anatomy. */
	readonly rank?: Purposes;
};

export function definePurposes(purposes: PurposesDraft): PurposesDraft {
	return purposes;
}
