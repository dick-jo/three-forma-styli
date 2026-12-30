# TFS progress

The agreed runbook and where we are. Decisions live in [founder-board.md](./founder-board.md).

## Position

- Blueprint ratified and v0.5 rebuild done (runbook below), 2026-09-28.
- npm `latest` is 0.7.0 (2026-10-29). `master` is ahead with breaking changes for
  0.8.0, listed in [CHANGELOG.md](../tfs/CHANGELOG.md). Each release tagged `vX.Y.Z`. Recovery: tag
  `pre-v05-cleanup`, published `@three-forma-styli/*@0.4.0`.
- Scatter is shutting down (Dec 2026): no further Scatter work. The next consumers are
  static candidate pages (several sites, one template, a baked theme each) and a
  universal component library on ui-sdk, Next.js. Ideas in
  [explorations/groupings.md](./explorations/groupings.md).

## Next (triaged 2026-12-29)

**A. Before the new projects (0.8.0):**

1. ~~Tiers: `foundations/` + `roles/`, `defineTextRoles`; output byte-identical.~~ Done.
2. ~~Layers: `defineLayers` → `--z-min` … `--z-max`.~~ Done.
3. ~~Baked themes: one config per site, `extends` the shared one, names checked.~~ Done.
4. ~~Housekeeping: old branches archived and deleted, dev tools and CI updated.~~ Done.
5. Publish 0.8.0; deprecate the four `@three-forma-styli/*` packages.

**Capstone (high priority, before publishing):** agents that know a TFS system. Proposal and
research in [explorations/agents.md](./explorations/agents.md).

- ~~`purposes.ts`, `generated/guide.md`, comments in `tokens.css`; tested on 14 fresh agents.~~ Done.
- ~~Anatomy (`rank`, `clrway`, `size`, `fit`) and content widths (`clamp`).~~ Done.
- ~~Lint setup: `three-forma-styli/stylelint`.~~ Done.
- One judgement file, then a test of both on fresh agents. Rulings in
  [explorations/conventions.md](./explorations/conventions.md). Next.
- Docs in the npm package for agents that change a TFS system.

**B. As the council pages start:**

6. ~~Figma: the plugin's first real sync.~~ Done with the low-fi theme: 146 created, nothing
   unexpected. Next: "as typed" text style twins, and a second sync over sketches that use the tokens.
7. ~~Modes that switch by media query, without JS (`activation.media`).~~ Done. Breakpoints as
   tokens are parked: they are usually the site's own.
8. First law: listed text roles fit each control height in every mode.

**C. Driven by real designs:** surfaces, states, rows, marks, layout, knobs. Two had evidence
(every test agent built them by hand):

- One universal focus ring. Agents and the founder's own past work agree on a ring `2 × --bdw`
  wide with a gap; colour and gap to choose by eye.
- ~~Page and reading widths.~~ Done: `clamp`.

**D. Backlog:** see below.

## Runbook

One reviewable step at a time; each ends with its checks passing and a commit.

| Step | Work                                                                                                              | Status                           |
| ---- | ----------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| 1    | Recovery tag; delete stale docs, examples and blueprint mocks; short Board; new README; this runbook              | done                             |
| 2    | Delete old packages/scripts; single-package skeleton; `define*()` + types; everything-project fixture type-checks | done                             |
| 3    | Checks and mode resolution for every family                                                                       | done                             |
| 4    | `tokens.css` with mode blocks and re-binding, verified in a browser                                               | done                             |
| 5    | Typography: classes, whole-row tokens, `./typography`; fonts copied in (no licensing)                             | done                             |
| 6    | `./tokens`: identity names, exact group types, `var()` helpers                                                    | done                             |
| 7    | Runtime colour themes + luminance copied in; `./runtime`; decide `native-color-modes`                             | done                             |
| 8    | `tfs build`, `tfs check`, `tfs dev` (watch, last valid output), `tfs fonts inspect`; knip in CI                   | done                             |
| 8b   | Workbench rewritten: live read-only view served by `tfs dev`, disposable sliders                                  | done                             |
| 9    | Standard theme (0.4.0 values, JetBrains Mono for label) + `tfs init`                                              | done                             |
| 10   | Founder test drive: a new project started with `tfs init`; fix what it finds                                      | done                             |
| 11   | Merge `v0.5-rebuild` to `master`; publish 0.5 to npm                                                              | done                             |
| 12   | Figma: `generated/figma.json` + TFS Token Sync plugin (`figma-plugin/`)                                           | done; first real sync 2026-12-30 |
| 13   | Scatter upgrade to 0.5: separate agreed scope, values unchanged                                                   | done (Scatter on 0.6)            |
| 14   | Codebase tour (finish-line checks already pass; see below)                                                        | dropped                          |

## Kept list

Files deliberately copied from `pre-v05-cleanup`, with the reason. Anything not
listed here was not carried over.

