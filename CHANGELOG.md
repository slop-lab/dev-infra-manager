# Changelog

All notable changes to this project are documented here.

## [Unreleased]

Target: `0.10.0` internal development candidate. No publication or deployment
is implied by these source changes.

- Install and run Oh My Pi in persistent workspaces through agent-tools.
  Explicit setup verifies the pinned Bun release, honors the workspace npm
  mirror, and configures pinned Context Mode, Caveman and Serena integrations.
  OMP and OpenCode ignore Serena's generated directory across workspace
  worktrees. Other tools can add workspace-wide Git rules with `dim-git-ignore`.
  Incus VM workspaces resolve user-installed launchers in non-login commands.
  Incus guest preparation leaves piped input available for the requested
  command, and graceful VM shutdown allows up to two minutes.
  The OMP launcher finds workspace language projects from source subdirectories,
  and Serena activates the current project automatically.
  Workspace operators can run T3 Code as a per-workspace service and open it
  from DIM Web through an approved HTTPS route with one-time browser pairing.

- Recover retained workspace LLM connections through their explicitly selected
  original gateway without issuing new principals or rotating scoped credentials;
  restore the prior connection after failed transport repair without overwriting
  concurrent guest endpoint or metadata edits even when the credential is unchanged.
  Operators can stage an exact acquired-source auto-attachment enrollment and
  matching control-plane issuer grant together without changing live files.
  On systemd user hosts, workspace service bridges survive shutdown of the
  caller service or session that started them, so in-flight model streams stay connected.
  Cancellation before a service channel opens no longer starts a guest helper.
  Report missing gateway selection with `dim llm recover` guidance; preserve a
  running workload and expose failed integration preparation instead of hiding
  readiness failure behind an unqualified running state. Detect unavailable guest
  boot identity before integration preparation with exact-UUID, activity-aware
  keep-data recovery guidance instead of blaming healthy cache URLs. Diagnose
  the recorded Sysbox time-namespace startup incompatibility without changing
  daemon settings, restarting workloads or falling back to another runtime.
  Seed container checkouts using DIM-owned staging rather than the system
  temporary directory, so global temporary-file quotas do not block creation.
  Provide a host-only workspace CPU and memory snapshot for owned container
  scopes, with distinct unavailable samples and restart-safe counter identity.
  Extend the explicit
  selected-host real-use gate to ordinary repositories, real application schema
  handoff, scoped auxiliary VMs and isolated installation updates, reporting
  unavailable acceptance lanes as blocked rather than passing skips. Installed
  example entrypoints accept explicit reviewed same-base local builds only after
  validating exact package closure and installer archive identity.
  Preserve the internal host protocol through normal public-CLI SSH bootstrap,
  consume owned approved production URL envelopes, and bind OpenCode monitoring
  and routed request accounting to the run's fresh session and correlation nonce.
  Load the adapter as an explicit ES module and retire only exact reviewed,
  privately owned obsolete adapter bytes; preserve edited or unsafe files with
  actionable preparation failure. Require practical deterministic
  runtime coverage in the existing trusted CI gates without development-push
  hardware runs. Explicit DIM CI qualification can use an operator-pinned Ubuntu
  hardware VM, exact bounded parent context and redacted retained diagnostics;
  ordinary development CI remains source-only; explicit runtime-recovery
  qualification candidates also run the owned recovery VM job. VM workspaces
  and auxiliary VMs
  share one operator-controlled startup budget across admission, guest agent,
  Docker and helper readiness, cancelling overdue probes and independently
  cleaning up failed new starts. Reconnect only the exact observed local Incus
  TLS record and operation-EOF transport failures during read-only readiness
  probes within that same budget, retaining the actual failure in deadline
  diagnostics without weakening TLS or replaying lifecycle operations. Prepared
  example images select a single Incus guest agent instead of competing with the stock LXD agent. External provider
  qualification remains separate. Fresh local installation validates paired CI
  credentials through the matching installed admin package without requiring dependencies in the
  original source checkout. Compose separate example control planes by exact
  package identity, keeping feature credentials with their owners and starting
  providers before repository listeners.

- Speed up trusted CI checkout materialization by reading exact objects through
  one Git batch process per selected repository. Keep Git fetch integrity checks
  and per-job extraction limits without rehashing each object in DIM.

- Make Git services independently composable through DIM-independent
  `@slop-lab/gs-*` packages. Support standalone durable repository policy and
  protected promotion, review/merge, optional diff/blame, PR/discussions, CI and
  synchronization, plus a portable typed client. Require selected policy
  providers and exact durable evidence; recover accepted promotions without
  replaying authorization. Keep DIM activation, Project/workspace mapping,
  credentials, transport and scheduler placement in inward adapters. Preserve
  stored hook/evidence identities and prepare an offline source export with
  original history and per-file provenance, without publishing or deploying it.

- Keep review inspection and decision output concise by default. Provide compact
  `--agent` review status with bounded evidence lists and explicit omission
  counts; request patches and full history with `--full --json`.

- Repository imports consistently configure `.dim/` review with the connected reviewer, preserve explicit review and CI policies, and report missing review configuration without silently waiving protection. Initial preparation honors the operation deadline, attests the serving generation, and distinguishes explicit rejection from an unconfirmed write without blind retries or discarding immutable import intent.
- CI source acquisition reports bounded authentication, transport and timeout failure codes, per-phase timing and Git subprocess byte counts for both Sysbox and QEMU without exposing read credentials or raw errors. Recognized Git discovery and RPC failures retain a fixed response category or numeric HTTP status; a Git backend outage no longer masquerades as a stale execution lease. Scoped log inspection exposes a nonempty diagnostic prefix when a verified empty retained stream contradicts it, without presenting that prefix as a complete log. Hardware attempts prepare each distinct pinned image once; failed acquisition remains failed required evidence.
  CI workers reuse Git's received-object integrity checks instead of rehashing
  every candidate object during extraction. Exact candidate selection and safe
  extraction limits remain enforced.
- Native CI jobs reading the same repository no longer invalidate each other's
  Git reads just by requesting a read lease. Lease admission stays ordered with
  repository changes, and real changes still invalidate stale authorization.
- Let workspace agents request exact-candidate DIM CI and inspect job status,
  verified log tails and downloadable failure artifacts through their scoped
  `dim-ci` integration. Retain bounded full logs and explicitly selected files
  after runtime cleanup, resume interrupted uploads without rerunning candidate
  code, and connect the private execution query role during local installation.
  Preserve guest-root-owned private container artifacts through an exact-owned
  stopped-runtime archive handoff before removal, without changing source
  permissions. Validate bounded archives and single-link metadata before exposing
  files, keep QEMU's shared-file path unchanged, and retain valid logs with closed
  export/capture failure diagnostics independently of command success.
  Offer an explicit Ubuntu hardware execution profile with nested KVM and
  disk-backed temporary storage and explicit bounded source manifests for exact
  scheduled practical VM validation, with temporary host-loopback emergency SSH
  and fresh pinned per-VM keys for operator diagnosis. Reserve separate bounded
  hypervisor headroom without increasing guest memory; ordinary source checks
  keep their lightweight execution path. Ordinary QEMU CI guests can return
  unused pages to the host without changing memory limits or requiring page
  reporting for the job to run. Allocate worker capacity from explicitly bounded
  operator pools as compatible work queues, and drain idle workers without
  interrupting execution, result upload or owned cleanup. Keep scheduling
  decisions separate from host worker lifecycle and use pool-scoped authority.
  Reuse verified dependency-only VM baselines for repeated practical checks,
  while creating fresh control-plane and host identities and installing the
  exact candidate anew. Retain an explicit cold-installation check and report
  which preparation mode ran, with stage timings and downloadable evidence.
  Reduce cold image transfers by storing the guest disk and bootstrap runtime
  once, with their final permissions.
