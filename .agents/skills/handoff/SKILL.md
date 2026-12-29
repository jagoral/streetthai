---
name: handoff
description: "Decide where a finding goes, and hand one that is outside the current work to a new thread that takes it to a pull request. Use when the owner wants something done in its own thread, or when another skill routes a finding here."
argument-hint: "[what to hand off]"
user-invocable: false
---

# Hand off

A defect you walk past gets fixed, and the work at hand does not stop for it.

## Where a finding goes

Take the first that fits:

1. **Drop.** You cannot show that it is real, nobody would notice the difference, or it is an idea nobody asked for.
2. **Ours.** The current work caused it, it is a defect in something `origin/main` does not have yet, or a rule of the ticket does not hold without it. Do it now, also when the PR is already open. So is any cheap defect you meet, about 15 minutes of work, such as a typo on another page. One that a learner would notice as a change of the app is not cheap. When your own open PR rewrites the lines of an old defect, it is ours too.
3. **Hand off.** It was on `origin/main` before this work, and it deserves a PR of its own.

**A flaky test or a red check is never handed off and forgotten.** The interrupt order of `AGENTS.md` puts it first: tell whoever started the work, and fix it with [fix-bug](../fix-bug/SKILL.md) as a separate change before you go on. If another thread already has it, wait for that fix instead of making a second one.

**A hard decision** changes how a finding is fixed, not where it goes. It is a decision that someone could reasonably want otherwise, **and** that is costly to change later:

- what a learner can do or meets first, where the ticket, Paper and the neighbouring screens leave it open;
- a public API, a stored or synced data shape, or who has access to what;
- a changed rule of the ticket.

Whoever fixes the finding settles it with the [expert-loop](../expert-loop/SKILL.md) skill, builds the winner and reports it as a `Decided:` line. A changed rule that changes what a learner gets then waits for the owner. Effort, size and an unfamiliar file make nothing a hard decision. Wording, focus, naming and code structure are yours to decide. Some things need the owner's own yes, whatever a panel says: [owner-decides.md](../../shared/owner-decides.md).

## Hand it off

One thread for one cause or area. Findings in the same few files, or of one kind, share a thread and a PR.

1. **Confirm it** on `origin/main`: the failing input, or the lines that prove it.
2. **Look for its owner:** an open PR, an issue in progress, or a thread that already has it. If there is one, send it the evidence and stop here.
3. **A coordinator thread runs this work?** Report the finding to it with your evidence, and let it launch. It knows which threads run and which files they hold.
4. **Launch** with `t3_thread_launch`: `workspaceStrategy` of type `worktree`, `baseRef: "origin/main"`, `startFromOrigin: true`, and a `clientRequestId` named after the defect, so a second launch finds the first one. Without that tool, start a background Agent with `isolation: "worktree"`, and tell it to branch from a fresh `origin/main`, because its worktree may start elsewhere.
5. **Go on** without waiting. Give the link of the thread to the owner in your last message, or at once when a learner can lose data, money or safety through the defect.

## The brief

The new thread knows nothing of this session, so write for a colleague who was not there:

- first line: that this thread sends it, with its link, because the message looks like the owner's otherwise;
- what is wrong, how to see it, and what it does to a learner;
- the files and symbols, and the fix you would make, as a suggestion;
- how to know that it is fixed;
- open PRs that touch the same files, so it stays off their lines;
- where it came from: the issue or the PR, and who gets the result.

The repo is public. Private facts stay in Linear, also when a brief quotes them.

End the brief with these terms:

> Reproduce it first. If it does not reproduce, or is already fixed, say so and stop. Fix it with the fix-bug skill, its guard included, or build a missing piece with the implement skill. Both take it to a PR against `main` and babysit it. Do not merge: nobody has agreed to this work yet, so the PR waits for the owner, ready and green. Settle a hard decision, as "Where a finding goes" in `.agents/skills/handoff/SKILL.md` defines it, with the expert-loop skill. Wait for nobody, except for missing access or for something `.agents/shared/owner-decides.md` wants a yes on before the PR opens. Hand nothing off yourself. Send your last message to the owner, because the thread that started you may be finished: what was wrong, the PR, your `Decided:` and `Hacky:` lines, what else you found, and "Merge it?"