| From                                                                              | To                                     | Why                                                                                                         |
| --------------------------------------------------------------------------------- | -------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `docs/blueprints/system/`                                                         | `tfs/tests/fixtures/everything/`       | the ratified assembled mock; now imports the real package                                                   |
| mock `support/types.ts`                                                           | `tfs/src/define/*.ts`                  | review types became the real authoring types                                                                |
| `packages/core/src/utils.ts` `oklch()`                                            | `tfs/src/define/color.ts`              | 3-line constructor, same output                                                                             |
| `packages/core/src/alpha/authoring.ts` `deriveAlphaScale`                         | `tfs/src/define/color.ts`              | same maths; test pins 0.4.0 values                                                                          |
| `apps/workbench/`                                                                 | nothing                                | rewritten from scratch in 8b; no old code kept                                                              |
| `.github/requirements-fonttools.txt`                                              | unchanged; used by CI                  | FontTools + Brotli for WOFF2 conversion                                                                     |
| `packages/compiler/src/fonts/inspect.ts` (style/format detection)                 | `tfs/src/fonts/inspect.ts`             | family, style, weight range, container vs extension check; provenance, embedding flags and warnings dropped |
| `packages/compiler/src/fonts/fonttools.ts` (the two commands)                     | `tfs/src/fonts/convert.ts`             | `ttLib.woff2 compress/decompress`; version/Python provenance dropped                                        |
| `packages/compiler/src/fonts/fallback-metrics.ts` (formula + 8 Fontpie constants) | `tfs/src/fonts/fallback.ts`            | same numbers; test pins 0.4.0's JetBrains Mono output                                                       |
| `packages/core/src/runtime/theme.ts` (strict parsing, custom properties, enforce) | `tfs/src/runtime/theme.ts`             | same validation; prefix/alpha-modifier options dropped; ratified null-rule behaviour added                  |
| `packages/core/src/constraints/luminance.ts`                                      | `tfs/src/runtime/luminance.ts`         | same formula and diagnostics; empty-group case removed (rule lists are validated)                           |
| JetBrains Mono TTFs + `OFL.txt` (from Scatter)                                    | `tfs/tests/fixtures/everything/fonts/` | real test font; OFL permits redistribution with its licence                                                 |
| `esbuild` config loading (from `packages/cli/src/config/load-module.ts`)          | `tfs/src/session/config.ts`            | same approach; also yields the watch list for `tfs dev`                                                     |
| `LICENSE`, `.prettierrc`, `.gitattributes`                                        | unchanged                              | repository configuration                                                                                    |

CSS mode re-binding was rewritten in step 4 rather than copied (the old version
handled one axis only).

## Notes

- `Register` (in `tfs.config.ts`) is how `defineX()` checks mode and colour names
  across files; the stock pattern used by TanStack Router and similar libraries.
- Releases: bump `tfs/package.json`, `npm publish` from `tfs/` (needs npm 2FA), tag
  `vX.Y.Z`. Trusted publishing from CI is the later upgrade. The four old
  `@three-forma-styli/*` packages get deprecated with 0.8.0 (A5).

- Old unmerged branches are kept as tags: `archive/pre-reorder-0.7.0`, `archive/v05-foundation`,
  `archive/figma-plugin-wip` and `archive/pre-v05-mixed-wip`.
- `@types/node` stays on 24, the oldest Node TFS supports.

## Backlog

- **Linux fallback faces:** they name only Arial and Courier New, which most Linux machines
  lack, so the size-matched fallback never loads there (and CI skips the two width tests).
  Liberation Sans and Liberation Mono have the same widths; adding them to `src: local()`
  would fix both. Raised by the 0.8.0 audit, 2026-12-29.
- **Drop the Python dependency:** replace FontTools (subsetting and WOFF2) with WebAssembly
  libraries from npm, so `npm install` is all TFS needs. Must produce byte-identical output (the font
  tests and committed snapshots prove it). Raised by the rkgk setup, 2026-09-28.
- **Major bumps with care:** TypeScript 7 (native compiler) and fontkit 3 (touches
  font output; snapshots must stay byte-identical).
- **Fallbacks per optical size:** a role has one fallback family, calibrated at its base
  size, but fonts with an `opsz` axis narrow as text grows: Scatter's Inter prose is
  ~1% narrower at 16px and ~2% at 18px than its fallback. A family per distinct optical
  size of a role's sizes (and a per-size `font-family` token) would remove it. Raised by
  Scatter's fallback conformance story, 2026-10-28.
- **Figma "as typed" text style twins:** Figma text styles can't override letter case
  without detaching, so code's `<Text textTransform="none">` has no Figma equivalent.
  For roles whose `textTransform` isn't `none`, also emit `{role}/as typed/{size}`:
  identical, case `ORIGINAL`, bound to the same variables. Founder likes it; parked.
  Raised by Scatter's label/heading mocks, 2026-10-01.

## Finish-line checks

Run 2026-09-28, after step 9. All pass.

1. **Nothing old by accident:** the kept list above is complete.
2. **Old vocabulary gone:** no `isDefault`, `defaultScale`, `defaultRange`,
   `modeOverrides`, `variants`, `license`, `verification`, `strategy`, `increment`,
   `tfsSystem`, `shadow--`, `displayOrder`, `defaultStyle` or `dtcg` in any source file.
3. **No dead code:** `knip` clean (runs in `pnpm check`).
4. **Boundaries:** Workbench imports only `svelte` and TFS's public `WorkbenchData`
   type (type-only; no TFS code in its bundle).
5. **Size:** ~60,200 lines in 384 files → ~7,300 authored lines in 131 files
   (`tfs/src` 3,981 · tests 1,318 · theme 259 · Workbench 1,311 · docs 393), plus
   1,199 lines of committed generated snapshots. Every folder matches the README.
