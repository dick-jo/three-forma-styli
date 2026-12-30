# Exploration: groupings, contracts and knobs

Ideas under discussion since 2026-12-29. Rulings move to the Board; this file keeps
what is decided-but-unbuilt and what is still open.

## Decided, built

- Light/dark axis is `scheme` (`data-scheme-mode`); "theme" means a whole skin.
- **Control heights are a Spacing range** (`'ctl-h'` → `--sp-ctl-h-s` …), not a
  "controls" kind. Generic named ranges of one scale; symmetric sizes; ranges live
  with the scale they pick from. Path there: controls → gauge → rungs → semantic
  range like Gap. Companions (padding, icon gap) were rejected: they vary by situation.
- **Tiers in files:** `foundations/` (one property per position) and `roles/` (several);
  text roles are `defineTextRoles` in `roles/text.ts`. Later: `surface.ts` in `roles/`, and
  `layout/`. References point down or sideways only.
- **Layers** are positions, not meanings: `min / lo-x / lo / hi / hi-x / max` → `--z-*`,
  0 is the page and has no token. Rejected: semantic names (`--z-sticky` is wrong the first
  time a sticky header must sit above the nav), numbered steps (`--z-3: 4` misleads,
  `--z-3: 3` adds nothing), a `--z` or `--z-base` token (always 0, never needed).
- **Baked themes** are one config per site that `extends` the shared one; values only, names
  checked. Rejected: `themes: { alice, bob }` in one config (puts every site in one file and
  builds them all together), plain spreading with no check (a forgotten colour built fine).
- TFS owns kinds and laws; author owns names and values; standard theme owns defaults.
  Built in only with a law or a derivation.

## Open

**Laws vs constraints** (parked by founder): law = objectively broken, build fails
(text taller than its box, negative inner radius); constraint = optional authored
judgment, warns (24px target size, luminance). Likely first law: listed text roles
fit each control height, across every mode.

**Groupings** by what they must line up with:

| Grouping | Lines up with       | Examples                                  | Status                                            |
| -------- | ------------------- | ----------------------------------------- | ------------------------------------------------- |
| Marks    | the line of text    | checkbox, radio, switch, inline icon, dot | sized from `lh` / `cap`; wants a demo first       |
| Controls | each other, inline  | button, input, select, chip, tag          | done: `ctl-h` range                               |
| Rows     | each other, stacked | menu item, option, table row, nav item    | hazy: control height, or aligned to surface?      |
| Surfaces | their nesting       | card, panel, popover, dialog, sheet       | role; concentric radius law; await designs        |
| Layout   | the page            | sections, columns, prose                  | founder stewing; `section gap` an early candidate |
| States   | (across all)        | hover, pressed, selected, disabled, focus | needs proposals and demos                         |

Draft state model (ui-sdk data attributes are the hooks):

| State    | Treatment                               | Draft token                               |
| -------- | --------------------------------------- | ----------------------------------------- |
| hover    | own foreground laid over fill, alpha lo | `--state-hover` → `--a-lo`                |
| pressed  | same, alpha hi                          | `--state-pressed` → `--a-hi`              |
| selected | accent tint fill + accent foreground    | `--state-selected` → a colour + alpha     |
| disabled | whole element faded, no pointer         | `--state-disabled-opacity`                |
| focus    | ring outside the edge                   | `--focus-width`, `--focus-offset`, colour |
| invalid  | edge takes the error colour             | a colour identity                         |

**Knobs** (parked until the founder's Figma explorations): density · roundness ·
separation (border / shadow / tone) · tempo · palette · type. Radical looks come from
channels, not values: components wire every channel; knobs switch channels on or off.
Prior art: Radix Themes, Material 3 schemes.

**Breakpoints:** `@custom-media` emitted, expanded by Lightning CSS / postcss until
browsers ship it (Firefox flag only, Dec 2026); TS constants; modes switch at them.

**Media activation:** axes switch only by `data-*` attribute, so a no-JS static page
can't follow `prefers-color-scheme` or switch size modes at a breakpoint. Proposed:
`activation: { attribute, media: { light: '(prefers-color-scheme: light)' } }`,
attribute still wins. (Progress B7.)

## Founder's taste and reasoning (read before proposing)

The founder spent a long session on this; do not make them repeat it.

- **Generic over literal names.** TFS began from hating canonical `red`: you care
  about `pri` and `neu`. The same goes for components: `--sp-ctl-h`, not "button
  height". Names say what a value is calibrated for, not who may use it.
- **Pedantic about taxonomy and naming,** all the way down. Bring a recommendation
  with conviction; expect pushback on names; settle names before building.
- **Opinionated vs agnostic** is a standing tension. Resolution: TFS stays agnostic
  (kinds and laws), the standard theme is the opinionated, orthodox example.
- **Passes, not piles.** Designing a system goes atoms → groups (roles) → page
  (layout). Files should follow the passes, which is why `typography.ts` holding
  roles felt wrong, and why mixed umbrellas (`box.ts`, `depth.ts`) were rejected.
- **Simple first, polish later.** The founder asked for the small version that
  covers most ground (one generic height ladder), with richer layers added on top
  only when real designs ask.
- Fixed z-index habit: only 0–12 (and −1 for technical reasons); layers formalise it.
- Designs heavily in Figma; every new token should land in Figma variables.

### Rejected on the way to spacing ranges

| Option                                                                  | Why rejected                                                                                                                      |
| ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `defineControls` / `control.ts`                                         | too prescriptive and not zoomed out; tags, tabs, rows also share heights                                                          |
| `gauge` (kind)                                                          | concept liked, word never sat right                                                                                               |
| rungs with companions (height + padding + radius + gap + text per rung) | padding, icon gap and even text vary by situation; only height is truly shared                                                    |
| bare `--h-1…n`                                                          | too generic; this is a known semantic grouping, like Gap                                                                          |
| `--control-h` / bare `--{name}-*`                                       | Board rule: named extras carry their domain prefix (`--a-pri-*`, `--shd-glow-*`), which also signals "semantic pick from spacing" |
| `box.ts` (marks/gauges/surfaces), `depth.ts` (shadow + layers)          | mixed two sorting rules (value kind vs UI job); shadow stays `shadow.ts`, layers get their own file                               |
| a special marker prefix for semantic tokens                             | Gap has none; the domain prefix is the signal                                                                                     |

### Other settled points

- The founder works in Next.js; ui-sdk (Vercel Labs, beta) is the chosen headless
  layer over Base UI, beta cost accepted. Both expose state as data attributes, so
  TFS work doesn't depend on the choice.
- Layers values approved as tabled above. Folder tiers (`foundations/`, `roles/`)
  approved. "Role" is the accepted word for pass-two compositions.
- Text fit inside a control is a law (fails the build) when built; the 24px target
  size is an optional constraint. Founder parked the full laws/constraints design.
- Marks: founder hazy, wants a demo later. Surfaces: "could be a heavy hitter",
  wait for designs. Layout: founder stewing; "layout › section › gap" appeals.
  States: "epic lifesaver", needs proposals and demos; founder has a hard
  unifying-states problem to describe later.
- Higher-order knobs: founder will hand-roll radically different looks in Figma,
  then return to brainstorm how TFS could produce them.
