# Implementation Plan: devops-capstone-repo-scaffold

## Overview

Implement the Scaffold_Tool as a Node.js (JavaScript, ES modules) command-line program whose source, tests, and generated sandboxes live entirely outside the Workspace_Root — under `%TEMP%\devops-capstone-scaffold-tool\` — so the only files ever created inside `C:\Users\GeniuneHappi\OneDrive\Desktop\General Work\DevOps` are the Repo_Bundle inventory files, the spec configuration file, and the disclosed `package-lock.json` exception. The tool runs the staged pipeline from the design document: parse the Repo_Bundle artifact at `C:\Users\GeniuneHappi\AppData\Roaming\Kiro\User\globalStorage\kiro.kiroagent\artifacts\sess_611cc9d0-de81-465f-b618-85078d7f5648-f2f3c213\1c424072-e3cd-402f-ae84-698f6c2bd956.md` (read-only), expand and cross-check the inventory tree (expected 50 paths), acquire and validate the owner GitHub username once, substitute `<owner>`/`<org>` tokens exactly, scan residuals and member-handle invariance, write files non-destructively into the Workspace_Root, coordinate git to exactly one commit on `main`, synthesize the lockfile and run `npm ci` then `npm test`, and emit the final report with classified deviations. Every shell invocation quoting the Workspace_Root or any path inside it. The plan ends with executing the tool once against the real workspace and verifying the resulting repository state; it stops before any push or remote configuration.

## Tasks

- [ ] 1. Set up the Scaffold_Tool project outside the Workspace_Root
  - [ ] 1.1 Create the tool skeleton and shared configuration
    - Create `%TEMP%\devops-capstone-scaffold-tool\` with `package.json` (`"type": "module"`, dependency `fast-check`, test script running `node --test`), directories `src/` and `test/`, and a `config.js` module exporting the quoted absolute constants: Workspace_Root (`C:\Users\GeniuneHappi\OneDrive\Desktop\General Work\DevOps`), Repo_Bundle artifact path, and the sandbox root pattern `%TEMP%\scaffold-pbt-*`.
    - Implement a sandbox helper that creates and cleans temporary test roots under `%TEMP%\scaffold-pbt-*` and asserts that no tool code path writes under the Workspace_Root outside the designated write channels (inventory paths plus the spec configuration file and the disclosed lockfile).
    - _Requirements: 1.4, 2.5_

- [ ] 2. Implement bundle parsing and inventory expansion (pure logic)
  - [ ] 2.1 Implement BundleParser
    - Parse the Repo_Bundle text into an ordered `FileMap` (root-relative POSIX path → verbatim content): recognize `## ` headings whose title is a single backticked relative path, strip trailing annotations such as the `(optional; enable via …)` note on `public/index.html`, and capture content between the section's opening four-backtick fence line and the next line consisting of exactly four backticks, so single/triple backticks inside content cannot terminate a section; preserve bytes, tabs, and newline state exactly with no re-encoding.
    - _Requirements: 1.3_
  - [ ] 2.2 Implement InventoryExpander with the cross-check gate
    - Parse the inventory tree block (first triple-backtick fence after the `## File inventory (complete)` heading): strip `├──`, `└──`, `│` glyphs and indentation to reconstruct paths under directory prefixes; expand brace groups (`.github/workflows/{ci.yml, build.yml}`, `src/{server.js, app.js, metrics.js}`, `deploy/k8s/base/{…}.yaml`, `deploy/helm/app/templates/{…}.yaml`, `deploy/observability/{…}.yaml`, `infra/terraform/{main.tf, variables.tf, terraform.tfvars.example}`); expand the `docs/members/member1.md … member5.md` ellipsis to `member1.md`–`member5.md`; strip the leading `devops-capstone/` prefix from every reconstructed path.
    - Implement the hard gate: expanded inventory set must equal the FileMap key set exactly (expected cardinality 50); any one-sided path halts execution with a reported error before any Workspace_Root write.
    - _Requirements: 1.1, 1.2, 1.6_
  - [ ]* 2.3 Write unit tests for parser and expander against the real artifact
    - Run the parser/expander over the real Repo_Bundle artifact mounted read-only; assert the 50-path expectation, the annotation-stripped `public/index.html` path, Makefile tab preservation in parsed content, and that the artifact file's hash is byte-identical before and after the test run.
    - _Requirements: 1.1, 1.3, 1.6_

