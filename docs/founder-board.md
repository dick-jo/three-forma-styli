# TFS Founder Board

The current product decisions for Three Forma Styli (TFS). Decisions only; the
reasoning and history live in git (tag `pre-v05-cleanup` holds the long-form record).
Change this file when the founder rules; do not append history.

## What TFS is

A designer's opinionated shorthand. Author deliberate values once, derive the
repetitive scales, keep stray colours and measurements out of the product, and emit
framework-neutral CSS and exact TypeScript types. Small, complete and dependable
beats general-purpose. Readable authoring files are the primary product.

- Consistency across domains is a requirement. Reuse the same shapes and names;
  differences need a real design reason.
- TFS does not know application components (Button, Text). Apps own components,
  HTML semantics and which mode is active.
- **TFS owns kinds and their laws; the author owns names and values; the standard
  theme owns the defaults** (the opinionated, orthodox way). A kind is built in only
  if it has a law TFS can check or a value TFS can derive.
- One property per position is a foundation (spacing, gap, a spacing range); several
  properties per position is a role (text roles). Roles reference foundations, never
  the reverse.
- Invalid or ambiguous input fails, misspelled fields included; nothing is silently
  repaired or ignored.
- Rebuilding must not change how an existing design looks: real values are ported
  as-is. Example numbers in tests and docs are illustrative.

## Vocabulary

