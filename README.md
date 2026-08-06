# Three-Forma-Styli

**TypeScript-first design-system generator with native OKLCH color support and explicit palette constraints**

Generate portable CSS, fonts, typed contracts, design-tool data, and review artifacts
from compact TypeScript-defined design systems. Built for deterministic handoff,
strict user-authored runtime themes, and ergonomic developer experience.

## Philosophy

1. **Luminance-First Design** - Explicit OKLCH-L separation controls palette hierarchy while hue and chroma remain flexible.
2. **Alpha-Based Variations** - Instead of generating solid color variants (blue-100, blue-200...), use alpha/transparency variants of base colors.
3. **Ergonomic Abstraction** - Limit choices to enforce consistency. Spacing scales, gap shortcuts, and semantic naming reduce decision fatigue.
4. **Runtime Theming** - CSS custom properties enable theme switching without page reload.

## Quick Start

```bash
# Run the published CLI once; the scaffold installs its own local copy
npx @three-forma-styli/cli init my-design-system
cd my-design-system

# Edit your theme files (with full TypeScript IntelliSense)
# Then generate the configured portable dist/ directory and prove it is current
npm run generate
npm run check

# A targeted single-file build can emit one format
tfs build ./index.ts --format dtcg --output tokens.json
```

For a co-located monorepo package instead of a standalone handoff:

```bash
npx @three-forma-styli/cli init design-system --workspace-package
cd design-system
npm run generate          # explicit authoring operation
npm run check             # fast types + committed package validation
npm run check:generated   # dedicated byte-for-byte CI proof
```

Display-P3 Figma files are supported explicitly. The selected color space must
match the target file profile:

```bash
tfs build ./index.ts --format figma-variables --color-space display-p3 --output figma.json
tfs figma-sync . --file-key "$FIGMA_FILE_KEY" --color-space display-p3
```

The sync command uses Figma's Variables REST API, which currently requires an
Enterprise organization, an eligible full seat, edit access, and a token with
both `file_variables:read` and `file_variables:write` scopes. Run with
`--dry-run` and a token for an exact remote diff. Tokenless dry runs preview
creation against an empty file. Sync defaults to non-destructive `merge`;
`--policy authoritative` can remove stale local modes/variables only after a
dry run is reviewed and live execution is explicitly confirmed with `--yes`.

## Packages

| Package                       | Description                               |
| ----------------------------- | ----------------------------------------- |
| `@three-forma-styli/core`     | Core library for generating design tokens |
| `@three-forma-styli/compiler` | Node project and font compiler            |
| `@three-forma-styli/cli`      | CLI tool (`tfs` command)                  |
| `@three-forma-styli/themes`   | Starter/reference themes                  |

The private Svelte 5 workbench source lives under `apps/workbench`. Its compiled,
dependency-free browser assets are included only in the Node compiler so projects
can request a portable review artifact. Generated application runtime packages do
not install or bundle Svelte, Vite, or workbench code.

The public packages share a coordinated release version and are verified as
packed artifacts—including an external TypeScript consumer—before publishing.
See [the package architecture](docs/package-architecture.md),
[monorepo integration](docs/monorepo-integration.md),
[validation policy](docs/validation.md), and [release procedure](docs/releasing.md).

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│  INPUT LAYER                                                │
│  User-defined DesignSystem (colors, spacing, typography...) │
└─────────────────────────────┬───────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│  GENERATOR LAYER                                            │
│  Applies opinionated rules to expand inputs into full       │
│  token system. Produces Intermediate Representation (IR).   │
└─────────────────────────────┬───────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│  TRANSFORM LAYER                                            │
│  Converts IR to output formats: CSS, TypeScript, JSON, etc. │
└─────────────────────────────────────────────────────────────┘
```

## Token Families

### Alpha and colors

Define one reusable Alpha scale and root colors; TFS emits the atomic scale and
derives a complete alpha ramp for every color identity:

```typescript
const alpha = defineAlpha({
	defaultScale: 'standard',
	scales: {
		standard: {
			values: {
				min: 0.07,
				'lo-x': 0.125,
				lo: 0.25,
				hi: 0.68,
				'hi-x': 0.85,
				max: 0.93,
			},
		},
	},
});