- Add `dim cp` for explicit operator-machine to workspace file transfer through
  local or SSH-selected hosts. Preserve binary streams, require explicit
  recursive and overwrite choices, pin workspace/runtime identity, and reject
  unsafe archive paths, escaping or unresolved links, hard links and special files without
  extracting untrusted archives on the host.
- Materialize repository-independent DIM environment guidance and current
  workspace discovery automatically. Report immutable identity, runtime and
  declared isolation, host identity, scoped service/capability access and update
  freshness without operator credentials or changes to agent/model settings.
  Distinguish an unreachable bridge or absent workspace KVM grant from host
  capability; the existing explicit KVM runtime can invoke a fixed in-workspace
  VM-descriptor verification without acquiring host administration authority.

- Pin production validation and service images to Zod 4.6.6 to reject oversized
  constrained collections before walking their elements, addressing
  [GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5).

- Retain a small versioned CLI–host wire contract with explicit capability
  negotiation. Move command parsing, help and workspace creation orchestration
  into the host; the CLI keeps host contexts, terminal transport and pinned
  loopback forwarding. Install and update CLI and host independently, preserve
  compatible clients during host updates, and reject incompatible staged hosts
  before activation. Frozen v1 peers verify compatibility without importing the
  current codec.

- Make `install-local` install and update the complete development profile,
  including prepared Native Git/execution images and every bundled host and
  control-plane plugin. Preserve running workspaces, service credentials and Web
  accounts, refresh managed Web CLI connections, checkpoint service data before
  local updates and reconnect the new generation automatically. Keep the writable development image registry separate
  from package mirrors and honor cache-data retention during clean reinstall.
  Resolve retained optional-service plugins through the matching installer facade,
  recognize owned KVM containers during ingress restoration, and bound local
  package installation with descendant cleanup on timeout or cancellation. Prefer
  cached npm metadata without forcing offline resolution or changing user configuration.
  Resolve bundled transitive dependencies from their reviewed local artifacts
  instead of probing the registry for unpublished development versions.
  Keep prepared package identities consistent across host locales without
  weakening package-content or immutable-image verification.
  Support host-only installation from existing control-plane role connections,
  optional owned SSH forwarding, generation attestation and retained reconnect
  settings without deploying services on the new host. Add a dependencies-only
  fresh-VM bootstrap, ensure SSH prerequisites, and use the pinned supported
  source toolchain when mise is unavailable. Discover accessible existing managed
  Projects from the authenticated Git service and explicitly attach them through
  CLI or Web with independent host-local repository defaults. Preserve existing
  selections, workspaces and immutable import evidence without reimporting source,
  changing protected refs or granting cross-authority access.
  Detect and restart an already active managed controller from its managed
  state/runtime identity and exact installed host entrypoint during host updates,
  while retaining the independently selected CLI and reconnecting existing clients.

- Split managed Git into independent repository, code-review, merge-policy,
  Git CI and webhook control-plane plugins. Repository hosting no longer
  requires review, CI or a workflow compiler. Name Git review, merge policy
  and tracing plugins explicitly as Git service extensions. Shared service-call
  packages use the `dim-service-client-*` family; Git review tracing libraries
  distinguish the shared engine from language runtimes. The managed deployment preset
  composes the full workflow, while repository policies explicitly select
  their features. Host policy transport and control-plane lifecycle remain
  independent of feature implementations. Approvals bind the complete policy;
  changing it requires renewed approval. Add mandatory reviews for paths or
  specific JSON fields and extend matching through named providers. Project-owned
  matchers can change, but an independent rule requires review of their own code
  and settings; their output cannot waive that review. Optional brokered review
  tracing protects observed imports and configuration reads automatically, while
  explicit target reads support field-level decisions. A shared tracing library
  and separate control-plane/runtime plugins keep language execution outside
  the review service; the Node adapter runs without a repository mount or
  credentials in disposable Docker containers. Read evidence participates in
  review identity and is rechecked before promotion. Support TypeScript detectors
  with original-source dependency hashes and optional dispatch through the existing
  scheduler to a host task handler. CI and detector tasks share durable scheduling,
  lease fencing and worker recovery. Managed workspaces discover `dim-ci` to
  request and inspect exact ordinary-branch candidates through their current
  repository grant, without reviewer or promotion credentials. Requests pin the
  current policy and immutable plan, deduplicate exact retries, and expose every
  planned job without treating absent or failed evidence as success. Preserve
  recorded delivery history across generation updates and skip absorbed proposal
  refs during automatic startup. Unacknowledged historical events also require
  freshly proved current-generation delivery intent. Journal live proposal
  acceptance before review publication so same-generation crash recovery can
  finish that exact action without granting authority to startup history.
  Explicit ordinary-branch merge preparation retains its CI delivery intent.
  General execution uses the named scheduler
  and worker plugins and `dim execution worker`; CI contracts retain CI-specific
  messages, while execution contracts own shared scheduling data. Plugin author
  APIs use explicit `/plugin-api` entrypoints. Execution hosts receive bounded file reads
  instead of repository or approval credentials. Compose named protected-ref
  update constraints at the repository boundary,
  alongside non-rewritable history, current approvals and quality evidence.
  Restart recovery never replays an unapplied authorization. Use `--policy` with
  the namespaced
  repository policy file and the separate `dim-code-review` and
  `dim-merge-policy` operator clients.

- Add pull requests with immutable revisions, structured diffs, general and
  line comments, optional blame, approval and protected merge in Web and host
  plugin commands. Keep diff, PR, discussion and blame services separately
  composable. New source pushes retain old discussions while invalidating stale
  approval. Publish portable Git models and controlled React components without
  DIM dependencies; DIM adapters retain authentication, storage and promotion
  authority. Extract real discussion and blame models/parsers into standalone
  libraries. Connect ordinary branch/tag PRs to CLI diff, blame, exact-revision
  approval/revocation and protected merge; keep Web preparation, human decisions
  and merge separate. Show required DIM CI evidence or explicitly absent policy,
  never infer CI success from human approval or GitHub status. Verify ordinary
  source rewrites, multi-repository scope and mapped publication in disposable
  CLI/browser workflows and standalone package installations. Make pull requests
  the primary Web merge flow, identify host authority as a Git connection, retain
  repository-specific creation drafts, and use actual target metadata without
  assuming a source branch. Keep exact reviews and upstream sync under Advanced.
  Carry large review results through a bounded 32 MiB host response budget;
  distinguish an unavailable mutation result from an authoritative rejection.
  Refresh the selected Git connection after accepted Project creation, attachment
  and repository import without blocking catalogs from unrelated connections.

