# Three Forma Styli (TFS)

A designer's opinionated shorthand for design systems. You write a few readable
TypeScript files of deliberate choices (colours, spacing, type, shadows, motion).
TFS derives the repetitive scales and emits framework-neutral CSS variables and
exact TypeScript types for your app.

> **Status:** `three-forma-styli` is on npm (0.7.0). (0.4.0 was four `@three-forma-styli/*` packages.)

## Try it

A design system is one folder: config, family files, fonts, and `generated/`.

**Inside an existing app** (npm shown; pnpm/yarn work the same):

```sh
npm install -D three-forma-styli
npx tfs init        # creates ./design-system/
npx tfs dev         # finds ./design-system; builds its generated/, serves Workbench
```

The app imports `design-system/generated/styles.css` once, from its entry file.
**SvelteKit/Vite:** add `server: { fs: { allow: ['design-system'] } }` to `vite.config.ts`
(the dev server only serves allowed folders, so fonts would 403), and an alias such as
`$design` → `design-system/generated` keeps imports tidy.

**As its own project** (a system shared by several apps):

```sh
mkdir my-system && cd my-system && pnpm init
pnpm add -D three-forma-styli typescript
pnpm tfs init .     # this folder is the design system
pnpm tfs dev
```

**Several sites from one template:** a small config per site that `extends` the shared one.
See [tfs/README.md](tfs/README.md#several-sites-one-design-system).

`tfs build` writes `generated/`; `tfs check` fails CI when it is stale;
`tfs fonts inspect <files>` shows what font files offer.

## Read first

- [docs/founder-board.md](docs/founder-board.md): every current product decision.
- [docs/progress.md](docs/progress.md): the rebuild runbook and where we are.

## Where things live

| Path                   | Job                                                                              |
| ---------------------- | -------------------------------------------------------------------------------- |
| `tfs/`                 | the one npm package, `three-forma-styli`: authoring helpers, build, CLI, runtime |
| `tfs/themes/standard/` | the standard theme, and the example to read                                      |
| `tfs/tests/`           | tests, including the everything-project fixture                                  |
| `workbench/`           | the review UI opened by `tfs dev`; reads TFS's data file only                    |
| `figma-plugin/`        | TFS Token Sync: applies `generated/figma.json` to a Figma file                   |
| `docs/`                | the Board, the progress file and `explorations/`                                 |

## Figma

`output: { figma: {} }` in `tfs.config.ts` writes `generated/figma.json` (optionally
`figma: { modes: { size: ['regular'] } }`; Figma allows 4 modes per collection).
Colours and numbers become variables (one collection per axis, plus `base`); text
and shadows become styles bound to them. Easing, time and layers are listed as not exported.

Install the plugin once: `pnpm install && pnpm build` in this repo, then Figma desktop
→ Plugins → Development → **Import plugin from manifest…** →
`figma-plugin/manifest.json`. Run it, with `tfs dev` running, and press **Sync from
tfs dev**. It creates and updates by name and never deletes; stale items are listed.

**No colours yet?** `tfs/themes/lofi` is the standard theme in grey, for sketching. Build it with
`node tfs/dist/cli.js build tfs/themes/lofi` and pick `tfs/themes/lofi/generated/lofi/figma.json` in
the plugin. Syncing a real design system into the same file later recolours the sketches, because
the names are the same.

## Developing TFS itself

`pnpm install && pnpm check` in this repo. To try unreleased changes in another project:
`pnpm build` here, then `npm install -D ~/project-local/three-forma-styli/tfs` there.
Publish from `tfs/` (`npm publish`; needs npm 2FA).

What changed between versions: [tfs/CHANGELOG.md](tfs/CHANGELOG.md).

## Recovery

The full pre-rebuild tree, including all old docs and notes, is tag `pre-v05-cleanup`.
