# Git repository transport and optional authority features

`@slop-lab/dim-control-plane-plugin-git-repositories` owns registered bare
repositories, initial snapshot import, scoped smart-HTTP reads/ref writes and
recoverable protected-ref compare-and-swap. Review, merge policy, Git-CI,
workflow compilation and external webhook delivery are independently selected
control-plane plugins. Repository-only operation requires none of them.
The [push and protected-promotion contract](../native-git-push-and-promotion.md)
states the user-visible behavior independently of the transport implementation.

## Repository and transport ownership

The repository service owns one private storage root and its activation
generation. Startup validates repository identity, storage ownership and current
state before serving. It does not register Projects or create CI capacity.
Registrar, importer, protected-source reader and workspace writer credentials
are distinct. Selected feature factories contribute their role credentials to
the same pre-start collision check; features cannot reuse another role's username
or secret.

Registration prepares an owned `(projectId, repositoryId)` identity. Import can
publish a verified initial snapshot to an unborn protected ref; it cannot
replace a later protected head. A Project has one owner and independent
repository imports, protected heads, proposal namespaces and transition
sequences. Every transport lease selects its repository explicitly, including
when several repositories have the same owner.

### Existing Project discovery and host attachment

The repository plugin owns the authenticated catalog. `GET /v1/projects` and
`GET /v1/projects/:project/attachment` require an existing protected-source read
issuer and exact active `X-Dim-Generation-Id`. Scope comes only from the
credential's configured host-authority ID. Other known roles are forbidden;
foreign Projects are not found. A catalog summary advertises completed imports,
not an entitlement to register or change repositories. An attachment descriptor
contains live-proven completed repositories, their original immutable import
receipts and policies, effective policies and current heads. It fails as a whole
on unavailable evidence or response limits, without truncating a Project.

Native Git's host plugin explicitly attaches a discovered Project by choosing a
local name, configuration repository and default working repository. It fetches
evidence itself; CLI/Web input cannot supply policies, receipts, ownership or
service addresses. Every repository must also pass workspace-readiness with the
host's existing writer authority before atomic local publication. Selected
snapshots retain the original receipt commit/tree and generation; current
fast-forward heads do not replace immutable import evidence. Effective policy
updates retain the original imported policy. Defaults stay host-local.

Attachment never replaces local identity or selections. An unchanged retry
preserves the existing record; name, alias, repository-set, defaults or
immutable-evidence conflicts fail without replacing data. On an explicit repeat
attachment with matching identity and selections, a changed authoritative
effective policy is reconciled locally, preserving the original import evidence,
snapshots and timestamps. Configuring drafts are not silently adopted. Changes
to existing defaults use explicit local configuration. Discovery and attachment
never register/import repositories, update service policies or refs, mint broader
grants, or alter existing workspaces. Importer/registrar roles are not prerequisites.

The configured `hostId` denotes an authority, not a unique physical host. Existing
connection export can share one authority across machines; local selections
remain independent. Distinct authorities remain isolated. This flow creates no
cross-authority grants or per-machine revocation boundary.

Workspace leases permit reads and ordinary unprotected branch/tag creation,
updates, force updates and deletion in their exact repository. The import anchor,
all effective managed branches, `main` and `development` remain protected from
every direct workspace write. The static integrity-checked receive hook gets
that exact protected set from current authority inside the receive serialization
gate; only the authenticated receive process overrides Git's repository-wide
non-fast-forward setting. Stored repository safety settings stay enabled.

