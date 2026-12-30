import { expect, it } from 'vitest';
import { mediaQueryProblem } from '../src/resolve/media.js';

it.each([
	'(prefers-color-scheme: light)',
	'(width < 40rem)',
	'(40rem > width)',
	'(20rem <= width < 40rem)',
	'(max-width: 39.99rem)',
	'(hover)',
	'print',
	'print, (prefers-color-scheme: light)',
	'only screen and (orientation: landscape) and (min-aspect-ratio: 16/9)',
	'not (hover)',
	'screen and not (hover: none)',
	'((width < 40rem) or (height < 30rem)) and (pointer: coarse)',
	'(width < calc(40rem + max(1px, 2px)))',
	'(Width < 40REM)',
])('%s is a media query', (query) => expect(mediaQueryProblem(query)).toBeUndefined());

it.each([
	'',
	undefined,
	'width < 40rem',
	'prefers-color-scheme: light',
	'(width < 40rem',
	'width < 40rem)',
	'()',
	'(40rem)',
	'(width < 40rem) (hover)',
	'(width < 40rem) and',
	'(width < 40rem) and (hover) or (pointer)',
	'(hover),',
	'screen or (hover)',
	'desktop',
	'@media (hover)',
	'(hover) { } :root',
	'(--narrow)',
	'(prefers-colour-scheme: light)',
])('%s is not', (query) => expect(mediaQueryProblem(query)).toMatch(/is not a media/));
