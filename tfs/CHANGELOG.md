# Changelog

## 0.8.0 (unreleased)

### Breaking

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

### Fixed

- `figma.json` no longer holds aliases to variables it left out; they are listed as skipped.
