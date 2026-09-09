# TFS decision ledger

Decisions the TFS builder agent made on Dick's behalf, surfaced for ratification.
Rulings are Dick's; recommendations were the reviewer's. This is the record — the
review itself happens conversationally, in batches.

Started 2026-07-27.

---

## The governing distinction (ruled: RATIFIED)

TFS has two kinds of naming, and they get **opposite** treatment:

- **Grammar** — how tokens are *shaped*: the alpha ladder, the `min/s/l/max`
  ramp, prefixes, the `-x` extension pattern. **HARD-TYPED.** This is the
  mechanism by which "the decision is already made for you" is true, and what
  makes two unrelated TFS projects legible to each other.
- **Vocabulary** — what things are *called*: `pri`, `neu`, `ink`, and
  app-specific roles like `shimmer-a`, `network-ethereum`. **OPEN.** Core
  genuinely cannot know these.

Invariant #1 ("core never contains an application role") is a statement about
**vocabulary**. Hard-typing the **grammar** does not violate it. The prior
implementation applied the vocabulary principle to grammar and made everything
soft — that is the root cause of items 1, 2, 5 and 8 below.

Underlying principle worth stating in the docs: TFS names are **positional**
(`lo`/`hi`/`min`/`max` describe a location on a ramp), not absolute
(`100`/`200`/`300` pretend to be absolute and aren't — which is why systems
using them always end up with `150`). Same reason `polarity` beats `light/dark`.

---

## Batch 1 — vocabulary & naming

| # | Decision as built | Ruling | Action |
|---|---|---|---|
| 1 | `AlphaSchedule` is `Record<string, number>` — ramp vocabulary unconstrained | **REJECT** | Hard-type to a literal union. Canonical ladder `non/min/lo-x/lo/hi/hi-x/max` |
| 2 | Gap/radius hard-typed `min\|s\|l\|max` while the alpha ladder is open | **REJECT (inconsistency)** | Resolve toward #2's strictness, not #1's looseness |
| 3 | `ColorTokens = Record<string, Oklch>` — role names fully open | **RATIFY** | No change. Roles are vocabulary. `pri/neu/ink` belong in `themes` as canonical, not in core as constraint |
| 4 | Two scale vocabularies: `sp-*` numeric, gap/radius named | **RATIFY — deliberate** | `sp-*` is atomic; `bdr-*` derives from it. Second layer of "decision already made". **But see open issue below** |
| 5 | All prefixes configurable (`config.prefixes.*`) | **REJECT** | Prefixes are grammar. Fix them |
| 6 | Alpha infix `-a-` configurable, collides with role names (`clr-shimmer-a-a-min`) | **REJECT** | Keep `shimmer-a` as a legal name; fix the *encoding* — distinct delimiter, or keep emitting the structured family/variant split |
| 7 | `base` reserved for the unsuffixed role recipe | **HOLD** | Correct, but unspecifiable until the open issue below is settled. Sequence after |
| 8 | `packages/themes` has zero tests | **REJECT** | It stops being a demo of "any way works" and becomes *the canonical system*. Deserves tests |

### Open issue raised by #4 (Dick's finding) — "what does unsuffixed mean?"

The same syntactic position means three different things:

- bare colour (`clr-pri`) = the **maximum** (full opacity)
- bare typography (`prose`) = the **middle** of the ramp
- bare radius = **does not exist**

Probable rule: *unsuffixed = the canonical value of that family*, which
legitimately differs per family — but it must be **written down**, because today
it is accidental. This also resolves Dick's dislike of `-m-`/`medium`/`base`
levels: none are needed, because unsuffixed already *is* the middle where a
middle is meaningful. **Blocks #7.**

### Explicitly ruled OUT

- **`lo-xx` and beyond.** The `-x` pattern must not be a user freedom. Seven
  levels is the spec; changing it is a TFS version change, not a config knob.
  Otherwise the unbounded ramp returns through the back door.
- **Hue-rotation auto-derivation of auxiliary colour families.** No current use
  case. Same shape as the `figma-sync` failure — substantial, plausible, aimed
  at nothing. Park until a real project needs it.

---

## Escalated out of batch 1

**The luminance-delta constraint needs its own audit pass.** Dick describes it as
the main use case and simultaneously "a bit halfbaked in many places". It is
TFS's strongest differentiator — "guarantee legible/appealing themes from a few
swatches" is a claim nobody else makes. If it is shaky, that outranks every
vocabulary item in this batch. Audit before further naming work.

Related: [[project-tfs-thesis]]
