import type { S_L_POSITIONS } from '../const.js';
import type { ModeCatalogue, ModesCheck } from './axes.js';

type SpacingCalibration = { readonly min: number; readonly step: number };

type SpacingRef = 'min' | number;

/**
 * A named range of Spacing positions, symmetric around the required `base`:
 * base · s/base/l · min/base/max · min/s/base/l/max.
 */
type SpacingRangeSizes = { readonly base: SpacingRef } & (
	{ readonly s?: never; readonly l?: never } | { readonly s: SpacingRef; readonly l: SpacingRef }
) &
	(
		| { readonly min?: never; readonly max?: never }
		| { readonly min: SpacingRef; readonly max: SpacingRef }
	);

/**
 * --sp-min, then --sp-n = step × n for n = 1…count.
 * `ranges` name your own ladders of positions (`'ctl-h'` → --sp-ctl-h-s, --sp-ctl-h, …);
 * they follow Spacing through modes.
 */
type SpacingDraft = SpacingCalibration & {
	readonly unit: string;
	readonly count: number;
	readonly ranges?: Readonly<Record<string, SpacingRangeSizes>>;
	readonly modes?: ModeCatalogue<Partial<SpacingCalibration>>;
};

/** Four positions, each `'min'` or a numbered Spacing position. */
type SpacingRange = Readonly<Record<(typeof S_L_POSITIONS)[number], SpacingRef>>;

export type SpacingRangeDraft = SpacingRange & {
	readonly modes?: ModeCatalogue<Partial<SpacingRange>>;
};

export function defineSpacing<const T extends SpacingDraft>(spacing: T & ModesCheck<T>): T {
	return spacing;
}

export function defineGap<const T extends SpacingRangeDraft>(gap: T & ModesCheck<T>): T {
	return gap;
}
