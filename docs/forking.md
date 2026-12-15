# Fork-based workflow - how to contribute

You never push directly to the owner repo.
Work happens in YOUR fork. Changes reach the owner repo only through Pull Requests.

## One-time setup

1. Go to https://github.com/HappiProgrammer/devops-capstone
2. Click the Fork button (top right)
3. Clone YOUR fork:
   git clone https://github.com/<your-github-username>/devops-capstone.git
   cd devops-capstone
4. Add the owner repo as upstream:
   git remote add upstream https://github.com/HappiProgrammer/devops-capstone.git
5. Verify: git remote -v
   origin   = your fork
   upstream = HappiProgrammer/devops-capstone

## Every time you start new work

1. Sync your fork:
   git switch main
   git fetch upstream
   git merge --ff-only upstream/main
   git push

2. Create a branch (find your issue number in the GitHub Issues tab):
   git switch -c feat/<issue-number>-<short-description>
   Example: feat/3-ci-pipeline

3. Work inside your owned folder (see CODEOWNERS)

4. Test locally: npm test and npm run lint must pass

5. Push to YOUR fork: git push -u origin HEAD

6. Open a Pull Request:
   Base: HappiProgrammer/devops-capstone main
   Head: your-username:feat/<issue>-<slug>
   Fill in the PR template, write: Closes #<issue-number>

7. CI runs automatically - fix anything red

8. Get 1 approval, the owner merges

## Tip
Always sync before creating a new branch.
