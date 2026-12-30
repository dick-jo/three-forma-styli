# Exploration: agents that know the design system

Proposal, 2026-12-30; nothing here is ruled or built. Sample output:
[agent-guide-sample.md](./agent-guide-sample.md).

**Problem:** agents don't know how TFS works, or what one particular system contains and what
each name is for. Today they would read 624 lines of `tokens.css`, which has values but no purposes.

## Proposal

| Piece                   | Says                                                 | Written by                     | Loaded                 |
| ----------------------- | ---------------------------------------------------- | ------------------------------ | ---------------------- |
| Block in `AGENTS.md`    | "before styling, read the guide"; the few hard rules | TFS, between markers           | always; a few lines    |
| `generated/guide.md`    | this system: every name, its purpose, its modes      | TFS, on every build            | when styling           |
| Docs in the npm package | how to author and change a TFS system                | TFS, matches installed version | when editing a system  |
| Stylelint setup         | fails on variables that don't exist                  | stock rule + `tokens.css`      | in the app's lint step |

**Purposes come worked out** (founder, 2026-12-30: writing them must not be a chore):

- TFS words what TFS names: positions, Gap, Layers, Alpha, Time.
- The standard theme words what it names: colours, text roles, `ctl-h`, easings. `tfs init` copies them.
- A theme (`extends`) has the same names, so it inherits every purpose.
- Only a new name needs a new line. The build mentions one without a purpose; it never fails.

**Who writes them, and when** (recommended, not ruled): a person, or an agent working with them,
while designing. The line sits beside the value, is reviewed and is committed. The build only
arranges these lines into the guide; no AI runs in a build, so the same files always give the
same output. If a name has no line, the guide says so and nothing is guessed. For example:

```ts
defineColors({
	tokens: { bg: oklch(…), ev: oklch(…) },
	purposes: { ev: 'surfaces raised off the page: cards, menus' }, // field name not ruled
});
```

This adds one optional field where the author names things; nothing else in TFS changes.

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

## Test before building

Fresh agents build the same page from the standard theme, with and without the sample guide. Count
invented variables, hard-coded values, wrong-purpose choices and tokens used. Build it only if it
clearly helps, and keep the test to check later wording.
