# Exploration: component conventions in TFS

Proposal, 2026-12-30. Anatomy and clamp are ruled and built (see the [Board](../founder-board.md));
the lint setup is built; the judgement file is next. The founder wants the personal CSS skill to become
first class in TFS: authorable, systematic, and delivered to agents.

## What exists

| Source                                    | Has                                                                                                                                                     |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `css-style-guide` skill                   | property order, nesting, `--loc-*`, class naming                                                                                                        |
| `svelte-component-architecture`           | anatomy, state attributes, the fit standard; its examples still say `primary` / `secondary`                                                             |
| The founder's painting app (Sep–Oct 2026) | the most settled version: `rank`, `clrway`, `fit`, `size` as shared types; `fit.css` proven in 32 of 32 layouts; `clrway.css` sets one variable per hue |
| Scatter                                   | the same ideas under several names: `emphasis`, `intent`, `variant`; `clrway`, `colorway`, `color`                                                      |

## It is three things, and each needs a different home

| Part                 | Example                                                      | Home                                                                     |
| -------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------ |
| **Shared anatomy**   | `rank`, `clrway`, `size`, `fit`                              | authored in TypeScript; TFS generates the CSS and the types              |
| **Mechanical rules** | property order, named transitions, unknown variables         | a Stylelint setup that fixes what it can; agents need not remember it    |
| **Judgement**        | nest to mirror the markup, generic names, when to use `aria` | one short Markdown file the author owns; the standard one ships with TFS |

A single long skill does all three badly: it can't be checked, and skills often go unopened (see
[agents.md](./agents.md)). The guide carries the anatomy and points to the judgement file.

## Sketch

```ts
// anatomy.ts
export const anatomy = defineAnatomy({
	rank: ['pri', 'duo', 'tri', 'tet', 'pen'], // how loud
	clrway: 'colorways', // which hue: a colour group from colors.ts
	fit: true, // who sizes it, per axis: itself (intrinsic) or its parent (extrinsic)
});
```

`size` needs nothing: it is always `min s base l max`.

- `generated/anatomy.css`: the fit rules, and one class per hue that sets `--clrway`. A component
  derives its steps from that, so ranks and hues add up instead of multiplying: `4 + N` rules, not `4 × N`.
- `generated/anatomy.js` and types: `Rank`, `Clrway`, `Size`, `Fit`, `fitClasses()`.

What a rank looks like stays in the component. TFS owns the words, not the button.

## Ruled (2026-12-30)

- **`rank`** is the word for how loud something is; `emphasis`, `intent` and `variant` are retired.
- **Classes for choices, attributes for state.** `rank--duo` is a class. State uses the browser's own
  first (`:disabled`), then aria (`[aria-expanded]`), then `data-*`.
- **Icons take `fill` from a `--loc-*` variable,** not `currentColor`: slightly tedious, but predictable.
- **`.host`** stays on every component root.
- **Buttons size themselves** by default (`fit` intrinsic on both axes).

## Lint: what could be stock, and what could not

Tried on the painting app (21 files) and Scatter (311), 2026-12-30.

- **Property order is stock, and fixes itself.** The painting app already follows the group order
  everywhere. Order within a group comes from what the founder usually writes. Fixing all 332 files
  changed no winning value when both versions were compared in Chromium.
- **Block order needed one small rule of our own.** Stock `order/order` flagged three blocks in the
  painting app and all three were right. Its fix also moved `:hover` after `:active` in the button, so
  a press would no longer show. Ours reports and never fixes.
- **Unknown variables are stock** (`referenceFiles`). It found `--gap-m` and `--clr-ink-a-med` in
  Scatter, neither of which exists. It skips a variable with a fallback, so fallbacks on design
  system names are reported too.
- **A value set from markup needs a default in the stylesheet,** or it can't be told from a typo. The
  painting app has five (`--loc-rows`, `--loc-ratio` …).

## Page widths: `clamp`

Built as `defineClamp` with Scatter's four widths: 640, 960, 1200 and 1600px. The founder wondered about
"page clamp" or "content clamp". Plain `clamp` won: like `gap`, it says what it does, not where, so it is
still right inside a dialog. Its purpose line says it is not CSS's own `clamp()`.

## `neu` draws the structure

Scatter's 154 one-sided borders in `neu` split 119 at `-a-min`, 17 at `-a-lo`, 13 at `-a-lo-x`: the
faintest neutral is what divides a layout. The standard theme's `neu` purpose now says so.

## Fit in three browsers

The painting app's `fit.css` was proven in Chromium only. In Firefox an extrinsic height did nothing:
`-moz-available` is accepted as a height, has no effect, and overrode the working
`-webkit-fill-available` before it. TFS's version is fixed and holds in Chromium, Firefox and WebKit.
