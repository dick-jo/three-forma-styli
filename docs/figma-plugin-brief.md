# Handover: proper Figma support in three-forma-styli

Notes for the TFS builder agent. Written 2026-07-27 from a session that got
scatter's tokens into Figma via a throwaway local plugin. That plugin
(`code.js` in this folder) is a working reference implementation — the goal is to
replace it with something first-class in TFS.

## Findings that should shape the design

### 1. `tfs figma-sync` is dead code for most users. Delete or gate it.

It uses Figma's **Variables REST API, which is Enterprise-only**, so the command
can't run for the overwhelming majority of users.

Worse, it is structurally incapable of the job even *with* Enterprise: the
Variables REST API **cannot create text styles or effect styles at all**. It can
only ever deliver colours and dimensions.

### 2. The Figma path must be a plugin. This is not a preference.

Two hard walls that only a plugin (Plugin API) clears:

- **Styles.** `typography` and `shadow` are composites. Figma models them as
  text styles and effect styles, reachable *only* from the Plugin API.
- **Fonts.** Any cloud-side execution — including the Claude Figma MCP bridge —
  sees only Google Fonts plus Figma's bundled set. Locally installed fonts are
  invisible. Verified by probing `Menlo`, `Monaco`, `Courier New`, `Zapfino`,
  `Papyrus`: all absent from a 1938-family list. Scatter's `Supreme` (Fontshare,
  installed in `~/Library/Fonts/`) is therefore unusable outside the desktop app.
  Private font upload to Figma is an Org/Enterprise feature, so there is no
  cloud-side workaround.

Conclusion: **ship a Figma plugin as part of TFS.** Everything else is a subset.

### 3. Stop treating DTCG as the Figma transport.

TFS emits DTCG 2025.10 draft colours:

```json
"$value": { "colorSpace": "srgb", "components": [...], "alpha": 0.85, "hex": "#ebe3fe" }
```

This is *correct* per the declared `$schema`. But every importer in the wild
still expects `"$value": "#ebe3fe"`. Dragging the file into the `DTCG Design
Token Manager` plugin produced **2 empty collections, 0 variables, 370 ×
"Could not convert value"** — not a TFS bug, a spec-lag problem TFS cannot fix
from its side.

Recommendation: keep the DTCG emitter as-is for other consumers, and add a
**purpose-built emitter for the TFS plugin** — a flat, resolved list of Figma
operations (collections / modes / variables / textStyles / effectStyles) with
explicit alias targets. Both ends are then owned by TFS, so there is no format
negotiation to lose. `figma.variables.json` already gestures at this but is
**colour-only** (232 vars; no dimension, no duration) and should be superseded.

### 4. Coverage ceiling is 327/377 tokens. Say so in the tool.

| Group | N | Figma home |
|---|---|---|
| `color` | 232 | Variables (COLOR), one mode per theme |
| `dimension` | 35 | Variables (FLOAT) |
| `typography` | 20 | Text styles |
| `shadow` | 40 | Effect styles |
| `duration` | 22 | **none** |
| `easing` | 3 | **none** |
| `transition` | 25 | **none** |

Figma variables are only COLOR/FLOAT/STRING/BOOLEAN, and nothing binds to a
prototype transition. Report the 50 unappliable tokens explicitly — don't emit
them as STRING variables to pad the number.

## Conversion rules the reference implementation encodes

Each of these was a real trap, not a hypothetical:

1. **rem → px needs a documented root size.** `ROOT_PX = 16`. `fs/*` are authored
   in rem; Figma FLOATs are unitless. The existing file already used 16, so the
   emitter must not pick a different one silently. This belongs in TFS config as a
   typed constant, not an env var.

2. **Colour naming cannot be parsed positionally.** `clr-shimmer-a-a-min` has
   family `shimmer-a` + variant `min`; `clr-network-berachain-bartio` is a family
   with no variant. Splitting on `-a-` corrupts both. The generated
   `$description` (`"shimmer-a (alpha: min)"`) disambiguates exactly — TFS should
   emit the family/variant split as **structured fields** so no consumer ever has
   to regex it.

3. **Font weight → style name is foundry-specific.** `Supreme` reports
   `Extrabold`; Inter reports `Extra Bold`; JetBrains Mono reports `ExtraBold`.
   Resolve against `listAvailableFontsAsync()` and fail loudly. Never substitute a
   neighbouring weight.

4. **Font-family stacks must be truncated.** `fontFamily[0]` is the real face; the
   rest (`__tfs-supreme-adjusted-fallback`, `system-ui`, …) are browser-only.

5. **Line height** unitless `1.35` → `{unit:'PERCENT', value:135}`.
   **Letter spacing** rem → `{unit:'PIXELS'}`. Round both — `1.225 * 100` is
   `122.50000000000001` in binary float and Figma stores exactly what it is given.

6. **Shadow colours are aliases and must stay aliases.** `{color.clr-neu-a-lo-x}`
   binds via `figma.variables.setBoundVariableForEffect(effect, 'color', variable)`.
   Resolving them to flat RGBA would break theme-mode following — this is the
   single highest-value detail in the whole integration. Multi-layer shadows
   (`box-primary` has 2) map to multiple effects on one style.

