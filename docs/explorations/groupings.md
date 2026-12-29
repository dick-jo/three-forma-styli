# Exploration: groupings, contracts and knobs

Not decisions. Ideas under discussion, 2026-12-29. Rulings move to the Board.

## Three tiers

```
KNOBS      few inputs           density · roundness · separation · tempo · palette · type
CONTRACTS  per grouping         control row · surface padding/radius/edge · layer · state
ATOMS      what exists today    spacing, radius, colour, type, shadow, time
```

Radical looks come from channels, not values: components wire every channel
(fill, edge, shadow) every time; knobs switch channels on or off.
Prior art: Radix Themes (`radius`, `scaling`, `panelBackground`), Material 3 schemes.
Parked until the founder's Figma explorations come back.

## Groupings: what must line up with what

| Grouping | Lines up with       | Examples                                   | Contract                                              |
| -------- | ------------------- | ------------------------------------------ | ----------------------------------------------------- |
| Marks    | the line of text    | checkbox, radio, switch, inline icon, dot  | sized from the line (`lh`, `cap`); first-line centred |
| Controls | each other, inline  | button, input, select, segmented, icon btn | one row per size: height, padding, radius, text, icon |
| Rows     | each other, stacked | menu item, option, table row, nav item     | row height (default: control height), padding         |
| Surfaces | their nesting       | card, panel, popover, dialog, sheet        | padding, concentric radius, edge, fill                |
| Layers   | z-order             | under, base, sticky, chrome                | z-index 0–12 by name; elevation travels with it       |
| Layout   | the page            | sections, columns, prose                   | breakpoints, widths, gutters, section rhythm          |
| States   | (across all)        | hover, pressed, selected, disabled, focus  | one state-layer model; one focus ring                 |

### Controls: the size ladder

A control size is a whole row, authored once, like a typography role size:

```ts
defineControls({
	text: 'label', // sizes pair by position
	sizes: {
		s: { height: 3, paddingInline: 1, radius: 's', icon: 2, gap: 'min' },
		base: { height: 4, paddingInline: 2, radius: 's', icon: 2, gap: 'min' },
		l: { height: 5, paddingInline: 2, radius: 'l', icon: 3, gap: 's' },
	},
});
// → --ctl-s-height, --ctl-height, --ctl-l-height, … (base unsuffixed, like role sizes)
```

Checks: height ≥ paired text line box + 2 × `--bdw`; height ≥ 24px (WCAG 2.5.8);
strictly increasing heights; icon-only control is square (`height`).

### Layers

Native top layer (`<dialog>.showModal()`, `popover`) needs no z-index, so the
ladder only covers in-flow stacking. Draft:

| z   | Name   | Use                                  |
| --- | ------ | ------------------------------------ |
| -1  | under  | decorative backdrops behind content  |
| 0   | base   | page content                         |
| 1   | raised | lifted within content (hover cards)  |
| 2   | sticky | sticky section and table headers     |
| 4   | chrome | fixed site header and nav            |
| 6   | float  | anchored popups not in the top layer |
| 12  | max    | dev overlays, skip link              |

### States

One model for every interactive thing; ui-sdk / Base UI data attributes are the hooks.

| State    | Treatment                               | Draft token                               |
| -------- | --------------------------------------- | ----------------------------------------- |
| hover    | own foreground laid over fill, alpha lo | `--state-hover` → `--a-lo`                |
| pressed  | same, alpha hi                          | `--state-pressed` → `--a-hi`              |
| selected | accent tint fill + accent foreground    | `--state-selected` → a colour + alpha     |
| disabled | whole element faded, no pointer         | `--state-disabled-opacity`                |
| focus    | ring outside the edge                   | `--focus-width`, `--focus-offset`, colour |
| invalid  | edge takes the error colour             | a colour identity                         |

```css
[data-slot='button']:hover {
	background: color-mix(in oklch, currentColor var(--state-hover), var(--ctl-fill));
}
```

## Also open

- **Baked themes:** `themes: { alice, bob }` in one config; values only, anatomy
  checked; may change fonts (modes may not). Approved: light/dark axis is `scheme`.
- **Breakpoints:** `@custom-media` emitted, expanded by Lightning CSS / postcss until
  browsers ship it (Firefox flag only, Dec 2026); TS constants; modes switch at them.
- **Figma:** founder designs heavily in Figma → "as typed" twins and the plugin's
  first real sync are back in scope.
