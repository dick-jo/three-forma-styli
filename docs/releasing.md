# Releasing to npm

The four public packages are published under the npm scope
`@three-forma-styli`. Changesets records release intent and maintains changelogs;
its fixed group keeps the packages on one coordinated version because the compiler
and CLI compose the exact core and source-preset APIs from the same release. This deliberately
favours a predictable pre-1.0 toolchain over independently versioned packages.

The production Scatter app currently consumes `@three-forma-styli/core`; it does
not consume the CLI or themes package at runtime.

## Current release state

`0.4.0` is the current coordinated package release. Normal pull requests prove
the deterministic source, type, package and generated-artifact contracts on one
supported Linux/Node configuration. Broader environment and browser rehearsal
is intentionally kept out of the required pull-request path.

Before publishing another version:

- [ ] Merge the reviewed change to `master`.
- [ ] Manually dispatch the **Release verification** workflow for the exact
      merge commit and review every job.
- [ ] Run `pnpm release:version` from clean `master` and review the coordinated
      package/changelog/lockfile diff.
- [ ] Publish under `next` when a production canary is warranted, install that
      exact version in Scatter, and explicitly regenerate its design-system
      package.
- [ ] Promote to `latest` only after Scatter's owned deterministic checks and
      manual product review pass.

## Safe release sequence

1. Add `pnpm changeset` with every user-visible package change. Choose the
   semver impact of the public API; the fixed group advances all four packages.
2. When preparing a release, start from a clean `master`, run
   `pnpm release:version`, and review every version, changelog and lockfile change.
   Commit and merge that release-preparation diff before publishing.
3. Run `npm whoami` and confirm the account can publish the scope.
4. Manually dispatch the **Release verification** GitHub Actions workflow for
   the exact release commit. For a local equivalent, run
   `pnpm install --frozen-lockfile` and `pnpm check:release`.
   `check:release` builds and checks the workspace, installs all four packed
   artifacts into a clean temporary consumer, checks the import API, public
   declarations and executable, then exercises the static Workbench in pinned
   Chromium. The separately reported release workflow also rehearses Node 22,
   Windows and optional FontTools conversion.
5. Review each package listed by `pnpm exec changeset status --verbose`. The
   release gate already packs every package and rejects leaked `workspace:`
   protocols or incompatible public APIs.
6. Publish the fixed release through Changesets. The release gate builds the
   complete workspace once; each package's `prepack` lifecycle then verifies
   those immutable entrypoints without rebuilding or cleaning shared output.
   This is deliberately safe when Changesets invokes package publishes
   concurrently:

   ```bash
   pnpm release:publish
   ```

7. Verify `npm view @three-forma-styli/core version` and the other packages,
   then push the tags produced by Changesets.

Do not use plain `npm publish` while manifests contain `workspace:` ranges.

## Recommended production canary

For changes that can affect generated CSS or runtime color conversion, publish
with `--tag next`, install that exact version in Scatter, explicitly regenerate
its owned design-system output, run its deterministic checks and perform manual
visual QA, and only then promote the version:

```bash
pnpm exec changeset publish --tag next
npm dist-tag add @three-forma-styli/core@<version> latest
npm dist-tag add @three-forma-styli/themes@<version> latest
npm dist-tag add @three-forma-styli/compiler@<version> latest
npm dist-tag add @three-forma-styli/cli@<version> latest
```

In Scatter, update the exact private `@repo/design-system` authoring dependency,
privately regenerate its owned `generated/` tree, and run its package and
application checks plus final manual visual review. Browser-performance concerns
such as layout shift and font loading remain product concerns owned by Scatter;
they are not implied by the TFS release workflow. Never treat a successful
package publish as proof that generated CSS is visually unchanged.
