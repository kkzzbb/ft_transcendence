# Step 10: GitHub issues and pull requests

## What

From this step on, every change goes through a GitHub issue and a pull request. Nobody pushes to
`main` directly. Each of us works on a personal branch: `jin`, `jussi` or `wassem`.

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

2. **Switch to your branch** and bring it up to date with `main`. If it has no unmerged work
   (your last pull request was merged, or you haven't started), reset it:

   ```bash
   git switch jin && git fetch && git reset --hard origin/main && git push --force-with-lease
   ```

   If you are in the middle of work, merge `main` into it instead:

   ```bash
   git fetch && git merge origin/main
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
6. **Merge** with "Squash and merge", which closes the issue. Keep the branch:

   ```bash
   gh pr merge --squash
   ```

7. **Reset your branch to `main`** right after the merge (the command in step 2). The squash put
   your changes on `main` as one new commit; your branch still has the original commits, and they
   would show up again in your next pull request.

A branch has one open pull request at a time. While yours waits for review, you can start the
next issue on a short extra branch from `main` (`jin-27`) and delete it after its merge.

The README's "Project Management" section summarises this for evaluators.

## Why

- **One place for everything we decided.** An issue says why a change is wanted; the pull request
  shows what changed and who reviewed it. That history is also what we show at evaluation, where
  the subject asks how the team organised its work.
- **Nobody breaks `main`.** CI runs on every pull request, so a change is tested on a clean
  machine before it reaches everyone else.
- **Reviews spread knowledge.** Every part of the code has been read by at least two people, so
  nobody is the only one who understands it.
- **One branch per person** is easy to follow in a team of three: you always know where your
  work is and where a teammate's is. The cost is keeping it up to date with `main` (step 2 and 7).
- **`Closes #12` keeps the board honest.** The issue closes by itself when the work is merged.
- **Squash merges keep `main` readable**: one commit per pull request, with the pull request's
  title as the subject.
- **Templates save time.** The questions a reviewer would ask are answered before they ask them.

To enforce this on GitHub, a repository admin can protect `main` (Settings → Branches): require a
pull request with one approval and the `typescript` and `stack` checks to pass.
