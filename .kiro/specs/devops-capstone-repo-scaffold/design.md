# Design Document — devops-capstone-repo-scaffold

## Overview

This design turns the requirements in `requirements.md` into an executable, agent-driven scaffolding procedure. The feature materializes the complete DevOps capstone repository from the authoritative artifact "Complete Repo Bundle — Final" (context file `1c424072-e3cd-402f-ae84-698f6c2bd956.md`, referred to below as the **Repo_Bundle**) directly into the Workspace_Root `C:\Users\GeniuneHappi\OneDrive\Desktop\General Work\DevOps`, substitutes the owner's GitHub username into `<owner>`/`<org>` placeholders, creates exactly one local git commit on `main`, verifies the repository with `npm ci` and `npm test`, and reports every outcome and deviation. The feature deliberately stops before any push, remote configuration, branch protection, collaborator invitation, or issue creation; those steps belong to the owner's manual GitHub work described in context file `614077fa-235a-4e70-b62e-dda4c5e008d9.md` (Owner Setup & Fork-based Collaboration Kit).

Key inputs and their roles:

- **Repo_Bundle** (`1c424072-…md`): authoritative file inventory plus per-file final contents. Its file contents already incorporate the fork-variant `CONTRIBUTING.md`, the fork-based `docs/forking.md`, and the "Day 0: fork the repo" line in every `docs/members/memberN.md` that context file `614077fa-…md` calls for. Therefore the second context file contributes **execution decisions only** (owner GitHub username prompting, single scaffold commit, stop before push); it does not add or rewrite file content beyond what the Repo_Bundle already carries.
- **Workspace_Root**: currently contains only the `.kiro/` spec directory, so materialization is a mostly-clean merge; the design nevertheless treats arbitrary pre-existing content non-destructively, as Requirements 2.x demand.

Out of scope: publishing, remotes, GitHub settings, cluster/tool installation (kind, Terraform, Helm, Argo CD), and any runtime behavior of the scaffolded application beyond its Jest test suite.

## Architecture

The Scaffold_Tool is the implementing agent operating through a staged pipeline. Pure, testable logic (bundle parsing, inventory expansion, path normalization, placeholder substitution, username validation, residual scanning) is computed in a **temporary staging area outside the Workspace_Root** (under `%TEMP%`), so that the only files ever created under the Workspace_Root are Repo_Bundle inventory files plus the spec configuration file, satisfying Requirement 1.4. Side-effecting stages (writing, git, npm) execute against the Workspace_Root with every path quoted, because the root path contains spaces.

```mermaid
flowchart TD
  A[Read Repo_Bundle artifact file] --> B[Parse inventory block + expand tree/braces/ellipsis]
  C[Parse section headings + 4-backtick fenced contents] --> D[Path-normalized FileMap: path -> content]
  B --> E{Cross-check: inventory set == FileMap key set?}
  D --> E
  E -- mismatch --> X1[DeviationLog: error + halt before writing]
  E -- match --> F[Ask Owner_Username until valid]
  F --> G[Substitute username for <owner>/<org> in every FileMap entry]
  G --> H[Residual scan: any <owner>/<org> left? member handles intact?]
  H -- residual/handle damage --> X1
  H -- clean --> I[Pre-flight collision + write plan]
  I --> J[Create parent dirs incl. hidden/nested; write UTF-8 files; overwrite same-path only]
  J --> K[Materialization check: every inventory path exists; content equality]
  K --> L[Git: init/reuse, branch main, repo-local identity/autocrlf, stage unignored, single commit]
  L --> M[Verify: npm ci then npm test; collect exit statuses + counts]
  J --> N[DeviationLog]
  L --> N
  M --> N
  N --> O[Final report: files, username, commit id, counts, no-push statement, deviations]
```

Stage ordering is fixed: no byte is written into the Workspace_Root until the bundle has parsed cleanly, inventory and FileMap cross-check, the username is known and valid, and substitution plus the residual scan are clean. This front-loads every failure that can be detected without touching disk, which keeps the non-destructive guarantees of Requirement 2 easy to reason about.