colors: {
	modes: [
		{
			name: 'dark',
			isDefault: true,
			tokens: {
				bg: oklch(0.15, 0, 0), // Page background
				ev: oklch(0.2, 0.01, 285), // Elevated surfaces
				primary: oklch(0.7, 0.15, 250),
				neutral: oklch(0.6, 0.02, 270),
				ink: oklch(0.9, 0.02, 270), // Text/icons
				positive: oklch(0.7, 0.18, 145),
				negative: oklch(0.65, 0.2, 15),
			},
		},
	],
}
```

**Output:**

```css
--clr-bg: oklch(0.15 0 0);
--a-min: 0.07;
--clr-bg-a-min: oklch(0.15 0 0 / 0.07);
--clr-bg-a-lo: oklch(0.15 0 0 / 0.25);
--clr-bg-a-hi: oklch(0.15 0 0 / 0.68);
--clr-bg-a-max: oklch(0.15 0 0 / 0.93);
/* ... same for all colors */
```

### Spacing

Range-based generation with multiplicative increments:

```typescript
spacing: {
	modes: [
		{
			name: 'default',
			isDefault: true,
			tokens: { unit: 'px', base: 8, min: 4, range: 12 },
		},
	];
}
```

**Output:** `--sp-min: 4px`, `--sp-1: 8px`, `--sp-2: 16px`, ... `--sp-12: 96px`

### Gap

Semantic shortcuts that reference spacing:

```typescript
gap: {
	modes: [
		{
			name: 'default',
			isDefault: true,
			tokens: { min: 'min', s: 1, base: 2, l: 3, max: 4 },
		},
	];
}
```

**Output:** `--gap-min: 4px`, `--gap-s: 8px`, `--gap: 16px`,
`--gap-l: 24px`, `--gap-max: 32px`

### Typography

Typography has an atomic foundation and a semantic layer. Atomic modes generate
the permanent `--fs-*` scale. Arbitrarily named roles then define one unsuffixed
base size, a fixed semantic size range, and any categorical variants the project
actually needs:

```typescript
const typography = defineTypography({
	modes: [
		{
			name: 'default',
			isDefault: true,
			tokens: { unit: 'rem', base: 0.75, min: 0.625, increment: 0.125, range: 12 },
		},
		{
			name: 'display',
			tokens: { unit: 'rem', base: 1.5, min: 1, increment: 0.5, range: 12 },
		},
	],
	fonts: {
		sans: { family: 'system-ui', fallbacks: ['sans-serif'], verification: 'unavailable' },
	},
	roles: {
		prose: {
			font: 'sans',
			textTransform: 'none',
			weights: { min: 300, lo: 400, hi: 500, max: 700 },
			weight: 'lo',
			sizes: {
				min: { fontSize: 'min', lineHeight: 1.35, letterSpacing: 0.01 },
				s: { fontSize: 1, lineHeight: 1.3, letterSpacing: 0.005, weight: 'min' },
				base: { fontSize: 2, lineHeight: 1.25, letterSpacing: 0 },
				l: { fontSize: 3, lineHeight: 1.225, letterSpacing: -0.0025 },
				max: { fontSize: 4, lineHeight: 1.2, letterSpacing: -0.005 },
			},
			variants: {
				emphatic: { weight: 'max', letterSpacing: -0.01 },
			},
			modeOverrides: {
				display: {
					sizes: {
						base: { fontSize: 4, weight: 'hi', lineHeight: 0.9 },
						l: { fontSize: 7, lineHeight: 0.85, letterSpacing: -0.01 },
					},
				},
			},
		},
	},
});
```

**Output:** atomic sizes such as `--fs-min` and `--fs-1` through `--fs-12`,
plus an unsuffixed semantic tuple such as `--text-prose-font-size` and
`--text-prose-font-weight`, and optional size tuples such as
`--text-prose-s-line-height`.

The default theme contains inspectable `prose`, `heading`, and `label` opinions.
Core does not know those names. `deriveTypographySizes()` can interpolate the fixed
`min / s / base / l / max` size range from explicit anchors. Every resolved size owns
its final weight; inheritance removes repetition, but the helper never guesses a
disputed weight. Categorical `variants` are separate and cannot change font family
or size.

For a complete movable handoff, define a project and run `tfs build .`. Project
mode prepares licensed local fonts, resolves their real capabilities, then stages
CSS, typed system/mode and typography contracts, helper classes, a Workbench,
JSON interchange, and a hashed ownership manifest before replacing the output directory once. See
`examples/project/tfs.config.ts`.

The typography contract includes a framework-neutral `typographyClassName()`
resolver whose exact class map is the generated CSS Module. A local React,
Next.js, or Svelte `Text` component can consume that pair without duplicating
valid role/variant/style/weight combinations. TFS does not overwrite
framework-component source; see the
[typography component boundary](docs/typography-component-boundary.md).

Run `tfs check .` in dedicated CI to perform that same complete build in a
private sibling stage and reject missing, changed, or unexpected committed
artifacts without modifying them. `tfs init --workspace-package` scaffolds the
package exports and separates this heavier regeneration proof from routine
monorepo checks. `tfs validate .` is the lightweight routine path: it verifies
the committed manifest, artifact bytes, and package wiring without FontTools or
regeneration.

Review the generated design system over localhost with `tfs review serve .`.
Pass `--open` only when the CLI should launch the browser; use `--port 4400`
when a fixed review port is required.

The generated Workbench unifies color, typography, shadow, motion and foundation
review behind stable cases and source-aligned draft patches. Its architecture
and browser evidence are documented in
[Workbench architecture](docs/workbench-architecture.md) and
[Workbench validation](docs/workbench-validation.md).

Prepared `sans` and `mono` project fonts can also receive automatic
per-style/per-weight adjusted fallback faces for physical upright and italic
cuts. Those faces are generated from exact font instances. The factual
`fonts/fallbacks.manifest.json` records inputs, measurements, profile provenance
and warnings without inventing an approval lifecycle.

Prepared custom fonts provide authoritative face capabilities. Roles explicitly
choose supported weights and styles; unavailable cuts fail instead of being
silently remapped. See [the typography foundation](docs/typography-foundation.md).

### Time & Motion

Time defines one or more simultaneously available atomic duration scales.
Motion composites turn those primitives into author-named, property-agnostic
duration/easing/delay fragments:

```typescript
time: {
  scales: [{
    name: 'default',
    isDefault: true,
    tokens: { unit: 'ms', base: 100, min: 50, range: 10 },
  }],
},
motion: {
  easings: { standard: [0.2, 0, 0.38, 0.9] },
  composites: {
    hover: {
      base: { duration: 2, easing: 'standard' },
      range: {
        min: { duration: 'min' },
        lo: { duration: 1 },
        hi: { duration: 3 },
        max: { duration: 4 },
      },
      reducedMotion: {
        base: { duration: 0, delay: 0 },
      },
    },
  },
}
```

```css
.control {
	transition:
		color var(--motion-hover),
		box-shadow var(--motion-hover);
}
```

The generated TypeScript contract exposes the same easing tuple and resolved
millisecond/second values for JavaScript animation libraries. TFS deliberately
does not attach CSS property names to composites.

The compact token contract also exposes each composite's actual authored range
and exact helpers such as `motionVariable('hover', 'hi')`; unavailable positions
fail in TypeScript and at runtime.

Every composite must make one explicit reduced-motion decision. Use
`reducedMotion: "preserve"` only when the motion itself is essential, or author
a base reduced override inherited by its range. Any authored range position can override
that reduced value or use `"preserve"` independently. TFS emits the resolved
semantic variables under `@media (prefers-reduced-motion: reduce)` and exposes
the same standard/reduced values to JavaScript consumers.

### Border

Border radius derives semantic choices from spacing; border width remains a
small explicit system.

### Shadows

Box and text shadows are separate author-owned composite families because their CSS
grammars differ. Values are ordered layer arrays, so a tight contact shadow plus
a broad ambient shadow is a normal value:

```typescript
shadows: {
  unit: 'px',
  box: {
    elevation: {
      base: [
        { x: 0, y: 1, blur: 2, color: { color: 'shadow', alpha: 'lo' } },
        { x: 0, y: 8, blur: 24, spread: -4, color: { color: 'shadow', alpha: 'min' } },
      ],
      range: {
        max: [/* another complete ordered layer stack */],
      },
    },
  },
  text: {
    glow: {
      base: [
        { x: 0, y: 0, blur: 3, color: { color: 'pri', alpha: 'lo' } },
        { x: 0, y: 0, blur: 16, color: { color: 'pri', alpha: 'min' } },
      ],
    },
  },
}
```

Semantic color references resolve to existing `--clr-*` alpha tokens, so the
shadow follows color modes without copying colors into the effect. Generated
contracts expose exact `boxShadowVariable()` and `textShadowVariable()` helpers
whose accepted range positions are narrowed per composite. Generated outputs
include CSS custom properties, optional global helpers, kebab-case CSS
Modules, a typed contract, DTCG shadow composites, and an interactive specimen.
`deriveShadowRange()` may interpolate matching geometry, but refuses to invent
layer pairing, inset state, or color identity.

## Luminance Constraints

Validate intentional perceptual separation between palette groups:

```typescript
import { validateLuminance } from '@three-forma-styli/core';