| Term       | Meaning                                                   |
| ---------- | --------------------------------------------------------- |
| Family     | A design concern, one authoring file (color, typography)  |
| Domain     | One kind of decision in a family (alpha, gap, font size)  |
| Identity   | An authored name (`pri`, `label`)                         |
| Reference  | One domain using another's identity (gap → spacing)       |
| Scale      | Ordered values available together (`--sp-*`, `--fs-*`)    |
| Range      | Ordered choices owned by one identity (a role's sizes)    |
| Position   | A place in a scale or range (`min`, `lo`, `3`)            |
| Group      | A named selection of identities                           |
| Axis       | An independently switchable condition (scheme, size)      |
| Mode       | One choice on an axis (dark, light, s)                    |
| Constraint | An optional authored rule checked as values change        |
| Theme      | A whole skin: every family's values for one site or brand |

A colour theme is only its palette (runtime colour themes, below). Light and dark are
modes of the `scheme` axis, not themes.

Standard themes use the identity vocabulary `neu / pri / duo / tri / tet / pen`
(neutral, then first to fifth accent) where those identities apply. Custom
identities are always allowed. No preset or alias registry.

### Position patterns

| Positions                           | Used by                    | Completeness                                         |
| ----------------------------------- | -------------------------- | ---------------------------------------------------- |
| `min / 1 / 2 / … / n`               | Spacing, Font size         | generated from inputs                                |
| `min / s / l / max`                 | Gap, Radius, Clamp         | all four                                             |
| `min / lo / hi / max`               | Time, Shadow; role weights | all four; weights: endpoints, middles optional       |
| `min / lo-x / lo / hi / hi-x / max` | Alpha, Layers              | all six; Alpha adds a fixed `non: 0`                 |
| `min / s / base / l / max`          | Role sizes, Spacing ranges | `base` required; symmetric: `min` ⇔ `max`, `s` ⇔ `l` |

Each pattern is defined once in code and reused by types, checks, output and Workbench.

**`base` is dropped from a name only when what is left still names one thing:**
`--clr-pri`, `--text-label`, `--sp-ctl-h`, `--bdw`. A family of several values never has a
bare name (no `--gap`, `--sp`, `--z`). Only sized positions have a `base`.

## Authoring conventions

- One file per family, one `defineX({...})` call per domain, in folders by tier:

  ```text
  tfs.config.ts        assembly
  axes.ts              axes and modes; registration, not a foundation
  foundations/         one property per position
    color.ts           alpha + colours
    spacing.ts         spacing + ranges + gap
    border.ts          radius + width
    clamp.ts           content widths
    shadow.ts
    layers.ts          stacking order (z-index)
    motion.ts          time + easing
    typography.ts      font size + fonts
  roles/               several properties per position
    text.ts            text roles
  anatomy.ts           the choices every component shares
  purposes.ts          what each chosen name is for
  fonts/               font files; paths start from the config's folder
  ```

  The folders are the standard theme's convention. TFS reads only what
  `tfs.config.ts` imports, so a project may lay its files out differently.

- `defineX()` helpers check names inside the file and against other files
  (colours, fonts, axes, modes) while typing, through `Register` in `tfs.config.ts`.
- **Unnamed ordinary scale.** Where a domain can have several scales, the ordinary
  one sits unnamed at the top level and gets short token names; named extras go in
  `scales` / `ranges` and include their name. No `defaultScale` / `defaultRange`.
- **No hidden fallbacks.** A property lives in one place: on the owner (same for
  everything) or on each entry (stated every time).
- Helpers may remove repetition but return plain data; resolved values stay
  inspectable.

## Axes and modes

- `axes.ts` registers each axis, its modes and its HTML attribute
  (e.g. `data-scheme-mode`, `data-size-mode`).
- Top-level values are the complete ordinary set. `modes: { axis: { mode: {...} } }`
  supplies only changes. A mode cannot add identities or change what exists
  (counts, names, weights on offer), only values.
- The app sets the attribute. With nothing set, ordinary values apply. Selecting a
  mode with no changes restores ordinary values, even inside another mode.
  Unmarked descendants inherit.
- A mode may also have a media query:
  `activation: { attribute, media: { light: '(prefers-color-scheme: light)' } }`. It applies while `<html>` names no mode of that axis;
  a named mode always wins; if several match, the last listed wins. Off in the standard
  theme. Queries are checked down to the feature name.
- Each complete value is controlled by at most one axis. No combined-mode syntax.
- References follow upstream changes automatically (Shadow follows Color, Gap
  follows Spacing, roles follow Font size). Correct CSS in nested scopes is TFS's job.
- Whole Color swatches and whole Shadow layer lists are replaced, never merged.

## Themes

One design system, several looks, chosen when a site is built (a mode is chosen in the
browser). Each theme is its own config beside `tfs.config.ts`:

```ts
defineConfig({
	extends: base,
	system: { colors, fonts },
	output: { directory: './generated/alice' },
});
```

- `extends` takes the other config. Each `system` entry replaces the base's whole entry,
  never merged inside; `runtime` carries over; `output` is always the theme's own.
- A theme changes values, never names: names, counts, sizes, weights and styles on offer,
  mode attributes and which modes have a media query must match the base exactly, or the
  build fails. Unlike a mode, it may change fonts.
- One config per site, not a `themes` list in one file: each site builds only its own.

## Purposes and the guide

- `purposes.ts` says what each name the author chose is for, in one line, written while designing
  and reviewed like any value. TFS words the names it owns.
- Every build arranges them into `generated/guide.md` and into comments in `tokens.css`. No AI runs
  in a build. The guide lists every token, so an agent need not open `tokens.css`; a test holds
  it to that.
- A purpose for a name that doesn't exist fails. A name without one is mentioned, never guessed.
- TFS does not edit an app's `AGENTS.md`; `tfs init` prints the one line to add.

## Anatomy

```ts
defineAnatomy({ rank: ['pri', 'duo', 'tri', 'tet', 'pen'], clrway: 'colorways', fit: true });
```

- The choices every component shares, as classes on its root. TFS owns the choices and their classes;
  what a rank or size looks like stays in the component.
- **rank:** how loud, strongest first. The author names them.
- **clrway:** which hue, from one colour group. `.clrway--{x}` sets `--clrway` and `--clrway-a-*`, and
  ranks use only those, so ranks and hues add up instead of multiplying.
- **size:** always `min s base l max`, so there is nothing to author.
- **fit:** who sizes it on each axis, its content (`intrinsic`) or its parent (`extrinsic`). A
  component with its own fixed size sets `--fit-width` / `--fit-height`.
- Every rule is `:where()`, so any component rule wins. Fit is proven in 8 parent layouts, both axes.
- A theme offers the same ranks, hues and fit as its base.

## Domains

### Alpha (`color.ts`)

```ts
defineAlpha({
  values: { min, 'lo-x', lo, hi, 'hi-x', max },    // → --a-min … --a-max
  scales: { pri: { values: {...} } },              // → --a-pri-*
})
```

Six values strictly increase, `max < 1`; `--a-non: 0` is fixed.
`deriveAlphaScale({ distribution: 'linear', ... })` is optional sugar.

### Color (`color.ts`)

```ts
defineColors({
  tokens: { bg: oklch(...), pri: oklch(...), ... },   // → --clr-pri, --clr-pri-a-lo …
  polarity: 'negative',
  groups: { accents: { identities: ['pri', 'duo'] }, net: { match: { prefix: 'net-' } } },
  constraints: { luminance: { minimumLuminanceDelta, backgroundColors, foregroundColors } },
  modes: { scheme: { light: { tokens: {...}, polarity: 'positive' } } },
})
```

- Every colour gets an alpha ramp from the ordinary Alpha scale.
- `polarity` is optional: negative = lighter foregrounds, positive = darker.
  `tokens.css` sets `color-scheme` from it (negative → `dark`, positive → `light`) on
  `:root` and on every mode of the axis that changes polarity (`normal` where a mode
  has none), so `light-dark()` and native controls follow the nearest palette.
- Groups resolve at build time to exact literal lists and exact TypeScript types,
  including prefix groups. They add no CSS. Groups exist for Color only until
  another domain has a real need.
- The luminance constraint measures OKLCH L separation (not WCAG contrast). It gives
  feedback while authoring; it does not block edits or correct colours.

### Runtime colour themes (`three-forma-styli/runtime`)

- Configured at `project.runtime.colorThemes`; for customer palettes at runtime.
- Exact input validation; each customer palette supplies its own polarity.
  The result carries `colorScheme` for it; set it on the element that gets
  `customProperties`.
- No rule configured → `luminance: null`. Enforcing without a rule is a
  configuration error. No ignored `enforce` metadata.
- Configured as `runtime: { colorThemes: { colors: [...] } }` in `tfs.config.ts`:
  the colours customers may set. Every colour the contrast rule names must be
  included. Generated `./color-theme` carries those colours, the alpha steps, the
  rule and every built-in palette per scheme mode (replacing 0.4.0's
  `runtime-color-theme` and `native-color-modes`). Payloads are exact: polarity
  plus exactly those colours, channels in range; native OKLCH output identical
  to `tokens.css`.

### Spacing and Gap (`spacing.ts`)

```ts
defineSpacing({ unit: 'px', min: 4, step: 8, count: 12, modes: {...} })   // --sp-min, --sp-n = step × n
defineGap({ min: 'min', s: 1, l: 3, max: 6 })                            // --gap-*
```

- Finite `step > 0`, `0 <= min < step`, positive integer `count`. Unit and count
  shared across modes; modes change `min` / `step`.
- Gap positions reference Spacing (`'min'` or an existing number), strictly
  increasing, and follow Spacing through modes.
- No `--sp-max`, unsuffixed `--sp`, or `--gap`.

**Spacing ranges:** your own named ladders of Spacing positions.

```ts
defineSpacing({ ..., ranges: { 'ctl-h': { min: 3, s: 4, base: 5, l: 6, max: 7 } } })
// → --sp-ctl-h-min, --sp-ctl-h-s, --sp-ctl-h, --sp-ctl-h-l, --sp-ctl-h-max
```

- TFS knows "a named range of Spacing positions"; the author names and shapes it.
  The standard theme ships `ctl-h`: control heights shared by buttons, inputs and
  selects, with chips and tags on the low rungs.
- Sized positions, symmetric around `base`. References as Gap, strictly increasing.
- Picks are fixed (modes cannot change them); values follow Spacing through modes.
- **A range lives with the scale it picks from.** Anything that picks from more than
  one scale is not a range.
- Ranges are only as fine as the grid: 36px controls need a 4px step.

### Border (`border.ts`)

```ts
defineBorder({ radius: { min: 'min', s: 1, l: 2, max: 3 }, width: { unit: 'px', value: 1 } });
```

Radius references Spacing like Gap (`--bdr-*`). Width is one non-negative scalar
(`--bdw`), zero allowed.

### Clamp (`clamp.ts`)

```ts
defineClamp({ unit: 'px', min: 640, s: 960, l: 1200, max: 1600 }); // → --clamp-min … --clamp-max
```

- The widest a block of content may get: `width: min(100%, var(--clamp-l))`. The name says what it
  does, not where (no `page` or `content`): the same width serves a page, a section or a dialog.
- Own lengths, not Spacing positions. Positive, strictly increasing. Modes cannot change them.

### Shadow (`shadow.ts`)

```ts
defineShadows({
  unit: 'px',
  directions: ['down', 'up', 'left', 'right'],         // → --shd-down-* … --shd-right-*
  min: [{ offset: 1, blur: 2, color }], lo: [...], hi: [...], max: [...],
  ranges: { inset: {...}, ...shadowsForColors({ prefix: 'glow', colors, range }) },
})
```

- Each position is a non-empty layer list: `blur, color: { color, alpha? }`,
  optional `spread`, `inset`, plus its offset. Blur >= 0; spread may be negative.
- **Fixed sets** give each layer `x, y` (screen offset; may be negative).
- **Directional sets** list `directions` (any of down, up, left, right) and give each
  layer `offset` (>= 0): how far it falls along each direction. `x` shifts down/up
  sideways and `y` shifts left/right (default 0); a set without left/right may not
  give `y`, one without down/up may not give `x`. Every name states its direction:
  `--shd-{direction}-*`, `--shd-{name}-{direction}-*`. No unnamed "down" default.
- A set is one kind; `offset` without `directions` (or the reverse) fails the build,
  as do two sets that would share a name. Modes change layers, never directions.
- Named ranges emit `--shd-{name}-*`. A project may have only named ranges.
- `shadowsForColors` copies one design per Color (`glow-pri`, `glow-duo`).
- The app chooses `box-shadow` vs `text-shadow`. No classes, no none-token.

### Layers (`layers.ts`)

```ts
defineLayers({ min: -1, 'lo-x': 1, lo: 2, hi: 4, 'hi-x': 6, max: 12 }); // → --z-min … --z-max
```

- Stacking order within the page. Positions say how high, never what for (no
  `--z-sticky`), like Shadow; a component that needs a meaning names it locally.
- The page is 0 and has no token: it needs no `z-index`, `auto` undoes a layer, and
  `isolation: isolate` contains a component's own layers.
- `min` is -1, the only position behind the page. The rest are whole numbers from 1 to 12,
  strictly increasing. Modes cannot change them.
- The browser's top layer (`showModal()`, `popover`) sits above all of these and needs none.

### Time and Easing (`motion.ts`)

```ts
defineTime({ unit: 'ms', values: { min, lo, hi, max }, scales: { anim: {...} } })  // --t-*, --t-anim-*
defineEasings({ neu: cubicBezier(...), duo: linear(), tri: linear([[0,0], ...]) })  // --ease-*
```

- Time: four strictly increasing values per scale, `ms` or `s`. Any Time token
  serves duration or delay.
- Easing: cubic Bézier and Linear points only, plain data. No Steps, no bounce
  type, no easing dependency.
  `cubicBezier(x1, y1, x2, y2)` → `{ type: 'cubicBezier', value: [x1, y1, x2, y2] }`.
  `linear(points)` → `{ type: 'linear', value: [[input, output], ...] }`; inputs
  ordered, equal inputs allowed (jumps), outputs may overshoot; `linear()` is the
  constant-speed identity. CSS strings are output only.
- Motion composites are deferred (not in this overhaul).

### Typography (`typography.ts`)

**Font size**

```ts
defineFontSize({ unit: 'rem', min: 0.625, start: 0.75, step: 0.125, count: 12, modes: {...} })
```

`--fs-n = start + step × (n − 1)`; finite, `0 < min < start`, `step > 0`,
positive integer count. `count` shared; modes change `min`, `start`, `step`, `unit`.

**Fonts** — two kinds, told apart by `files`:

```ts
defineFonts({
	mono: { files: ['./JetBrainsMono.ttf', './JetBrainsMono-Italic.ttf'], category: 'mono' },
	system: { name: 'system-ui', fallbacks: ['sans-serif'] },
});
```

- With `files`: TFS reads family/styles/weights, checks roles against them, writes
  each file as WOFF2 slices by Unicode range (FontTools), emits `@font-face` and
  size-matched fallback faces. Optional `name` overrides the CSS family,
  optional `display`.
- Slices: Google Fonts' subsets and ranges (`latin`, `latin-ext`, `vietnamese`,
  `greek`, `greek-ext`, `cyrillic`, `cyrillic-ext`, `math`, `symbols`) and `other`
  (everything else the file covers), each its own `@font-face` with `unicode-range`,
  so a page downloads only the slices its characters need. Only slices the file has
  characters for are written. Variable axes and every layout
  feature are kept; no character is dropped.
