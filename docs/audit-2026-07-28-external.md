# TFS deep audit — 27 July 2026

Read-only audit of `~/project-local/three-forma-styli` @ 27k lines (17.3k src /
9.7k test, 4 packages), cross-checked against the real consumer in
the scatter design-system package (since removed after merge) and the generated output on
`splinter` master.

**Not verified:** the test suite and a full build were not run — another agent was
working in the repo. All findings are from source reading plus independent
numerical computation using the same colour library TFS uses (culori 4.0.2).

---

## Verdict

TFS is real engineering, not agent slop, and the quality signals are measurable
rather than vibes. But its **single most differentiated claim — "guarantee
legible/appealing themes from a few swatches" — is not actually enforced on the
thing it most needs to be enforced on.** That is the headline, and it is fixable
in roughly a day.

The second theme is that TFS is soft where its own thesis wants it hard. See
`decision-ledger-vocabulary.md` for the grammar/vocabulary split that governs this.

---

## Genuinely good — do not let anyone "fix" these

Recording these because a fresh agent handed an audit tends to churn things that
are already right.

- **Tests are behavioural, not snapshots.** 339 cases, 1105 assertions, **165
  `toThrow`** (≈49% of cases exercise a failure path), and **zero** snapshot
  tests. Snapshot-heavy suites are the classic agent tell; this is not that.
- **Zero `any`, zero `@ts-ignore`, zero `TODO`/`FIXME`/`HACK`** across 17.3k
  lines of source.
- **Core is clean of consumer vocabulary.** Probed for `shimmer`, `nonon`,
  `network`, `Supreme`, `JetBrains`, `scatter` across core/compiler/cli — no
  leaks. Invariant #1 genuinely holds.
- **Error handling matches the fail-loudly rule.** Of 37 catch blocks, the bare
  ones sampled all immediately re-throw with a *better* message
  (`output-directory.ts:56`, `validate-output.ts:125`). Not swallowing.
- **Output ownership is defended.** `output-directory.ts` refuses to replace a
  non-empty directory lacking a TFS-marked `build.manifest.json`. Invariant #5
  is real, not aspirational.
- **The font pipeline is unusually sophisticated.** `assertWebEmbeddingAllowed`
  checks OS/2 fsType licence-embedding bits; `assertConversionPreservedInspection`
  verifies WOFF2 conversion didn't alter metrics; `fallback-metrics.ts` does
  variable-font instancing to compute metric-adjusted fallbacks. Almost nobody
  does the licence check.
- **Dependency profile is lean and adoptable.** `core` depends on **culori
  alone**. compiler adds fontkit + fs-extra. That is a healthy footprint for a
  tool you want others to adopt.
- **The runtime theme path is a properly-built trust boundary.**
  `Object.create(null)` against prototype pollution, duplicate custom-property
  detection, frozen returns, and a deliberate two-tier API — `generateRuntimeColorTheme`
  (non-throwing, diagnostics for editors) vs `enforceRuntimeColorTheme` (throws
  before persistence). The docstring explains exactly when to use each. This is
  the pattern build-time should copy, not replace.
- **192 `ValidationError` sites** across core. Structural validation is thorough
  and specific, not decorative.
- **The typography specimen ships a WCAG text-spacing stress toggle**
  (`typography-specimen.ts:400`) applying WCAG 1.4.12 spacing (line-height 1.5,
  letter-spacing .12em, word-spacing .16em) as a visual stress test. Real a11y
  awareness.
- **`docs/industry-workflow-benchmark.md` is mature product thinking** —
  Prettier's operational contract, exit codes 0/1/2, versioned JSON envelopes.

---

## The unifying insight

Across 192 validation sites, TFS validates **structural coherence** exhaustively
— weights resolve, aliases exist, `displayOrder` is complete, `min` really is the
minimum, fonts declare their verification state, Bézier coordinates are in range.

It has exactly **one perceptual constraint** — luminance separation — and that
one is not wired into the build (Finding 1).

> **TFS guarantees your design system is well-formed. It does not yet guarantee
> it is good.**

Everything below follows from that sentence. "Well-formed" is table stakes that
Style Dictionary also delivers. "Good" — provably legible, provably separated,
provably safe at the ramp levels you actually use — is the thing nobody ships,
the thing the pitch already claims, and the thing that would make TFS
world-class. The gap is narrower than it looks: the machinery mostly exists.