const result = validateLuminance(colors, {
	polarity: 'negative', // dark background, light foreground
	minimumLuminanceDelta: 0.4, // minimum OKLCH-L separation
	backgroundColors: ['bg', 'ev'],
	foregroundColors: ['primary', 'neutral', 'ink'],
});

// Returns per-color diagnostics
// result.colors.bg.headroom = 0.15  (positive = safe margin)
// result.colors.ink.headroom = -0.05 (negative = constraint violation)
```

TFS preserves the established `luminance` product vocabulary, while every
diagnostic identifies the actual metric as `oklch-l`. This is not WCAG relative
luminance, a contrast ratio, or an accessibility-conformance result. A future
WCAG diagnostic must remain separate rather than silently changing this model.

A color system owns its reusable constraint policy once. A project that supports
user-authored runtime themes separately declares that consumer capability:

```typescript
colors: {
	modes,
	luminance: {
		minimumLuminanceDelta: 0.4,
		backgroundColors: ['bg', 'ev'],
		foregroundColors: ['primary', 'neutral', 'ink'],
	},
}

alpha,

runtime: {
	colorThemes: {
		colors: { include: ['bg', 'ev', 'primary', 'neutral', 'ink'] },
		enforce: ['luminance'],
	},
}
```

Static colors may remain in the palette without becoming accepted runtime input.
The workspace compiler validates both policies and generates a literal
`runtime-color-theme` consumer contract.

## Mode Categories

Modes are grouped into categories with separate CSS selectors:

| Category | Token Families                   | Selector                  |
| -------- | -------------------------------- | ------------------------- |
| `color`  | colors                           | `[data-color-mode="..."]` |
| `size`   | spacing, gap, typography, border | `[data-size-mode="..."]`  |

Typography may define multiple atomic size modes just like spacing. Semantic roles
continue to reference the stable `--fs-*` names, so a compact mode can alter the
atomic scale without coupling density to a second set of role names.

Size-mode participation is family-selective. A fixed-canvas `display` mode may
override typography alone, while a responsive `small` mode can coordinate
spacing, gaps, typography, radii, and borders under the same selector. TFS emits
only the families that explicitly author that mode; it never invents companion
overrides.

When semantic typography roles are present, each typography mode also rebinds
their `--text-*-font-size` aliases within the mode selector. This is required by
CSS custom-property inheritance: overriding only `--fs-*` on a descendant does
not retarget an alias that was inherited after resolving in `:root`.

When scaling the atomic ramp is insufficient, a role may explicitly author
`modeOverrides` for any non-default typography mode. Each override is a partial
tuple: omitted fields retain the role composite, while authored `fontSize`,
`weight`, `lineHeight`, or `letterSpacing` values are emitted only inside that
mode selector. Mode and variant names are validated; TFS never guesses which
roles should tighten, grow, or become heavier.

Time values are scales, not modes. Every authored scale is emitted into `:root`
at once: the default scale produces `--t-*`, while an additional `ambient`
scale produces `--t-ambient-*`. They never create a selector or compete for one
active state.

## Programmatic Usage

For build tools and trusted authoring processes that need the complete design
system IR:

```typescript
import { generate, toCss, oklch } from '@three-forma-styli/core';
import type { DesignSystem } from '@three-forma-styli/core';