Reserved internal, replacement, remote-tracking and extension refs are not
ordinary refs. Existing workspace proposal namespaces remain owner-scoped and
create/fast-forward-only; deletion and force are denied there. Foreign repository
and foreign proposal authority remain denied. Ordinary ref pushes do not
automatically resolve reviews or read workflows. For changed legacy proposal refs,
successful transport completion waits for a bounded, fsynced raw-job handoff,
not review matchers, workflow planning or CI execution. The handoff binds serving
generation, import/owner authority, candidate commit/tree, protected head/ref and
effective policy. Preparation runs in an owned worker with at most four active
repositories and one active attempt per repository. Candidate preparation failure
is a durable job outcome, not a reason to stop unrelated repositories. Transient
failures receive six bounded per-job attempts; exhaustion leaves a discoverable
failed job, retryable on same-generation restart or an explicit fresh review action. Stale
generation, ref, head, policy or import authority never becomes ready by replay.
Live proofs admit ordinary refs while validating every
protected head and durable extension pin exactly; initial import proof remains
strict. New workspaces use `push.default=current`; lifecycle/reconnect does not
rewrite existing checkout Git choices.

The reviewer-authenticated
`GET /v1/projects/:project/repositories/:repository/review-preparations` endpoint
requires the exact active `X-Dim-Generation-Id` and current repository reviewer
policy. It exposes repository-scoped raw-job history, including prior generations,
with each job's generation and `pending`, `failed`, `stale` or
`ready` state even before a canonical review exists. `ready` means preparation
and acceptance finished, not successful required CI or human approval. A pending
or failed published-envelope acceptance blocks approval and protected promotion
across serving-generation changes. Only explicit, fully revalidated acceptance
may clear a historical blocker; another generation cannot automatically resume
historical CI intent. Uncertain/failed Git transport does not promise that no
ordinary ref changed: inspect the exact ref and job state before retrying.

Raw-job admission permits at most 100,000 records per repository and exact
duplicates remain idempotent at capacity. New identities are rejected before
journal publication, so exhaustion cannot make existing records unreadable or
poison other repositories. This is post-receive handoff admission, not an atomic
pre-receive reservation for an entire multi-ref push; a handoff error can follow
an already accepted ordinary Git ref. Terminal records are retained, not silently
deleted to regain capacity. Private staging recovery validates identity, inode,
ownership and link count; uncommitted single-link staging is discarded without
overwriting a canonical record, while published two-link staging is reconciled.

First import MUST verify the declared archive/bundle size and SHA-256 and retain
safe extraction, immutable import intent, durable bundle/source binding and exact
ref/commit/tree validation. Git receipt retains incremental received-object
validation through `fetch.fsckObjects`, `transfer.fsckObjects` and
`receive.fsckObjects` as appropriate. This is bounded input integrity, not a
repository-wide scan.

Ordinary import, startup, proof/read, review, candidate acquisition and export
MUST NOT run whole-repository `git fsck` or an equivalent automatic whole-object
scan. Ordinary reads MUST NOT rehash the full retained bundle or recursively
inventory object storage, even to validate an attestation cache. Service-owned
trusted storage relies on private bare-repository root/ancestor ownership,
non-symlink/static path gates, exact live authority/ref/target validation and
bounded selected commit/tree/blob integrity checks. Activation, generation,
effective policy, protected heads, ownership and selected target identities
remain live authority checks; removing whole-store scans does not waive them.
Unrelated object-store or retained-bundle tamper detection is not claimed.

For CI candidate acquisition, Git validates incoming objects when fetching into
the worker's private, disposable object database. The worker does not rehash
the selected objects after reading them from that database. It still checks
the exact candidate and tree against the execution grant, the configured
workflow and script digests, and the extraction paths, modes and resource limits.

Whole-repository integrity inspection belongs only to an explicit operator
action or an already-defined genuine failure-recovery operation, never routine
preparation. This contract adds no check CLI, automatic repair, replacement
scan or compatibility attestation API. Real selected-object failure must fail
clearly rather than silently repair or accept another source.