Note also `typography` has no perceptual bounds at all — `lineHeight must be
positive and finite` accepts `0.001` and `500`. Reasonable for an opinionated
tool that trusts its author, but worth a deliberate decision rather than an
accident.

---

## FINDING 1 — The luminance guarantee is inverted (CRITICAL)

**`validateLuminance` has exactly one caller in the entire repo**
(`packages/core/src/runtime/theme.ts:220`), and it throws only there
(`theme.ts:259`, `RuntimeLuminanceConstraintError`).

That path is the **end-user runtime theming** path. So:

- An end user who authors a custom runtime theme **is** constraint-checked.
- **The design system you author is never constraint-checked at all.**

Build-time validation (`packages/core/src/generator/validate.ts:191-235`)
validates the luminance **configuration** — delta within 0–1, colour names exist
in the default mode, groups don't overlap, `runtimeThemes.colorNames` covers the
luminance groups — and then **never evaluates the constraint against the authored
colours.**

This is backwards. The flagship guarantee protects the least important author
(an end user tweaking a theme) and not the most important one (the person
designing the system every consumer inherits).

Scatter currently passes, but by care rather than enforcement — I computed all
three modes:

| mode | polarity | actual delta | required | result |
|---|---|---|---|---|
| default | negative | 0.5037 | 0.33 | pass |
| light | positive | 0.3992 | 0.33 | pass |
| nonon-ten | positive | 0.4893 | 0.33 | pass |

**Fix:** evaluate `validateLuminance` per colour mode during `generate()` and
fail the build on violation. The function already exists, already handles
polarity, and is already well tested (23 cases in
`constraints/luminance.test.ts`). This is wiring, not new logic.

---

## FINDING 2 — `minimumLuminanceDelta` is not polarity-invariant

TFS applies a single scalar threshold across all modes. The relationship between
OKLCH L-delta and actual contrast is **not** linear in L, so one number does not
mean the same thing in a dark-polarity mode as in a light-polarity one.

L-delta required to reach a given WCAG ratio, computed for scatter's own
backgrounds (neutral greys):

| mode | bg L | direction | 3.0:1 | 4.5:1 | 7.0:1 |
|---|---|---|---|---|---|
| default (dark) | 0.2935 | fg lighter | 0.267 | **0.368** | 0.488 |
| light | 0.9908 | fg darker | 0.328 | **0.429** | 0.533 |
| nonon-ten | 0.8427 | fg darker | 0.293 | **0.388** | 0.493 |

TFS uses **0.33 for all three**. So the same configured number buys roughly
AA-large in dark mode and *less than* AA-large in light mode. It guarantees WCAG
AA body contrast **nowhere**.

To be fair to the implementation: `constraints/luminance.ts:14-16` explicitly
documents that the metric "is not WCAG relative luminance or a contrast-ratio
calculation." The code is honest. **The product pitch is what overclaims** — you
cannot say "guarantee legible themes" while shipping a metric that is explicitly
not a legibility metric.

**Credit where due — the architecture already anticipated this.**
`constraints/types.ts:33-40` defines an explicit `metric: 'oklch-l'`
discriminator, with the comment that it "allows a future, separate WCAG
relative-luminance diagnostic to coexist safely." The extension point was
designed deliberately and never used. This recommendation is *finish what you
started*, not *redesign*.

**Options, in order of preference:**

1. Keep the L-delta metric for *palette separation/harmony* (it is good at that,
   and it is the aesthetic property TFS is really selling), and **add a separate,
   optional contrast constraint** expressed in WCAG or APCA. Given TFS is
   OKLCH-native and dark-mode-first, **APCA is the better fit** — WCAG 2 is known
   to mis-rank dark-mode pairs, which is precisely TFS's default polarity.
2. If you want a single number, make it **per-polarity** rather than global.
3. At minimum, rename the pitch. "Guaranteed perceptual separation" is true and
   still valuable. "Guaranteed legibility" is not.

---

## FINDING 3 — The alpha ramp is entirely unguarded

This is the one that makes the whole feature feel half-baked, and it follows
directly from Findings 1 and 2.

The constraint validates **base colour pairs only**. But TFS's entire thesis is
that you *use* the alpha ramp — `clr-ink-a-lo`, `clr-pri-a-hi` and so on. Those
are composited over a background at build time by the browser, and their
effective contrast is nothing like the base pair's.

Computed for scatter's default mode (`clr-ink` over `clr-bg`, ramp composited in
gamma-encoded sRGB the way browsers do it):