- [ ] 3. Implement username acquisition and placeholder substitution
  - [ ] 3.1 Implement UsernameSupplier with the validity predicate
    - Implement the pure predicate `isValidUsername(s) = s.length > 0 ∧ ¬containsWhitespace(s) ∧ ¬contains("<" or ">")`; implement the interactive boundary that prompts exactly once, only when substituted content contains `<owner>` or `<org>`, and always before the first Workspace_Root write; on rejection (empty, whitespace-bearing, or angle-bracket-bearing entry) re-ask and perform no substitution until a valid entry arrives.
    - _Requirements: 3.1, 3.2_
  - [ ] 3.2 Implement PlaceholderSubstitutor and ResidualScanner
    - Replace every occurrence of exactly `<owner>` and exactly `<org>` in every FileMap entry with the validated username, including multiple occurrences per file; never touch `@member1`–`@member5`, `@memberN-github`, `<your-username>`, `<issue-number>`, `<issue>`, `<slug>`, `<N>`, or `${{ … }}` expressions; never write back into the Repo_Bundle artifact source.
    - Implement ResidualScanner: scan substituted contents for residual `<owner>`/`<org>` occurrences (any hit is a reported error) and verify per-file occurrence multisets of each member handle and member-facing placeholder are identical before and after substitution.
    - _Requirements: 3.3, 3.4, 3.5, 3.6_
  - [ ]* 3.3 Write property test for username validity exactness
    - **Property 3: Username validity predicate exactness**
    - **Validates: Requirements 3.1, 3.2**
  - [ ]* 3.4 Write property test for substitution totality and source immutability
    - **Property 4: Substitution totality and source immutability**
    - **Validates: Requirements 3.3, 3.5, 3.6**
  - [ ]* 3.5 Write property test for member-handle and non-target placeholder invariance
    - **Property 5: Member-handle and non-target placeholder invariance**
    - **Validates: Requirements 3.4**
  - [ ]* 3.6 Write unit tests for prompt ordering and the re-ask loop
    - Assert prompt-before-first-write ordering, the exactly-once prompt count, and the re-ask loop on invalid entries with substitution withheld, using fast-check-generated invalid strings plus the boundary classes (empty, whitespace-only, `<`/`>`-bearing).
    - _Requirements: 3.1, 3.2_

- [ ] 4. Implement the non-destructive workspace writer
  - [ ] 4.1 Implement WorkspaceWriter with post-write checks
    - For each planned path: if the target exists as a directory, halt that path only, log the collision error, and leave all already-materialized files and all pre-existing content in place with no rollback; if the target exists as a file, overwrite its content only; otherwise create the file. Create parent directories on demand including hidden directories (`.github/`, `.github/workflows/`) and arbitrarily nested ones (`deploy/helm/app/templates/`, `docs/members/`).
    - Write UTF-8 without BOM preserving the bundle's line endings and trailing-newline state; never delete or rename anything; write only within the inventory set plus the disclosed exceptions.
    - Post-write materialization check: every expanded inventory path exists as a file, and each written file's bytes equal the substituted bundle content modulo the presence/absence of one trailing newline; log mismatches with path and reason while successful files remain in place.
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.1, 2.2, 2.3, 2.4_
  - [ ]* 4.2 Write property test for inventory coverage and write-set bounding
    - **Property 1: Inventory coverage and write-set bounding**
    - **Validates: Requirements 1.1, 1.2, 1.4, 1.5**
  - [ ]* 4.3 Write property test for content fidelity under substitution
    - **Property 2: Content fidelity under substitution**
    - **Validates: Requirements 1.3, 3.6**
  - [ ]* 4.4 Write property test for the non-destructive merge invariant
    - **Property 6: Non-destructive merge invariant**
    - **Validates: Requirements 2.1, 2.2, 2.3, 2.4, 2.5, 2.6**
  - [ ]* 4.5 Write unit tests for writer deviation paths
    - Assert unwritable-target and content-mismatch deviation records are emitted with the offending path and reason while sibling files stay materialized, and that directory-collision placement halts only the colliding path.
    - _Requirements: 1.6, 2.4_

