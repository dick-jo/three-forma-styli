# three-forma-styli

A designer's opinionated shorthand for design systems. Write a few readable
TypeScript files of deliberate choices (colour, spacing, type, shadow, motion);
TFS derives the scales and writes framework-neutral CSS variables, typography
classes and exact TypeScript types for your app.

## Start

Inside an app (npm shown; pnpm and yarn work the same):

```sh
npm install -D three-forma-styli
npx tfs init     # creates ./design-system/ from the standard theme
npx tfs dev      # builds design-system/generated/, serves Workbench, rebuilds on save
```

The app imports `design-system/generated/styles.css` once. For a design system
that is its own project, run `npx tfs init .` inside that project instead.

## Commands

| Command                      | Does                                                                                   |
| ---------------------------- | -------------------------------------------------------------------------------------- |
| `tfs init [dir]`             | start a design system (default `./design-system`; `.` = this folder)                   |
| `tfs dev [dir]`              | build, serve Workbench, rebuild on every save; invalid edits keep the last good output |
| `tfs build [dir]`            | run every check, then write `generated/`                                               |
| `tfs check [dir]`            | fail if `generated/` is out of date (for CI)                                           |
| `tfs fonts inspect <files…>` | show what font files offer                                                             |

`tfs dev`, `build` and `check` also take one config file, for themes (below). A build
replaces and removes only the files TFS writes; anything else in the folder is left alone.

## Several sites, one design system

One template, a different look per site: give each site a theme, a small config beside
`tfs.config.ts` holding only what differs.

```ts
// design-system/alice.config.ts
import { defineColors, defineConfig, defineFonts, oklch } from 'three-forma-styli';
import base from './tfs.config.js';

const { colors, fonts } = base.system;
const { light } = colors.modes.scheme;

export default defineConfig({
	extends: base,
	system: {
		colors: defineColors({
			...colors,
			tokens: { ...colors.tokens, pri: oklch(0.78, 0.15, 150) },
			modes: {
				scheme: { light: { ...light, tokens: { ...light.tokens, pri: oklch(0.45, 0.15, 150) } } },
			},
		}),
		fonts: defineFonts({ ...fonts, sans: { name: 'Georgia', fallbacks: ['serif'] } }),
	},
	output: { directory: './generated/alice' },
});
```

```sh
npx tfs dev design-system/alice.config.ts      # preview one site
npx tfs build design-system/alice.config.ts    # in that site's build
```

That site imports `design-system/generated/alice/styles.css`; the template never changes.

- Each `system` entry replaces the base's **whole** entry. Spread the base's (as above) to
  change part of it, modes included.
- A theme changes values, never names. A missing or misspelled colour, a role without a size
  the base has, or a different `count` fails the build.

## Coding agents

Every build writes `generated/guide.md`: each name in your system, its values and what it is for,
short enough to read before every styling task. Add one line to your app's `AGENTS.md` (and to
`CLAUDE.md`, unless it imports `AGENTS.md`):

```md
Before styling anything, read design-system/generated/guide.md. Use only the names it lists.
```

TFS words the names it owns, such as gap and layers. The ones you choose are worded in `purposes.ts`:

```ts
export const purposes = definePurposes({
	colors: { ev: 'surfaces raised off the page: cards, menus' },
	spacing: { 'ctl-h': 'shared height for anything that can sit in a row with a button' },
});
```

- The standard theme comes with its purposes written. Write a line only when you add a name.
- A name without one still builds: the build mentions it, and the guide says it is unknown.
- Themes inherit them. The same lines appear as comments in `tokens.css`.

## Components

`anatomy.ts` names the choices every component shares:

```ts
export const anatomy = defineAnatomy({
	rank: ['pri', 'duo', 'tri', 'tet', 'pen'], // how loud, strongest first
	clrway: 'colorways', // which hue: a colour group from color.ts
	fit: true, // who sizes it, per axis: itself (intrinsic) or its parent (extrinsic)
});
```

| Class                          | Styled by                                                               |
| ------------------------------ | ----------------------------------------------------------------------- |
| `rank--duo`, `size--s`         | each component; sizes are always `min s base l max`                     |
| `clrway--neg`                  | TFS: sets `--clrway` and its faded steps, `--clrway-a-min` and so on    |
| `fit-x--extrinsic`, `fit-y--…` | TFS: fills the parent on that axis, or keeps its own size (`intrinsic`) |

Ranks use `--clrway`, never a named colour, so any rank works in any hue:

```svelte
<script lang="ts">
	import { fitClasses, type Clrway, type FitProps, type Rank } from '$design/anatomy.js';

	type Props = FitProps & { rank?: Extract<Rank, 'pri' | 'duo'>; clrway?: Clrway };
	let { rank = 'pri', clrway = 'neu', fit, fitX, fitY }: Props = $props();
</script>

<button
	class={[
		'button',
		`rank--${rank}`,
		`clrway--${clrway}`,
		fitClasses({ fit, fitX, fitY }, { x: 'intrinsic', y: 'intrinsic' }),
	]}>…</button
>

<style>
	.button {
		--fit-height: var(--sp-ctl-h); /* its own height, when intrinsic */
		color: var(--clr-bg);
		background-color: var(--clrway);

		&.rank--duo {
			color: var(--clrway);
			background-color: var(--clrway-a-min);
		}
	}
</style>
```