| token | alpha | result L | L-delta | vs 0.33 | WCAG | AA body? |
|---|---|---|---|---|---|---|
| `clr-ink-a-non` | 0 | 0.2603 | 0.0000 | fail | 1.00 | no |
| `clr-ink-a-min` | 0.07 | 0.3162 | 0.0559 | fail | 1.21 | no |
| `clr-ink-a-lo-x` | 0.125 | 0.3584 | 0.0981 | fail | 1.42 | no |
| `clr-ink-a-lo` | 0.25 | 0.4501 | 0.1898 | fail | 2.08 | no |
| `clr-ink-a-hi` | 0.68 | 0.7373 | 0.4770 | **pass** | 6.62 | yes |
| `clr-ink-a-hi-x` | 0.85 | 0.8429 | 0.5826 | **pass** | 9.51 | yes |
| `clr-ink-a-max` | 0.93 | 0.8914 | 0.6311 | **pass** | 11.12 | yes |
| *base* `clr-ink` | — | 0.9333 | 0.6730 | pass | 12.65 | yes |

**Only the top 3 of 7 ramp levels are text-safe.** That is almost certainly
correct design — `min`/`lo-x`/`lo` are for borders, surfaces and de-emphasis, not
body text. The problem is that **nothing in TFS says so.** The guarantee is
computed on a pair (12.65:1, wildly over-spec) that nobody paints text with,
while the levels people actually reach for are unmeasured.

Note also `clr-pri-a-hi`: L-delta 0.3786 **passes** TFS's 0.33 constraint while
scoring WCAG **4.47** — just under AA. The threshold is permissive enough to green-light a
pair that fails accessibility.

**Fix:** emit per-ramp-level diagnostics. For each foreground role × ramp level ×
background, compute effective contrast and mark which levels are text-safe. This
is the single highest-value feature TFS could add — it turns the alpha ramp from
"trust me" into "here is exactly where the line is", and no other tool does it
because no other tool makes alpha the primary axis.

---

## FINDING 4 — Constraint diagnostics are computed and thrown away

`constraints/luminance.ts:79-88` computes `backgroundConstraint`,
`foregroundConstraint` and per-colour `headroom`, under a comment that says
verbatim: **"Calculate constraint boundaries for UI display."**

Nothing displays them. `headroom` / `backgroundConstraint` appear nowhere outside
the constraints module and the runtime theme path.

Meanwhile the Workbench **does** expose a `luminance` slider
(`review/contract.ts:97`) that edits the OKLCH L component directly — with **no
constraint feedback**. You can drag a colour past the boundary and nothing tells
you.

The data structure needed for a "you have 0.04 headroom left" indicator already
exists and was clearly designed for exactly that. It was never wired up.

**This is already on the roadmap and the docs are honest about it.**
`docs/workbench-validation.md:69` lists "color relationship, gamut and
luminance-constraint diagnostics" under **"Still planned"** — not as shipped —
and `workbench-assets/workbench.js` confirms it (zero luminance references). So
this is not a documentation overclaim; it is a planned feature whose backing data
is already computed and discarded. That makes it unusually cheap, and combined
with Findings 1 and 3 it is the highest-visibility payoff available.

---

## FINDING 5 — Display-P3 is claimed in the README but not implemented

`README.md:42`: *"Display-P3 Figma files are supported explicitly."*

`packages/core/src/transformers/figma-json.ts:93` `toDtcgColor(hex, colorSpace)`
takes an **already-sRGB-gamut-mapped hex**, parses it, and emits the identical
components with a different `colorSpace` label. The only behavioural difference
is dropping the `hex` fallback member. It relabels; it does not convert.

Upstream, `utils.ts` `oklchToHex()` runs culori `toGamut('rgb','oklch')` —
correct chroma-reduction mapping, but hard-targeted at **sRGB**. The wide-gamut
value is destroyed before any design emitter sees it. `oklchToCss()` correctly
does *not* gamut map, so browsers get the true colour and Figma does not.

Impact measured on scatter: **10 of 29 base colours in the default theme are
outside sRGB** (all `clr-network-*`, plus `clr-pos`/`clr-neg` in light).

**Fix:** pass the `Oklch` value into the design transformers instead of a hex,
and gamut map to the *target* space (`toGamut('p3','oklch')`). Until then, make
`display-p3` throw as unimplemented rather than emit mislabelled data, and
correct the README.

**Do NOT** change authored chroma to make the palette uniform — see
`figma-plugin-brief.md` §10. Network colour variation is deliberate.

---

## FINDING 6 — Grammar is soft where the thesis wants it hard