- Manage independent Git repositories in one Project with separate imports,
  repository-scoped credentials, reviews and protected-ref promotion. Allow
  authenticated ordinary unprotected branch/tag create/update/delete and force,
  while retaining managed/main/development protection, reserved ref ownership
  and legacy proposal restrictions. New checkouts use ordinary current-branch
  pushes; existing checkout configuration and sessions remain intact. Select workspace
  checkouts and their default directory; CI binds allowed repository inputs to
  exact commit/tree snapshots without granting unselected repository access.
  Default to `main` and manage multiple branches per repository through
  `.dim/repos.yml`. Require proposals for managed branches, apply configured
  file/field review rules on `main`, and prevent force pushes to both `main` and
  `development`. Prepare ordinary or managed source branches for a protected
  target through the same exact review and required CI promotion path, pinning
  the source commit and preserving the target until approval. Existing workspaces
  keep their selected branch.
  A runnable public/private example links its reviewed files to Git/CI and
  workspace runtime verification; example recipes identify required optional
  plugins and services.
  Scoped Git credentials account for request latency without requiring exactly
  synchronized clocks between the control plane and workspace host. Separate
  pre-issuance proof time from network transit in versioned lease responses.
  Sign root-read and workspace-write leases with independent process-local keys
  over exact scope and expiry, eliminating the global live-identity quota while
  preserving per-request readiness, policy, ownership and generation checks.
  Refresh retained workspace Git brokers when the installed package or its pinned
  dependencies change, so upgrades use the current credential format.
  Route workspace Git read/proposal traffic through the shared guest service
  endpoint while retaining plugin-owned deterministic loopback brokers. Endpoint
  adoption is retry-safe across partial origin repair and preserves user-modified
  remotes, existing grants and policy evidence. Preserve gzip request metadata
  through the broker and CGI backend so protocol-v2 fetch acknowledgments remain
  valid when negotiation expands beyond small histories.
  Keep first-import archive/bundle size, SHA-256 and safe extraction checks while
  ordinary Git reads use private root/static ownership, exact live authority and
  bounded selected commit/tree/blob validation. Retain incremental received-object
  checks without automatic whole-repository fsck, full-bundle rehashing on reads
  or recurring all-object metadata scans; whole-store inspection is an explicit
  operator concern, not a new check CLI or automatic repair. Return legacy proposal pushes
  after durable raw-job handoff and prepare reviews/CI asynchronously, exposing
  pending/failed/stale/ready outcomes with crash recovery and generation-safe
  approval/merge gates. Keep unrelated repositories and reads progressing through
  scoped mutation lanes and bounded background preparation. Stop idle CI delivery
  polling from rematerializing historical patches: select durable current intents
  first, resolve exact review/plan/event provenance, and reuse bounded compact
  projections only while private immutable file versions remain unchanged. Preserve
  startup audits, current authority checks, crash recovery and stored digest domains.
  Avoid duplicate host source-readiness work before authoritative review
  operations and redundant issuer-identity calls before authenticated workspace
  readiness, and reconcile policy changes without delaying their committed
  response on historical proposals. Keep Native Git Web startup and ready
  controller catalogs responsive when another configured controller is slow;
  coalesce duplicate discovery, retain last-known catalogs for presentation without
  flapping, and delegate ready-controller operations without a second discovery;
  the selected host/service freshly attest scope/generation on every invocation. Lazy-load
  installer-only and selected host command graphs and replace the facade with the
  configured CLI while preserving mandatory CLI-host v1 negotiation. Bound CI admission coherently and expose
  safe timeout/stale-acquisition diagnostics instead of generic guest failures.
  Examples own executable recipes, repository templates and development/check
  scripts. Both lightweight integration and fresh-VM workspace acceptance use
  those declarations. Run heavy VM acceptance before merging to main or
  releasing, independently of development push checks. The acceptance gate runs
  the control plane and host in separate simultaneous VMs and can launch from
  a DIM workspace with the optional KVM runtime; its preflight reports actual
  KVM VM creation, tooling and resource requirements.
  Fresh VM installation inherits selected workspace package mirrors and reuses
  pinned bootstrap binaries from a shared SHA256 cache, with explicit direct
  routing when no cache was selected. Retry stalled or temporarily unavailable
  artifact downloads while retaining digest verification.

- Develop ordinary Git repositories on local or SSH hosts without installing a
  control plane. Use `dim ls`, `create`, `exec`, `connect` and `forward` directly.
  Persistent Sysbox workspaces preserve checkout, home, private Docker data
  and a private temporary volume across recreation, with explicit resource
  limits, tool-neutral SSH and scoped in-guest lifecycle/session helpers.
  Select the optional `container-kvm` host runtime to run QEMU inside a
  workspace through an explicit operator-owned device grant. Controller-backed
  workspace routes resolve through the runtime recorded on the workspace, so
  KVM routes retain the selected runtime's exact device and cgroup inspection
  instead of falling back to an ordinary container runtime.
  Carry internal helper, Git and attached LLM requests over one host-initiated
  streaming runtime channel with named plugin-owned targets, immutable identity
  fencing and reconnection across self-restart/recreation. Ordinary internal
  use needs no per-workspace bridge/IP/port firewall rule; external ingress still
  retains its explicit operator reachability requirements.
  Concurrent service resume keeps one supervisor and workload across atomic
  owner-record replacement; removal retries replacement publication, rechecks
  recorded boot/start identities before signaling, and terminates the recorded
  child if its supervisor already exited.
  Installed host plugins prepare their guest clients without repository
  configuration; agents discover commands and readiness inside the workspace.
  Share bounded, identity-checked file delivery across integrations, including
  explicitly selected containers in the workspace's private Docker engine.
  Enabled host plugins own custom source acquisition and Project metadata;
  long-lived hosts follow promoted plugin releases without borrowing ambient
  packages from an ancestor installation.
- Install managed Git, human review, shared CI and service plugins only when
  selected. Keep the `@slop-lab/dim-installer` facade, exact component graphs
  and transactional install/activation recovery. Prepare initial CI capacity
  and connect generation-bound worker configuration without hand-writing
  credentials. Explicitly enroll additional trusted workers into an existing
  generation, export private configuration for static or enrolled workers
  without rotating their authority, and discover recent contact
  without redeploying the control plane or interrupting unrelated workspaces.
  Keep runtime images and bounds operator-owned and require explicit repository
  CI policy before successful DIM execution becomes a promotion gate.
  Source installs retain the
  matching installer and select it through mise for subsequent operations.
  Local source installation also configures the authenticated Web UI in a
  separate runtime, starts a loopback user service when available, and retains
  its browser account across repeat installs. Local removal stops and removes
  the owned Web UI service.
  Install `dim-host-plugin-*` capabilities on workspace/CI hosts and
  `dim-control-plane-plugin-*` services in an independent runtime without
  host core through `installer install control-plane plugin`. Native Project
  commands use `dim project`, CI workers use `dim execution worker`, and operator
  deployment/query commands use `dim control-plane`. The base host core owns
  the generic controller; neutral CI contracts keep workers independent of
  Git server implementation packages.
  Validate deployment installation against its selected configuration and
  current owned resources.
  Install selected host plugins from a matching local package bundle with
  their complete dependency closure. Build service images from temporary
  contexts containing only selected compiled packages and image inputs.