7. **Set `scopes` explicitly.** Figma's `ALL_SCOPES` default pollutes every
   property picker. `fs/*`→`FONT_SIZE`, `sp/*`→`WIDTH_HEIGHT`+`GAP`, `gap/*`→`GAP`,
   `bdr/*`→`CORNER_RADIUS`, `bdw`→`STROKE_FLOAT`, colours→`ALL_FILLS`+`STROKE_COLOR`+`EFFECT_COLOR`.
   TFS knows each token's role and should emit the scope rather than make the
   applier infer it from a name prefix.

8. **Mode limits are tier-dependent.** Starter allows 1 mode per collection, Pro 4.
   Scatter needs 3 (`default`/`light`/`nonon-ten`). Fine on Pro, breaks on Starter.
   Preflight this and fail with a clear message rather than silently collapsing modes.

## Sync semantics worth keeping

The reference applier is **idempotent and non-destructive**: match by name,
update in place, create what's missing, **report stale without deleting**.

This immediately earned its keep. Dick's file looked correct at 232 colour
variables, but was actually **missing `clr/network-robinhood/*` (8) and carrying
stale `clr/network-monad-testnet/*` (8)** — the two cancelled out, so a
count-based check saw nothing wrong. Any real sync needs a three-way report
(created / updated / stale), and deletion should stay an explicit opt-in flag.

## THE HEADLINE ASK: a first-party TFS Figma plugin

To be explicit about priority — this is not "consider adding Figma support".
**Build and maintain a first-class, first-party Figma plugin as part of TFS**,
on the same footing as the CSS and TypeScript emitters. The prototype in this
folder proves the whole path works end to end against a real 377-token system;
treat it as a reference implementation to supersede, not a design to debate.

It should ship as a published Figma plugin (so users get it from the Community
tab, no dev-mode import), consume a TFS-native plan file, and require no API
token, no network access and no paid Figma tier.

## Suggested shape

```
tfs figma-plugin build      # emit a plugin bundle carrying the current tokens
tfs build --format figma-plan   # the resolved operation list the plugin consumes
```

The plugin should accept the plan by file drop (as the reference does) — no
network access, no API token, no Enterprise dependency, works on every tier.

## Offline verification is cheap and worth institutionalising

`harness.js` here stubs the Plugin API and runs the real applier against the real
token file in Node, including a `--with-supreme` flag to model the desktop font
environment. It caught the float-noise bug before anything touched Figma. TFS
should ship an equivalent so the Figma emitter is testable in CI without a Figma
account.

---

## 9. OKLCH → Figma is lossy, and `colorSpace: 'display-p3'` is a mislabel, not a conversion

Found after the first successful sync. This is the most substantive TFS bug in these notes.

**The pipeline loses wide-gamut colour before the design emitters ever see it.**
`oklchToHex()` in `packages/core/src/utils.ts` runs culori's
`toGamut('rgb', 'oklch')` — proper chroma-reduction mapping, correctly done, but
targeting **sRGB**. Every design emitter downstream consumes that hex string.
Meanwhile the CSS emitter uses `oklchToCss()`, which explicitly does *not* gamut
map ("Preserves author intent"), so browsers get the true wide-gamut colour.

Result: the browser and Figma are rendering genuinely different colours, and it
is not a rounding difference. In scatter's default theme, **10 of 29 base colours
(34%) are outside sRGB** — every `clr-network-*` brand colour plus `clr-pos` and
`clr-neg` in the light theme. `clr-network-base` is authored at chroma 0.262 and
arrives in Figma as `#bcd8ff`.

**And `colorSpace: 'display-p3'` does not fix it.** `toDtcgColor(hex, colorSpace)`
(`packages/core/src/transformers/figma-json.ts:93`) takes an already-sRGB-mapped
hex, parses it, and emits the identical components with a different `colorSpace`
label — the only behavioural difference is dropping the `hex` fallback member.
So the P3 option currently relabels sRGB data as P3 rather than converting it,
which is worse than leaving it alone: a P3-profiled document will interpret those
components against wider primaries.

**Fix.** The OKLCH source is right there in the IR, so this is tractable:

1. Pass the `Oklch` value (not a hex) into the design transformers.
2. Gamut map to the *target* space — culori supports `toGamut('p3', 'oklch')`.
3. Emit real P3 components when `colorSpace: 'display-p3'`, and keep the sRGB
   hex only as the DTCG fallback member it is meant to be.
4. Until then, treat `display-p3` as unimplemented and throw rather than emit
   mislabelled data.

**Also add a preflight.** Scatter's Figma file reports
`figma.root.documentColorProfile === 'DISPLAY_P3'` while the config
(`tfs.config.ts` → `targets.design`) says `colorSpace: 'srgb'` for both `dtcg`
and `figmaVariables`. Nothing anywhere flagged the mismatch. The reference
plugin now warns on it (`checkColorProfile` in `code.js`); TFS should refuse to
sync into a mismatched profile once the conversion above is real.

## 10. DO NOT "fix" the network colour chromas

While verifying §9 it looked like `clr-network-hyperliquid` was anomalously
vibrant next to its siblings. Measured at the shared L=0.88, chroma surviving
sRGB gamut mapping ranges from 22% (`network-base`) to 97% (`network-hyperliquid`).

**This is intentional and must not be changed.** Network colours are normalised
for luminance but still have to resemble each chain's actual brand, so their
authored chroma differs by design. Do not add chroma normalisation, do not clamp
the palette to a common achievable chroma, and do not lower L to make chroma
uniformly reachable. The author is aware of the variation and wants it.

The legitimate work is §9 only: make wide-gamut colours render **faithfully** in
Figma. Fidelity to the authored value is the goal — never uniformity.