An operator merge preparation may select an ordinary direct branch in the same
owned repository as its source; only its target must be policy-managed. Source
selection rejects reserved refs, tags, revision expressions and noncommit or
symbolic refs. Managed source branches retain authoritative-head validation.
Preparation pins the exact source commit and current protected target head in
an immutable review proposal; it does not write the target. The same pair is
idempotent, and a later source update cannot change an existing proposal.
Protected promotion still checks that review's target policy, approvals and
required CI before the serialized compare-and-swap.

Repository read and workspace-write lease requests remain version 1; responses
are version 2 and require `preIssueMilliseconds`. The issuer measures that
duration with a monotonic clock from handler entry to immediately before
issuance, after completing proof. Credentials still live at most 30 seconds from
issuance, and the server enforces generation/expiry on every use.
Root-read and workspace-write credentials are stateless process-local MACs over
a canonical bounded payload containing the exact lease scope and timestamps.
The two roles use independent rotating keys; service close/restart rotates them,
so prior credentials fail immediately. This keeps registry memory constant and
does not impose a global live-identity quota. Every Git request still performs
the current root, policy, generation, ownership and post-proof credential checks.

For local reuse, let `D = expiresAt - issuedAt`, `E = ceil(client monotonic
elapsed after complete response parsing)` and `P = preIssueMilliseconds`. The
host rejects invalid integers, `D <= 0`, `D > 30000`, `P < 0`, `P > E` and exhausted
responses. Its local deadline is `clientWallCompleted + D - (E - P) - 1000`.
Only proven pre-issuance processing is excluded; the remaining whole round trip
plus a safety margin bounds transit age conservatively, without comparing server
and host wall clocks. Long proof computation therefore does not consume a newly
issued lease, while delayed responses cannot extend reuse. Missing/v1/extra-field
responses fail rather than using a fixed-margin or obsolete-format fallback.

Host source acquisition is a host-plugin capability over the core workspace
lifecycle. Its private broker retains host role credentials and checks the live
workspace UUID/state for every request. Guests receive scoped grants.
Recreation preserves the UUID and checkout; discard/name reuse cannot retain the
old authority. Advancement of a protected ref does not overwrite local work.

## Trusted policy and extension composition

The neutral policy envelope contains `schemaVersion`, `protectedRef`,
`defaultRef`, `branches`, `policyRevision` and `extensions`. The revision hashes
the import-anchor protected ref, default branch, all branch declarations and the
complete canonical extensions object. An empty extensions object is valid.
Selected feature owners strictly validate their sections:

- `code-review`: baseline reviewers, mandatory path rules and content-change
  rules supplied by named review matchers.
- `git-ci`: allowed repository inputs and promotion-required jobs.
- `merge-policy`: the merge implementation's supported policy options.

Import and startup reject sections without an enabled owner. Missing optional
plugins never turn a declared requirement into success. The repository engine
stores the policy and validates its envelope; it does not interpret feature
policy or load concrete feature implementations.

Repository-owned typed extension factories attach to one service context. They
receive the owned runtime, selected extensions, cancellation, known credentials
and private extension state. `mutate({projectId,repositoryId}, operation)` orders
changes within one repository; `serialize(operation)` is an exclusive lifecycle
or whole-service snapshot fence against participating mutations. `read(operation)`
uses bounded admission without waiting behind mutation lanes. Read callers retain
fresh authorization and final authority/snapshot checks after expensive I/O.
Scheduler callbacks are non-reentrant: already-locked inner helpers never acquire
another lane or fence. Features return their own
HTTP/transport handlers, proposal/activation hooks, policy checks and cleanup.
Partial attachment must clean its resources. Shutdown closes admission, drains
accepted mutations/reads/imports, then invokes owned background `drain` hooks
before closing any attachment resource. Successful attachments close in reverse
order; failures must not prevent listener closure or storage-owner
release. Control-plane core composes generic extension identities only.

## Human review and merge policy

Code-review owns immutable complete-tree candidate evidence and human
approvals/revocations. Review identity binds the full trusted policy, primary
candidate commit/tree and exact dependency snapshots. The version-3 review
envelope contains the review, policy digest and generic immutable attachment
references. It contains no workflow plan or execution events.