- Fallback faces (sans and mono): a local Arial or Courier New scaled to the real
  font with Fontpie's formula, measured against the text each role renders: its
  case (uppercase roles measure capitals), its weights, kerning as browsers apply
  it, and for fonts with an `opsz` axis the optical size at the role's base size.
  Roles that measure alike share one family (`Geist fallback`); others get their
  own (`Geist caps fallback`, `Inter opsz 20 fallback`). Each role's
  `font-family` token names its own family.
- Name only: TFS writes the family name; the OS, app or a font service loads it;
  nothing is checked.
- Font licensing is outside TFS: no licence fields, attestations or permission gates.

### Text roles (`roles/text.ts`)

`defineTextRoles({ label: {...}, prose: {...} })`. Named for the role, not `Text`: that is
an app's component. Each role:

```ts
label: {
  font: 'mono',
  textTransform: 'uppercase',                          // role-wide
  weights: { min: 400, lo: 500, hi: 600, max: 700 },   // or one number: weights: 400
  styles: ['normal', 'italic'],                         // omitted → normal
  sizes: {
    s:    { fontSize: 1, weight: 'lo', lineHeight: 1.25, letterSpacing: 0.015 },
    base: { fontSize: 2, weight: 'lo', lineHeight: 1.2,  letterSpacing: 0.01 },
    l:    { fontSize: 3, weight: 'lo', lineHeight: 1.15, letterSpacing: 0.005 },
  },
  modes: { size: { s: { sizes: { base: { lineHeight: 1.1 } } } } },
}
```