Full detail in `decision-ledger-vocabulary.md`. Summary:

- `AlphaSchedule` is `Record<string, number>`. `validateAlphaSchedule`
  (`validate.ts:414`) enforces only hygiene: ≥1 level, CSS-token-safe names,
  finite 0–1 values. It does **not** constrain vocabulary, count, or **ordering** —
  `{hi: 0.1, lo: 0.9}` validates clean and produces a ramp that runs backwards.
- Meanwhile gap and border-radius **are** hard-typed to `min | s | l | max`.
  The least load-bearing scales are locked; the most load-bearing one is open.
- Every prefix is configurable (`config.prefixes.*`), as is the alpha infix
  (`alphaModifier`, default `'a'`).

The governing rule agreed with Dick: **grammar hard-typed, vocabulary open.**
Role names (`pri`, `neu`, `shimmer-a`, `network-*`) stay open — that is
vocabulary, and invariant #1 is about vocabulary. The ramp, the ramp ordering,
the prefixes and the scale names are grammar and should be fixed.

---

## FINDING 7 — `export * from './types.js'` gives up API-surface control

`packages/core/src/index.ts` ends with a star re-export of the entire types
module. Everything in `types.ts` (525 lines) is public whether intended or not,
which means you cannot evolve an internal type without a potentially breaking
change you never chose to make.

For a 0.4.0 tool aiming at outside adopters with real semver, this matters.
Replace with an explicit export list.

---

## FINDING 8 — `packages/themes` is load-bearing but has zero tests

Correcting an earlier assumption in this session: **themes cannot be dropped.**
`packages/cli/src/commands/init.ts:88` resolves it for starter presets and throws
`"No starter presets were found in @three-forma-styli/themes"` without it. The
compiler tests and both `examples/` configs import it too.

It has **0 test files** — and it contains every actual opinion: the alpha ramp,
the role set, `minimumLuminanceDelta: 0.33`, the luminance groups. The package
encoding the product thesis is the only untested one in the repo.

Once the grammar is hard-typed (Finding 6), `themes` stops being "a demo that any
vocabulary works" and becomes **the canonical system** most users never change.
That is a different artifact and it deserves regression tests.

---

## FINDING 9 — `figma-sync` is 580 lines of unreachable code

Already covered in `figma-plugin-brief.md` §1. Restated because it is the archetype of
the failure mode worth designing against: substantial, tested, documented work
aimed at a target nobody validated. It requires Figma **Enterprise** (Dick has
starter/pro) and the Variables REST API **cannot create text or effect styles at
all**, so it could never have delivered typography or shadows even on the right
plan. Three prior audits did not catch it, because audits inherit the assumptions
of the thing they audit.

**Delete it**, and replace with the first-party plugin described in
`figma-plugin-brief.md`.

---

## Minor

- `encodeSegment` is duplicated verbatim in `compiler/src/font-url.ts:5` and
  `cli/src/commands/build.ts:44`. Both return a fallback on malformed input
  without the comment the fail-loudly rule asks for.
- `chalk` is pinned to `4.1.2` (the last CJS release) in an otherwise ESM
  toolchain.
- `luminance.backgroundColors` in scatter includes `shadow`
  (`design-system.ts:549` via `BACKGROUND_COLOR_NAMES` — actually `['bg','ev']`;
  the *default theme* includes `shadow`). A shadow ink is not a surface you set
  text on; including it in a legibility group is conceptually muddled even though
  it happens not to change the current result.
- `validateLuminance` returns `deltaValid: false` with `actualDelta: 0` for empty
  groups rather than throwing — a "valid-looking failure" shape that a caller can
  easily misread.

---

## Suggested order

1. **Finding 1** — wire `validateLuminance` into build-time generation. Highest
   value per hour by a wide margin; the logic already exists and is tested.
2. **Finding 3** — per-ramp-level contrast diagnostics. The strongest new
   capability available to TFS, and unique to its alpha-first design.
3. **Finding 4** — surface headroom in the Workbench. Small, highly visible.
4. **Finding 2** — decide the metric story (separation vs legibility; consider
   APCA) and stop overclaiming.
5. **Finding 6** — hard-type the grammar. Wide-reaching but mechanical.
6. **Finding 9** — delete `figma-sync`; **Finding 5** — fix or disable P3.
7. **Findings 7, 8** — API surface, themes tests.

Related: `figma-plugin-brief.md` (Figma plugin brief), `decision-ledger-vocabulary.md`
(vocabulary rulings).
