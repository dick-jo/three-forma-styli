<!-- SAMPLE, written by hand from the standard theme (names and values checked against its output). TFS would generate this. -->

# Design system

## Rules

1. Use only the names below. If nothing fits, say so; never invent a name or hard-code a value.
2. Raw values are fine for structure only: `0`, `auto`, `100%`, `1fr`, `currentColor`.
3. Never write light/dark or size variants yourself. Values change on their own when a mode is set.
4. Text takes a class, never separate font properties.

## Modes

| Set on any element | Values (first is the default) |
| ------------------ | ----------------------------- |
| `data-scheme-mode` | `dark` `light`                |
| `data-size-mode`   | `regular` `s` `l`             |

## Colour: `--clr-{name}`

| Name  | For                                        |
| ----- | ------------------------------------------ |
| `bg`  | page background                            |
| `ev`  | surfaces raised off the page: cards, menus |
| `ink` | text and icons                             |
| `neu` | neutral accent: quiet buttons, borders     |
| `pri` | the main action or highlight               |
| `pos` | success                                    |
| `neg` | errors and destructive actions             |
| `shd` | shadows only                               |

Faded: `--clr-{name}-a-{step}`, faint to strong: `non` `min` `lo-x` `lo` `hi` `hi-x` `max`.
Tints and dividers use `min` to `lo`; secondary text uses `ink` at `hi`.
Components that can be tinted accept: `neu` `pri` `pos` `neg`.

## Space and size

| Name                        | Positions                                  | For                                                                                          |
| --------------------------- | ------------------------------------------ | -------------------------------------------------------------------------------------------- |
| `--gap-{p}`                 | `min` 4 · `s` 8 · `l` 16 · `max` 24        | flex and grid `gap`; padding                                                                 |
| `--sp-{n}`                  | `min` 4 · `1`–`12`, 8px each               | widths, heights, icons; not gap or padding                                                   |
| `--sp-ctl-h`, `…-ctl-h-{p}` | `min` 24 · `s` 32 · 40 · `l` 48 · `max` 56 | shared height for anything that can sit in a row with a button: inputs, selects, tabs, chips |
| `--bdr-{p}`                 | `min` 4 · `s` 8 · `l` 16 · `max` 24        | corner radius                                                                                |
| `--bdw`                     | 1px                                        | every border                                                                                 |

## Text: `class="text--{role}-{size}"`

| Role      | For                        | Sizes                      | Also                                                 |
| --------- | -------------------------- | -------------------------- | ---------------------------------------------------- |
| `prose`   | sentences and paragraphs   | `min` `s` (none) `l` `max` | `text--prose-weight-max`, `text--prose-style-italic` |
| `heading` | titles                     | `min` `s` (none) `l` `max` | `text--heading-weight-max`                           |
| `label`   | buttons, tags, form labels | `min` `s` (none) `l` `max` | `text--label-weight-max`, `text--label-style-italic` |

The middle size has no suffix: `text--label`.

## Depth and motion

| Name             | Positions, low to high                         | For                                                                                       |
| ---------------- | ---------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `--shd-down-{p}` | `min` `lo` `hi` `max`                          | elevation; also `up` (bottom sheets), `left` `right` (drawers)                            |
| `--z-{p}`        | `min` `lo-x` `lo` `hi` `hi-x` `max`            | stacking: hover card, sticky header, site nav, popup, skip link. `min` is behind the page |
| `--t-{p}`        | `min` 50ms · `lo` 100 · `hi` 200 · `max` 400   | hovers, toggles, menus                                                                    |
| `--t-anim-{p}`   | `min` 500ms to `max` 4s                        | longer animation                                                                          |
| `--ease-{name}`  | `neu` calm · `pri` overshoots · `duo` constant | with any time                                                                             |

## Example

```html
<button class="save text--label">Save</button>
```

```css
.save {
	height: var(--sp-ctl-h);
	padding-inline: var(--gap-l);
	background-color: var(--clr-pri);
	border-radius: var(--bdr-s);
	color: var(--clr-bg);
	transition: background-color var(--t-lo) var(--ease-neu);
}
```
