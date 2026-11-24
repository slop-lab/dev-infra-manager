# Verification profiles

## Existing control-plane host installation

The connection and lifecycle scenarios use temporary state and local HTTP
services. To additionally exercise real SSH, run:

```bash
DIM_TEST_EXISTING_CP_SSH=1 pnpm --dir tests exec vitest run \
  scenarios/harness/localExistingControlPlaneSsh.test.ts
```

This creates a disposable container running sshd and two HTTP services. It
verifies authenticated forwarding, rejects an unrelated listener before the
credential callback, and emulates user-systemd runtime-directory recreation
after reboot and stale-socket cleanup after a killed SSH process. It uses a
fake systemd manager to launch the actual unit command; it does not validate
systemd boot ordering on a fresh VM or modify the operator's services.

`DIM_TEST_INSTALLED_HOST_PLUGINS=/absolute/installed/runtime` additionally
enables the installed-SDK case in `localExistingControlPlane.test.ts`. It loads
that package read-only and writes selection and connection files only under
the fixture's temporary HOME/state. It never reuses installed credentials.

## Examples in fresh VMs

The canonical practical and VM runtime receipts are required before main/release
under the [normative verification contract](../specs/12-verification.md#main-and-release-qualification).
Run the owning DIM scheduler jobs or the same commands on authorized disposable
local hosts. GitHub `verify.yml` automatically checks portable Node 24/26
contracts; those hosted checks do not establish physical-runtime acceptance.

`.github/workflows/examples.yml` and `integration.yml` are optional manual
entrypoints for configured disposable self-hosted runners. They do not run on
pushes, tags, pull requests or merge groups and must not be required GitHub check
contexts. The examples workflow needs an x86-64 runner labeled `dim-native-qemu`
with the [fresh Ubuntu VM prerequisites](bootstrap-ubuntu-vm.md#disposable-fresh-vm-acceptance-profile).
Real readable/writable `/dev/kvm` remains required; missing KVM fails unavailable,
and neither TCG nor successful skips count. An offline optional GitHub runner
leaves that chosen dispatch pending; use DIM/local execution for required
qualification. Never expose production DIM state or credentials to test runners.

The same gate runs inside a DIM workspace with an explicit `container-kvm`
runtime grant. Start with `just verify examples-vm-preflight`; it tests actual
KVM VM creation as the current user and reports tool, memory and disk
requirements. The [workspace development guide](../../scripts/development.md#kvm-example-verification-inside-a-workspace)
shows installation and creation. No host Docker socket is passed into that
workspace. The ordinary `container` runtime does not expose KVM.

From a clean exact candidate in that workspace or on the test host, run:

```bash
DIM_EXAMPLES_VM_LOG_ROOT=/absolute/private/examples-evidence \
  bash scripts/checks/examples-vm-smoke.bash
```

The wrapper creates a Git bundle and manifest for the current commit and tree,
verifies `GITHUB_SHA` when supplied, and boots separate simultaneous Ubuntu
VMs for the control plane and DIM host. The control-plane VM installs only its
standalone runtime and declared control-plane plugins. The host VM installs the
host runtime and declared host plugins, connects to the remote service, and runs
the example `verify-vm` stages in its real Sysbox workspaces. The VMs have
independent disks, processes and DIM state. Their service connection crosses
the VM boundary through a host-key-pinned SSH tunnel; service listeners stay
on each VM's loopback interface. It is not an in-process
or same-VM substitute. The separate bootstrap profile still tests the
`ordinary` and `control-qemu` installation roles independently.

Control-plane package preparation is a separate foreground `control-plane-install`
stage, with its own bounded command, exit result and exported stage log. It installs
the selected recipe plugins and the practical fixture's router/ingress plugins
before starting any service readiness wait. The caller owns the private guest
runtime directory; the serving entrypoint requires its completed preparation
receipt and performs no package installation. Service activation keeps its
180-second deadline. A package-install failure therefore reports that phase
directly rather than appearing as an unavailable service.

Cache routing is recorded in `cache-routing.json`. The gate discovers this
workspace's selected mirror URLs, or accepts `DIM_EXAMPLES_CACHE_CATALOG` with
the existing URL-only catalog schema. Missing selection is reported as `direct`;
it does not imply that a cache on the physical host is inherited. APT/npm/Docker
client configuration is applied before guest installation, and Docker selection
is bound to the bootstrap resume identity. Fixed Node/pnpm/Just/Sysbox downloads
are seeded from the outer content-addressed cache and verified again by each
installer. See the [cache setup and limits](../../scripts/development.md#kvm-example-verification-inside-a-workspace).
The outer invocation must succeed as well as its guest stages; teardown or
evidence-export failure is not acceptance. Logs remain under the selected
evidence directory, and the workflow uploads them even on failure. It uploads
`examples-vm-source-<SHA>` separately with the exact commit/tree evidence.

GitHub branch protection, if configured, should require only the hosted
`portable (Node 24.19.0)` and `portable (Node 26.5.0)` contexts. Workflow source
does not configure external repository rules. Real main/release qualification
remains a separate DIM/local acceptance decision with validated exact SHA/tree
receipts. A missing GitHub hardware check is not runtime success and does not
require creating a nonexistent self-hosted runner queue. Release candidates
must satisfy the [required verification](../guides/releasing.md#required-verification)
against their exact frozen source.

The existing separate-VM provisioner now prepares test-owned LLM issuer/read
authorities and shared ingress, builds an Incus VM image from the reviewed Ubuntu
disk/Node seed, and refreshes only the disposable user's manager after group
setup. The host needs 8 GiB; the outer runner needs at least 16 GiB. Native and
practical services remain on the separate CP VM, reached through pinned SSH.
No operator/provider account credentials are copied into CI or workspaces.

The ordinary recipe runs required local and real public-CLI SSH journeys with an
explicit test model, actual OpenCode file tools, nonce-correlated scoped router
accounting, the fresh owned session, production URL-envelope HTTP/auth checks,
real auxiliary Incus/KVM lifecycle/artifact/revoke, and a separate private
installation update retaining a running authenticated service and nested data.
Configuration, source/seed identities, image fingerprints and artifact closure
are derived from provisioned state. `practical-runtime.json` is mandatory and
validated against source SHA/tree before the job can pass; source-only tests,
preflight, an absent receipt or a skipped heavy job are not runtime acceptance.
The deterministic provider is under `tests/` only and is not external-provider
qualification. Such account qualification remains an optional authorized lane.

## Source checks and logs

GitHub's `verify.yml` runs portable checks on pinned Node 24.19.0 and 26.5.0:
locked dependencies, CLI–host contract type checking/build/packing, frozen wire
checks, actual local/SSH transport, host source architecture and content-bound
package identity. Run `node scripts/checks/check-portable-source.ts` with one
of those toolchains to reproduce it. Per-stage logs and the actual contract
package archive are retained. A green hosted check is neither the complete
source gate nor hardware acceptance.

`just check-source` runs the complete developer gate in a disposable,
pinned Node 24 container: type checks, builds, tests, executable example recipes,
privileged service fixtures, package shapes and the production dependency audit. Select the other
supported lane with `DIM_SOURCE_NODE_MAJOR=26 just check-source`. Both complete developer lanes use
a fixed two-CPU container limit. The portable hosted jobs do not run that container.
`just check-source-native` runs type checks, builds, ordinary tests and the
examples' lightweight `verify` stages with the installed supported
toolchain; it does not run privileged fixtures or VM example stages.

For the strong QG stage, use `just check-source-native --quality` with
the [reviewed QG installer](../../.dim/qg/README.md). It runs a full source
quality scan before type checks and builds, and fails if the tool is unavailable.
`just check-quality` runs that scan by itself; use its staged or changed modes
only when you intentionally want a smaller diagnostic view.

The authoritative managed DIM `source` job remains the full locked workspace
build, type checks and ordinary test suite. `.dim/ci/runner.yml` selects
`scripts/ci/source.bash`; `.dim/repos.yml` requires that ordinary-sysbox job.
Its Node version and resource profile come from the operator's digest-pinned
job image and worker slot; it is not automatically a Node 24/26 matrix.
Review the actual descriptor and runtime evidence. Cold/cached practical VM
qualification remains a separate explicit hardware workflow and release gate.

The Native source script also accepts `--quality` when trusted runner setup
can provide the same verified installer. The ordinary Native and public
hosted jobs do not yet enforce QG: the published QG release does not ship
the reviewed preset. Their pass is not evidence of a QG pass.

The repository's DIM source job, `scripts/ci/source.bash`, prepares pinned pnpm
10.13.1 and Just 1.43.1 inside the disposable job. Just uses the same verified
architecture-specific installer as the standalone source-gate image. The runner
also uses their shared Debian tool bootstrap when system tools are missing,
including jq and the trusted Docker CLI. Package installation requires the
container's service-autostart denial policy; it never starts a Docker daemon.
When this script is container PID 1, it re-executes under tini so cancelled
test descendants are reaped, including jobs started without Docker `--init`.
The runner
executes scripts from `/run/dim/job/script` with the repository checkout as their
working directory; this source job resolves repository files from that directory.
Verified candidate trees arrive without `.git`; the job creates a local snapshot before
dependency installation or builds, with hooks/signing disabled and command-local
author identity. Existing Git worktrees and their HEAD remain unchanged. This
metadata supports source-tool tests; it does not alter candidate acquisition or
the descriptor's exact commit/tree authority.
The job appends an exact-checkout `safe.directory` setting only to its process
environment, retaining existing Git environment entries. This lets container
root read a verified checkout owned by the worker UID without writing global
Git configuration or trusting unrelated repositories.
The focused disposable smoke can be run with
`DIM_TEST_SOURCE_CI_IMAGE=node@sha256:REVIEWED_DIGEST pnpm --dir tests exec vitest run scenarios/harness/sourceCiPreflight.test.ts`.
It checks the real system-tool installation, absence of running Docker services,
Just download and local Git initialization with stand-ins for
the subsequent full build/check/test commands.

The terminal shows the current stage and a heartbeat every 30 seconds. Passing
command output stays in private per-stage logs under `.local/checks/run.*`.
Failures print the command's exit status, log path and last 160 lines; the
complete output remains in the file. Container logs are copied back before the
owned container is removed, including on failure. `DIM_CHECK_LOG_DIR=/path`
selects a different log parent. `DIM_CHECK_VERBOSE=1` also replays successful
stage output and enables the test runners' full reports. Outer-stage logs can
be tailed on the host immediately. Inner logs remain in the printed container
and `/tmp/dim-source-checks` directory until export; use `docker exec` with that
container name to inspect them while checks are running.

Direct Vitest commands omit passing test names and successful-test console
output by default, while retaining failure diagnostics and final counts. The
CLI’s Node reporter omits passing rows but preserves stdout/stderr that Node
cannot reliably attribute to a test result.
GitHub uploads per-lane source-check logs even on failure, separately from the
exact-source evidence. No installed DIM service or provider credential is needed
for this source gate.

### Browser user journeys

The same exact-candidate `Web journeys` job also runs the non-Git workbench lane
before its Git-specific journeys. It uses disposable Web sessions, synthetic
host/service controllers and real LLM owner/ledger fixtures, with no installed
operator configuration or real provider inference:

```bash
DIM_CHROMIUM=/absolute/path/to/chromium pnpm --dir tests run test:web-non-git
```

Build matching packages first. The lane covers workspace lifecycle/resources,
tools/routes, account access, service authority, browser locations and session
recovery, uncertain writes and stale responses. Safe screenshots selected by the
journeys are uploaded separately from the Git evidence. Its serve fixture and
scope limits are documented in
[`tests/web/non-git-workbench`](../../tests/web/non-git-workbench/README.md).
This browser gate does not establish real SSH/Sysbox/VM effects, provider OAuth
or inference, or staged pinned OpenCode client integration. Those remain separate
runtime/operator gates. Adding this workflow step does not dispatch DIM CI,
publish an artifact or configure a required repository check automatically.

The `Web journeys` workflow runs the default-operator review journey on every
development push and on pull requests and merge groups targeting main. Making
its `review` check mandatory requires the repository's admission rules to select
it; adding a workflow does not change those rules. It connects disposable real Web,
host console and Native Git services, creates/imports a project through the UI,
opens pending evidence, obtains reviewer access through account settings,
signs in again, approves and promotes a candidate, then verifies the actual Git
ref. It does not pregrant the browser's reviewer role or use installed operator
credentials. Run locally after building packages:

```bash
DIM_CHROMIUM=/absolute/path/to/chromium pnpm --dir tests run test:web-journeys
```

This is an explicit browser gate, separate from Vitest's ordinary `.test.ts`
suite. See [journey ownership and diagnostics](../../tests/web/journeys/README.md)
for the replaceable UI adapter, safe failure artifacts and how to add a journey.
Current source journeys are not installed-VM verification. The examples VM gate
still checks separate control-plane and host VMs without browser flows; a future
installed environment adapter can reuse the same review journey.

The narrower managed branch browser check starts disposable Native Git and Web services,
then creates a `development` → `main` proposal, verifies the required reviewer,
approves it and promotes it through the UI. With Chromium installed, run:

```bash
DIM_CHROMIUM=/absolute/path/to/chromium pnpm --dir tests exec tsx --conditions=dim-source web/plugins/nativeBranchMerge.e2e.ts
```

`pnpm --dir tests test:scenarios` runs cross-package checks on an ordinary developer
host. It packages existing matched `dist` outputs when testing installation; it
does not rebuild shared packages. Run `just build-packages` first.

With an already built workspace image, run the explicit live container checks:

```bash
pnpm --dir tests exec tsx ../scripts/checks/base-workspace-runtime-smoke.mts IMAGE
just verify workspace-agent IMAGE
```

The optional [Tailscale gateway](../guides/tailscale.md) has a separate live check:

```bash
DIM_TAILNET_WORKSPACE_IMAGE=REVIEWED_LOCAL_WORKSPACE_IMAGE just verify tailscale-gateway
# Direct equivalent after checking local Docker, Sysbox, TUN and the selected image:
DIM_TAILNET_WORKSPACE_IMAGE=REVIEWED_LOCAL_WORKSPACE_IMAGE pnpm --dir tests exec tsx --conditions=dim-source scenarios/live/tailscaleGateway.e2e.ts
```

It creates a disposable Headscale tailnet and exercises the actual gateway,
workspace DNS/routing and nested-agent connectivity. It does not use host
Tailscale credentials, sockets or node state. Runtime prerequisites are checked
before the Just recipe starts the fixture.

The [public/private Project example](../../examples/projects/native-multiple-repositories/README.md)
is also exercised directly from its checked-in files:

```bash
pnpm --dir tests exec vitest run scenarios/execution/multipleRepositoryExample.test.ts
DIM_NATIVE_MULTI_REPOSITORY_IMAGE=REVIEWED_WORKSPACE_IMAGE pnpm --dir tests exec vitest run host/core/multiRepositoryWorkspaceRuntime.test.ts
```

The first command composes a disposable native Git service with the actual CI
workflow compiler plugin, imports the example's two independent Git trees and
reviewed policies, and runs its scripts against exact selected inputs. It needs
Git, Bash and `cmp`, with no provider login or installed control plane. The
second also needs host Docker, Sysbox and an existing reviewed workspace image;
it checks real proposal Git, selected directories, persistence through recreation
and public-only isolation, then removes its own workspaces. Its default skip in
source CI is not physical-runtime acceptance. Required plugins and services for
the other examples are listed in the [example verification matrix](../../examples/README.md#what-the-checks-establish).

The first checks owned storage, nested Docker, resource updates/unlimited,
private temporary data, SSH keys and registered service/session recovery through
stop/start/recreation. It also checks repeated nested exits for leaked zombie
processes and rejects missing initialized storage. The second uses the compiled
CLI and actual in-guest capability for assigned resources, CPU concurrency,
self restart/recreate and session continuation. Both create disposable resources
and discard their own workspace/storage. They do not modify installed DIM services.

CI execution has a separate live gate for both public runtime names:

```bash
pnpm --dir tests exec tsx ../scripts/checks/native-ci-runtime-smoke.mts container DIND_SUPERVISOR_IMAGE UBUNTU_IMAGE@sha256:DIGEST
pnpm --dir tests exec tsx ../scripts/checks/native-ci-runtime-smoke.mts vm QEMU_SUPERVISOR_IMAGE UBUNTU_IMAGE@sha256:DIGEST
```

Use the reviewed Docker-in-Docker base for the container supervisor. Build the
VM supervisor with `dim execution qemu-image IMAGE:TAG` or its source Dockerfile
under `packages/host/plugins/execution-worker/src/native-qemu-runner-assets`. The VM lane requires
KVM. Both lanes use an ordinary Ubuntu job image, install an OS package through
real DNS/egress, deliver read-only plugin configuration and verify workspace
output. The VM lane also checks that job root cannot remove its PID fence.
Image archives are extracted only inside the VM; the host never unpacks them.

For an offline KVM check of free-page reporting, build a fresh ordinary QEMU
supervisor, use its local image ID, and leave the fixture's pinned Ubuntu image
in the local cache:

```bash
DIM_TEST_NATIVE_QEMU_RUNNER_IMAGE=sha256:IMAGE_ID pnpm --dir tests exec vitest run \
  host/plugins/execution-worker/nativeQemuFreePageReporting.test.ts
```

The fixture checks guest negotiation, the PID limit and retained output. It
does not measure host memory savings or qualify the Ubuntu hardware runner.

The QEMU service ownership and process-safety fixtures require a root-owned,
canonical Node interpreter and root filesystem operations. Run
`pnpm --dir tests test:qemu-service` only in a disposable root environment.
This profile tests filesystem ownership, bounded subprocesses, startup, signal
handling and cleanup. It does not execute a VM or prove KVM availability.

For a local container run, use an immutable source-built execution scheduler service
image as `BASE_IMAGE`. Build a test-only tools image from that image ID:

```bash
docker build --build-arg BASE_IMAGE="$BASE_IMAGE" --tag dim-qemu-fixture-tools --file - . <<'DOCKERFILE'
ARG BASE_IMAGE
FROM ${BASE_IMAGE}
USER root
RUN apt-get update && apt-get install -y --no-install-recommends curl openssh-client git procps && rm -rf /var/lib/apt/lists/*
DOCKERFILE

repo="$(pwd -P)"
cd tests
docker run --rm --init --network none --user 0:0 \
  --mount "type=bind,src=$repo,dst=$repo,readonly" \
  --tmpfs "$repo/tests/node_modules/.vite-temp:mode=1777" \
  --tmpfs "$repo/tests/node_modules/.vite:mode=1777" \
  --workdir "$repo/tests" --entrypoint /usr/local/bin/node \
  dim-qemu-fixture-tools node_modules/vitest/vitest.mjs run \
  --config vitest.privileged.config.ts --no-file-parallelism
```

The container receives no network, Docker socket, or KVM device. `--init` reaps
orphaned process groups so cleanup tests observe actual process termination.
Actual VM execution remains a separate hardware gate:
`just verify native-qemu-guest-mechanics-kvm` requires a capable disposable host.

`just verify native-idle-service-images` tests current service images.
`just verify installer-artifacts` installs matched tarballs through the real
facade into temporary prefixes. These are distinct checks: an image probe does
not prove a deployment transaction. Installer package tests separately cover
rollback, ownership and fail-before-mutation behavior.

Guest integration delivery has an additional disposable Sysbox check:

```bash
DIM_GUEST_INTEGRATION_IMAGE=sha256:REVIEWED_LOCAL_IMAGE_ID \
  pnpm --filter @this-project/tests exec vitest run --config vitest.config.ts \
  host/core/guestIntegrationRuntime.test.ts --maxWorkers=1
```

It creates an ordinary repository without `.dim`, checks unchanged-file reuse
and repair after recreation, then delivers to one explicitly selected nested
container while leaving another untouched. Its tiny nested Node image is made
from the reviewed workspace's existing binaries without a registry download.
The owned workspace, volumes, nested containers and image are discarded. This
tests the shared delivery path; plugin discovery and scoped requests have
separate real HTTP/client tests, and each integration retains its own behavior
checks. It does not install plugins into existing operator workspaces.
