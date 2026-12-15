# Requirements Document

## Introduction

This feature materializes the complete DevOps capstone repository from the authoritative session artifact "Complete Repo Bundle — Final" (context file `1c424072-e3cd-402f-ae84-698f6c2bd956.md`) into the workspace root, together with the owner-setup and fork-collaboration decisions captured in context file `614077fa-235a-4e70-b62e-dda4c5e008d9.md`. The result is a working local git repository containing the Node.js task-manager API, its tests, CI workflows, Docker/kind/Kubernetes/Helm/Terraform/Argo CD deployment assets, observability configuration, Ansible playbook, and member documentation, initialized on branch `main` with a single scaffold commit and verified by a passing test suite. The feature stops before any push or remote setup.

## Glossary

- **Scaffold_Tool**: The implementing agent or script that materializes files, performs placeholder substitution, runs git commands, and runs verification for this feature.
- **Repo_Bundle**: The authoritative artifact file "Complete Repo Bundle — Final" (`1c424072-e3cd-402f-ae84-698f6c2bd956.md`), whose headings are relative file paths and whose fenced blocks are the final file contents, together with its file inventory listing.
- **Workspace_Root**: The directory `C:\Users\GeniuneHappi\OneDrive\Desktop\General Work\DevOps`, which receives all bundle files directly at their relative paths, with no intermediate `devops-capstone` subfolder.
- **Owner_Username**: The GitHub username supplied by the user during execution, used to replace `<owner>` and `<org>` placeholders in materialized files.
- **Member_Handle**: A collaborator placeholder handle of the form `@member1` through `@member5`, or `@memberN-github`, that originates in the Repo_Bundle and must remain unchanged.
- **Scaffold_Commit**: The single git commit created on branch `main` with the exact message `chore: scaffold DevOps capstone platform`.
- **Verification_Suite**: The repository test suite (`npm test`, Jest with Supertest) covering `/healthz`, tasks CRUD including error paths, and `/metrics`.

## Requirements

### Requirement 1: Materialize the repository file tree from the Repo_Bundle

**User Story:** As the repository owner, I want every file from the Repo_Bundle created at its documented relative path directly under the Workspace_Root, so that the repository exists locally exactly as the bundle defines it.

#### Acceptance Criteria

1. THE Scaffold_Tool SHALL create every file listed in the Repo_Bundle inventory at its documented relative path directly under the Workspace_Root, with all files residing at the top level of the Workspace_Root rather than inside a `devops-capstone` subfolder, including files whose relative paths contain hidden directory components (components beginning with a dot) or nested subdirectories of any depth.
2. WHEN the Repo_Bundle defines a file whose relative path includes parent directories that do not yet exist under the Workspace_Root, THE Scaffold_Tool SHALL create those parent directories before writing the file, including hidden directories and directories nested at any depth.
3. THE Scaffold_Tool SHALL write each materialized file encoded as UTF-8 with content that matches the Repo_Bundle fenced-block content for that file's path line for line, where the only permitted differences are the Owner_Username substitutions defined in Requirement 3 and the presence or absence of a single trailing newline at the end of the file.
4. THE Scaffold_Tool SHALL limit the set of files it creates under the Workspace_Root to the files listed in the Repo_Bundle inventory and the spec configuration file for this feature.
5. WHEN materialization finishes, THE Scaffold_Tool SHALL check that every relative path listed in the Repo_Bundle inventory exists as a file under the Workspace_Root.
6. IF an inventory path is missing after materialization, a file cannot be written at its target path, or a written file's content fails the content equality check defined above, THEN THE Scaffold_Tool SHALL report that path and the reason as an error in the final report while leaving every successfully materialized file in place.

### Requirement 2: Preserve pre-existing workspace content non-destructively

**User Story:** As the repository owner, I want materialization to merge into the Workspace_Root without deleting or altering any content the Repo_Bundle does not define, so that nothing unrelated is lost.

#### Acceptance Criteria

1. WHEN materialization completes, THE Scaffold_Tool SHALL leave the content of every pre-existing file that is absent from the Repo_Bundle inventory byte-identical to its content before materialization, except where that file occupies a path designated by the Repo_Bundle, in which case only its content may be overwritten.
2. WHEN materialization completes, THE Scaffold_Tool SHALL leave the structure of every pre-existing directory that is absent from the Repo_Bundle inventory intact, including all nested subdirectories and the files they contain, matching the pre-materialization structure except for same-path file overwrites.
3. THE Scaffold_Tool SHALL delete no pre-existing file or directory at any point during materialization; overwriting the content of a file at a path designated by the Repo_Bundle is the only permitted modification of pre-existing content.
4. IF a Repo_Bundle target path collides with a pre-existing directory, THEN THE Scaffold_Tool SHALL halt materialization for that path, report an error indicating the colliding path, and preserve all already-materialized files and all pre-existing content without rollback or further modification.
5. WHERE the Workspace_Root contains the pre-existing spec configuration directory `.kiro/specs/devops-capstone-repo-scaffold`, THE Scaffold_Tool SHALL preserve that directory and every file within it unchanged throughout materialization.
6. WHERE the Workspace_Root contains a `.git` directory produced by the repository initialization defined in Requirement 4, THE Scaffold_Tool SHALL preserve the `.git` directory and all of its contents unchanged throughout materialization.

### Requirement 3: Substitute owner placeholders with the user's GitHub username

**User Story:** As the repository owner, I want my GitHub username substituted for owner placeholders while collaborator placeholders stay untouched, so that image references, Argo CD sources, and docs point at my account without losing the team placeholders.

#### Acceptance Criteria