For a branch with `review: true`, required reviewers are the union of baseline,
matching path rules and matching content rules in the operator-imported policy.
A branch with `review: false` still uses a review envelope and mandatory
fast-forward promotion, but has no human rule requirements. New manifests enable
review on `main` and disable it on `development`; both forbid force updates.
Review identity and freshness checks bind the selected target branch. A branch
merge creates a service-owned proposal and follows this same review path. A rule may never remove another
rule's requirement. An empty baseline permits conditional review; matched rules
still require all selected human approvals. Content matchers read bounded blobs
and candidate files by immutable Git identity, never from a mutable checkout.
The matcher implementation/configuration revision participates in the review ID.
Missing providers, invalid options and failed evaluations fail closed. Creation,
approval and protected-ref promotion all recompute the same requirements.

Project repositories may contain their own matchers. Changes to their code,
settings and dependency closure must independently require review through the
trusted imported policy; their return value cannot waive that requirement.
Candidate matchers need not be replaced with an older protected version, but
must execute without control-plane credentials or authority. Changing a candidate
commit after approval invalidates that approval. The imported policy is an
operator trust anchor and cannot be replaced by candidate configuration.

An optional tracing integration can derive that closure from brokered reads.
A language-neutral library owns bounded read manifests and snapshot comparison;
control-plane and language-runtime plugins own policy integration and isolated
execution respectively. The evaluator receives no repository mount. Imports and
ordinary reads are dependencies; explicitly declared target reads are input data.
Reading a path as a target cannot erase its dependency classification. The
protected execution observes existing dependencies, while candidate execution
supplies the decision. Changed/deleted dependencies, a dependency no longer read,
or a dependency present only in the candidate execution require review regardless
of that decision. Missing/broken baseline code requires review; candidate failure
denies evaluation. Read evidence and runtime identity bind the review ID and are
recomputed for approval and promotion, including when reviewer sets are unchanged.

The Node runtime accepts JavaScript ESM and erasable TypeScript (`.ts`/`.mts`).
The broker hashes original bytes; the guest loader removes types before execution.
Type checking remains a separate strict project check, not an evaluator feature.
Local control-plane execution and scheduler-backed host execution share this
runtime implementation. Scheduled work uses the existing CI coordinator's queue,
lease authority and worker journal; typed handlers keep CI acquisition and detector
execution separate. Opaque task I/O requests validate the active lease before
serving bytes. The repository owner retains exact Git reads and their evidence.
Execution hosts and installed handlers are trusted to evaluate faithfully;
repository programs remain untrusted inside their isolated runtime.
No source, review or promotion credential is passed to candidate code. Lost
transient I/O sessions require a fresh evaluation, never recovery against new refs.

These are observations of the two current executions, not a persistent dependency
ledger or static analysis of all branches. A dependency reached in both executions
is compared between the two snapshots. This does not retroactively protect edits
made before a previously dormant branch became reachable in both executions.
Projects needing exhaustive protection should retain explicit path rules.

Review preparation extensions may contribute pinned inputs and attachment
references. Code-review rejects conflicting snapshots and revalidates source
before publishing. Human review alone reads no workflow files. Its own startup
validates private review, approval and revocation records; repository-only
startup does not require those stores.

Merge-policy owns promoter credentials, eligibility checks, authorization
records and its HTTP operation. It rereads the current review, approvals, policy
and selected quality evidence while holding the repository serialization gate.
The entire policy is bound to approval; changing quality policy also requires
fresh human approval. CI success, readiness and installer activation grant no
promotion authority.

## Git-CI and candidate execution

Git-CI owns workflow planning and its compiler dependency, exact repository
input snapshots, execution grants/read leases, result evidence and durable CI
event delivery. A selected language plugin compiles the candidate configuration;
Git-CI verifies bounded configuration/script blobs from exact Git objects.
Code-review stores only its immutable plan reference.

