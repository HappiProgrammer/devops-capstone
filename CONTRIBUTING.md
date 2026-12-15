# Contributing

## Branch naming
Use feat/<issue>-<slug> for features and chore/<issue>-<slug> for maintenance.

## Commits
Use conventional style: feat:, fix:, docs:, ci:, refactor:

## Workflow
1. Sync your fork (git fetch upstream and git merge --ff-only upstream/main)
2. Create branch off main
3. Work inside your CODEOWNERS folder
4. Push to YOUR fork
5. Open Pull Request to owner repo main, link Closes #<issue>
6. Wait for green CI and 1 approval

Branch protection is enforced: direct pushes to main are rejected.

## Never commit secrets
CI runs gitleaks on every PR.
