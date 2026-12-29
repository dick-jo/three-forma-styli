import { FONT_CATEGORIES } from '../const.js';
import type { FontInput, SpacingRef, SystemInput } from './input.js';
import type { Issues } from './issues.js';
import { allowedKeys, checkModes, selectedEntries, type Selection } from './modes.js';
import { checkFinite, checkIdentity, checkKeys, checkPositiveInteger, checkUnit } from './rules.js';

type FontSizeInput = NonNullable<SystemInput['fontSize']>;

const FONT_EXTENSIONS = /\.(woff2|woff|ttf|otf)$/i;

export type ResolvedFontSize = {
	readonly unit: string;
	readonly count: number;
	readonly min: number;
	readonly start: number;
	readonly step: number;
};

/** The value of a Font size position: `'min'` or n = start + step × (n − 1). */
export function fontSizeValue(fontSize: ResolvedFontSize, ref: SpacingRef): number {
	return ref === 'min' ? fontSize.min : fontSize.start + fontSize.step * (ref - 1);
}

// ---- Font size ----

export function checkFontSize(
	issues: Issues,
	fontSize: FontSizeInput,
	axes: SystemInput['axes']
): void {
	checkKeys(issues, 'fontSize', fontSize, ['unit', 'min', 'start', 'step', 'count', 'modes']);
	checkPositiveInteger(issues, 'fontSize.count', fontSize.count);
	checkModes(issues, 'fontSize', fontSize.modes, axes, (entry, path) =>
		allowedKeys(issues, path, entry, ['unit', 'min', 'start', 'step'])
	);
}

export function resolveFontSize(fontSize: FontSizeInput, selection: Selection): ResolvedFontSize {
	const { modes: _modes, ...ordinary } = fontSize;
	return Object.assign({}, ordinary, ...selectedEntries(fontSize.modes, selection));
}

export function checkResolvedFontSize(
	issues: Issues,
	fontSize: ResolvedFontSize,
	where: string
): void {
	checkUnit(issues, `fontSize.unit${where}`, fontSize.unit);
	const fields = (['min', 'start', 'step'] as const).every((field) =>
		checkFinite(issues, `fontSize.${field}${where}`, fontSize[field])
	);
	if (!fields) return;
	issues.check(
		fontSize.min > 0 && fontSize.min < fontSize.start,
		`fontSize.min${where}`,
		`must be greater than 0 and less than start ${fontSize.start} (got ${fontSize.min})`
	);
	issues.check(
		fontSize.step > 0,
		`fontSize.step${where}`,
		`must be greater than 0 (got ${fontSize.step})`
	);
}

// ---- Fonts ----

export function checkFonts(issues: Issues, fonts: Readonly<Record<string, FontInput>>): void {
	for (const [name, font] of Object.entries(fonts)) {
		const path = `fonts.${name}`;
		checkIdentity(issues, path, name);
		checkKeys(
			issues,
			path,
			font,
			font.files !== undefined ? ['files', 'category', 'name', 'display'] : ['name', 'fallbacks']
		);
		if (font.files !== undefined) {
			issues.check(font.files.length > 0, `${path}.files`, `needs at least one font file`);
			for (const file of font.files) {
				issues.check(
					FONT_EXTENSIONS.test(file),
					`${path}.files`,
					`"${file}" must be .woff2, .woff, .ttf or .otf`
				);
			}
			issues.check(
				(FONT_CATEGORIES as readonly string[]).includes(font.category),
				`${path}.category`,
				`must be sans, serif or mono`
			);
		} else {
			issues.check(
				typeof font.name === 'string' && font.name.length > 0,
				`${path}.name`,
				`is required when there are no files`
			);
		}
	}
}
