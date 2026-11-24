# Strong source quality

`just check-quality` checks the tracked and non-ignored working tree, with
untracked JS/TS source under `packages`, `tests`, `scripts`, `tools`, and `examples`. It runs the
reviewed `quality-recommended` preset: Oxlint correctness errors fail the check;
SonarJS cognitive complexity (limit 15) and identical functions remain warnings,
so they are visible without changing upstream severity. The two backends use the
same source and artifact globs from the reviewed DIM candidate. The preset's
inherited Git, file-layout, documentation, and suppression-reason rules also
run at their upstream severities. The command does not install Git hooks or
start a daemon.

## Prepare the reviewed tool

Obtain `installer.tgz` from the reviewed DIM #18 handoff. Use Node.js 24 or 26
and pnpm 10.13.1. Extract outside the candidate checkout, in a directory
controlled by the developer or trusted runner setup. `archive` must be the
absolute path to the reviewed archive.

```bash
printf '%s  %s\n' 91df8a23e107f61e868dc17eae54ffb054bcb05354607c5d6061fc8613e2352b "$archive" | sha256sum -c - &&
setup=$(mktemp -d) &&
tar -xzf "$archive" -C "$setup" &&
(
  cd "$setup/installer" &&
  sha256sum -c SHA256SUMS &&
  npm_config_registry=https://registry.npmjs.org/ npm_config_optional=true \
    pnpm install --frozen-lockfile --ignore-scripts
) &&
export DIM_QG_INSTALLER="$setup/installer"
```

Stop if archive verification, extraction, or installation fails. Keep optional
dependencies enabled; they include both quality backends and the platform binding.
The entry point verifies installer inputs against [the reviewed manifest](installer.sha256),
then loads that install's upstream core and complete `qualityRecommendedRules`
array. It does not fetch or fall back to packages on `PATH`. As with any
preinstalled tool, its installed files must come from trusted setup.

The runner passes only [DIM's explicit policy](source.yaml) to the core rather
than invoking the CLI, which would discover nested QG configs even under
ignored local checkouts. User-local or nested QG configs and daemons do not
affect this gate; the upstream rule set and generated-artifact defaults apply.
Working-tree scans do not read ignored untracked paths, such as local VM disks.
Tracked files remain in scope even if ignored, so Git hygiene rules still detect
them. Staged scans use the Git index.

## Run the check

```bash
just check-quality                                        # full working tree (default)
just check-quality --full --format json                   # machine-readable diagnostics
just check-quality --staged                               # changed paths and bytes from the index
just check-quality --working-tree                         # unstaged changes, not untracked files
just check-quality --changed --base "$BASE" --head "$HEAD" # Git range; inspect the checked-out bytes
just check-source-native --quality                        # full quality stage before other source checks
```

Changed modes lint the complete selected files, not only edited lines. Range
mode uses `BASE...HEAD`; `HEAD` defaults to the checkout's `HEAD` commit. It uses
working-tree bytes, so use a clean checkout of the requested head for exact
commit checks. Missing history fails instead of yielding a green delta. Use the
full scan in a Native job when trusted acquisition provided only a synthetic
snapshot commit.

A Native job with the reviewed installer provisioned by trusted setup can run
`scripts/ci/source.bash --quality`; this adds the full quality stage and fails
if the installer is unavailable or the quality check fails. The normal Native
source job, isolated developer source gate, and public hosted checks remain
separate and are not evidence of a quality pass. Do not configure the Native
flag until the installer can be supplied to that job.

## Provenance and public CI

The reviewed producer archive is based on QG
`ea3f0dd5f257c1840475ccde4c1ed643985ee8a0`; its SHA-256 is
`497b396c74512e9f2faedc35e51f2f64f6deddf459ed493a8be8c0d2b30c2c50`.
Its three QG 0.1.1 tarballs are local `file:` inputs to a frozen pnpm lock;
all other locked dependencies are resolved from public npm. The reviewed
resolution includes ESLint 10.15.0, SonarJS 4.2.2, TypeScript parser 8.73.0,
TypeScript 5.9.3, and Oxlint 1.94.0.

The public npm tarballs for `@slop-lab/qg`, `@slop-lab/qg-core`, and
`@slop-lab/qg-rules-recommended` at `0.1.1` have different SHA-256 digests
from the reviewed producer. The public CLI does not load `quality-recommended`,
and the public recommended package does not ship that preset or declare its
backend dependencies. Public `qg-check-runner`, `qg-rules-files`, and
`qg-rules-git` at `0.1.1` do match the reviewed lock integrities. The producer
needs to publish a new, exact release containing the reviewed CLI and quality
policy, with matching core, before DIM can pin a semantically equivalent public
closure and enable this stage in its routine hosted and Native jobs. No private
registry or tarball is configured as a public CI dependency.