- Role-wide: `font`, `textTransform`, `styles`, `weights`. Per size, stated every
  time: `fontSize` (a Font size position), `weight`, `lineHeight` (unitless),
  `letterSpacing` (em).
- Weights: one number (role-wide, emitted as that number) or increasing
  `min / lo / hi / max` with real endpoints; omitted middles are not offered.
- Every listed style is offered in every role weight, checked against font files.
- Role modes change size values only; never font, weights, styles or sizes.
- No variants. A recurring named look is another role (`label-loud`).
- Resolution: size → explicit style/weight choice.

## Outputs

A build replaces and removes only files TFS writes. Anything else in the output folder is
left alone.

**CSS**

- `tokens.css`: all variables, `:root` plus one block per mode, with references
  re-bound inside mode blocks.
- Per role size: granular tokens (`--text-label-s-font-size`, …,
  `--text-label-font-weight-max`) plus a whole-row `font` token
  (`--text-label-s`). Letter-spacing and text-transform stay separate.
- **Classes only where one variable cannot do the job in one line.** That is
  typography only: `text--label-s` (size row), `text--label-style-italic`,
  `text--label-weight-max`, global and CSS Modules. No other classes.
- `@font-face` per Unicode slice and fallback faces for file fonts.
- Token names must not collide; the build rejects collisions.

