# TFS blueprint — the next version

The mobilisation document. Written 2026-07-28 after a full read-only audit
(`../audit-2026-07-28-external.md`), a vocabulary review (`../decision-ledger-vocabulary.md`) and a
working Figma integration (`../figma-plugin-brief.md`).

Read this first, then those three for detail. Companion to
`gold-standard-toolkit.md`, which holds the standing approved direction and
decision log — this document does not supersede it.

**Reconciliation with `gold-standard-toolkit.md`:**

- *"Preserve native OKLCH CSS values… Restrictive formats perform their own
  explicit gamut mapping."* — W6's P3 finding is a **violation of this approved
  direction**, not a change to it. The Figma/DTCG path relabels sRGB as P3
  instead of mapping. Fixing it delivers the direction already agreed.
- *"Preserve the TFS `luminance` vocabulary. Before adding WCAG alongside it,
  explicitly document and expose which metric a constraint uses."* — W3 is
  exactly this, already half-built (`metric: 'oklch-l'` discriminator exists).
- *"Core defines neither a hidden middle weight nor a fixed alias schedule."* —
  that line is about **typography weight aliases**. W5 hard-types the **alpha
  ramp**, which is different, and the author ruled on it 2026-07-27 via the
  grammar/vocabulary split. Flagged because the wording is close enough to
  mislead a fresh reader.

---

## 1. The thesis this is all in service of

> Everyone massively overthinks or underthinks colour. The overthinkers ship
> every colour in the world with canonical names and meaningless 100/200/300
> steps. The underthinkers ship chaos. TFS says: pick ~5 core swatches, derive
> ramps with names you can *reason* about (`-a-lo`, `-a-lo-x`, `-a-hi`,
> `-a-max`). **The decision is already made for you.** Options are strictly
> limited without crippling creativity — which is what makes output consistent,
> kills friction, and stops devs reaching for random colours.

Two corollaries that decide arguments:

- **Complexity that adds choices is off-thesis. Complexity that removes choices
  is the product working.** Apply this to every config knob.
- **TFS names are positional, not absolute.** `lo`/`hi`/`min`/`max` describe a
  location on a ramp. `100`/`200`/`300` pretend to be absolute and aren't —
  which is why every system using them eventually grows a `150`. Same reason
  `polarity` beats `light`/`dark`. This is also why TFS is unusually
  **agent-legible**: "move the colours up a pip" is a well-defined operation.
  `blue-300 → blue-400` is not.

---

## 2. The gap, in one sentence

> **TFS guarantees your design system is well-formed. It does not yet guarantee
> it is good.**

192 `ValidationError` sites prove structural coherence exhaustively — weights
resolve, aliases exist, `displayOrder` is complete, Bézier coordinates are in
range. There is exactly **one** perceptual constraint (luminance separation), and
it is not wired into the build at all.

"Well-formed" is table stakes; Style Dictionary delivers that. "Good" — provably
separated, provably legible at the ramp levels you actually use — is what nobody
ships, what the pitch already implies, and what makes TFS world-class.

**v0.5 is the release where TFS starts guaranteeing "good".**

---

## 3. Architecture as it stands

Layering is clean and acyclic. This is worth preserving deliberately.

```mermaid
graph TD
  subgraph authoring["authored by the user"]
    DS["design-system.ts<br/>OKLCH swatches · ramp · roles · typography"]
    CFG["tfs.config.ts<br/>output targets"]
  end

  subgraph core["@three-forma-styli/core — zero internal deps"]
    VAL["generator/validate*<br/>192 structural checks"]
    IR["IR<br/>one normalised truth"]
    CON["constraints/luminance<br/>⚠ only called from runtime"]
    TR["transformers/<br/>css · dtcg · figma · typography · shadow"]
    RT["runtime/theme<br/>end-user themes"]
  end

  subgraph compiler["@three-forma-styli/compiler"]
    FONTS["fonts/<br/>woff2 · licence bits · fallback metrics"]
    PROJ["project-build<br/>atomic owned output"]
  end

  CLI["@three-forma-styli/cli<br/>build · check · review · fonts"]
  THEMES["@three-forma-styli/themes<br/>the canonical system"]

  DS --> VAL --> IR --> TR
  CFG --> PROJ
  IR --> PROJ
  TR --> PROJ
  FONTS --> PROJ
  PROJ --> OUT["generated/<br/>runtime · review · design · assets"]
  RT --> CON
  THEMES --> DS
  CLI --> PROJ

  classDef gap stroke-dasharray: 5 5
  class CON gap
```