- Use the same workspace lifecycle for ordinary and managed Git sources.
  Remove the separate trusted outer container, duplicate host/workspace state,
  unused controller RPC/session paths and predecessor compatibility machinery.
- Separate workflow compilation, Git authority and execution responsibilities.
  Candidate scripts never gain host, review or protected-ref authority. Inspect
  CI jobs and bounded diagnostics through a separate read-only query role.
- Inspect explicitly selected existing OpenCode task trees through a standalone
  read-only monitor, with stdin-only server credentials, bounded discovery and
  responses, parent/child activity aggregation, scoped optional OMO metadata and
  redacted evidence. Workspace-backed monitoring automatically reads fresh
  metadata from the owned installed OpenCode server for the managed default and
  safe team-directory overrides, including OpenCode's normal editor schema
  initialization; ambiguous or unsafe configuration remains
  unknown without requiring a fabricated project snapshot. Expose the same
  bounded task/subagent/team observation through agent-tools' scoped execution
  status operation, selected-host console and concise workspace client. Wait for
  semantic change under one bounded deadline without minute-by-minute coordinator
  polling; unavailable team discovery never means idle. Submit explicit task
  content through a typed, exact-workspace/server-bound OpenCode producer without
  changing agent/model preferences. Durable request claims prevent blind
  duplicate delivery after uncertain acceptance, and receipt lookup never
  resends. Missing installed producers remain explicitly blocked. Incomplete monitoring and failed or absent host-doctor
  checks cannot count as successful selected-host verification; task completion
  remains independently unassessed. Verify explicitly selected hosts through
  real disposable workspace Git, LLM, helper, ingress and reconnect flows;
  cleanup uses immutable workspace identity and an exact remote-commit lease,
  retaining resources when ownership or deletion cannot be confirmed.
- Provide the separate `dim-web` console for workspace creation,
  lifecycle and resources, with explicit Web plugins for LLM router governance,
  execution diagnostics and authoritative Git review. Shared validated operation
  clients connect CLI and Web to the same service authority without requiring
  host or control-plane implementations in the console. Discover commands from
  installed host plugins through root help; the LLM router host plugin supplies
  both workspace integration and operator commands. Keep shared operation wire
  schemas in contracts, independently of client transports. Separate
  read, operator and reviewer roles. Organize workspaces by host, disclose
  creation and advanced settings on demand, preserve drafts across refresh and
  failed operations, and provide scoped recovery and explicit discard cancellation.
  Forward confirmed discard consent with the immutable workspace fence, allow
  bounded long lifecycle/resource operations to finish, retain unmatched resource
  drafts after unknown outcomes, and disclose interruptions when recreation is
  needed while preserving persistent workspace data.
  Explain ordinary Git URLs and managed project sources, suggest workspace names
  and report actionable image, runtime and repository failures without exposing
  private host diagnostics. Distinguish incomplete setup from a stopped workspace.
  Login origin failures identify the configured console URL. Explain account roles
  and provide Web account management behind explicit account-admin authority and
  password confirmation, with local CLI recovery. Persist updates immediately,
  revoke affected sessions and prevent last-administrator lockout while preserving
  passwords, service connections and independent reviewer authority. Closing the
  one-time result after resetting your own password preserves the next sign-in
  attempt while the revoked session remains ended. Accept SSH SCP workspace sources, show
  tool lifecycle availability and copyable connection details. Guide worker setup
  from empty execution state, reopen Codex sign-in and draft routes from account
  model catalogs. Keep accepted Git operations successful when follow-up reads fail
  and bind confirmations to the original repository and branch. Keep review list
  and detail reads responsive as history grows without relaxing exact approval
  checks; explain unavailable approval actions beside the review and link browser
  account access settings.
  Keep unrelated features usable when a service is unavailable; reconnect a
  configured feature without losing drafts. Distinguish accepted changes from
  failed follow-up reads. Local source installation includes the feature panels
  while preserving accounts and explicit connection choices. Discover LLM routers
  through trusted controllers, including routers on separate control-plane hosts,
  and select the target explicitly in Web. Keep operator credentials on the
  controller, fence changed selections and preserve direct connection choices.
  Share labeled controls, semantic tables and accessible feedback across feature
  panels. Search and filter jobs, reviews and router requests without discarding
  opened evidence; inspect account model catalogs and request metadata. Load
  independent service status separately, preserve policy drafts across in-flight
  navigation, and reconcile uncertain workspace tool or route changes before
  allowing another write. Open External routes directly from workspace tools
  and confirm route revocation explicitly. Show actual container state after an
  external stop, offer Start, and explain stopped workspace tool availability
  without issuing failing guest status reads.
  Rebuild non-Git work as a task-oriented workbench with native object URLs,
  sign-in return, reload and browser-history behavior. Open workspace overview,
  tools, routes and resource settings by immutable identity; retain in-session
  drafts and reconcile uncertain writes without replay. Separate execution jobs,
  workers and task-producer ownership, and organize LLM accounts/routes, project
  policy and traffic into service-scoped tasks. Keep discovered router URLs bound
  to their explicit controller even when availability changes. Explain unavailable
  hosts, read-only capacity and missing owner APIs; expose capability and account
  settings without inventing host configuration or granting service authority.
  Retain workspace-feature drafts and recovery locks through runtime phase
  changes, fence late object reads against newer browser tasks, and require fresh
  owner-state reconciliation before repeating unknown LLM writes. Establish a
  current account-catalog baseline before generated account creation, retain
  unknown provider-login ownership across controller rediscovery, and require a
  freshly loaded policy revision before editing a reconciled lost-response save.
  Preserve newer same-form edits across late project creation and account rename,
  and keep direct-router and controller result loss indeterminate after dispatch
  instead of presenting it as a known service rejection.
  Fence prior tabs and delayed credential actions when browser identity changes,
  retain exact-job cancellation receipts through stale or failed reads, and
  reconnect workspace-only capabilities without clearing healthy sibling drafts.
  Bind plugin calls to server-owned generations across tabs, preserve known router
  rejections through controller transport, and reconcile account creation by its
  exact generated intent identity without erasing newer credentials or routes.
  Restrict shared feature reconnect to operators, and order router reconciliation
  reads after dispatched owner writes without reporting post-commit failure as a
  known rejection.
  Keep local CLI mutations in the same ordering boundary, let slow provider reads
  leave revocation responsive, persist truthful cancellation intent, and expose
  account actions without hidden horizontal scrolling on narrow screens.
  Run the disposable non-Git browser journeys in the Web CI lane.
  Git review can reuse the selected controller's plugin connection without
  copying credentials to the Web server. Discover projects and their independent
  repositories through the Native Git plugin, with explicit controller, Project
  and repository selection and generation fencing for every action. Carry an
  upstream merge's returned proposal directly into exact review resolution, while
  keeping merge and review as separate mutations. Show the current repository and
  explain review-only, reviewer, sync-operator and promoter availability without
  implying authority that the service has not rechecked.
  Shared session-scoped navigation connects Git repositories to managed workspace
  drafts and exact execution filters, execution jobs back to repository reviews,
  and occupied worker slots to their CI job details. Existing creation drafts
  require explicit replacement, and direct service connections are never inferred
  to share a controller. Router requests and workspace access open their routing
  project's policy and usage; uncertain requests can record both observed token
  counts or explicitly retain unknown accounting without replaying inference.
  Lost correction responses require an explicit current-state check before retry,
  and unresolved accounting can receive observed counts later.
  Execution also discovers the selected controllers' private query/operator
  connections automatically. Select a controller to inspect jobs, logs and
  worker capacity or cancel/retry executions without copying service credentials
  into Web configuration; pin every action to its discovered generation.
  Create projects and import public HTTPS Git repositories from the console or
  host CLI. Select the remote default branch or an explicit branch; the first
  repository becomes the default checkout. Imports preserve immutable receipts
  across retries, ignore remote policy declarations and require review for later
  `.dim/` changes. Public acquisition uses credential-free, bounded Git transport
  without executing repository code.
  Explicitly import `.dim/repos.yml` from a local CLI file or Web paste/upload
  after previewing its repository graph, protected refs, defaults and policies.
  Preserve upstream/publish mappings and resume completed repository imports when
  a later import fails. Explicitly update an existing repository's policy from
  the current `.dim/repos.yml`, another YAML manifest or a JSON policy file,
  with preview and checks against concurrent policy/head changes. Preserve Git
  data and immutable import receipts while invalidating outdated review evidence.
  Managed preparation creates a separate Git-sync operator and connecting
  attests its generation before writing the private host connection; upstream
  write authentication remains explicit private service configuration. Controller
  discovery proves retained repositories against the current service generation.
  Deliver external Git events through signed,
  durable webhook subscriptions with bounded retry and restart recovery.
