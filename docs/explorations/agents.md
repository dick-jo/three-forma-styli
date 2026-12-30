# Exploration: agents that know the design system

Proposal and tests, 2026-12-30. The guide and purposes are built (see the Board); the lint setup and
shipped authoring docs are not. Real output:
[guide.md](../../tfs/tests/fixtures/everything/expected/guide.md).

**Problem:** agents don't know how TFS works, or what one particular system contains and what
each name is for. Today they would read 624 lines of `tokens.css`, which has values but no purposes.

## Proposal

| Piece                   | Says                                            | Written by                     | Loaded                 |
| ----------------------- | ----------------------------------------------- | ------------------------------ | ---------------------- |
| Line in `AGENTS.md`     | "before styling, read the guide"                | the app; `tfs init` prints it  | always; one line       |
| `generated/guide.md`    | this system: every name, its purpose, its modes | TFS, on every build            | when styling           |
| Docs in the npm package | how to author and change a TFS system           | TFS, matches installed version | when editing a system  |
| Stylelint setup         | fails on variables that don't exist             | stock rule + `tokens.css`      | in the app's lint step |

**Purposes come worked out** (founder, 2026-12-30: writing them must not be a chore):

- TFS words what TFS names: positions, Gap, Layers, Alpha, Time.
- The standard theme words what it names: colours, text roles, `ctl-h`, easings. `tfs init` copies them.
- A theme (`extends`) has the same names, so it inherits every purpose.
- Only a new name needs a new line. The build mentions one without a purpose; it never fails.

**Who writes them, and when** (ruled 2026-12-30): a person, or an agent working with them,
while designing. The lines sit together in `purposes.ts`, are reviewed and are committed. The build only
arranges these lines into the guide; no AI runs in a build, so the same files always give the
same output. If a name has no line, the guide says so and nothing is guessed. For example:

```ts
definePurposes({ colors: { ev: 'surfaces raised off the page: cards, menus' } });
```

The same text can also feed Workbench, editor hints and Figma variable descriptions.

**Not proposed:** an MCP server (files already do it), a skill as the main route (often never
opened), `DESIGN.md` as the source (no proper modes, shadow tokens or z-index; could be an export later).
Personal CSS style stays in the founder's own skill: taste across projects, not facts about one system.

## Evidence

| Source                                                                                                                                            | Finding                                                                                                                                        | Weight                                   |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| [Vercel](https://vercel.com/blog/agents-md-outperforms-skills-in-our-agent-evals)                                                                 | Index in `AGENTS.md` 100%; skill 53%, or 79% when told to use it; nothing 53%. Skill not opened in 56% of cases                                | measured; their own framework            |
| [ETH Zürich](https://arxiv.org/abs/2602.11988)                                                                                                    | **Against:** context files don't generally raise success and cost over 20% more. Overviews don't help; put in only what isn't already findable | measured; bug fixing, not design systems |
| [Atlassian](https://www.atlassian.com/blog/how-we-build/atlassians-design-md-is-here-what-we-learned-testing-portable-design-context-in-practice) | One 80 KB `DESIGN.md` used far more tokens than their MCP server or skill                                                                      | measured; "not conclusive"               |
| [GitHub Primer](https://github.com/primer/primitives/blob/main/contributor-docs/agents/token-authoring.md)                                        | Tokens carry `usage` and `rules` for agents, and an agent-facing guide ships with them                                                         | closest precedent; no results published  |
| [50 token files](https://learn.thedesignsystem.guide/p/50-design-token-files-one-problem)                                                         | About 15 of 50 describe tokens. Without descriptions the brand red went on a delete button in 2 of 3 runs; with them, 0 of 2                   | anecdote, by the author's own account    |
| [Claude Code docs](https://code.claude.com/docs/en/memory)                                                                                        | Reads `AGENTS.md` only when there is no `CLAUDE.md`, unless that imports it. Keep such files under 200 lines                                   | reference                                |

No controlled test of a design-system guide turned up, so ours needs its own.

## Test, round 1 (2026-12-30)

Six fresh agents (Opus 5.6) built the same page ([brief](./agent-test/BRIEF.md)), three with a
hand-written sample guide. All had the design system's folder, source and comments included, and the same
instruction to use its variables. The [scorer](./agent-test/score.mjs) was fixed beforehand.

|                                     | With guide | Without   |
| ----------------------------------- | ---------- | --------- |
| Wrong-purpose choices, of 35 a page | 0 · 0 · 0  | 3 · 1 · 3 |
| Invented variables or classes       | 0          | 0         |
| Hard-coded values (an icon's `1em`) | 0          | 1 page    |
| Tokens used, average                | 75k        | 75k       |

- Every wrong choice was the same one: `--sp-*` for padding instead of `--gap-*`. It looks
  identical today and drifts apart once a theme changes Gap.
- The rest was right without a guide, because the standard theme's source has comments. The
  worded purposes work; this says little about the guide file itself.
- The guide saved nothing: all three agents given it still opened `tokens.css`. It has to say
  that it is complete.
- Not covered: an app that has only `generated/` (a published component library), smaller models,
  long sessions.

Every agent also built the same missing pieces: a focus ring of `calc(var(--bdw) * 2)`, and a page
width of `calc(var(--sp-12) * 8)` (one used 9). Evidence for the parked `focus` and layout ideas in
[groupings.md](./groupings.md).

## Test, round 2 (2026-12-30)

Same page and scorer, two agents each, with only `generated/`: no source, so no authored comments.

|                                     | Nothing   | Purposes as comments in `tokens.css` | Guide     |
| ----------------------------------- | --------- | ------------------------------------ | --------- |
| Wrong-purpose choices, of 35 a page | 1 · 5     | 0 · 0                                | 0 · 0     |
| Invented names, hard-coded values   | 0         | 0                                    | 0         |
| Tokens used                         | 80k · 76k | 85k · 83k                            | 60k · 63k |

- Purposes fix the choices wherever they are written. Without them, agents also got layers wrong.
- The guide costs about a quarter less, because it says it is complete: neither agent read all of
  `tokens.css`. In round 1, without that line, all three did.
- Two agents each is a small sample. Both rounds point the same way.

**Conclusion:** build the guide, and print the same purposes as comments in `tokens.css` for anyone,
person or agent, who opens that instead.

## Check of the built guide (2026-12-30)

Two more agents, only `generated/`, with the real guide and the one line `tfs init` prints: 0 · 0 wrong
of 35, nothing invented or hard-coded, 67k · 63k tokens. Both still looked into part of `tokens.css`,
one of them for the light colours, to work out contrast. The guide has no colour values; add them only
if that keeps happening.