The dashed node is the whole problem: `constraints/luminance` sits in core,
beside the IR, and is reachable only from the runtime path.

**Package dependency contract (verified, currently true):**

| package | may depend on |
|---|---|
| `core` | nothing internal |
| `themes` | `core` |
| `compiler` | `core` |
| `cli` | `core`, `compiler`, `themes` |

---

## 4. Architecture as it should be

One edge changes. That is the entire structural fix.

```mermaid
graph TD
  DS["design-system.ts"] --> VAL["structural validation<br/>192 checks"]
  VAL --> IR["IR"]
  IR --> PERC["perceptual constraints<br/>NEW: evaluated here"]
  PERC -->|"tfs build"| REP["report · never blocks"]
  PERC -->|"tfs check"| ENF["enforce · fails CI"]
  PERC --> MATRIX["legibility matrix<br/>role × ramp level × background"]
  IR --> TR["transformers"]
  MATRIX --> WB["Workbench<br/>live headroom + nearest compliant value"]
  MATRIX --> OUT["generated/review"]
  TR --> OUT
```

**The two-tier split already exists in your own code** —
`generateRuntimeColorTheme` (diagnoses, never throws) vs
`enforceRuntimeColorTheme` (throws before persistence), with a docstring
explaining exactly when to use each. Build-time should copy that pattern, mapped
onto the Prettier-style command semantics already documented in
`docs/industry-workflow-benchmark.md`:

- `tfs build` → writes, **reports** perceptual violations
- `tfs check` → writes nothing, **fails** on them

---

## 5. Workstreams, in order

### W1 — Wire perceptual constraints into the build ★ highest value/hour

`validateLuminance` has **one caller** (`runtime/theme.ts:220`). `generate()`,
`generateColorTokens()` and the compiler project build contain zero luminance
evaluation — verified three ways. So the flagship guarantee protects an end user
tweaking a theme, and not the person designing the system everyone inherits.

Evaluate per colour mode inside `generate()`. The function exists, handles
polarity, and has 23 tests. **This is wiring, not new logic.**

### W2 — The legibility matrix ★ the differentiating feature

The constraint checks **base pairs only**. But the thesis is that people *use the
ramp*. Measured on scatter's default mode:

| token | alpha | L-delta | WCAG | text-safe? |
|---|---|---|---|---|
| `clr-ink-a-min` | 0.07 | 0.056 | 1.21 | no |
| `clr-ink-a-lo-x` | 0.125 | 0.098 | 1.42 | no |
| `clr-ink-a-lo` | 0.25 | 0.190 | 2.08 | no |
| `clr-ink-a-hi` | 0.68 | 0.477 | 6.62 | **yes** |
| `clr-ink-a-hi-x` | 0.85 | 0.583 | 9.51 | **yes** |
| `clr-ink-a-max` | 0.93 | 0.631 | 11.12 | **yes** |
| *base* `clr-ink` | — | 0.673 | 12.65 | yes |

Only 3 of 7 levels are text-safe. That is almost certainly correct design — `lo`
is for borders and de-emphasis — but **nothing in TFS says where the line is**,
and the guarantee is computed on a pair (12.65:1) nobody paints text with.

Emit a matrix over role × ramp level × background, per mode. Mark each token
text-safe or decorative. ~80 lines with culori, which core already depends on.
**No other tool can build this, because no other tool makes alpha the primary
axis.** This is the feature that earns "world-class".