**TypeScript** (generated, dependency-free ESM + `.d.ts`)

- `./tokens`: identity names per domain, exact group types
  (`ColorGroup<'accents'>`), and `var()` helpers.
- `./typography`: typed selection → class names
  (`{ role: 'label', size: 's', weight: 'max', fontStyle: 'italic' }`).
- `./fonts` (`fonts.js`): `fontFiles[font][face][slice]`, each slice's URL via
  `new URL(…, import.meta.url)`, so bundlers emit the same file the CSS uses. For
  preloading: `fontFiles.inter['normal-100-900'].latin`. Verified in production
  builds of Next.js (Turbopack and webpack) and Vite in the browser. Vite's
  server-side rendering returns `file:` URLs (a Vite limitation), so SvelteKit
  preloads through its own `preload` option instead (README).
- No full resolved-value dump for apps; detailed data is for Workbench only.
- Public colour types are structural (no Culori types required by consumers).

**Figma** — `output.figma` writes `generated/figma.json`; the TFS Token Sync plugin (`figma-plugin/`, a Figma development plugin) applies it. Variables: one collection per axis with the chosen modes, plus `base`; references become aliases; colours converted OKLCH → sRGB. Text and shadows become styles bound to those variables. Name-matched, never deletes; stale items reported.

- The author chooses which modes carry through (plan limit: 4 modes per collection).
- Unsupported values (e.g. easing) are left out and listed.
- **Shadows and text styles are Figma styles, not variables.** Variables cover
  colours, numbers and strings only.