Durable delivery intents are enumerated before review/plan materialization.
Small intent records MUST be private, bounded, schema-valid and bound to their
filenames before filtering current generation/service/destination and selectable
state. No matching current intent MUST require no historical patch-body reads.
Startup and explicit audits validate all canonical intents against verified
events. A process-owned, bounded binding/state catalog MAY index this validated
history; owner publications/replacements MUST update it under the intent queue.
Warm polling MUST NOT sort, parse or stat the entire retained intent history.
Catalog reuse MUST verify the private directory identity/version; namespace
changes require reconciliation and known directory replacement fails closed.
Filesystem notifications are advisory, not authorization or proof of validity.
Selected canonical intents MUST be reread before network delivery, independently
of notification delivery. Inactive body changes remain detectable at explicit
audit/startup; selected changes fail closed at use.
Asynchronous publications MUST reserve shared capacity before writing. Unresolved
extant publications retain named, non-selectable reservation ownership until
canonical verification can consume or release it exactly once. Known missing
outbox storage MUST NOT be silently forgotten or recreated as empty.
Selection and acknowledgement MUST resolve the exact CI projection envelope ID
and event digest, not merely the latest canonical record sharing a review ID.
Equivalent canonical variants require identical event bytes and retain the
earliest creation time. Acknowledgement revalidates current intent/provenance and
persists its marker before intent completion. Rejection backoff remains owned by
the generation-scoped intent; existing generationless schema-v3 rejection markers
cannot override a new generation's explicit request.
Recorded-marker/unfinished-intent crash leftovers MUST reconcile durably without
replaying execution or causing repeated full-backlog warm scans. Marker and
intent replacement staging remain distinct ownership domains.

Review and CI owners MAY retain bounded process-issued compact provenance and
projections after complete existing schema/digest validation. Reuse MUST recheck
private directories, `O_NOFOLLOW` file identity, owner/mode/single-link/size bounds
and nanosecond file versions, including stable FD reads and path agreement.
Process-issued source proofs MUST be runtime-checked; cached compact values MUST
be frozen and remain insufficient to grant current authorization. Known immutable-file mutation or replacement fails
closed. Existing persisted digest domains and data formats remain unchanged.
Startup audits historical reviews, attached CI plans and marker/event provenance;
later selected/informational reads validate their own records. Idle delivery
polling is not a full-body audit of unrelated inactive history. A changed inactive
record is detected at its next selection/catalog enumeration or startup.

`extensions["git-ci"].ciRepositoryIds` bounds job input selection and includes
the primary repository. Omitted job selection means the primary repository.
Plans and descriptors bind one exact commit/tree map. Dependency drift makes
old authority stale; execution retries cannot repin inputs. Trusted acquisition
materializes only selected trees, with no guest Git credentials.

The independent CI coordinator owns queueing, worker claims/leases, cleaned
terminal result acceptance and publication retries. The host worker owns the
isolated runtime and cleanup. Git-CI accepts current attempt-bound evidence;
merge-policy consults its quality guard. Common execution wire types belong to
`@slop-lab/dim-contracts-ci`, not the repository engine.

## Protected refs and durable state

Protected-ref update policies are named repository extensions with a reviewed
implementation/configuration revision and provider-owned option validation.
A matching key in the imported policy selects that constraint; all selected
constraints must succeed under the repository serialization gate before an intent
is recorded or Git changes. Providers cannot disable another constraint. Unknown,
missing, duplicate, failing or changed providers fail closed. The accepted ref
transition records the complete policy digest and selected ref-policy revision.

Code-review owns the mandatory approval constraint for its policy; merge-policy
owns its authorization and quality-evidence constraint. These checks run at the
repository CAS boundary, including requests from other trusted integrations.
They are not solely checks in the merge HTTP handler. Exact expected-head CAS,
non-deletion and fast-forward history remain repository integrity requirements;
a human approval cannot authorize rewriting protected history.

