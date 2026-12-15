# Member 2 - CI and Git Guardian

## You own: .github/ CONTRIBUTING.md CODEOWNERS

## Your GitHub Issue: #3 - CI pipeline: lint, test, coverage, gitleaks
## Branch to create: feat/3-ci-pipeline

## Day 0 - Fork setup
Follow docs/forking.md one-time setup (5 minutes).

## Day 1 - Admin setup (coordinate with owner)
1. Verify branch protection is on main: PR required, 1 approval, required checks
2. Everyone opens a trivial docs PR from their fork to prove the flow works
3. Create GitHub Issues #2 through #9 and assign them to the right members

## Day 2 - Your tasks
1. Review .github/workflows/ci.yml - it already has lint, test, gitleaks
2. Open a PR with a deliberately failing test to prove CI blocks it
3. Fix the test and show CI goes green
4. Optionally add SonarCloud: create project at sonarcloud.io, add SONAR_TOKEN secret, uncomment the sonar job in ci.yml

## Day 3-7
Keep pipelines under 5 minutes. Review every PR that touches .github/.

## Definition of done
Direct push to main rejected. CI red on bad PR, green on good PR.

## Demo (2 min)
Show: protection rule blocking a push, one blocked PR, one merged green PR
