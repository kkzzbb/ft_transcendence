# Step 10: GitHub issues and pull requests

## What

From this step on, every change goes through a GitHub issue and a pull request. Nobody pushes to
`main` directly.

| File                                | Purpose                                               |
| ----------------------------------- | ----------------------------------------------------- |
| `.github/ISSUE_TEMPLATE/task.md`    | A piece of work: why, what, done when                 |
| `.github/ISSUE_TEMPLATE/bug.md`     | Something broken: steps, expected, actual             |
| `.github/ISSUE_TEMPLATE/config.yml` | Turns off blank issues, so every issue has a template |
| `.github/pull_request_template.md`  | What, why, how it was tested, the checklist           |

## How

1. **Open an issue** for the work, or pick an existing one and assign yourself:

   ```bash
   gh issue create
   ```

   ```bash
   gh issue edit 12 --add-assignee @me
   ```

2. **Make a branch** from an up-to-date `main`, named after the issue:

   ```bash
   git switch main && git pull && git switch -c 12-login-page
   ```

3. **Commit and push** as often as you like. Run the checks first:

   ```bash
   pnpm format && pnpm lint && pnpm typecheck && pnpm test
   ```

   ```bash
   git push -u origin HEAD
   ```

4. **Open a pull request.** The template asks for a summary, testing notes and `Closes #12`:

   ```bash
   gh pr create
   ```

5. **Review.** CI must be green and one teammate approves. Push more commits to the same branch to
   answer comments.
6. **Merge** with "Squash and merge", which also deletes the branch and closes the issue:

   ```bash
   gh pr merge --squash --delete-branch
   ```

The README's "Project Management" section summarises this for evaluators.

## Why

- **One place for everything we decided.** An issue says why a change is wanted; the pull request
  shows what changed and who reviewed it. That history is also what we show at evaluation, where
  the subject asks how the team organised its work.
- **Nobody breaks `main`.** CI runs on every pull request, so a change is tested on a clean
  machine before it reaches everyone else.
- **Reviews spread knowledge.** Every part of the code has been read by at least two people, so
  nobody is the only one who understands it.
- **`Closes #12` keeps the board honest.** The issue closes by itself when the work is merged.
- **Squash merges keep `main` readable**: one commit per pull request, with the pull request's
  title as the subject.
- **Templates save time.** The questions a reviewer would ask are answered before they ask them.

To enforce this on GitHub, a repository admin can protect `main` (Settings → Branches): require a
pull request with one approval and the `typescript` and `stack` checks to pass.