Recovery finalizes an already-applied Git transition. An unapplied old-head intent
is canceled rather than replayed: a later attempt must check current policies,
reviews, revocations and evidence again.

Only trusted service extensions can request repository CAS. The repository
checks import ownership, generation, expected head, candidate commit/tree,
ancestry and proposal identity, then persists an accepted authorization/evidence
digest before atomically updating Git. It finalizes one monotonic receipt.
Promotion changes one repository; no cross-repository transaction is provided.

Repository state format **12** owns activation, registration, immutable imports,
head-bound policy-update history, managed-branch baselines and neutral
ref-transition intent/finalization. Each branch replays its own predecessor chain;
a repository-wide sequence serializes mutations without invalidating unrelated
branch reviews or execution snapshots. Startup validates the transition chain and
recovers accepted operations interrupted before or after Git CAS. Recovery
cannot invent an authorization or accept a changed base/candidate. A pending
operation fences source proofs until recovery completes.

Merge-policy stores decision evidence and receipts in its private extension
SQLite database. It reconciles an interrupted local receipt only against an
already accepted repository transition; it never executes an unsent pending
merge without fresh checks. Code-review and Git-CI own their private records in
repository storage. Webhooks owns its separate subscriber/delivery state and
backfills durable authority events without owning source decisions.

Formats 10 and 11 are upgraded additively at startup without changing repositories,
original import receipts, completed ref transitions or extension data. Read-only
inspection accepts formats 10, 11 and 12 without mutation. Other unsupported formats fail without data
erasure. Export required
user data before replacing incompatible storage. See [CI runners](../../guides/ci-runners.md)
and the [installer facade](../14-installer-facade.md) for their own boundaries.


The importer-only repository policy endpoint requires active exact generation and
owner-host scope. Replacing policy uses both expected protected head and effective
policy digest as compare-and-swap conditions. It validates every extension policy
with its enabled owner before committing; protected-ref identity cannot change.
The shared repository mutation queue prevents policy updates from racing promotion
or scoped receive operations. Effective policy digests bind subsequent reviews and
ref transitions, while original import receipts and historical transition digests
are retained. Import proofs therefore distinguish immutable `importReceipt` policy
identity from the effective `currentHead.policyDigest`.

Trusted operator imports fill omitted review declarations using the controller's
connected reviewer identity, requiring that reviewer for `.dim/` changes on
review-enabled branches. Explicit declarations remain authoritative. Missing
review configuration never means an empty required-reviewer set for a
review-enabled target. The review plugin validates these policies at import and
policy update; existing incomplete policies return an actionable configuration
error when resolved. Review-disabled targets need no review declaration, while
explicit malformed review declarations are rejected.


## Workspace CI evidence

The Native Git workspace broker may forward only its selected repository's
workspace CI request collection and exact request status/evidence routes.
Evidence routes are read-only jobs, logs and artifact manifest/blob reads beneath
an existing workspace-owned request UUID. They do not authorize global execution
queries, worker operations, cancellation, retries, review approval or promotion.

The Git CI adapter binds reads to the stored request's workspace identity,
project/repository, candidate commit/tree and immutable review-plan events. It
rechecks live lease, service generation, reviewed candidate and policy after
private scheduler reads before publishing bytes. Execution IDs are accepted only
when the scheduler's exact event lookup returns their matching repository,
generation, job name and execution kind. Artifact manifests must bind that
execution result's descriptor digest. Private scheduler query credentials stay
in the control plane and are replaced by no guest or host query capability.

Guest helpers verify bounded blob size and SHA-256 before presenting retained
log tails or atomically publishing downloads. Artifact names are metadata;
only an explicit operator/agent argument may select a new destination. Existing
files and symlinks must never be overwritten by evidence retrieval.
