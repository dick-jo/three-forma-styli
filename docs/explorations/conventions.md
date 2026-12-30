# Exploration: component conventions in TFS

Proposal, 2026-12-30; nothing here is ruled or built. The founder wants the personal CSS skill to become
first class in TFS: authorable, systematic, and delivered to agents.

## What exists

| Source                                    | Has                                                                                                                                                     |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `css-style-guide` skill                   | property order, nesting, `--loc-*`, class naming                                                                                                        |
| `svelte-component-architecture`           | anatomy, state attributes, the fit standard; its examples still say `primary` / `secondary`                                                             |
| The founder's painting app (Sep–Oct 2026) | the most settled version: `rank`, `clrway`, `fit`, `size` as shared types; `fit.css` proven in 32 of 32 layouts; `clrway.css` sets one variable per hue |
| Scatter                                   | the same ideas under several names: `emphasis`, `intent`, `variant`; `clrway`, `colorway`, `color`                                                      |

## It is three things, and each needs a different home

| Part                 | Example                                                      | Home                                                                     |
| -------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------ |
| **Shared anatomy**   | `rank`, `clrway`, `size`, `fit`                              | authored in TypeScript; TFS generates the CSS and the types              |
| **Mechanical rules** | property order, named transitions, unknown variables         | a Stylelint setup that fixes what it can; agents need not remember it    |
| **Judgement**        | nest to mirror the markup, generic names, when to use `aria` | one short Markdown file the author owns; the standard one ships with TFS |

A single long skill does all three badly: it can't be checked, and skills often go unopened (see
[agents.md](./agents.md)). The guide carries the anatomy and points to the judgement file.

## Sketch

```ts
// anatomy.ts
export const anatomy = defineAnatomy({
	rank: ['pri', 'duo', 'tri', 'tet', 'pen'], // how loud
	clrway: 'colorways', // which hue: a colour group from colors.ts
	fit: true, // who sizes it, per axis: itself (intrinsic) or its parent (extrinsic)
});
```

`size` needs nothing: it is always `min s base l max`.

- `generated/anatomy.css`: the fit rules, and one class per hue that sets `--clrway`. A component
  derives its steps from that, so ranks and hues add up instead of multiplying: `4 + N` rules, not `4 × N`.
- `generated/anatomy.js` and types: `Rank`, `Clrway`, `Size`, `Fit`, `fitClasses()`.

What a rank looks like stays in the component. TFS owns the words, not the button.

## Open questions

Asked 2026-12-30: rank as the word; classes for props and attributes for state; icon colour; `.host`;
the button's default fit; which frameworks.
