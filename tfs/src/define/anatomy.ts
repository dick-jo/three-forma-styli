import type { ColorGroupName } from './color.js';

type AnatomyDraft = {
	/** How loud a component is, strongest first: `.rank--{x}`. */
	readonly rank?: readonly [string, ...string[]];
	/** Which hue it takes: the colour group on offer as `.clrway--{x}`, read as --clrway. */
	readonly clrway?: ColorGroupName;
	/** Who sizes it on each axis: `.fit-x--intrinsic` (itself) or `.fit-x--extrinsic` (its parent). */
	readonly fit?: boolean;
};

/**
 * The choices every component shares. TFS writes the classes for clrway and fit, and the
 * types for all of them; what a rank or size looks like stays in each component.
 */
export function defineAnatomy<const T extends AnatomyDraft>(anatomy: T): T {
	return anatomy;
}
