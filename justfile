set shell := ["bash", "-uc"]

mod runner 'just/runner.just'
mod verify 'just/verify.just'

default:
    just --list --list-submodules

# Install the locked monorepo dependencies without changing the lockfile.
install-dependencies:
    pnpm install --frozen-lockfile

# Type-check all workspace packages without emitting build output.
typecheck:
    pnpm run workspace:check

# Check the full JS/TS source tree by default using the reviewed QG installer.
[positional-arguments]
check-quality *args:
    @node scripts/checks/check-quality.ts "$@"

# Run all workspace unit and integration tests that require only Node.js and pnpm.
test:
    pnpm run workspace:test

# Build all publishable workspace packages.
build-packages:
    pnpm run workspace:build

# Run the complete source gate in its pinned, isolated container.
check-source:
    @bash scripts/checks/source-gate-container.bash

# Run the isolated source gate explicitly.
check-source-container:
    @bash scripts/checks/source-gate-container.bash

# Run the source gate with pinned native tools; --quality also enforces QG.
[positional-arguments]
check-source-native *args:
    @bash scripts/checks/check-source-native.bash "$@"

# Prepare matched package and image candidates from one reviewed monorepo commit.
prepare-local:
    bash scripts/prepare-source-build.bash

# Install the complete local profile, or connect a host using --connections DIRECTORY.
install-local *args:
    bash scripts/install-source-build.bash {{args}}

# Remove current-user local DIM after confirmation; --dry-run previews, -y accepts defaults.
uninstall-local *args:
    bash scripts/uninstall-source-build.bash {{args}}

# Remove current-user local DIM data, then install the prepared source candidate.
reinstall-local *args:
    bash scripts/reinstall-source-build.bash {{args}}

# Restart the managed controller with the currently installed DIM package set.
restart-controller:
    if command -v mise >/dev/null 2>&1; then mise exec -- dim controller restart; else "${DIM_INSTALL_PREFIX:-$HOME/.local}/bin/dim" controller restart; fi

# Build the host and its contracts, then select it explicitly for the source client.
run-cli *args:
    pnpm --filter @slop-lab/dim-host-core... run build
    DIM_HOST_EXECUTABLE="$PWD/packages/host/core/dist/application/host-main.js" pnpm --dir tests exec tsx ../packages/cli/core/src/cli.ts {{ args }}

# Check that the local CLI source can be executed without installing it.
check-run-cli:
    just run-cli -- --help >/dev/null

# Diagnose host readiness with the local CLI source.
doctor:
    just run-cli doctor

# Build the Docker-compatible Project workspace runtime image.
build-workspace-image:
    just run-cli workspace image build

# Build the Docker-compatible Project workspace runtime image for local sources.
build-local-workspace-image:
    image_version="$(bash scripts/checks/local-build-version.bash)"; DIM_LOCAL_BUILD_VERSION="$image_version" DIM_WORKSPACE_IMAGE="dev-infra-project-workspace:$image_version" just run-cli workspace image build