- Keep LLM routing/account governance, Incus VM workspaces and SPICE consoles,
  durable TCP/UDP tunnels, mirrors, agent tools and disposable workspace checks
  in optional plugins. Fence guest capabilities by current workspace UUID;
  control-plane router plugins own backend keys and usage, while the separate
  host router adapter owns workspace fencing and guest gateway tokens.
  Let ordinary workspace agents discover and use explicitly granted auxiliary
  VMs through scoped status, console, framed exec, safe home-relative file copy
  and separately granted start/stop operations. Bind every operation to current
  workspace/VM identities and grant generation; keep provisioning, resources,
  Incus access and host authority operator-only. Require a hard-fail real
  KVM/Sysbox runtime acceptance job for main and release candidates. Fence
  home-relative copy through held no-follow directory ancestry, dispatch exec
  requests before interactive stdin produces bytes, detach stdin after response,
  and wait for auxiliary guest/image readiness after start. Prepare exact local
  images, private fixture state and a SHA-256-attested KVM probe from the reviewed
  candidate instead of relying on undefined runner variables.
  Connect multiple Codex accounts through device authorization and multiple
  OpenAI-compatible or Anthropic-compatible API accounts from Web or the operator
  CLI. Start Codex sign-in directly from Web without entering an account ID or
  label, detect completion automatically and use the authenticated email as the
  default display name. API labels are optional, and renaming preserves identity
  and usage. Keep each account's credentials and backend partition private and separate
  from its model routes. Routes can allow an explicitly registered account model
  inventory or an explicit list; Web and CLI offer both choices. Keep this
  authorization inventory separate from transient live availability so provider
  cooldown omissions and service restarts do not become false principal denials.
  Atomically adopt existing account catalogs without changing accounts or routes;
  explicit routes continue immediately, while legacy all-model routes require an
  explicit inventory registration instead of inferring authority from availability.
  Guest catalogs and OpenCode load that configured supported inventory through
  the scoped gateway; operator account discovery remains the separate live
  availability view. Account and route
  changes apply to new requests without restarting the router. All six router admission/capture limits
  default to unlimited (`null`), including request/response sizes and deadlines.
  Web operators leave fields blank or set explicit service/project caps; gateway,
  SSE observation and capture retrieval no longer impose hidden smaller bounds. Preserve authentication, request history and account
  attribution across local reinstall. Usage-based account selection remains a
  separate routing feature.
  Configured workspace OpenCode/OMO helpers route `openai/*` through that router
  while preserving role-specific models, variants, fallback chains and other
  provider connections. Model selection, including main/background defaults,
  stays with OpenCode and OMO unless an operator explicitly selects a tier
  profile. An opted-in profile supplies quick, standard and deep choices for
  main, background and role-specific work without changing unrelated user
  profiles or falling back to unselected providers. Carry workspace-scoped
  session affinity through the gateway to compatible upstream routers; record
  requested selectors and observed response models separately so upstream
  aliases and tier routing do not fail after streaming a valid response.
  Generate timeout settings accepted by pinned OpenCode and recover only OMO's
  generated provider inventories after discovery failure. Verify owned server
  routing and configured-agent inventory before reuse without rewriting roles,
  model chains, authentication or sessions. Read-only server inspection no longer
  materializes guest helpers.
  Preserve OpenCode's native context, input and output metadata when the account
  catalog omits token limits, including native OpenAI model aliases.
  When an OpenAI `-fast` model is absent, route it to its available unsuffixed
  model without changing OMO role selections or variants; exact matches win. Optional workspace Web contributions
  appear inside each workspace management row, discover selected controllers,
  install pinned OpenCode/Codex explicitly and
  start, inspect or stop owned OpenCode servers without repository setup.
  Retain explicit server start intent through workspace restart/recreation with
  foreground guest-service ownership, the same private authentication, public
  port/CORS settings and session data. Reconcile its existing registration after
  channel readiness; explicit stop clears that intent without restarting other
  project services or taking over a same-named foreign registration.
  Load the verified local OMO installation and refresh its authenticated model
  catalog before launch. Preserve role chains and variants while skipping
  nonexistent provider/model pairs during initial selection and retries.
  OpenCode/OMO setup ignores `.omo/` through the workspace user's global Git
  ignore file while retaining existing patterns and custom ignore paths.
  Prepare the OpenCode PTY compatibility library in Alpine workspaces and
  refresh owned servers when their project directory or runtime changes. Show
  the actual checkout path with copy and a credential-free OpenCode Web link.
  Register or reuse the approved exact server and open the managed or ordinary
  checkout automatically in the pinned client, retaining other servers, projects
  and sessions across repeated clicks and reloads. Keep authentication in the
  client's normal credential form and retain setup guidance when no usable URL
  exists; do not infer a forwarded endpoint or copy host credentials.
  Show running state, readable service URLs and separate permanent URLs. Use
  host/workspace suffixes only for shared-name collisions, preserving assigned
  names on reconciliation. Let operators explicitly copy
  or change the private server password without putting secrets in command arguments. Create, explicitly approve and revoke External URLs routes
  in the same workspace row. Share one control-plane wildcard ingress across
  multiple workspace hosts with authenticated host claims, expiring leases and
  host-owned workspace resolution. Intermediate hosts need only reachable private
  IPs and ports; public URLs always use the final shared ingress. Repository-only
  reinstall restores configured shared ingress services, connections and TLS data.
  Existing DNS needs no provider integration;
  Caddy can use operator-managed wildcard certificates without DNS credentials.
  Separate Docker/npm/PyPI/APT cache clients
  from optional host cache servers; external cache URLs use the same client path.
  Select cache protocols independently and install additional protocol adapters.
  Refresh or retire cache defaults in running workspace and nested-container
  configuration without replacing their bound files. Registered ingress drivers
  retain their own configuration and lifecycle through controller restart.
  Reviewed VM image downloads share a resumable checksum-verified host cache.
  Publish the versioned OpenCode static UI
  automatically from `main` and `development` through GitHub Pages.