## Components and Interfaces

### BundleParser (pure)

- Input: raw text of the Repo_Bundle artifact; Output: ordered `FileMap` entries.
- Recognizes inventory sections and file sections:
  - The inventory block is the first triple-backtick fenced block following the `## File inventory (complete)` heading.
  - Every file section is a `## ` heading whose title is a single backticked relative path (e.g. `` ## `src/routes/tasks.js` ``). Any trailing annotation after the closing backtick — such as `(optional; enable via …)` on `public/index.html` — is stripped and ignored for path purposes.
  - File content is everything between the section's opening four-backtick fence line (```` ```` ```` plus optional language tag) and the next line consisting of exactly four backticks. Fence detection is exact (four backticks), so single and triple backticks inside file content cannot terminate a section.
- Produces content verbatim: no re-encoding, no newline translation, tabs preserved (required for `Makefile` recipe lines).

### InventoryExpander (pure)

- Input: raw inventory block text; Output: normalized set of root-relative file paths.
- Parses the ASCII tree: strips `├──`, `└──`, `│` glyphs and indentation to reconstruct each entry's path under its parent directory lines; directory lines end with `/` and become prefixes for their children.
- Strips the leading `devops-capstone/` prefix from every reconstructed path, because the inventory tree is rooted at that subfolder while materialization targets the Workspace_Root directly (Requirement 1.1). Heading paths are already root-relative, so normalization aligns the two representations.
- Expands brace groups such as `.github/workflows/{ci.yml, build.yml}`, `src/{server.js, app.js, metrics.js}`, `deploy/k8s/base/{namespace,deployment,service,ingress}.yaml`, `deploy/helm/app/templates/{…}.yaml`, `deploy/observability/{…}.yaml`, and `infra/terraform/{main.tf, variables.tf, terraform.tfvars.example}` by splitting on commas inside the braces and concatenating prefix + alternative + suffix.
- Expands the ellipsis entry `docs/members/member1.md … member5.md` into `member1.md` through `member5.md`.
- Cross-check (hard gate): the expanded inventory set must equal the FileMap key set exactly. Any path present on only one side is a halting error reported before any write.

Expected expansion result: 50 file paths (11 root files, 4 under `.github/`, 4 under `src/`, `public/index.html`, `tests/tasks.test.js`, 4 under `deploy/k8s/base/`, 6 under `deploy/helm/app/` including 4 templates, `deploy/argocd/application.yaml`, 4 under `deploy/observability/`, 3 under `infra/terraform/`, 2 under `ansible/`, 4 under `docs/`, and 5 under `docs/members/`).

### UsernameSupplier (interactive, once)

- Asks the user for the GitHub username exactly once and only if any materialized content contains `<owner>` or `<org>` (it does — README, k8s deployment image, Helm values, Argo CD repoURL, Terraform variables, forking/member docs).
- Validates with the pure predicate `isValidUsername(s) = s.length > 0 ∧ ¬containsWhitespace(s) ∧ ¬contains("<" or ">")` and re-asks on rejection (Requirement 3.2). The prompt occurs before the first file write.

### PlaceholderSubstitutor (pure)

- Performs literal token replacement of every occurrence of exactly `<owner>` and exactly `<org>` with the username, across every FileMap entry (Requirement 3.3, 3.6).
- Deliberately does **not** touch: `@member1`…`@member5`, `@memberN-github` (Requirement 3.4); `<your-username>` (member-facing fork instructions); `<issue-number>`, `<issue>`, `<slug>`, `<N>` in branch-naming and PR-template guidance; `${{ … }}` GitHub Actions expressions. Because substitution matches only the two exact tokens and the validated username cannot contain angle brackets or whitespace, these neighboring placeholders are structurally unreachable by the substitution.
- Never writes back into the Repo_Bundle artifact file itself.

### ResidualScanner (pure)

- Scans substituted FileMap contents for residual byte occurrences of `<owner>` and `<org>`; any hit becomes a reported error (Requirement 3.5).
- Verifies member-handle invariance: the multiset of occurrences of each `@memberK` and `@memberN-github` per file is identical before and after substitution.

### WorkspaceWriter (side-effecting, non-destructive)

- For each planned path: if the target exists as a **directory**, halt that path, log the collision error, and leave all already-materialized files and all pre-existing content in place with no rollback (Requirement 2.4); if the target exists as a file, overwrite its content only (Requirement 2.3's single permitted modification); otherwise create the file.
- Creates parent directories on demand, including hidden directories (`.github/`) and arbitrarily nested ones (`deploy/helm/app/templates/`, `docs/members/`, `.github/workflows/`).
- Writes UTF-8 without BOM, preserving the bundle's line endings and trailing-newline state exactly; content equality is later checked allowing only the presence/absence of one trailing newline (Requirement 1.3).
- Never deletes or renames anything, never prunes directories, and never writes outside the inventory set ∪ {`.kiro/specs/devops-capstone-repo-scaffold/.config.kiro`} (Requirement 1.4). `.kiro/specs/…` and `.git/` are never write targets (Requirements 2.5, 2.6).
- Post-write materialization check: every expanded inventory path exists as a file (Requirement 1.5), and each written file's bytes equal `substitute(bundleContent(path))` modulo the trailing-newline tolerance (Requirement 1.3). Any mismatch is logged with path and reason while successful files stay in place (Requirement 1.6).

### GitCoordinator (side-effecting)

- Detects an existing repository via `git -C "<root>" rev-parse --git-dir`; initializes with `git init` only when absent, otherwise reuses history untouched (Requirement 4.1).
- Ensures `main` is the current branch before committing: reuse `main` if present, otherwise create/switch to it (Requirement 4.2). Windows note: `git init` may default to `master`; the branch is renamed/created explicitly, never via global config.
- Sets repo-local configuration only, never global (Requirement 4.5): `core.autocrlf false` so the committed Makefile tabs, YAML, and HCL keep their exact LF form for Linux CI; and, when `user.name`/`user.email` resolve to nothing from repo or global config, asks the user once for the identity and sets it repo-locally (or passes it via per-invocation `-c` flags) for the commit.
- Stages with `git -C "<root>" add -A`, which honors the scaffolded `.gitignore` (excluding `node_modules/`, `coverage/`, `.terraform/`, `.env`, state files) while staging the materialized files together with unignored pre-existing files such as `.kiro/specs/…` (Requirement 4.3). Ignored untracked files are left unmodified on disk.
- Creates exactly one commit with message `chore: scaffold DevOps capstone platform` (Requirement 4.4) and performs no `remote add`, `push`, branch, or tag operations (Requirement 4.7).
- Post-state verification (feeding the report): commit exists on `main` with the exact message, exactly one new commit relative to the pre-existing HEAD count, no remotes configured, no branches or tags beyond the pre-existing set plus `main` (Requirement 4.6).

### VerificationRunner (side-effecting)

- Runs `npm ci` then `npm test` with cwd set to the quoted Workspace_Root, requiring `npm ci` exit 0 before starting tests (Requirements 5.1, 5.2).
- **Lockfile prerequisite (design decision, flagged for owner review):** the Repo_Bundle ships no `package-lock.json`, yet `npm ci` fails outright without one, and the scaffolded CI workflow also calls `npm ci`. To satisfy Requirement 5.1 without hand-editing the bundle, the Scaffold_Tool first runs `npm install --package-lock-only` to synthesize a lockfile from `package.json`, then runs `npm ci`. The lockfile is treated as a deliberate addition beyond the strict inventory (a tension with Requirement 1.4): it is staged and included in the Scaffold_Commit so the repository is reproducible on GitHub CI, and it is disclosed in the final report as a successful-outcome deviation. If the owner prefers strict inventory purity, the fallback is to leave the lockfile untracked on disk; the design default is commit-with-disclosure.
- Captures exit statuses of both commands and parses the Jest summary for pass/fail counts (Requirement 5.3); the suite must show zero failures and at least one pass across `/healthz`, tasks CRUD with error paths, and `/metrics`.
- On nonzero exit, reports the failing command, its diagnostic output, and implicated file paths, and leaves the Scaffold_Commit unchanged (Requirement 5.4).
- Permits and leaves verification side effects on disk — `node_modules/`, `coverage/`, and the lockfile fallback if untracked — all excluded from later commits by ignore rules or reported (Requirement 5.5). `npm run lint` may additionally be executed; with `no-unused-vars` set to warn it cannot gate success (Requirement 5.6).
- Every command referencing the root or paths inside it is invoked with quoted paths (Requirement 5.7).

### DeviationLog and ReportBuilder

- DeviationLog accumulates typed records during all stages: `inventory_missing`, `content_mismatch`, `residual_placeholder`, `member_handle_mutation`, `path_collision`, `preexisting_overwrite`, `git_identity_prompt`, `lockfile_added`, `verify_command_failed` (with diagnostics). Each record carries path, stage, and classification as error or successful outcome.
- ReportBuilder emits the final report (Requirement 6): complete list of materialized file paths; the Owner_Username used; branch `main` and the Scaffold_Commit id; `npm ci`/`npm test` exit statuses with pass and fail counts; the explicit statement that no push to any remote and no remote configuration occurred; and every deviation with its classification.

## Data Models

```text
FileMap           ::= ordered mapping FilePath -> FileContent   # parsed from headings + 4-backtick fences
FilePath           ::= root-relative POSIX-style path, e.g. ".github/workflows/ci.yml"
FileContent        ::= exact bundle bytes for that path (pre-substitution)
Inventory          ::= set<FilePath>                             # expanded from the inventory tree block
SubstitutedFileMap ::= mapping FilePath -> FileContent           # post-substitution working set
Username           ::= string accepted by isValidUsername
GitState           ::= { repoExisted: bool
                       , branch: "main"
                       , commitId: string, commitMessage: "chore: scaffold DevOps capstone platform"
                       , newCommitCount: 1
                       , remotes: ∅, branchesDelta: ∅, tagsDelta: ∅
                       , identityPrompted: bool, globalConfigTouched: false }
VerificationResult ::= { ciExit: 0|code, testExit: 0|code
                       , passed: int ≥ 1, failed: 0
                       , diagnostics?: string }
DeviationRecord    ::= { type, path?, stage, classification: error|successful_outcome, detail }
FinalReport        ::= { materializedPaths: list<FilePath>
                       , username: Username, git: GitState, verification: VerificationResult
                       , noPushStatement: true, deviations: list<DeviationRecord> }
```

Invariants carried by these models: the write plan equals `SubstitutedFileMap`'s key set; the created-file set under the Workspace_Root is bounded by `Inventory ∪ {".kiro/specs/devops-capstone-repo-scaffold/.config.kiro", optionally "package-lock.json"}`; and `GitState.newCommitCount = 1` with `remotes = ∅` at rest.

## Research Notes and Key Findings

- Bundle structure verified by direct read: headings are backticked root-relative paths; contents sit in four-backtick fences; the inventory block is triple-backtick fenced and uses tree glyphs, brace groups, and one `member1.md … member5.md` ellipsis — the three expansion mechanisms the InventoryExpander implements.
- Bundle file contents already reflect the collaboration kit's modifications (fork-variant `CONTRIBUTING.md` workflow list, fork-based `docs/forking.md`, Day-0 fork lines in all five member guides), so no post-parse content patching stage is needed; this removes an entire class of drift risk.
- Owner placeholders occur in: `README.md` (clone URL), `deploy/k8s/base/deployment.yaml` (image), `deploy/helm/app/values.yaml` (image repository), `deploy/argocd/application.yaml` (repoURL), `infra/terraform/variables.tf` (default repository), `docs/forking.md` (fork/upstream URLs), `docs/members/member3.md` (demo image reference), plus `<owner>`-adjacent member-facing placeholders that must survive (`<your-username>` in forking docs). `<org>` occurs only where the bundle uses it alongside `<owner>`; both tokens are replaced identically.
- `npm ci` semantics: it refuses to run without a lockfile, which drives the lockfile-synthesis decision above; `npm install --package-lock-only` derives the lock from `package.json` alone without installing `node_modules`.
- Windows specifics: spaces in the Workspace_Root require quoting in every command; `git init` default branch may be `master` and must be moved to `main` explicitly; repo-local `core.autocrlf=false` prevents CRLF rewriting of the Makefile's tab-indented recipes and CI-critical YAML/HCL.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

PBT applicability assessment: the feature's core logic — bundle parsing, inventory expansion, path normalization, username validation, placeholder substitution, residual scanning, write-plan bounding, and git terminal-state checks — is pure or sandboxable computation over structured inputs, and universal statements (coverage, totality, invariance, non-destruction) hold across a large input space. The git/npm execution halves are external-tool integration, exercised once per run. Property-based testing therefore applies to the pure logic layers and to sandboxed end-to-end stages; the real-workspace run is covered by integration and smoke tests. Simple-CRUD/UI/IaC exclusions do not apply: nothing here renders UIs or declares cloud infrastructure at test time.

Consolidation notes from prework reflection: Requirements 1.1/1.2/1.4/1.5 collapse into one coverage-and-bounding property; 1.3 stands alone as the content-fidelity model; 3.3/3.5/3.6 collapse into substitution totality (3.6's multiplicity is naturally covered by generators); 3.4 gains its own invariance property; 2.1–2.6 collapse into one non-destructive merge property whose generator also seeds directory-collision placements (2.4); 4.2/4.4/4.6/4.7 collapse into one git terminal-state property, with 4.3 as a separate staged-set property; 6.3 becomes a trace-to-report totality property. Residual per-criterion behaviors that are single-scenario (prompts, reporting fields, failure-path reporting) remain example tests listed in the Testing Strategy.

### Property 1: Inventory coverage and write-set bounding

For any well-formed Repo_Bundle text, the expanded inventory path set equals the parsed FileMap key set, and after materialization every expanded inventory path exists as a file at its root-relative location under the target root; furthermore, the set of paths the Scaffold_Tool creates or overwrites is a subset of the inventory set plus the spec configuration file (and the disclosed `package-lock.json` exception).

**Validates: Requirements 1.1, 1.2, 1.4, 1.5**

### Property 2: Content fidelity under substitution

For any FileMap entry and any username accepted by the validity predicate, the bytes written to that entry's path equal the substitution of `<owner>`/`<org>` tokens in the entry's bundle content, differing at most by the presence or absence of a single trailing newline; encoding is UTF-8 and all interior bytes (including Makefile tabs) are preserved.

**Validates: Requirements 1.3, 3.6**

### Property 3: Username validity predicate exactness

For any string s, the username validator accepts s if and only if s is nonempty, contains no whitespace character, and contains neither `<` nor `>`; rejected inputs trigger re-asking with no substitution performed.

**Validates: Requirements 3.1, 3.2**

### Property 4: Substitution totality and source immutability

For any bundle content and any valid username, the substituted content contains zero occurrences of `<owner>` and of `<org>`, while the Repo_Bundle artifact source text is byte-identical before and after substitution.

**Validates: Requirements 3.3, 3.5, 3.6**

### Property 5: Member-handle and non-target placeholder invariance

For any bundle content and any valid username, the per-file occurrence multisets of `@member1`, `@member2`, `@member3`, `@member4`, `@member5`, and `@memberN-github`, and of the member-facing placeholders `<your-username>`, `<issue-number>`, `<issue>`, and `<slug>`, are identical before and after substitution.

**Validates: Requirements 3.4**

### Property 6: Non-destructive merge invariant

For any pre-existing workspace state S and any inventory write plan, the post-materialization state differs from S only by the creation of inventory paths (and the spec configuration file) and by content overwrites at inventory-designated file paths: every non-inventory file is byte-identical, every non-inventory directory subtree is structurally intact, no file or directory is deleted, and a directory collision at an inventory target halts that path while preserving all other pre-existing and already-materialized content without rollback.

**Validates: Requirements 2.1, 2.2, 2.3, 2.4, 2.5, 2.6**

### Property 7: Git terminal-state invariant

For any starting repository state (absent repository, fresh repository on any default branch, or existing repository with prior commits), after the git stage the current branch is `main`, exactly one new commit exists with message exactly `chore: scaffold DevOps capstone platform`, the set of remotes is empty, and the sets of additional branches and tags beyond the pre-existing ones (plus `main` when created) are empty; global git configuration is never modified.

**Validates: Requirements 4.1, 4.2, 4.4, 4.5, 4.6, 4.7**

### Property 8: Staged-set equality under ignore rules

For any workspace file population including ignored entries such as `node_modules/` and `.terraform/`, the set of paths staged for the Scaffold_Commit equals the union of the materialized inventory paths and the pre-existing paths not excluded by the scaffolded `.gitignore`, and every ignored untracked path remains present and unmodified on disk after staging.

**Validates: Requirements 4.3, 5.5**

### Property 9: Deviation-report totality

For any execution trace, every deviation that occurs during parsing, substitution, writing, git, or verification appears exactly once in the final report, classified as either an error or a successful outcome, and the report additionally contains the complete materialized path list, the username used, the branch and commit identifier, both verification exit statuses with pass and fail counts, and the explicit no-push/no-remote statement.

**Validates: Requirements 1.6, 5.4, 6.1, 6.2, 6.3**

## Error Handling

Failure modes, containment behavior, and their requirement anchors:

| Failure mode | Behavior | Anchors |
|---|---|---|
| Bundle parse anomaly (unbalanced fence, heading without content block) | Halt before any write; report the offending section as an error; workspace untouched. | Req 1.6 |
| Inventory/FileMap cross-check mismatch (extra or missing path on either side) | Halt before any write; report each differing path; workspace untouched. | Req 1.1, 1.6 |
| Username entry empty, whitespace-bearing, or containing angle brackets | Reject, re-ask; no substitution and no file writing until a valid entry arrives. | Req 3.1, 3.2 |
| Residual `<owner>`/`<org>` after substitution, or member-handle occurrence change | Report as error before proceeding to git; materialized files may remain in place for inspection. | Req 3.4, 3.5 |
| Target path occupied by a pre-existing directory | Halt materialization for that path only; log colliding path as error; preserve all materialized files and pre-existing content; no rollback, no deletion. | Req 2.4 |
| Unwritable target or disk error mid-write | Log path and reason as error; leave every successfully materialized file in place; continue with remaining paths where safe; report at end. | Req 1.6 |
| Content equality check failure post-write | Report path and reason as error; file remains as written for diagnosis. | Req 1.3, 1.6 |
| Same-path overwrite of a pre-existing file | Permitted modification; recorded as a successful-outcome deviation naming the path. | Req 2.1, 2.3, 6.3 |
| Existing git repository present | Reuse it; prior commits and refs untouched; still ensure `main` current and exactly one new commit. | Req 4.1 |
| Missing git identity (repo and global) | Ask the user once; apply repo-locally or per-invocation; never edit global config. | Req 4.5 |
| `npm ci` nonzero exit | Do not run `npm test`; report command, diagnostics, implicated paths; Scaffold_Commit unchanged. | Req 5.1, 5.4 |
| `npm test` nonzero exit or failing tests | Report command, diagnostics, relevant paths; Scaffold_Commit unchanged. | Req 5.4 |
| Lockfile absence blocking `npm ci` | Synthesize `package-lock.json` via `npm install --package-lock-only`, disclose as successful-outcome deviation (committed by default; untracked fallback available). | Req 5.1, 5.5, 6.3 |
| Lint command nonzero with warnings-only configuration | Recorded for information; does not gate the success report. | Req 5.6 |
| Any command touching the root or subpaths | Quoted invocation; failures captured with diagnostics rather than aborting the shell session. | Req 5.7 |

Rollback/containment posture: there is no rollback mechanism by design — every requirement-level failure mode ends in a halted stage plus preserved on-disk state, because pre-existing content must never be destroyed and already-materialized files are evidence for diagnosis. The only mutation channels into the workspace are inventory-path writes, repo-local git operations, and the disclosed verification side effects; `.kiro/specs/…` and `.git/` are outside all mutation channels during materialization.

## Testing Strategy

Dual approach: property-based tests for the universal statements above, plus example/integration/smoke tests for scenario-shaped criteria. Property-based testing uses **fast-check** for Node.js (no custom generator framework), with a minimum of 100 iterations per property.

Test placement and workspace purity: all scaffold-logic tests and their generated sandboxes live under a temporary directory outside the Workspace_Root (e.g. `%TEMP%\scaffold-pbt-*`), so the tested code never adds files to the real workspace; the real Repo_Bundle artifact is read-only input for parser/substitution tests, asserted byte-identical afterward.

Property tests (each implemented as a single fast-check test, 100+ iterations, tagged `**Feature: devops-capstone-repo-scaffold, Property {number}: {property text}**`):

1. Property 1 generator: bundle-shaped documents (headings + four-backtick fences) with randomized path sets, brace groups, and ellipsis entries; assert expansion/FileMap equality, sandbox post-write existence of every path, and write-set subset bounds (edge coverage: hidden `.github/` paths, deeply nested `deploy/helm/app/templates/`, the `public/index.html` annotation).
2. Property 2 generator: file contents containing Makefile tab lines, CRLF/LF mixes, unicode, and zero/one/many placeholder occurrences; assert byte equality modulo trailing newline.
3. Property 3 generator: arbitrary strings plus boundary classes (empty, whitespace-only, `<`/`>`-bearing, valid usernames); assert predicate exactness.
4. Property 4 generator: contents dense in `<owner>`/`<org>` tokens; assert zero residuals post-substitution and artifact hash stability.
5. Property 5 generator: contents seeded with member handles and member-facing placeholders adjacent to owner tokens; assert occurrence-multiset invariance.
6. Property 6 generator: arbitrary pre-existing trees (files, nested dirs, `.kiro/specs/…`-like spec dirs, an existing `.git`-like directory, and directory collisions placed at random inventory targets); assert the merge invariant and collision containment.
7. Property 7 generator: starting git states across absent/fresh/prior-commit repositories; assert the terminal GitState clauses (real `git` invoked inside the sandbox; identity supplied via repo-local config).
8. Property 8 generator: workspace populations with and without `node_modules/`, `.terraform/`, `.env`, `coverage/`; assert staged-set equality and ignored-file preservation.
9. Property 9 generator: synthetic deviation traces across all enumerated deviation kinds; assert report completeness and classification.

Example-based unit tests: prompt-before-first-write ordering and single username prompt (Req 3.1); re-ask loop on invalid entries (Req 3.2); unwritable-target and content-mismatch deviation records with preserved sibling files (Req 1.6); failing-`npm ci`/`npm test` stubs reporting diagnostics with unchanged commit hash (Req 5.4); warnings-only lint not gating success (Req 5.6); emitted shell commands quoting the spaced root path (Req 5.7); report field completeness including the no-push statement (Req 6.1, 6.2); git identity prompt path with global-config hash snapshot (Req 4.5); current-branch assertion `main` (Req 4.2).

Integration and smoke tests (real workspace, single execution each): post-run existence enumeration of the 50 inventory paths (Req 1.5); hash snapshots of `.kiro/specs/devops-capstone-repo-scaffold/` before and after materialization (Req 2.5); `npm ci` exit 0 followed by `npm test` exit 0 with parsed Jest counts — zero failures, at least one pass spanning `/healthz`, tasks CRUD with error paths, and `/metrics` (Req 5.1–5.3); post-verification presence of `node_modules/` and `coverage/` excluded from staging (Req 5.5); final git inspection — one new commit on `main` with the exact message, no remotes, nothing pushed, no extra branches/tags (Req 4.6, 4.7).

Explicitly out of test scope: GitHub-side effects (push, branch protection, collaborators, issues), cluster provisioning, and the scaffolded application's runtime beyond its bundled Jest suite.
