import type { FONT_CATEGORIES } from '../const.js';
import type { ModeCatalogue, ModesCheck } from './axes.js';

// ---- Font size ----

type FontSizeCalibration = { readonly min: number; readonly start: number; readonly step: number };

/** --fs-min, then --fs-n = start + step × (n − 1) for n = 1…count. */
type FontSizeDraft = FontSizeCalibration & {
	readonly unit: string;
	readonly count: number;
	readonly modes?: ModeCatalogue<Partial<FontSizeCalibration & { readonly unit: string }>>;
};

export function defineFontSize<const T extends FontSizeDraft>(fontSize: T & ModesCheck<T>): T {
	return fontSize;
}

// ---- Fonts ----

/**
 * With `files` (paths from the config's folder): TFS inspects, checks, prepares and loads.
 * Name only: TFS writes the name.
 */
type FontsDraft = Record<
	string,
	| {
			readonly files: readonly string[];
			readonly category: (typeof FONT_CATEGORIES)[number];
			readonly name?: string;
			readonly display?: 'auto' | 'block' | 'swap' | 'fallback' | 'optional';
	  }
	| { readonly name: string; readonly fallbacks: readonly string[]; readonly files?: never }
>;

export function defineFonts<const T extends FontsDraft>(fonts: T): T {
	return fonts;
}
