# TFS Token Sync — preserved reference prototype

> **Dormant WIP:** this branch preserves a useful proof and its product brief;
> it is not part of the v0.5 core release, is not published, and is not a
> release-gating fixture. Reconcile its input plan with the final v0.5 IR before
> resuming implementation. The current harness also refers to local proof data
> that was never committed, so `pnpm verify` is not yet self-contained.

Applies a three-forma-styli `tokens.dtcg.json` to a Figma file: variables, text
styles and effect styles in one pass.

## Why a plugin and not the MCP connection

The Claude Figma MCP bridge runs in a **cloud renderer**, not your desktop app.
It sees Google Fonts + Figma's bundled set (1938 families) and **none** of your
locally installed fonts — verified by probing for `Menlo`, `Monaco`,
`Courier New`, `Zapfino` and `Papyrus`, all of which came back absent.

Supreme is installed correctly in `~/Library/Fonts/` but is invisible to that
renderer, which blocks all 10 `prose/*` and `heading/*` text styles. A locally
imported dev plugin runs **inside your desktop app**, so it can see Supreme.
That is the whole reason this exists.

## Install (once)

1. Figma desktop → menu → **Plugins → Development → Import plugin from manifest…**
2. Pick `apps/figma-plugin/manifest.json` in this repo.

Must be the **desktop app** — see the font note below.

## Use (every time tokens change)

1. Regenerate tokens in the design-system package.
2. Open the target Figma file → **Plugins → Development → TFS Token Sync**.
3. Drag `packages/design-system/generated/design/tokens.dtcg.json` onto the drop zone.
4. **Apply to this file**, and read the report.

## What it does

| TFS group    | Count | Becomes                                            |
|--------------|-------|----------------------------------------------------|
| `color`      | 232   | Variables in `Color`, modes `default`/`light`/`nonon-ten` |
| `dimension`  | 35    | Variables in `Size` (rem resolved at 16px)           |
| `typography` | 20    | Text styles                                          |
| `shadow`     | 40    | Effect styles, colours **bound to** `Color` variables |
| `duration`   | 22    | *Not applied* — no Figma primitive                   |
| `easing`     | 3     | *Not applied* — no Figma primitive                   |
| `transition` | 25    | *Not applied* — variables can't bind to prototype transitions |

327 of 377 tokens land. The 50 that don't are reported in the UI, never faked.

## Conventions it encodes

- **rem → px at `ROOT_PX = 16`.** Matches the file's existing `fs/*` values.
- **Naming.** `clr-neu-a-min` → `clr/neu/min`, driven by the token's
  `$description`, not by string position — `clr-shimmer-a-a-min` (family
  `shimmer-a`) and `clr-network-berachain-bartio` (no variant) both parse
  correctly, which naive `-a-` splitting gets wrong.
- **Scopes.** Replaces `ALL_SCOPES`: `fs/*`→`FONT_SIZE`, `sp/*`→`WIDTH_HEIGHT`+`GAP`,
  `gap/*`→`GAP`, `bdr/*`→`CORNER_RADIUS`, `bdw`→`STROKE_FLOAT`, colours→fills/stroke/effect.
- **Font weights** resolve against the styles Figma actually reports, trying each
  foundry spelling (`Extrabold`/`ExtraBold`/`Extra Bold`). No match = loud skip,
  never a silent substitute weight.
- **Line height** unitless `1.35` → `PERCENT 135`. **Letter spacing** rem → `PIXELS`.
- **Shadow colours bind to variables**, so shadows follow theme modes.

## Safety

Non-destructive. Matches by name, updates in place, creates what's missing, and
**reports stale entries without deleting them**. Deletion stays a manual decision.

## Offline verification

`node harness.js` stubs the Plugin API and runs the real `code.js` against the
real token file. `--with-supreme` models the desktop app's font environment.
`existing-figma-state.json` seeds the file's current contents so the update and
stale paths are exercised, not just creation.