const system: DesignSystem = {/* ... */};
const css = toCss(generate(system));
```

Do not ship that complete generator just to process saved end-user colours in a
browser. Use the strict, tree-shakeable runtime boundary instead:

```typescript
import { runtimeColorThemeConfig } from '@your-org/design-system/runtime-color-theme';
import { generateRuntimeColorTheme } from '@three-forma-styli/core/runtime';

const result = generateRuntimeColorTheme(untrustedThemeData, runtimeColorThemeConfig);
```

It accepts one exact serializable shape, rejects hostile or malformed data, emits
native OKLCH custom properties, and returns explicitly identified OKLCH-L
diagnostics. The release gate executes this path from packed npm and generated
package tarballs in Chromium; compiler, font, CLI, and Culori code must not enter
that browser bundle. Author `colors.luminance` once and explicitly declare the
user-editable subset in `defineTfsProject({ runtime: { colorThemes } })`; the generated
runtime policy preserves literal color identities, the resolved alpha scale, custom-property naming,
and separation groups without app-side duplication. Static palette tokens do
not accidentally become runtime-editable.

### Partial Generation

Generate only specific token families (e.g., for theme overlays):

```typescript
import { generate, toCss } from '@three-forma-styli/core';
import type { PartialDesignSystem } from '@three-forma-styli/core';

