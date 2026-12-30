import {
	ANATOMY as A,
	FITS,
	GENERATED_HEADER,
	LO_HI_X_POSITIONS,
	PREFIXES as P,
	SIZE_POSITIONS,
} from '../const.js';
import type { ResolvedSystem } from '../resolve/index.js';
import { cssVar, name } from './format.js';

/** The hues on offer: the members of the colour group that `clrway` names. */
export function clrwaysOf({ input, groups }: ResolvedSystem): readonly string[] {
	return input.anatomy?.clrway === undefined ? [] : groups[input.anatomy.clrway]!;
}

/** Every variable a clrway class sets, with the colour it takes. */
function clrwayVariables(color: string): [string, string][] {
	return [
		[A.clrway, name(P.color, color)],
		...['non', ...LO_HI_X_POSITIONS].map((step): [string, string] => [
			name(A.clrway, P.alpha, step),
			name(P.color, color, P.alpha, step),
		]),
	];
}

function clrwayCss(color: string): string {
	const lines = clrwayVariables(color).map(([set, from]) => `\t--${set}: ${cssVar(from)};`);
	return `:where(.${A.clrway}--${color}) {\n${lines.join('\n')}\n}\n`;
}

/**
 * For browsers without the keywords after it. Firefox accepts `-moz-available` as a height but
 * does nothing with it, and written later it would cancel the `-webkit-` one, which works there.
 */
const OLDEST_FILL = { width: '-moz-available', height: '100%' } as const;

/**
 * Not `flex: 1`: that acts on the parent's main axis, which a child can't know; in a column it
 * would stretch the height. An extrinsic axis stretches and may shrink, so siblings in a row
 * share it evenly. An intrinsic axis pins min = size = max, so no parent can move it.
 *
 * Limits: an extrinsic height has nothing to fill where the parent's height comes from its content.
 * In Firefox a column that sets `flex-grow` on its children still grows one with a content height
 * (`max-height: fit-content` does nothing there); one with a --fit-height holds.
 */
function fitCss(axis: 'x' | 'y', side: 'width' | 'height'): string {
	const own = `var(--${A.fit}-${side}, fit-content)`;
	return `@property --${A.fit}-${side} {
	syntax: '*';
	inherits: false;
}
:where(.${A.fit}-${axis}--intrinsic) {
	${side}: ${own};
	min-${side}: ${own};
	max-${side}: ${own};
}
:where(.${A.fit}-${axis}--extrinsic) {
	min-${side}: 0;
	${side}: ${OLDEST_FILL[side]};
	${side}: -webkit-fill-available;
	${side}: stretch;
}
`;
}

/** anatomy.css: the hue and fit classes. `:where()` keeps them weaker than any component rule. */
export function emitAnatomyCss(resolved: ResolvedSystem): string {
	return [
		GENERATED_HEADER,
		...clrwaysOf(resolved).map(clrwayCss),
		...(resolved.input.anatomy?.fit ? [fitCss('x', 'width'), fitCss('y', 'height')] : []),
	].join('');
}

const FIT_CLASSES_DOC = `/**
 * The fit classes for a component: \`fitX\` / \`fitY\` win, then \`fit\`, then its default.
 * fitClasses({ fit, fitX, fitY }, { x: 'intrinsic', y: 'intrinsic' })
 */`;

/** anatomy.js: the choices on offer, and fitClasses(). */
export function emitAnatomyJs(resolved: ResolvedSystem): string {
	const { rank = [], fit } = resolved.input.anatomy ?? {};
	return `${GENERATED_HEADER}export const ranks = ${JSON.stringify(rank)};
export const clrways = ${JSON.stringify(clrwaysOf(resolved))};
export const sizes = ${JSON.stringify(SIZE_POSITIONS)};
${
	fit
		? `
${FIT_CLASSES_DOC}
export function fitClasses(props, defaults) {
	const x = props.fitX ?? props.fit ?? defaults.x;
	const y = props.fitY ?? props.fit ?? defaults.y;
	return \`${A.fit}-x--\${x} ${A.fit}-y--\${y}\`;
}
`
		: ''
}`;
}

export function emitAnatomyTypes(resolved: ResolvedSystem): string {
	const { rank = [], fit } = resolved.input.anatomy ?? {};
	const tuple = (values: readonly string[]) =>
		`readonly [${values.map((value) => JSON.stringify(value)).join(', ')}]`;
	return `${GENERATED_HEADER}export declare const ranks: ${tuple(rank)};
export declare const clrways: ${tuple(clrwaysOf(resolved))};
export declare const sizes: ${tuple(SIZE_POSITIONS)};

/** How loud, strongest first. A component narrows it to what it draws: \`Extract<Rank, 'pri' | 'duo'>\`. */
export type Rank = (typeof ranks)[number];
/** Which hue, whatever the rank. */
export type Clrway = (typeof clrways)[number];
export type Size = (typeof sizes)[number];
${
	fit
		? `
/** Who sizes it: its content (intrinsic) or its parent (extrinsic). */
export type Fit = ${FITS.map((value) => JSON.stringify(value)).join(' | ')};
/** \`fit\` sets both axes; \`fitX\` and \`fitY\` override it. */
export interface FitProps {
	fit?: Fit;
	fitX?: Fit;
	fitY?: Fit;
}

${FIT_CLASSES_DOC}
export declare function fitClasses(
	props: FitProps,
	defaults: { readonly x: Fit; readonly y: Fit }
): string;
`
		: ''
}`;
}
