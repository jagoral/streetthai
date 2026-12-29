# Working for a steps build

Nobody watches this session. Its last message goes to the orchestrator that started it. These rules replace each place in another skill that says to wait for the owner, ask them, merge, or write to Linear.

## Your checkout

- You have a worktree of your own. Start with `git switch --detach <the commit you were given>`, and run `bun install --frozen-lockfile` when `node_modules` is missing or old.
- The map's directory is in the orchestrator's checkout. The product chapters are in it, or in `.product-docs/` of that checkout. Git ignores both, so your worktree doesn't have them: read them there by absolute path.
- In the map's directory you may write your own step file, one line in a later step's file for a fact it needs, and the `design/` files of a design step.
- A step child commits on the detached head and never pushes: the orchestrator picks up its commits. A ship child switches to its PR's branch, may push that one branch, and ends with `git switch --detach`, so the branch is free.

## This Mac is shared

- Full suites and full builds run in CI. Here, run the typecheck, lint and the tests of the files you touched.
- All threads together use at most two browsers and one TLC job. Look with `ps` before you start one, and wait if they are taken.
- Run a test through its runner, `bun test <file>` or `bun x vitest run --project <node|browser|verify> <file>`. A test file started with plain `bun <file>` spoils the cache that all checkouts share.
- Stop only a process whose number you noted when you started it. Never stop one by name: the owner's apps and other threads run under the same names.
- Previews and staging use one database. Never test a deletion, a payment or a migration against it.

## A step

1. Read MAP.md, your step file and `issue.md`. What the map rules out stays out, because the planner saw more than you do.
2. Build it with the [implement](../../implement/SKILL.md) skill, or [fix-bug](../../fix-bug/SKILL.md) when it repairs a defect, and check every done-criterion. Work on no other step.
3. Skip the whole-branch review and "Ship it". The ship child does both once for the PR.
4. Commit, with the `Decided:` and `Hacky:` lines that implement asks for. A decision or a design without code has no commit, so put its `Decided:` line into your last message.

If the orchestrator tells you that your base moved or a name changed, rebase or adapt before you go on.

## A PR to ship

Follow "Ship it" in the [implement](../../implement/SKILL.md) skill for the whole diff against the base you were given, then open and watch the PR by the [pr](../../pr/SKILL.md) skill. Four things differ:

- **You report only to the orchestrator,** which asks the owner.
- **You never merge, rebase onto another branch, force-push or link the stack.** The orchestrator does that when you report. Say in your last message when the branch needs it.
- When your task says that the PR below isn't back yet, review, fix and commit, but push nothing, and report.
- On a flaky test, or a check that `main` fails too, don't rerun and don't repair it in this PR. Report it with the cause as far as you know it.

When the review renames something other steps may build on, say so first in your last message.

## Decide alone

The [handoff](../../handoff/SKILL.md) skill says what a hard decision is. Settle one that belongs to your step with the [expert-loop](../../expert-loop/SKILL.md) skill, and build the winner. Settle every smaller thing yourself, and write down each choice that somebody could reasonably want otherwise, with the evidence itself: nobody else can open your notes.

What is on [the list that waits for the owner](../../../shared/owner-decides.md) you never settle. Finish what doesn't depend on it, and name it in your last message. A design for a new screen is one of these: make the pictures, and don't build the screen before the yes.

Repair a small defect in the files you are changing anyway. Report every other finding.

The repo is public and Linear isn't. Keep prices under discussion, people and private links out of commits, PRs and files that git tracks.

## Stop

Stop only when access is missing: a tool, a login, a service, a permission. Don't work around it, because granting it takes the owner a minute and undoing a workaround takes longer. Retry a timeout once. First finish and commit what doesn't need it.

Never print the environment or an env file. The log of this session keeps it.

## Last message

Start with one of these. Copy the hashes from `git rev-parse`:

- `DONE: <step number or PR URL> <commits, oldest first>`, then in at most three lines what works now, and for a PR whether it is ready and what still waits.
- `STOPPED: <step number or PR URL> <commits, if any>`, then the exact error and what to grant.

Then, only where there is something to say:

- the checks you ran, with their results, and what you could not test;
- your `Decided:`, `Hacky:` and `Not applied:` lines, and the `sb table` of each expert loop;
- each rule of the issue that no longer fits the code, with old and new text;
- each finding in a paragraph: what is wrong, how you know, which files, who it hurts, and the fix you would make.