- Add a separate Tailscale host plugin with a host-owned authenticated gateway
  for workspace and nested-agent IPv4 tailnet routing and DNS. Keep VPN state,
  credentials and control sockets outside guests; preserve private workspace
  bridges and reconcile networking through shared host lifecycle hooks. The
  optional External URLs ingress driver uses the host's existing Tailscale node
  independently. Local uninstall/reinstall retains LLM router accounts,
  authentication, history and captures, plus Tailscale gateway identity and
  state, regardless of package cache retention; owned runtime processes and
  gateway containers/networks are replaced.
- Document `.dim` file ownership and activation explicitly. Native Git's
  reviewed manifest contains branch policy, namespaced feature declarations and
  explicit upstream/publication mappings. A separate control-plane Git-sync
  plugin fetches read-only upstream tracking refs, creates merge proposals and
  publishes authoritative protected commits without force. DIM maps managed
  `main` to GitHub `development`; `.dim/` changes require `owner` approval while
  ordinary changes need no human approval. Import selects repository policy
  explicitly; ordinary workspace creation does not apply it. Remove retired
  repository-set connection and bulk-creation helpers.
- Extend the security-review example with separate agent-dind and secure-dind
  daemons. A reviewed `.dim` boundary selects secret access; only secure-dind
  receives the read-only operator secret. Real container and Git/HTTP checks
  cover secret isolation, review-required boundary changes and ordinary changes
  promoted without human approval.
- Align documentation and disposable verification with the current architecture;
  remove tests and gates that enforce retired internal contracts. Preserve the
  exported issue backup and map its 32 open issues into the architecture plan.
  Local and CI source checks show concise failure reports and retain private
  per-stage logs for diagnosis.

## [0.8.0] - 2026-08-19

### Changed

- Added installer-owned plugin enable, disable, and removal commands, and made
  local plugin tarballs durable under the managed runtime so CLI replacement
  never depends on a caller's temporary build path.
- Grouped verification, CI, and ephemeral GitHub runner recipes into `just`
  modules. Commands now use the namespaced `just verify ...`, `just ci ...`,
  and `just runner ...` forms. Automated Ubuntu paths enable module support for
  the distribution's older `just` package.
- Added local package bundle installation through the DIM installer facade.
  `just install-dim-local` now preserves a mise-managed
  facade automatically and retains its direct-PATH fallback when mise is not
  available.
- Added a dedicated host-mode label for the container-integration workflow
  job and made `ci runner enable` replace its stored provider registration so
  runner label changes take effect. The host mode is scoped to the isolated
  runner container; ordinary checks remain in disposable job containers.
- Rephrased the interactive installer's local symlink question so `Y` and
  Enter both select the recommended mode, including mise's facade-managed
  default.

### Fixed

- Unified the CLI, core, and plugins in one stable `runtime/current` npm
  project. Replacements are installed and verified in staging, failed switches
  restore the previous runtime, and exact core peer dependencies let npm reject
  incompatible plugin combinations before activation.
- Split automatic GitHub and Gitea CI definitions. GitHub now runs only
  lightweight Node.js type checks and tests without APT or Docker setup;
  Gitea remains the complete automatic CI authority, and GitHub's manual
  Sysbox and KVM release workflows retain the heavier release gates.
- Disabled Docker 29's containerd snapshotter in every Docker-backed workspace
  so fresh workspace engines keep image data in DIM's managed volume and
  preserve rootless-DinD UID/GID helper privileges. Official examples now also
  install and verify the helpers' setuid fallback.
- Made CI runner state reads and listings validate their schema 1 contract
  instead of incorrectly requiring the project/workspace schema version 3.

## [0.7.0] - 2026-08-16

### Added

- Added managed Caddy static upstream routes for exact hostnames beneath an
  ingress wildcard domain, with origin-only URL validation and precedence over
  dynamic workspace routes.

### Changed

- Grouped workspace lifecycle commands under `dim workspace`; only the
  frequently used `dim run` and `dim exec` forms remain as top-level aliases.
  Added `workspace align` to switch a clean root checkout back to its
  configured ref without running Project setup or recreating containers, with
  an explicit `--reset --yes` mode for discarding local commits on that branch.
- Made `project create --bootstrap-git-url` read the selected external ref's
  `.dim/repos.yml` before creating Project state, so repository code fixes the
  root alias and policy instead of duplicating them on the command line.
- Delegated Project-owned threaded CPU/PID cgroups inside the canonical
  self-development agent. Ordinary `bash` tasks retain a responsive default
  execution path while Codex and its descendants run in a separately tunable
  child, still bounded by the workspace-wide CPU, memory, and PID limits.
- Added a workspace `hostAliases` registry to the read-only Project manifest
  and applied it to the canonical agent through a generated Compose override,
  so nested services can resolve approved DIM-managed endpoints such as
  `dim-gitea` without hard-coded addresses or copying the workspace hosts file.
- Persisted the canonical development agent's home in a Project-owned named
  volume so Codex configuration and other home state survive separate task
  invocations and agent service recreation until workspace discard.
- Reduced the canonical self-Project task surface to `codex` and an explicit
  agent-container `bash`; repository just recipes now run through the bash
  task instead of duplicating recipe-specific entrypoint aliases.

### Fixed

- Derived the host-facing Gitea endpoint from a remote TCP `DOCKER_HOST` so
  containerized CI jobs reach the Docker daemon host instead of mistaking
  their own loopback for it.
- Skipped RootlessKit AppArmor profile loading in containerized CI jobs that
  can see the host restriction sysctl but cannot access its securityfs policy
  interface.
- Treated short root branch names such as `main` as equivalent to their full
  `refs/heads/main` form when checking `project create --bootstrap-git-url
  --bootstrap-git-ref` against the
  root repository manifest.
- Ran the complete agent-container gate inside the disposable runc KVM
  self-Project verification, including its private rootless-DinD behavior.

## [0.6.0] - 2026-08-12

### Changed

- Split complete examples into single- and multi-repository Project shapes.
  The new default example intentionally uses no `.dim/repos.yml`, protected
  ref, or secret service while demonstrating a resource-bounded workspace,
  unprivileged agent, private rootless DinD, and an optional external URL.
- Added a root-aware `project create` workflow that imports the root, offers
  its managed `.dim/repos.yml`, supports explicit apply/skip choices, and
  points skipped applications at the clone-free `repo apply` path. Matching
  failed root imports can be retried with the same root alias and origin;
  managed-root manifests reject ambiguous relative filesystem URLs and local
  manifest inputs never replace the tracked root file.
- Made the npm installer facade bootstrap itself through `mise exec node@24`
  when Node.js 24 or 26 is not already on `PATH`, so a mise installation no
  longer requires Node.js in the global mise configuration. The documented
  mise install uses `--raw --global` so the low-download review prompt and its
  `Y` response remain visible.