// Only generate colors - no spacing, typography, etc.
const colorOverlay: PartialDesignSystem = {
	colors: {/* ... */},
};

const css = toCss(generate(colorOverlay));
```

## Configuration

Customize token prefixes and selectors:

```typescript
const config = {
	prefixes: {
		color: 'c', // --c-primary instead of --clr-primary
		spacing: 's', // --s-1 instead of --sp-1
		typographyRole: 'copy', // --copy-prose-* and .copy--prose
	},
	selectors: {
		root: ':root',
		colorMode: '[data-theme="{mode}"]',
	},
};

const css = toCss(generate(system, config), config);
```

## Development

```bash
# Install dependencies
pnpm install

# Build all packages
pnpm build

# Run tests
pnpm --filter @three-forma-styli/core test
```

See [docs/releasing.md](docs/releasing.md) for the npm release and production
consumer update procedure.

Current implementation references:

- [Overnight hardening handoff](docs/overnight-hardening-2026-07-22.md)
- [Verified implementation state](docs/audit-2026-07-22.md)
- [Typography foundation](docs/typography-foundation.md)
- [Typography fallback metrics](docs/typography-fallback-metrics.md)
- [Validation and failure policy](docs/validation.md)
- [Industry workflow benchmark](docs/industry-workflow-benchmark.md)
- [Scatter source reconciliation](docs/scatter-source-reconciliation.md)

## Design Decisions

**Why "ev" instead of "surface"?** Shorter for hand-coding. Emphasizes z-index relationship (elevation above background).

**Why alpha variants instead of solid color scales?** Fewer tokens, consistent relationships, works with any base color.

**Why multiplicative spacing but additive typography?** Spacing needs harmonic ratios (8, 16, 24...). Typography needs consistent visual steps (14px, 16px, 18px...).

**Why resolve gap to values (not var references)?** Simpler debugging in devtools. No dependency chain issues across mode selectors.

## License

ISC
