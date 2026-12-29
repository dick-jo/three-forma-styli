import type { S_L_POSITIONS, Sized } from '../const.js';
import type { ModeCatalogue, ModesCheck } from './axes.js';

type SpacingCalibration = { readonly min: number; readonly step: number };

type SpacingRef = 'min' | number;

/**
 * --sp-min, then --sp-n = step × n for n = 1…count.
 * `ranges` name your own ladders of positions (`'ctl-h'` → --sp-ctl-h-s, --sp-ctl-h, …);
 * they follow Spacing through modes.
 */
type SpacingDraft = SpacingCalibration & {
	readonly unit: string;
	readonly count: number;
	readonly ranges?: Readonly<Record<string, Sized<SpacingRef>>>;
	readonly modes?: ModeCatalogue<Partial<SpacingCalibration>>;
};

/** Gap and Radius: four positions, each `'min'` or a numbered Spacing position. */
type SpacingPicks = Readonly<Record<(typeof S_L_POSITIONS)[number], SpacingRef>>;

export type SpacingPicksDraft = SpacingPicks & {
	readonly modes?: ModeCatalogue<Partial<SpacingPicks>>;
};

export function defineSpacing<const T extends SpacingDraft>(spacing: T & ModesCheck<T>): T {
	return spacing;
}

export function defineGap<const T extends SpacingPicksDraft>(gap: T & ModesCheck<T>): T {
	return gap;
}