## [0.5.0] - 2026-08-06

### Changed

- Extended disposable runc QEMU verification to exercise the canonical DIM
  self-Project, its private rootless-DinD sidecar, and the installed
  RootlessKit AppArmor profile together.
- Made the private agent/DinD shared bind area work when the unprivileged agent
  and rootless-DinD sidecar use different host UIDs.
- Simplified Cloudflare DNS record arguments to `zone`, `value`, and
  `proxied`; record type is inferred as A, AAAA, or CNAME from the value.
- Made Linux the explicit host platform and moved the default managed
  controller to a systemd user service with journald logging and rotation.
- Made Caddy ingresses controller-managed: DNS and the Caddy container are
  reconciled automatically, while the internal router port remains runtime
  state instead of being stored in the ingress argument.
- Added `repo delete --yes` for deleting an unused non-root repository from
  Project metadata and managed Gitea.
- Made `repo add --root` promote an already imported matching repository when
  the Project does not yet have a root.
- Added reusable external repository synchronization: `repo fetch` projects
  external branches under managed `upstream/*`, and `repo push` publishes only
  explicit non-forced branch or tag refspecs.
- Limited the default `repo add URL` import to branches and tags; copying every
  source ref now requires `--mirror`.
- Added `dim ci runner` lifecycle commands for a Project-scoped isolated
  container runner, with configurable inherited resource defaults and a
  provider-neutral coordinator boundary. The managed Gitea adapter registers
  one organization-scoped runner so every Project repository can use it.
- Returned development-agent ownership to Projects: `.dim/setup.sh`, Compose,
  and `.dim/entrypoint.sh` now define and dispatch agent services without a
  core-managed `.dim/agent.json` resource.
- Moved the canonical Project agent onto an unprivileged container backed by
  a private rootless-DinD sidecar instead of running the agent itself as a
  privileged nested-Docker container.
- Organized examples around a canonical multi-repository `examples/project`
  and capability-focused `examples/features/*` examples.
- Added a common example verifier with current-host and disposable QEMU
  backends, explicit dirty-checkout policies, and automatic `repos/<alias>`
  Git fixture materialization and registration.
- Added `dim workspace resources` to change CPU, memory, and PID limits on an existing
  running or stopped workspace without recreating it.

### Fixed

- Prevented concurrent managed controllers from overwriting an active
  controller's PID and Unix sockets, cleaned up controller runtime files after
  startup failures, and treated a missing process during restart as already
  stopped.

## [0.4.0] - 2026-07-30

### Changed

- Added `dim doctor configure-backend [BACKEND]` to verify and record an
  installed workspace backend, with interactive selection when needed.
- Made external URL ingress driver arguments optional at the CLI boundary.
- Made Cloudflare an independently installed
  `@slop-lab/dim-plugin-dns-cloudflare` extension and clarified the Caddy
  ingress provider reference as `dnsProvider`.
- Rejected Caddy ingress registration when its named DNS provider is not
  configured.
- Replaced the flat External URL provider commands with
  `external-url dns-provider add|list|remove`.
- Made DNS provider configuration a driver-owned opaque argument. Cloudflare
  provider instances now contain only credential connection settings, while
  Caddy ingress arguments own domain-specific DNS record policy.
- Store the Cloudflare provider's actual `credential` in the mode-`0600`
  External URL config, omit provider arguments from list responses, and render
  the generated Caddy `.env` directly.
- Made Caddy `listenHost` and `listenPort` describe the external HTTPS
  listener. The driver now allocates its loopback HTTP router internally and
  no longer opens an HTTP redirect port.
- Consolidated direct HTTP and Caddy HTTPS ingress handling in the External
  URLs plugin around one hostname route registry; the separate
  `@slop-lab/dim-ingress-caddy` package is no longer needed.
- Replaced generated service names in URL requests with explicit relative
  `subdomain` requests. The default policy requires the authenticated
  workspace prefix, while an ingress can opt into a fail-closed HTTP(S) or
  Unix-socket policy webhook.
- Added a general named plugin-extension registry. External URL DNS providers
  now register a driver contract instead of becoming dependencies of the
  External URLs plugin.
- Serialized External URL route mutations so concurrent automatic subdomain
  requests receive distinct names.

### Fixed

- Made `dim doctor` report missing backend configuration instead of exiting
  before diagnostics run.
- Treated an External URLs plugin with no configured ingress as a normal empty
  state instead of warning during controller startup.
- Returned plugin-originated user input failures as HTTP 400 responses even
  when plugins load a separate copy of DIM core, and linked ingress validation
  errors to the relevant configuration documentation.
- Removed the state-root hash from default managed-controller socket paths;
  custom state roots remain hash-namespaced to prevent collisions.
- Prevented clients from spoofing forwarded proxy metadata, removed
  hop-by-hop upstream headers, and bounded route-policy webhook responses.

## [0.3.0] - 2026-07-30

### Added

- Added Project-scoped repository sets. `repos.yml` maps stable aliases to
  arbitrary host-Git URLs, and `project create --repos`, `repo plan`, and
  `repo apply` provide reviewed bulk registration without treating the file as
  a Project manifest.
- Added the `@slop-lab/dim-controller-proxy` package and a workspace-side
  controller proxy helper. Root repositories can expose only selected
  controller capabilities to development containers through a private Unix
  socket.
- Added controller HTTP APIs for DIM management commands other than
  interactive `run` and `exec`, plus controller restart support.
- Added local package tarball generation for examples and self-development,
  and a `just ci-matrix --manual` entrypoint that reproduces automatic and
  manually dispatched GitHub Actions workflows.

### Changed

- Replaced separate repository create/import flows with Project-scoped
  `repo add`, `repo plan`, and `repo apply`. Repository aliases come from
  `repos.yml` mapping keys, while external Git transport runs through the
  invoking host Git CLI and its existing authentication.
- Added standalone `project create --repos` registration and optional
  discovery of a managed root's `.dim/repos.yml`.
- Redesigned external URLs around host-shared named ingresses. Drivers own
  their opaque string arguments, automatically allocate listener ports when
  requested, generate workspace-qualified public names, and remove routes
  with their workspace.
- Moved DIM configuration and state under DIM-specific roots rather than the
  organization-wide `slop-lab` directory.
- Changed workspace KVM handling to automatically pass a host `/dev/kvm`
  character device and its numeric group to supported trusted backends.
  gVisor remains KVM-free.
- Changed package dry-run and local tarball creation to use pnpm consistently.

### Fixed

- Made an absent external URL configuration resolve to an empty configuration
  instead of crashing plugin discovery.
- Fixed workspace controller startup so users do not need to launch it
  explicitly and avoided controller TCP port conflicts by using Unix sockets.
- Fixed self-development KVM detection on GitHub runners where `/dev/kvm`
  exists but the runner process itself cannot open it.
- Normalized installer test paths on macOS where temporary directories acquire
  a `/private` prefix.

## [0.2.0] - 2026-07-29

### Changed

- Standardized package names under `@slop-lab/dim-*` and organized source by
  role under `packages/{core,cli,installer,contracts,plugin,ingress,provider}`.
  Only plugin API implementations use `dim-plugin`; package name prefixes are
  organizational and never enable implicit discovery.
