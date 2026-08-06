# v0.5 domain audit: spacing, gap, borders, time, motion, and shadows

Status: the validated Scale/Range corrections in this audit are implemented on
`codex/v05-foundation`. Generic Axes remain deliberately separate.

This audit separates proven behaviour from legacy source shape. It deliberately
does not retrofit the deferred generic-axis model or rename public fields without
an explicit workshop verdict.

## Executive status

| Domain        | Keep now                                                               | Correct before v0.5 migration                                    | Defer behind an explicit verdict                             |
| ------------- | ---------------------------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------ |
| Spacing       | multiplicative atomic scale, `min` boundary                            | exact input validation; ordered-scale and stable-identity checks | shared `size` axis source shape                              |
| Gap           | references to Spacing; five-position Size Range                        | implemented                                                      | automatic axis following                                     |
| Border radius | references to Spacing; five-position Size Range                        | implemented                                                      | automatic axis following                                     |
| Border width  | one deliberate scalar in the common case                               | stop requiring duplicate unchanged modes                         | optional axis overrides when width genuinely changes         |
| Time          | simultaneous named scales; references consumed by Motion               | require CSS time units and a genuinely ordered atomic scale      | whether numerical step identities remain the lasting grammar |
| Motion        | property-agnostic composites, easing references, fixed Strength Range  | implemented                                                      | optional derivation helper                                   |
| Shadow        | ordered multi-layer composites, typed references, fixed Strength Range | implemented                                                      | categorical variants only after a real case                  |

## Cross-domain finding: today has categories, not axes

The current IR knows two switchable categories: Color and Size. Spacing,
Typography, Gap, Border radius, and Border width independently repeat local
`modes`; the generator merges equally named overrides and the CSS transformer
routes them through the Size selector. This works, but the relationship is
implicit and name-based.

That is the legacy mechanism which the ratified Axis model will eventually
replace. The migration must be explicit because an axis needs to answer:

- which domains participate;
- which domain follows another domain by reference;
- whether an axis is author- or environment-controlled;
- how independently active axes resolve collisions.

Until that model exists, v0.5 must not merely rename `modes` to `axes`. That would
change vocabulary without fixing the source model.

## Spacing

### Proven

- `--sp-min` plus `--sp-1…n` is a compact, useful atomic Scale.
- The multiplier formula is transparent and easy to author.
- Every mode preserves the consumer-facing token names.
- Generated raw values, units, and mode evidence are available in the IR and
  Workbench.

### Concrete gaps

- Unknown fields inside a spacing token object are not rejected at runtime.
- `min` is not required to be lower than `base`, so the supposed minimum can
  duplicate or exceed `--sp-1`.
- Different modes may declare different `range` values. Missing override tokens
  then silently inherit from the default mode, producing a partly switched
  Scale instead of one stable identity set.
- Family-local modes duplicate an axis decision that should eventually be
  declared once.

### Recommendation

Keep its generated CSS grammar. Harden the exact input and ordered-scale
invariants now. Require every mode participating in the same current Size
category to expose the same scale identities. Move the authoring source to a
shared Axis only with the complete generic-axis implementation.

## Gap and Border radius

These two domains currently have the same structure and should continue sharing
machinery.

### Proven

- They deliberately reference Spacing rather than inventing another ruler.
- Reference metadata preserves both the semantic choice and resolved value.
- Their small semantic ranges prevent arbitrary one-off values in consumers.

### Resolved gaps

- The fixed range is now `min / s / base / l / max`, matching the semantic
  Size Range grammar. `base` emits unsuffixed `--gap` or `--bdr`.
- Every Size mode repeats the same mapping merely to follow a corresponding
  Spacing mode.
- `spacingMode` selection falls back through matching names and then the default.
  That is convenient but implicit; a typo can select a different ruler unless
  validation sees an explicit reference.
- An optional `unit` can relabel a resolved Spacing number without converting
  it. For example, Spacing `8px` can become Gap `8rem`. That is not a valid
  reference operation and should be removed or replaced with an explicit
  absolute-value escape hatch.
- Resolved `min / s / l / max` values are not checked to be strictly ordered.

### Implemented decision

The misleading unit relabelling is rejected and ordered resolution is
mandatory. Existing four-position systems must recalibrate explicitly. In
the eventual Axis model, an unchanged Gap/Radius mapping should be authored once
and follow the active Spacing mode automatically; only a genuinely different
mapping should require an override.

## Border width

### Proven

- A single structural width is the correct common-case opinion.
- Zero remains a valid authored boundary where a system intentionally removes a
  border.

### Concrete gap

The default theme repeats `1px` for `default`, `small`, and `large` even though
the design decision does not vary. This is source noise and falsely suggests
that Border width participates in the Size axis.

### Recommendation

Make the default authoring shape one scalar. Allow axis-specific overrides only
when the value actually changes. Continue emitting the existing unsuffixed
`--bdw` token.

## Time

### Proven

- Named Time scales are simultaneous namespaces, not switchable modes.
- The default scale receives ergonomic `--t-*` names; additional scales receive
  `--t-{identity}-*` names.
- Motion references a scale and step explicitly and exposes milliseconds and
  seconds in its generated contract.

### Concrete gaps

- Time accepts any syntactically CSS-like unit until Motion happens to consume
  it. A standalone Time system can therefore emit an invalid duration such as
  `100px`.
- `base: 0` creates an entire scale of duplicate zero values. Reduced Motion now
  has an explicit semantic override, so zero is no longer a defensible Time
  Scale.
- `min` is not required to be lower than `base`.
- Unknown fields inside a scale token object are not rejected at runtime.

### Recommendation

Keep simultaneous named scales and existing CSS names. Require `ms` or `s`, a
positive base, and `0 <= min < base`. Keep literal zero as a Motion policy value,
not an atomic Time scale. Defer changing numerical step identities until a real
consumer demonstrates that another fixed vocabulary is better.

## Motion

The conceptual core is strong:

- composites are property-agnostic fragments of duration, easing, and delay;
- call sites own selectors and animated properties;
- named easings are portable to CSS and JavaScript engines;
- every composite makes a deliberate Reduced Motion decision.

The fixed sparse `min / lo / base / hi / max` Range is implemented. `base` is
required and unsuffixed. Reduced Motion retains explicit inheritance and may
override or preserve each authored position; it cannot add positions absent
from the standard range. Categorical variants and easing interpolation are not
part of v0.5.

## Shadow

The conceptual core is also strong:

- Box and Text shadows are distinct grammars;
- each value is an ordered multi-layer Composite;
- colors and Alpha positions are semantic References;
- the helper refuses to invent layer pairing, inset state, or color transitions.

Box and Text share the fixed sparse `min / lo / base / hi / max` Range while
retaining distinct layer grammars. `deriveShadowRange()` is optional authoring
sugar and returns the foundational Range shape; complete resolved layers appear
in contracts and Workbench. Categorical variants are not part of v0.5.

## Safe implementation sequence

1. Done: add exact-object and ordered-scale validation.
2. Done: resolve Gap/Radius as a five-position Size Range.
3. Done: resolve Motion and Shadow as five-position Strength Ranges.
4. Done: change source, contracts, migration guide, stock theme and fixtures.
5. Implement shared Axes separately; do not hide them inside this domain cleanup.
6. Rebuild the stock example and exact Scatter review workspace after each
   public change.
