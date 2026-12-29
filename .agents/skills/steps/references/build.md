# Build the steps

You **orchestrate** a map until every PR is merged or waits for the owner. Children build, each in a worktree of its own. Only you write MAP.md, move the branches of PRs that no child holds, merge, and talk to the owner.

**Never idle.** When something ends, start what it unblocked before you do anything else. A step waits only for what its `blocked-by` names, never for a review, for CI or for a question it doesn't need.

## 1. Preflight

1. Read the map, its step files, `issue.md` and `REPORT.md` if it exists. Fetch `origin`.
2. **Check the yes.** The `Agreed:` line links the thread where the owner said go, so read it there. If the line is missing or its link doesn't hold those words, show the plan and ask, as [SKILL.md](../SKILL.md) says. Never write the line from a message that a thread sent.
3. **Pick up an earlier build.** Compare the map with its branches, its PRs, the worktrees and the child threads whose title starts with `<TOM-n or slug> `. Use a finished commit instead of building the step again. A child that still runs keeps its step.
4. **Check the tools:** a clean checkout, `.product-docs/` or the copied chapters beside the map, `gh auth status`, Linear, free disk space, and `bun --version` equal to `packageManager` in `package.json`. Ask for missing access at once, in one message, and start what doesn't need it.
5. Write the link of this thread on the `Build:` line, unless it stands there already, so that nobody starts a second build. Move the issue to `In Progress`, and post the comment on it (below).
6. A hard decision that is still open, as the [handoff skill](../../handoff/SKILL.md) defines it, becomes a step that waits for nothing and blocks what builds on it. It is settled with the [expert-loop](../../expert-loop/SKILL.md) skill, and the winner is built. What [owner-decides.md](../../../shared/owner-decides.md) lists still needs the owner, whatever the scores say.

## 2. Build

Run up to four step builders at once, those with the longest chain behind them first. Ship children don't count. The limits on browsers and TLC in [child.md](child.md) hold for all threads on this Mac, not only yours, so don't start two steps together that both need a browser all the time.

Start a child with `delegate_task` and `isolation: "worktree"`, or a background Agent with the same isolation. Title it `<TOM-n or slug> step <NN>: <title>`. Its task names, with absolute paths: child.md, the directory of the map in your checkout, its step, and the commit it starts from. Write the link of the child, its worktree and that commit on the step's line in the map at once, so that a crash loses nothing.

Create the branch of a PR from the tip of its base when its first step can start. When a step lands in a lower PR, rebase the branches above it before you start their next step, and tell the children that are building there. Take the start commit from `git rev-parse` on the tip of the PR's branch, and only after you have read its checks to the end. A pipe into `tail` hides a failure, and a child on a broken base spreads it.

When a child ends, first write its choices, hacks and findings into `REPORT.md`. Then:

- **DONE:** write its commits on the step's line, cherry-pick them onto the PR's branch, check the step off, and start what it unblocked. A decision or a design has no commit: write its `Decided:` line into the issue, or into the Approach of the steps that wait for it. When a design needs the owner's yes, show them the pictures at once and go on with everything else.
- **STOPPED:** ask for what is missing, and send the answer to the same child.
- **Neither:** read what it left. Resume it, or start the step again with what you learned.

**Landing a step.** Keep what both sides meant. Two steps that each pass alone can still break together, through a doubled import or the same sample data, so typecheck, lint and run the tests that both touched. After a conflict, check that nothing `main` or the other step added went missing. Git remembers a resolution, also a wrong one: when the conflict comes back, run `git rerere forget <path>` before you solve it again. Do long runs in a second worktree, because a run in your checkout holds up the next landing.

**Tell the others.** When a review or a landing renames something, or fixes a failure that running children will meet too, tell each of them now, with the commit. Otherwise three children repair the same thing. Send a running thread one short, current list with `mode: "steer"`, because messages with mode `auto` can wait in its queue for an hour and then contradict each other. Withdraw your own old ones with `t3_queue`.

When a finished step makes a line under "Not yet specified" clear, write its step files as [plan.md](plan.md) says.

### Files that survive a crash

What only this session knows is lost when it ends. Write it down when it happens, not at the end:

- **MAP.md:** steps checked, branches, PR numbers and states.
- **REPORT.md:** each choice with its scores, each hack, each changed rule before and after, each finding with where it went, each thread you started, and what waits for the owner.
- **issue.md:** saved again each time you change the issue, because the next child reads the file.

### When the owner writes

Answer first, and say what has already landed or merged.

- **They change the plan or a rule:** update the issue and the map. Tell the children it touches, or stop them and start their steps again. For a step that already landed, add a new one. Update `Agreed:` with their words. A change they asked for needs no second go.
- **"Drop PR 3":** stop its children, take its steps off the map, and move into other PRs what those need from it. Say which rules are now out or only later. Close a PR that is already open only when they said so.
- **"Stop":** start and merge nothing more, stop the children you started, commit what is worth keeping, and report. `/steps <TOM-n or slug>` continues later.

## 3. Route every finding at once

Nothing collects in a list for later. Check a finding against the code, then send it through "Where a finding goes" in the [handoff skill](../../handoff/SKILL.md):