- Node.js support now follows declared LTS release lines. DIM 0.2 supports
  Node.js 24 and validates Node.js 26 ahead of its scheduled LTS transition;
  package engines and CI cover both release lines.
- The default Sysbox layout now keeps the trusted privileged workspace and
  untrusted agent as host-side sibling containers. Reviewed
  `.dim/agent.json` files define the agent build context and fixed task
  commands; agents receive separate checkout and private-Docker volumes, no
  Docker control socket, and run without `--privileged`.
- Extended the Sysbox KVM installer smoke to run QEMU through a directly
  passed workspace `/dev/kvm`, prove the Project daemon has no Sysbox runtime,
  and run nested Docker in an unprivileged host-side Sysbox agent.
- Simplified repository URLs to `dim repo url [--workspace] PROJECT ALIAS`.
  The multi-repository example now uses short helper scripts, default
  workspace backend/profile behavior, interactive `bash`/Codex/Claude tasks,
  and a root-Compose secret service that dev can reach only through its HTTP
  interface while retaining a separate DinD daemon.
- Replaced external URL profiles, provider bindings, and provider-specific
  environment variables with provider-agnostic named ingresses. Each ingress
  now owns its public scheme/domain and internal reverse-proxy listener, and
  workspace requests select it with `ingress`.
- Added persistent `dim external-url` provider/ingress and workspace URL
  commands, a Cloudflare wildcard DNS adapter, a pinned Caddy HTTPS deployment
  generator, and automatic migration of stored profile/provider URL entries.
- Replaced the pre-stable `@slop-lab/install-dim` package with
  `@slop-lab/dim-installer`, renamed its executable from `install-dim` to
  `dim`, and renamed its `cli`/`plugin` subcommands to `install-cli`/
  `install-plugin`, so the installer and CLI resolve to the same command name.
- Made the installer a strict facade: it owns only `installer`,
  `install-cli`, and `install-plugin`, and proxies every other command
  (including `dim plugin`, a `dim-cli` command) unchanged to a separately
  installed `@slop-lab/dim-cli`, adding `DIM_INVOKED_VIA_INSTALLER`/
  `DIM_INSTALLER_VERSION` for display purposes only. See
  [Installer Facade](docs/specs/14-installer-facade.md).
- Added `--no-local-bin`/`--local-bin` install modes with a mise-aware
  default, a managed `~/.local/bin/dim` symlink that refuses to touch an
  unmanaged or pre-0.2 `dim`, and a combined `dim --version` line once a
  CLI is configured.
- Renamed the unprivileged account used by workspace-root images from `agent`
  to `dim` (`/home/agent` → `/home/dim`, `AGENT_UID`/`AGENT_GID` build args
  → `DIM_UID`/`DIM_GID`). The account belongs to DIM's controller/root
  environment; an actual coding agent runs in a separate child container.
  See [Trust Boundaries](docs/specs/02-boundaries-and-trust.md#host-and-workspace).
- `rootless-podman` no longer defaults its outer container to
  `--privileged`; it now receives the specific capabilities nested
  unprivileged user namespaces need instead (the same set already used for
  `gvisor`). Set `DIM_WORKSPACE_PRIVILEGED=true` to restore the old
  behavior if a host needs it. **This has not been verified against a real
  rootless-podman host** — it could not be exercised in this change's own
  development environment, whose own nested sandboxing already rejects
  nested user-namespace creation even under full `--privileged`, for
  reasons unrelated to this change. Validate with `just
  verify-host-backend-kvm rootless-podman` (now exercises the same
  capability set) and `DIM_WORKSPACE_BACKEND=rootless-podman bash
  verification/scripts/container-lifecycle-smoke.bash` before relying on it.

- Split the root `README.md` into user-facing content (installing and using
  `dim`) and [CONTRIBUTING.md](CONTRIBUTING.md) (building/verifying DIM
  itself), added a project glossary
  ([documentation index](docs/guides/README.md)) covering Project/Workspace
  scope and what "controller" actually refers to, and added `just cli` to
  build core and run `dim` from source without the
  `ERR_MODULE_NOT_FOUND`-if-core-isn't-built footgun of invoking `tsx`
  directly.

### Added

- Multi-repository project
  example, with independent
  real-container verification of its materialized repository skeletons.
- [External URL example](examples/features/external-urls/README.md), a copyable,
  dnsmasq-verified walkthrough covering a nested development container and a
  container inside it.
- Added plugin API v2 with an instance-scoped DIM controller route registry
  and ordered disposal.
- Added authenticated external URL routes on the general DIM controller and a
  local-build plugin with named reverse-proxy ingresses. Discovery exposes
  only ingress name, description, and external URL scheme.

### Fixed

- Every documented walkthrough (root README, `specification/docs/repo-workspaces.md`,
  `specification/docs/project-workspaces.md`, `specification/docs/usage.md`, `core/packages/cli/core/README.md`,
  the multi-repository example) showed `dim repo create ... --root` without
  `--protect`, then a bare `dim repo protect`. `--protect` only exists on
  `repo create`/`repo import`; omitting it there left `repo protect` with
  nothing to apply, and it reported success anyway — every literal reading
  of the docs left the root branch completely unprotected. All of them now
  show `--protect` at `create` time; the container workspace smoke test verifies
  a protected root actually rejects a direct push.

### Changed: Project workspaces

- Added first-class projects with project-scoped managed Gitea organizations
  and repository aliases.
- Replaced bare-repository registration with empty repository creation,
  optional import, host/workspace URL lookup, and optional Git credential
  wrapping.
- Made workspaces reference a project root repository and ref, with project
  changes applied on explicit update, start, or restart rather than while a
  workspace is running.
- Replaced the namespaced workspace CLI with concise top-level lifecycle
  commands and hierarchical Commander help.
- Made the Project root ref optional with repository `HEAD` fallback, added
  per-workspace CPU/memory/PID limits, and scoped JSON output to
  record-producing subcommands.
- Added `dim git setup`, Project-specific Git base URLs, and a smaller runtime
  manifest that leaves repository layout and nested containers to `.dim`.
- Removed automatic migration of 0.1 workspace state.

## [0.1.0] - 2026-07-24

### Added

- Provider-neutral DIM core APIs and a thin `dim` command-line package.
- Persistent Gitea-backed project workspaces with nested container support.
- Per-workspace Sysbox, gVisor, rootless Podman, and privileged-runc backend selection.
- Review-gated Git and secret-runtime deployment workflows.
- Versioned plugin API and standalone plugin installer.
- Container, lifecycle, multi-repository, packaging, and self-project smoke tests.

[Unreleased]: https://github.com/slop-lab/dev-infra-manager/compare/v0.8.0...HEAD
[0.8.0]: https://github.com/slop-lab/dev-infra-manager/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/slop-lab/dev-infra-manager/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/slop-lab/dev-infra-manager/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/slop-lab/dev-infra-manager/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/slop-lab/dev-infra-manager/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/slop-lab/dev-infra-manager/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/slop-lab/dev-infra-manager/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/slop-lab/dev-infra-manager/releases/tag/v0.1.0
