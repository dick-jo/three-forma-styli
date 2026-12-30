// How an app uses the generated ./typography and ./tokens modules; typecheck proves the types.
import {
	fitClasses,
	type Clrway,
	type FitProps,
	type Rank,
	type Size,
} from './expected/anatomy.js';
import { axes, cssVar, type ColorGroup, type Mode } from './expected/tokens.js';
import { typographyClassName, type TypographySelection } from './expected/typography.js';

// ---- ./tokens ----

type Accent = ColorGroup<'accents'>;
export const accent: Accent = 'duo';
// @ts-expect-error neu is not an accent.
export const notAccent: Accent = 'neu';

export const light: Mode<'scheme'> = 'light';
// @ts-expect-error xl is not a size mode.
export const xl: Mode<'size'> = 'xl';
export const schemeAttribute: 'data-scheme-mode' = axes.scheme.attribute;
export const lightQuery: '(prefers-color-scheme: light)' = axes.scheme.media.light;

cssVar('clr-pri-a-lo');
cssVar('text-label-s');
// @ts-expect-error no such token.
cssVar('clr-pri-a-half');

// ---- ./anatomy ----

export type ButtonProps = FitProps & {
	rank?: Extract<Rank, 'pri' | 'duo'>;
	clrway?: Clrway;
	size?: Size;
};
export const button: ButtonProps = { rank: 'duo', clrway: 'pri', size: 'base', fitX: 'extrinsic' };
// @ts-expect-error tet is not one of this system's ranks.
export const rank: Rank = 'tet';
// @ts-expect-error neu is not in the group that clrway takes.
export const clrway: Clrway = 'neu';
fitClasses(button, { x: 'intrinsic', y: 'intrinsic' });
// @ts-expect-error a component states its default on both axes.
fitClasses(button, { x: 'intrinsic' });

// ---- ./typography ----

export const valid: TypographySelection[] = [
	{ role: 'label' },
	{ role: 'label', size: 's', weight: 'max', fontStyle: 'italic' },
	{ role: 'prose', size: 'max', fontStyle: 'italic' },
];

// @ts-expect-error heading offers only the normal style.
typographyClassName({ role: 'heading', fontStyle: 'italic' });
// @ts-expect-error label has no weight named bold.
typographyClassName({ role: 'label', weight: 'bold' });
// @ts-expect-error unknown role.
typographyClassName({ role: 'caption' });