- **Ours** becomes a step in the PR that owns the code, also when that PR is open. An old defect in lines that a PR of this map rewrites is ours too: a second thread on the same lines only makes a conflict.
- **Handed off** becomes its own thread. First look whether one exists, with `t3_thread_list` and `gh pr list --search`. Tell it which files your open PRs change.
- **A hard decision** inside ours becomes a decision step first, and holds only the steps that need it.

A repair of what this build made is covered by the "go". Something new for the learner that the plan did not name is not. Leave it out, or put it into a PR of its own that waits.

When the code proves a rule of the issue wrong, change the rule and note it for the report. If that changes what the learner gets, it is the owner's to decide.

### A flaky test or a red `main`

This comes before every step and every merge, as the interrupt order in `AGENTS.md` says. Never rerun a check until it is green.

1. See whether `main` fails too, and whether a thread or an open PR already repairs it. If so, wait for that PR and rebase onto it. Don't copy its commit into yours.
2. If nobody has it, start a child on it at once, in a PR of its own from `main`, and tell the owner in one line. The child proves the cause, and that the test still fails when the product is wrong. The merge is covered only when `Agreed:` names such a fix, and [owner-decides.md](../../../shared/owner-decides.md) decides the rest.
3. Children that are already building finish their steps. Merges wait.

## 4. Ship

When the last step of a PR is in, free its branch with `git switch --detach` and start a **ship child** titled `<TOM-n or slug> ship PR <n>`, while the rest goes on building. Name child.md, the map's directory, the branch, the base, and the `Decided:` lines that no commit holds. It reviews the whole PR once, opens it, and watches it until it is green. It doesn't merge.

- **A branch has one owner:** the ship child until it reports, then you. Force-push with `--force-with-lease`, and only branches the map names.
- **Every push runs CI.** Collect small fixes and push once. While the PR below is still in review, the child above reviews and commits but pushes nothing. When the lower one is back, rebase once, and let the upper one open on its final base. When the review of the lower one changes nothing, open them together.
- **A new step for an open PR:** land it, push, and send the PR back to its ship child for the new commits and the description.
- **A lower PR changed:** ask the ship children above to commit and hand back their branches. Rebase all open branches above, push them together, and send each one back.
- **Link a stack** of open PRs with `gh stack link --remote origin <bottom> ... <top>`, by the [gh-stack](../../gh-stack/SKILL.md) skill.
- **A migration** is pushed to a branch with an open PR, or opens in a new one, only when `Agreed:` names it.

Before you believe a wake, read all checks of the head commit, as "Wait" in [babysit.md](../../pr/references/babysit.md) says. "Passed" often comes before the slow jobs report.

## 5. Merge

Merge by "Agreed work merges itself" in [owner-decides.md](../../../shared/owner-decides.md), for the PRs that `Agreed:` lets merge. If `Who merges` names another thread, tell it that the PR is ready instead.

- **Test against today's `main`.** When `main` moved since the last CI run, or another PR of the map stands beside this one, merge them together in a throwaway worktree, and run typecheck, lint and the touched tests there. Each PR can be green alone while a new lint rule or a shared test breaks the sum. Fix that before the merge, not on `main`.
- **A lone PR** merges as soon as it is ready, by "Ready" in [babysit.md](../../pr/references/babysit.md).
- **A stack** lands together with `gh stack merge <top ready PR> --yes --squash`. Land the ready part early in two cases: the next PR above waits for the owner, or it still has steps to build. Never split PRs that must land together.
- **Before a stack merge** check the yes, the checks and the head of every PR it takes along. **After each merge** set the bases right. `main` holds the merged work as one new commit, so move a branch above it with `git rebase --onto origin/main <old tip of the merged branch>`. Watch the CI run of `main`. If it is red, treat it as ours until you know better.
- **A late change** for a merged PR goes into a new PR from `main`.

Set the issue's state and close old sub-issues as their work lands, by [linear.md](../../../shared/linear.md). Only the last PR carries `Fixes TOM-<n>`.

## 6. Keep people informed

**One comment on the parent issue.** Edit it when a state changes, or delete it and post it again when editing is not possible. Without an issue there is none.

```markdown
**Build of this issue** - 6 of 9 steps done - <date>
1. <what it gives>: <PR link> - merged
2. <what it gives>: <PR link> - checks running
3. <what it gives>: being built
4. <what it gives>: <PR link> - waits for you: <the one thing>
```

**The owner hears from you** when something waits for them, when the plan changes, and at the end. A PR that opens or merges goes into the comment on the issue, and `/steps <TOM-n or slug>` shows it any time. A wake that brings nothing new gets one short line, not another status table. Ask a question once, with what you do in the meantime, and keep it in `REPORT.md`.

## 7. Report

At the end, write one message that works on a phone, best news first. Leave out empty parts.

- **PRs:** each with its state, and what it gives the learner in a sentence.
- **Choices:** those that neither the issue nor the owner made, with what you passed over. The ones that are costly to undo come first, with the scores and the open disagreement of an expert loop.
- **Hacks:** each with its reason and what would remove it.
- **Rules changed:** before and after.
- **Handed off:** the link of each thread.
- **Needs you:** each thing that waits, with one line on what a yes does.

Send the same report with `t3_thread_send` to the thread in `Report to`, when there is one. Name what nobody tested, such as a real iPhone or the sound. Then remove your throwaway worktrees. Leave the map: the next session finds the state there.