- [ ] 5. Checkpoint — pure-logic stages verified
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 6. Implement git coordination
  - [ ] 6.1 Implement GitCoordinator with terminal-state verification
    - Detect an existing repository via `git -C "<root>" rev-parse --git-dir`; `git init` only when absent, otherwise reuse history untouched. Ensure `main` is the current branch before committing (create/rename explicitly, never via global config, handling a Windows `master` default).
    - Set repo-local configuration only: `core.autocrlf false` (preserve Makefile tabs and CI-critical YAML/HCL LF form) and, when `user.name`/`user.email` resolve to nothing from repo or global config, ask the user once and apply the identity repo-locally or per-invocation without modifying global git configuration.
    - Stage with `git -C "<root>" add -A` honoring the scaffolded `.gitignore` (`node_modules/`, `coverage/`, `.terraform/`, `.env`, state files) while staging unignored pre-existing files; create exactly one commit with message exactly `chore: scaffold DevOps capstone platform`; perform no remote add, push, branch, or tag operations.
    - Verify and record the terminal state: commit exists on `main` with the exact message, exactly one new commit, remotes empty, no additional branches or tags, global config untouched.
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7_
  - [ ]* 6.2 Write property test for the git terminal-state invariant
    - **Property 7: Git terminal-state invariant**
    - **Validates: Requirements 4.1, 4.2, 4.4, 4.5, 4.6, 4.7**
  - [ ]* 6.3 Write property test for staged-set equality under ignore rules
    - **Property 8: Staged-set equality under ignore rules**
    - **Validates: Requirements 4.3, 5.5**
  - [ ]* 6.4 Write unit tests for git edge behaviors
    - Assert identity prompting when repo/global identity is unconfigured with a before/after hash snapshot of global git config, the current-branch assertion `main`, and that every emitted git command quotes the spaced Workspace_Root path.
    - _Requirements: 4.2, 4.5, 5.7_

- [ ] 7. Implement the verification runner
  - [ ] 7.1 Implement VerificationRunner with lockfile synthesis
    - Before `npm ci`, synthesize `package-lock.json` in the Workspace_Root via `npm install --package-lock-only` (no `node_modules` side effect); record the lockfile as a `lockfile_added` successful-outcome deviation and stage it into the Scaffold_Commit as the design default (untracked fallback available).
    - Run `npm ci` with cwd set to the quoted Workspace_Root and require exit status zero before running tests; then run `npm test`, capture its exit status, and parse the Jest summary for pass/fail counts; require zero failures and at least one pass spanning `/healthz`, tasks CRUD with error paths, and `/metrics`.
    - On nonzero exit of either command, report the failing command, its diagnostic output, and implicated file paths, and leave the Scaffold_Commit unchanged. Optionally run `npm run lint` and record its outcome without gating success when linting is configured warn-only. Permit and leave `node_modules/` and `coverage/` on disk, excluded from staging by ignore rules.
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7_
  - [ ]* 7.2 Write unit tests for verification failure handling
    - Stub `npm ci`/`npm test` failures and assert diagnostics reporting with an unchanged commit hash; assert warn-only lint failures do not gate the success report; assert Jest summary parsing yields the reported pass/fail counts.
    - _Requirements: 5.3, 5.4, 5.6_