### W3 — Fix polarity-invariance, decide the metric story

A single scalar threshold does not mean the same thing across polarities.
L-delta needed for WCAG 4.5:1 against scatter's own backgrounds:

| mode | bg L | direction | 3.0:1 | 4.5:1 | 7.0:1 |
|---|---|---|---|---|---|
| default (dark) | 0.2935 | lighter | 0.267 | **0.368** | 0.488 |
| light | 0.9908 | darker | 0.328 | **0.429** | 0.533 |
| nonon-ten | 0.8427 | darker | 0.293 | **0.388** | 0.493 |

TFS uses **0.33 for all three**. This is a defect *within TFS's own model*,
independent of any accessibility standard — the number is inconsistent across the
very axis (`polarity`) TFS invented to be rigorous about.

Decision to make: keep L-delta as the primary metric (it is genuinely good at
perceptual **separation**, which is the real product), make it polarity-aware,
and offer WCAG/APCA as an **optional compliance export** — some adopters will
have legal requirements the author does not.

`constraints/types.ts:33-40` already defines a `metric: 'oklch-l'` discriminator
explicitly so "a future, separate WCAG relative-luminance diagnostic can coexist
safely." The extension point was designed and never used. **Finish it; don't
redesign it.**

Also: stop saying "guarantee legible themes" until this lands. "Guaranteed
perceptual separation" is true today and still valuable.

### W4 — Rebuild Workbench around diagnostics

`constraints/luminance.ts:79-88` computes `headroom`, `backgroundConstraint` and
`foregroundConstraint` under a comment reading verbatim *"for UI display"*.
Nothing displays them. Meanwhile Workbench ships a luminance **slider**
(`review/contract.ts:97`) with no constraint feedback — you can drag a colour past
the boundary in silence.

`docs/workbench-validation.md:69` already lists these diagnostics under **"Still
planned"**, so this is a known gap with the hard part already done. Author considers Workbench disposable, so redesign freely around: live headroom,
the legibility matrix, and *nearest compliant value* (`headroom` already computes
the distance).

**Where:** Workbench is a Svelte app at `apps/workbench/`;
`packages/compiler/workbench-assets/` is its build output (synced via
`scripts/sync-workbench-assets.mjs`). Colour diagnostics belong in
`apps/workbench/src/lib/ColorCase.svelte` / `Inspector.svelte`. Verified: zero
`luminance`/`headroom`/`deltaValid` references in the Workbench **source**, not
just the bundle.

### W5 — Hard-type the grammar

Full rulings in `../decision-ledger-vocabulary.md`. The governing rule:

> **Grammar hard-typed. Vocabulary open.**

- **Grammar** (ramp levels, ramp ordering, prefixes, scale names) → fixed.
  `AlphaSchedule` is currently `Record<string, number>`; `validateAlphaSchedule`
  enforces only hygiene and **not ordering** — `{hi: 0.1, lo: 0.9}` validates
  clean and produces a ramp running backwards.
- **Vocabulary** (role names: `pri`, `neu`, `shimmer-a`, `network-*`) → open.
  Invariant #1 is about vocabulary; hard-typing grammar does not violate it.

Ruled out explicitly: `lo-xx` and beyond is **not** a user freedom. Seven levels
is the spec; changing it is a TFS version change.

Unsuffixed-token rule to document: *unsuffixed exists iff the family has a
canonical default.* Colour has one (source swatch, full opacity); typography has
one (body reading size); spacing/gap/radius have none. This kills the
`-m-`/`medium` question permanently.

### W6 — First-party Figma plugin

Full brief in `../figma-plugin-brief.md`. Headline: **build and maintain a published
first-party Figma plugin** on the same footing as the CSS and TS emitters. A
working reference implementation exists in this folder, proven against a real
377-token system (327 land; 50 have no Figma primitive and are reported, not
faked).