## Workflow

Where the design system lives is the consumer's choice. TFS writes one output
folder (`generated/`) and never edits the host `package.json`. Both setups are
first-class: **its own package** (several apps share one system; the author writes
the `exports` block once) and **a folder inside one app** (imported by path).
`generated/` is committed to git: apps build without running TFS or FontTools,
design changes are visible in review, and `tfs check` catches forgotten rebuilds.

1. Author the family files and `tfs.config.ts`.
2. Run `tfs dev` once. It opens Workbench and watches files and fonts.
3. On save: TypeScript has already checked names and shapes; TFS checks numbers
   and font files, updates Workbench, and writes output. An invalid edit reports
   errors and keeps the last valid output.
4. Adding font files shows their styles and weights before roles are finished.
5. `tfs build` repeats every check for final output; `tfs check` fails CI when
   committed output is stale. `tfs fonts inspect <files>` works standalone.
6. Apps consume generated CSS/TS only. FontTools runs during TFS generation,
   never during an app's own typecheck or build.

## Architecture

```text
tfs/            the one npm package: three-forma-styli
  src/define/   defineX() helpers and authoring types, one file per family
  src/resolve/  checks and mode resolution, one file per family
  src/emit/     CSS, ./tokens, ./typography, Workbench data
  src/fonts/    inspection, Unicode slices, conversion, fallback metrics
  src/session/  tfs dev, build, check
  src/runtime/  three-forma-styli/runtime: OKLCH, luminance, customer colour themes
  src/stylelint/ three-forma-styli/stylelint: lint rules for apps
                (small, no dependencies)
  themes/standard/
  tests/        including the everything-project fixture
workbench/      UI; reads the data file TFS writes, nothing else
figma-plugin/   TFS Token Sync; reads generated/figma.json, nothing else
```

- Entry points: `three-forma-styli` (authoring), `three-forma-styli/runtime`
  (apps), `tfs` CLI.
- The standard theme is the readable example. The everything-project is a test.
- Workbench stays largely as-is; no product-design pass in this overhaul.