- [ ] 8. Implement deviation logging, report building, and orchestration
  - [ ] 8.1 Implement DeviationLog and ReportBuilder
    - Accumulate typed deviation records (`inventory_missing`, `content_mismatch`, `residual_placeholder`, `member_handle_mutation`, `path_collision`, `preexisting_overwrite`, `git_identity_prompt`, `lockfile_added`, `verify_command_failed`) each with path, stage, and error-vs-successful-outcome classification; emit the final report containing the complete materialized path list, the Owner_Username used, branch `main` and the Scaffold_Commit identifier, `npm ci`/`npm test` exit statuses with pass and fail counts, the explicit statement that no push and no remote configuration occurred, and every deviation with its classification.
    - _Requirements: 1.6, 5.4, 6.1, 6.2, 6.3_
  - [ ]* 8.2 Write property test for deviation-report totality
    - **Property 9: Deviation-report totality**
    - **Validates: Requirements 1.6, 5.4, 6.1, 6.2, 6.3**
  - [ ] 8.3 Implement the orchestrator entrypoint wiring all stages
    - Wire the fixed stage order — parse, expand/cross-check, username prompt, substitution, residual scan, write plan, write, materialization check, git, verify, report — with halted-stage containment (each requirement-level failure preserves on-disk state and flows into the DeviationLog), reading the Repo_Bundle path and Workspace_Root from configuration and quoting every path in every spawned command.
    - _Requirements: 1.6, 5.7, 6.1, 6.2, 6.3_

- [ ] 9. Checkpoint — full tool test suite verified
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 10. Execute the real-workspace scaffold run
  - [ ] 10.1 Run the Scaffold_Tool against the real Workspace_Root and capture the report
    - Execute the orchestrator with cwd/context outside the Workspace_Root but write targets inside it: answer the single username prompt with the user's validated GitHub username, confirm the cross-check gate over the 50 inventory paths, confirm zero residual placeholders and intact member handles, confirm exactly one commit `chore: scaffold DevOps capstone platform` on `main` including the disclosed lockfile, run `npm ci` then `npm test` to green, and persist the final report with all classified deviations.
    - _Requirements: 1.1, 1.3, 1.5, 3.3, 3.5, 4.4, 4.6, 5.1, 5.2, 5.3, 6.1, 6.2, 6.3_
  - [ ]* 10.2 Run post-execution smoke checks on the real workspace
    - Enumerate existence of all 50 inventory paths directly under the Workspace_Root; hash-snapshot `.kiro/specs/devops-capstone-repo-scaffold/` before and after the run to prove it is unchanged; confirm `node_modules/` and `coverage/` exist on disk but are unstaged/ignored; inspect git state — one new commit on `main` with the exact message, no remotes, nothing pushed, no extra branches or tags.
    - _Requirements: 1.5, 2.5, 2.6, 4.6, 4.7, 5.5_

- [ ] 11. Final checkpoint — scaffold run verified, workflow stops before push
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP; core implementation tasks (1.1 through 10.1) are never optional.
- All tool source, unit/property tests, and their fast-check sandboxes live under `%TEMP%\devops-capstone-scaffold-tool\` (sandboxes under `%TEMP%\scaffold-pbt-*`), keeping the Workspace_Root bounded to the inventory set plus the spec configuration file and the disclosed `package-lock.json`.
- Property tests use fast-check with at least 100 iterations each, tagged `**Feature: devops-capstone-repo-scaffold, Property {number}: {property text}**` per the design's testing strategy; real `git` may be invoked inside sandboxes only.
- Every task that shells out quotes the Workspace_Root and paths inside it, because the root path contains spaces (Requirement 5.7).
- The lockfile synthesis in task 7.1 is the design's disclosed deviation from strict inventory purity; it is committed by default and reported as a successful-outcome deviation.
- The workflow ends at task 11: no remote add, no push, no branch protection, collaborator, or GitHub-side action is performed.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["2.1", "2.2"] },
    { "id": 2, "tasks": ["2.3", "3.1", "3.2"] },
    { "id": 3, "tasks": ["3.3", "3.4", "3.5", "3.6"] },
    { "id": 4, "tasks": ["4.1"] },
    { "id": 5, "tasks": ["4.2", "4.3", "4.4", "4.5"] },
    { "id": 6, "tasks": ["6.1"] },
    { "id": 7, "tasks": ["6.2", "6.3", "6.4"] },
    { "id": 8, "tasks": ["7.1"] },
    { "id": 9, "tasks": ["7.2", "8.1"] },
    { "id": 10, "tasks": ["8.2", "8.3"] },
    { "id": 11, "tasks": ["10.1"] },
    { "id": 12, "tasks": ["10.2"] }
  ]
}
```