Delete `figma-sync` (580 lines): Enterprise-only API that additionally **cannot
create text or effect styles at all**, so it could never have delivered
typography or shadows on any plan.

Fix or disable Display-P3: `README.md:42` claims support;
`transformers/figma-json.ts:93` relabels sRGB components as P3 without
converting. 10 of 29 scatter base colours are outside sRGB.

### W7 — Housekeeping

- `export * from './types.js'` (`core/src/index.ts`) makes all 525 lines of
  `types.ts` public. Replace with an explicit list before anyone depends on it.
- `packages/themes` has **0 tests** and is load-bearing —
  `cli/src/commands/init.ts:88` throws without it. Once grammar is hard-typed it
  becomes *the canonical system*, not a demo. Test it.
- `encodeSegment` duplicated in `compiler/src/font-url.ts:5` and
  `cli/src/commands/build.ts:44`.
- `chalk` pinned to `4.1.2` (last CJS release) in an ESM toolchain.

---

## 6. Architecture ownership — making the diagram load-bearing

The author's ask: own the architecture at diagram level rather than reading 27k
lines. This is achievable, but only if the diagram is **enforced**, because a
stale diagram is worse than none — it confers false authority.

**Convention that exists and fits:** C4 (hierarchical zoom: context → container →
component), ADRs for decisions (`../decision-ledger-vocabulary.md` already is one), and
diagrams-as-code (Mermaid / Structurizr DSL) so diagrams live in git, diff in
PRs, and agents can maintain them.

**The part that makes it real:** the dependency contract in §3 is currently true
and can be *checked*. Add a CI test asserting the allowed edges — `core` imports
nothing internal, `themes`/`compiler` import only `core`, `cli` may import all
three, and no cycles. Then the diagram stops being documentation and becomes a
contract that code can violate and CI can catch.

Extend the same idea to the pipeline: assert that transformers read only from the
IR and never from authored input (invariant #2, "one normalised truth"), and that
core contains no consumer vocabulary (invariant #1 — currently true, verified by
probing for `shimmer`/`network`/`Supreme`/`scatter`, but nothing stops it
regressing).

**Standing instruction for agents working on TFS:** update the diagrams in this
document in the same change that alters structure, and never introduce a
dependency edge not listed in §3 without changing §3 first.

---

## 7. Do NOT do these

- **Do not normalise network colour chroma.** At L=0.88, surviving chroma ranges
  from 22% (`network-base`) to 97% (`network-hyperliquid`). This is *deliberate*
  — the colours must still resemble each chain's brand. Fidelity to authored
  intent, never uniformity. (`../figma-plugin-brief.md` §10)
- **Do not build hue-rotation auto-derivation** of auxiliary colour families. No
  current use case. Same shape as the `figma-sync` failure — substantial,
  plausible, aimed at nothing.
- **Do not remove the OKLCH dependency** to chase input-format agnosticism.
  OKLCH is the *enabling condition* for perceptual constraints, not a limitation.
  Accept hex/RGB/HSL at the door, convert immediately, keep OKLCH as the loud
  internal truth.
- **Do not churn what already works.** See the "genuinely good" list in
  `../audit-2026-07-28-external.md` — behavioural tests with zero snapshots, zero `any`, clean
  core vocabulary, the font licence-bit checks, the output-ownership guard, the
  runtime trust boundary. A fresh agent handed an audit tends to rewrite these.

---

## 8. Definition of done for v0.5

1. A design system that violates its own luminance policy **fails `tfs check`**.
2. Every alpha ramp level carries a machine-checkable text-safe / decorative
   verdict, per mode, per background.
3. `minimumLuminanceDelta` means the same thing in every polarity.
4. Workbench shows headroom live and offers the nearest compliant value.
5. The ramp grammar cannot be redefined by config; role vocabulary still can.
6. Figma sync is a first-party published plugin; `figma-sync` is deleted.
7. The §3 dependency contract is asserted in CI.
8. No claim in the README outlives its implementation.
