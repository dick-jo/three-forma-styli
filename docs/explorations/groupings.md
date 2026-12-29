# Exploration: groupings, contracts and knobs

Ideas under discussion since 2026-12-29. Rulings move to the Board; this file keeps
what is decided-but-unbuilt and what is still open.

## Decided, built

- Light/dark axis is `scheme` (`data-scheme-mode`); "theme" means a whole skin.
- **Control heights are a Spacing range** (`'ctl-h'` → `--sp-ctl-h-s` …), not a
  "controls" kind. Generic named ranges of one scale; symmetric sizes; ranges live
  with the scale they pick from. Path there: controls → gauge → rungs → semantic
  range like Gap. Companions (padding, icon gap) were rejected: they vary by situation.
- TFS owns kinds and laws; author owns names and values; standard theme owns defaults.
  Built in only with a law or a derivation.

## Decided, not built

- **Tiers in files:** `foundations/` (one property per position: colour, spacing,
  border, shadow, layers, motion, type) and `roles/` (several properties per position:
  `text.ts` with label/body, later surfaces), `layout/` later. Text roles move out of
  `typography.ts`. References point down or sideways only.
- **Layers** (approved values): `layers.ts` in foundations, explicit numbers checked
  (`base` 0, strictly increasing, −1…12) → `--z-*`. Native top layer
  (`<dialog>.showModal()`, `popover`) needs no z-index, so this covers in-flow only.

| z   | Name   | Use                                  |
| --- | ------ | ------------------------------------ |
| -1  | under  | decorative backdrops behind content  |
| 0   | base   | page content                         |
| 1   | raised | lifted within content (hover cards)  |
| 2   | sticky | sticky section and table headers     |
| 4   | chrome | fixed site header and nav            |
| 6   | float  | anchored popups not in the top layer |
| 12  | max    | dev overlays, skip link              |

## Open

**Laws vs constraints** (parked by founder): law = objectively broken, build fails
(text taller than its box, negative inner radius); constraint = optional authored
judgment, warns (24px target size, luminance). Likely first law: listed text roles
fit each control height, across every mode.

**Groupings** by what they must line up with:

| Grouping | Lines up with       | Examples                                  | Status                                            |
| -------- | ------------------- | ----------------------------------------- | ------------------------------------------------- |
| Marks    | the line of text    | checkbox, radio, switch, inline icon, dot | sized from `lh` / `cap`; wants a demo first       |
| Controls | each other, inline  | button, input, select, chip, tag          | done: `ctl-h` range                               |
| Rows     | each other, stacked | menu item, option, table row, nav item    | hazy: control height, or aligned to surface?      |
| Surfaces | their nesting       | card, panel, popover, dialog, sheet       | role; concentric radius law; await designs        |
| Layout   | the page            | sections, columns, prose                  | founder stewing; `section gap` an early candidate |
| States   | (across all)        | hover, pressed, selected, disabled, focus | needs proposals and demos                         |

Draft state model (ui-sdk data attributes are the hooks):

| State    | Treatment                               | Draft token                               |
| -------- | --------------------------------------- | ----------------------------------------- |
| hover    | own foreground laid over fill, alpha lo | `--state-hover` → `--a-lo`                |
| pressed  | same, alpha hi                          | `--state-pressed` → `--a-hi`              |
| selected | accent tint fill + accent foreground    | `--state-selected` → a colour + alpha     |
| disabled | whole element faded, no pointer         | `--state-disabled-opacity`                |
| focus    | ring outside the edge                   | `--focus-width`, `--focus-offset`, colour |
| invalid  | edge takes the error colour             | a colour identity                         |

**Knobs** (parked until the founder's Figma explorations): density · roundness ·
separation (border / shadow / tone) · tempo · palette · type. Radical looks come from
channels, not values: components wire every channel; knobs switch channels on or off.
Prior art: Radix Themes, Material 3 schemes.

**Baked themes:** `themes: { alice, bob }` in one config; values only, anatomy
checked; may change fonts (modes may not); one CSS per site.

**Breakpoints:** `@custom-media` emitted, expanded by Lightning CSS / postcss until
browsers ship it (Firefox flag only, Dec 2026); TS constants; modes switch at them.