- Always give a component one clrway class: `--clrway` is inherited, so its icon and text follow it.
- A mode set on an element inside a component does not change that component's `--clrway`.
- These rules have no specificity, so anything a component writes itself wins.

## Linting

[Stylelint](https://stylelint.io) can hold people and agents to the design system:
`npm i -D stylelint stylelint-order`, then

```js
// stylelint.config.mjs
export default {
	extends: 'three-forma-styli/stylelint',
	referenceFiles: ['design-system/generated/*.css'],
};
```

| Reports                                                          | `--fix` |
| ---------------------------------------------------------------- | ------- |
| a variable that doesn't exist, or a fallback on one that does    |         |
| hex and named colours                                            |         |
| `--sp-*` used for gap, padding or margin                         |         |
| a transition that doesn't name its properties                    |         |
| properties out of order: box, layout, background, border, text … | yes     |
| blocks out of order: variables, properties, states, children     |         |

- Block order is never fixed for you: moving `:hover` past `:active` would change which one wins.
- A variable set from markup (`style="--loc-cols: 3"`) needs a default in the stylesheet.
- For `.svelte` files, also install `postcss-html` and add
  `overrides: [{ files: ['**/*.svelte'], customSyntax: 'postcss-html' }]`.

## Follow the visitor's settings

A mode can also switch by media query, with no JavaScript:

```ts
// axes.ts
scheme: {
	modes: ['dark', 'light'],
	activation: {
		attribute: 'data-scheme-mode',
		media: { light: '(prefers-color-scheme: light)' },
	},
},
size: {
	modes: ['regular', 's', 'l'],
	activation: { attribute: 'data-size-mode', media: { s: '(width < 40rem)' } },
},
```

| `<html>`                           | Mode                                                                     |
| ---------------------------------- | ------------------------------------------------------------------------ |
| `<html>`                           | the matching query's; ordinary values if none (the last wins if several) |
| `<html data-scheme-mode="dark">`   | dark, whatever the visitor's setting                                     |
| `<html data-scheme-mode="system">` | not a mode, so the same as no attribute                                  |

- For a light / dark / system toggle, set or remove the attribute on `<html>`. If the choice is
  stored, set it from an inline script in `<head>` so the page doesn't flash.
- A mode named on any other element still applies there.
- `axes.scheme.media.light` from `tokens.js` is the same query, for `matchMedia()`.
- A misspelled feature (`prefers-colour-scheme`) fails the build. A misspelled value is not caught.

## What an app gets

`generated/styles.css` (all CSS: tokens, fonts, typography and component classes),
`generated/tokens.d.ts` (exact names and group types, `cssVar()`),
`generated/typography.d.ts` (`typographyClassName()`), `generated/anatomy.js` (component
choices and `fitClasses()`), `generated/fonts.js`
(`fontFiles`: each font file's URL, for `<link rel="preload">`), and optional
`generated/color-theme.js` with `three-forma-styli/runtime` for customer themes.

With cascade layers (Tailwind, most component libraries), import it into a low one. CSS outside
any layer beats every layer, so without this the typography classes would override your components:

```css
@import '../design-system/generated/styles.css' layer(base);
```

`tokens.css` sets `color-scheme` from each palette's polarity, so `light-dark()`
and native controls follow the scheme. A customer theme's result carries the
matching `colorScheme`: set it on the element that gets its `customProperties`.

Font files are written as WOFF2 slices by Unicode range (Google Fonts' subsets:
`latin`, `latin-ext`, `greek`, `cyrillic`, `symbols` and so on, plus `other`), so
pages download only what their text needs. Preload the `latin` slice of the fonts
on your first screen: with `fontFiles` from `fonts.js` in Next.js or any
client-side code; in SvelteKit, which can't use it during server rendering, with
SvelteKit's own option in `hooks.server.ts`:

```ts
export const handle = ({ event, resolve }) =>
	resolve(event, {
		preload: ({ type, path }) =>
			type === 'js' || type === 'css' || (type === 'font' && /-latin(?!-ext)/.test(path)),
	});
```

Each role gets a fallback face sized to its own
text (case, weight, kerning, optical size), so text barely moves when the font
arrives. Needs [FontTools](https://github.com/fonttools/fonttools)
(`pip install fonttools brotli`) when a design system ships font files.
Requires Node 24+.

Upgrading: [CHANGELOG.md](https://github.com/dick-jo/three-forma-styli/blob/master/tfs/CHANGELOG.md).
Source and design decisions: https://github.com/dick-jo/three-forma-styli
