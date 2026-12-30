# Changelog

## 0.8.0 (unreleased)

### Breaking

- **`defineTypography` is now `defineTextRoles`,** and fonts and text roles are separate domains:

  ```ts
  // 0.7.0
  export const typography = defineTypography({ fonts, roles: { label: {…} } });
  // system: { fontSize, typography }

  // 0.8.0
  export const textRoles = defineTextRoles({ label: {…} });
  // system: { fontSize, fonts, textRoles }
  ```

  Add `fonts: typeof fonts` to `Register` in `tfs.config.ts` so font names are checked while
  typing. Generated files are unchanged.

- **The standard theme's light/dark axis is `scheme`, not `theme`:** `data-theme-mode` is now
  `data-scheme-mode`. Your own `axes.ts` is yours: nothing changes until you rename it there.
  If you do, also rename `modes.theme` in your colours, and expect a new Figma collection
  (the plugin never deletes the old one; **Repair selection** moves layers across).
- **Text role sizes are symmetric around `base`:** `s` needs `l`, and `min` needs `max`.
  `{ min, s, base }` was valid in 0.7.0; it now fails while typing and in the build.
- **Unknown fields fail the build** in the system and in `tfs.config.ts`. They used to be
  ignored, so this may point out a misspelling you already had.

### Added

- **Spacing ranges:** `defineSpacing({ ranges: { 'ctl-h': { min: 3, s: 4, base: 5, l: 6, max: 7 } } })`
  → `--sp-ctl-h-min` … `--sp-ctl-h-max`, with `--sp-ctl-h` for `base`. They follow Spacing
  through modes and export to Figma. The standard theme ships `ctl-h`.
- **Layers:** `defineLayers({ min: -1, 'lo-x': 1, lo: 2, hi: 4, 'hi-x': 6, max: 12 })` →
  `--z-min` … `--z-max`, for stacking within the page. The page itself is 0 and has no token.
  The standard theme ships these values; existing projects opt in with a `layers` entry.
- **Themes:** `defineConfig({ extends: base, system: { colors }, output: { directory: './generated/alice' } })`
  builds another look from the same design system, for several sites on one template. It
  replaces whole entries and must offer exactly the base's names.
- **A guide for coding agents:** every build writes `generated/guide.md`, listing each name, its
  values and what it is for. `definePurposes({ colors: { ev: '…' } })` words the names you chose;
  the standard theme's are written. The same lines are comments in `tokens.css`. Existing projects
  opt in with a `purposes` entry; without one, the build lists the names agents have to guess.
- **Anatomy:** `defineAnatomy({ rank: ['pri', 'duo'], clrway: 'colorways', fit: true })` names the
  choices every component shares. `anatomy.css` holds the hue classes (`.clrway--neg` sets `--clrway`
  and its faded steps) and the fit classes; `anatomy.js` has the types and `fitClasses()`. The guide
  gains a Components section. Existing projects opt in with an `anatomy` entry.
- **Clamp:** `defineClamp({ unit: 'px', min: 640, s: 960, l: 1200, max: 1600 })` → `--clamp-min` …
  `--clamp-max`, the widest a block of content may get. Exports to Figma. Existing projects opt in
  with a `clamp` entry.
- **Lint rules:** `extends: 'three-forma-styli/stylelint'` reports variables that don't exist,
  hard-coded colours, size tokens used as space and unnamed transitions, and puts properties in
  order. Needs `stylelint` 18 and `stylelint-order` 9 in the app; nothing changes without them.
- **Modes by media query:** `activation: { attribute, media: { light: '(prefers-color-scheme: light)' } }`
  switches a mode without JavaScript while `<html>` names no mode of that axis. A named mode
  still wins. `tokens.js` exports the queries. Without `media`, generated files are unchanged.

### Changed

- A build removes only files TFS writes. It used to delete everything else in the output folder,
  and `tfs check` used to report it.
- The standard theme's green and red are easier to read as text. Existing projects keep their own.
- The standard theme keeps its files in `foundations/` and `roles/`. Existing projects need not
  move theirs.

### Fixed

- `figma.json` no longer holds aliases to variables it left out; they are listed as skipped.