1. WHEN the Owner_Username is not yet known at the time placeholder substitution begins, THE Scaffold_Tool SHALL ask the user for the GitHub username exactly once and before writing any materialized file that contains an occurrence of `<owner>` or `<org>`.
2. IF the GitHub username entered by the user is empty, contains whitespace, or contains angle bracket characters, THEN THE Scaffold_Tool SHALL reject the entry and re-ask for the username, performing no substitution until a username containing at least one non-whitespace character and no whitespace or angle bracket characters is supplied.
3. THE Scaffold_Tool SHALL replace every occurrence of `<owner>` and of `<org>` in the materialized files with the Owner_Username, and SHALL NOT modify any occurrence of `<owner>` or `<org>` within the Repo_Bundle artifact source itself.
4. THE Scaffold_Tool SHALL leave every occurrence of each Member_Handle, defined as `@member1`, `@member2`, `@member3`, `@member4`, `@member5`, and `@memberN-github`, unchanged in the materialized files.
5. WHEN substitution of the Owner_Username completes, THE Scaffold_Tool SHALL scan every materialized file for residual occurrences of `<owner>` and `<org>`, and IF any occurrence remains in a materialized file, THEN THE Scaffold_Tool SHALL report that file path and the residual placeholder as an error in the final report.
6. WHEN a materialized file contains multiple occurrences of `<owner>` or `<org>`, THE Scaffold_Tool SHALL replace each occurrence with the Owner_Username.

### Requirement 4: Initialize git and create the single scaffold commit

**User Story:** As the repository owner, I want the materialized tree committed locally on `main` with a known message and no further git activity, so that I remain in control of publishing the repository.

#### Acceptance Criteria

1. WHEN no git repository exists in the Workspace_Root, THE Scaffold_Tool SHALL initialize a git repository in the Workspace_Root; WHEN a git repository already exists there, THE Scaffold_Tool SHALL reuse the existing repository and its history without altering prior commits.
2. THE Scaffold_Tool SHALL make the branch named `main` the current branch before committing, creating that branch if it does not exist.
3. THE Scaffold_Tool SHALL stage the materialized repository files together with pre-existing workspace files that are not excluded by the repository's ignore rules, honoring `.gitignore` exclusions such as `node_modules/` and `.terraform/`, and SHALL leave ignored untracked files unmodified on disk.
4. THE Scaffold_Tool SHALL create exactly one new commit whose message is exactly `chore: scaffold DevOps capstone platform`.
5. WHERE no git user identity is configured for the repository or the machine, THE Scaffold_Tool SHALL ask the user for the identity to use for the Scaffold_Commit and SHALL NOT modify global git configuration.
6. WHEN the Scaffold_Commit exists, THE Scaffold_Tool SHALL verify and report that the commit exists on branch `main` with the exact message, that no remote is configured, that no branch or tag was pushed, and that no additional branches or tags were created.
7. WHEN git operations complete, THE Scaffold_Tool SHALL conclude them without adding any remote, without pushing any branch, and without creating additional branches or tags.

### Requirement 5: Verify the repository with install and test runs

**User Story:** As the repository owner, I want dependency installation and the test suite run in the repository root with results reported, so that I know the scaffolded repository actually works before I publish it.

#### Acceptance Criteria

1. WHEN the Scaffold_Commit has been created, THE Scaffold_Tool SHALL run `npm ci` in the Workspace_Root and complete it with exit status zero before running any test command.
2. WHEN `npm ci` has completed, THE Scaffold_Tool SHALL run `npm test` in the Workspace_Root and complete it with exit status zero.
3. THE Verification_Suite SHALL complete with zero failing tests and at least one passing test, including the checks for `/healthz`, the tasks CRUD endpoints and their error paths, and `/metrics`, and THE Scaffold_Tool SHALL report the exit statuses of both commands together with the test pass and fail counts.
4. IF `npm ci` or `npm test` completes with a nonzero exit status, THEN THE Scaffold_Tool SHALL report the failing command, its diagnostic output, and the file paths relevant to the failure while leaving the Scaffold_Commit unchanged.
5. THE Scaffold_Tool SHALL permit the verification runs to create their on-disk side effects, including `node_modules/` and `coverage/`, and to leave those artifacts in the Workspace_Root, where such artifacts are excluded from any later commit by the repository's ignore rules.
6. WHEN the Scaffold_Tool executes a lint command (`npm run lint`), THEN its failure SHALL NOT block the success report when linting is configured to warn only.
7. WHEN the Scaffold_Tool executes shell commands whose arguments reference the Workspace_Root or paths inside it, THE Scaffold_Tool SHALL quote each such path, because the Workspace_Root path contains spaces.

### Requirement 6: Report materialization and verification outcomes

**User Story:** As the repository owner, I want a final report of what was created, substituted, committed, and verified, so that I can review the scaffold result and act on any deviation.

#### Acceptance Criteria

1. THE Scaffold_Tool SHALL report the complete list of every materialized file path, the Owner_Username value used for substitution, the branch name and the commit identifier of the Scaffold_Commit, and the pass and fail counts of the `npm ci` and `npm test` runs.
2. THE Scaffold_Tool SHALL state in the final report that no push to any remote and no remote configuration occurred.
3. WHEN any deviation occurs during execution, THE Scaffold_Tool SHALL include that deviation in the final report, classified either as an error or as a successful outcome, where deviations comprise: an inventory path that was not materialized, a materialized file whose content does not match its Repo_Bundle content after substitution, a residual placeholder remaining in any materialized file, an overwrite of a pre-existing file at the same path, a git identity prompt encountered while creating the Scaffold_Commit, and a failing `npm ci` or `npm test` command including its diagnostic output.
