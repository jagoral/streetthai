---
name: implement
description: "Build something already decided, from a ticket, a step file or this session, up to a pull request that is merged or waits for the owner. Use when the owner says build it or asks for a small change, or another skill hands over a step. Not for a bug."
argument-hint: "[TOM-123 | step file | empty: this session]"
---

# Implement

Open with one line that says what you are building and from which source. Something broken belongs to [fix-bug](../fix-bug/SKILL.md).

## Know what was agreed

- **A ticket:** read it with its comments, as [linear.md](../../shared/linear.md) says, and move it to `In Progress` before the first line of code. Its Rules are the contract, and each example gets the check it names. Its Decisions are settled. Out of scope is a hard edge.
- **A ticket without rules** is an idea. Build nothing, and recommend `/spike`, or `/ticket` to write its rules.
- **A step file:** build that step only. Its map says which branch to use and how the step ends.
- **This session:** what was settled here is the spec. Restate it in a few lines, so a reviewer has something to check against.
- **A small change,** such as a wording fix or a colour, needs no ticket and no plan. Make it, run the tests of the files it touches, and go on to the review.

Read the product chapter and the ADRs that govern the area. When the work is too big for one session or for one PR, stop and recommend `/steps`: in a new session with a ticket, here without one, because the plan comes from this discussion.

When the code proves an agreed rule wrong, settle the new rule with the [expert-loop](../expert-loop/SKILL.md) skill, build it, correct the ticket, and report the rule before and after. When it changes what a learner gets, the PR waits for the owner. An open question that only the owner can answer blocks only the part that needs it.

## Build

On `main`, or on a detached checkout of it, first create a branch from a fresh `origin/main`: the issue's `gitBranchName`, else `<type>/<slug>`. A `spike/` branch is evidence to read. Never build on it.

Use [tdd](../tdd/SKILL.md) for behaviour, [codebase-design](../codebase-design/SKILL.md) for a new or changed public interface, and [formal-verify](../formal-verify/SKILL.md) for a kill-condition row of `AGENTS.md`. Settle any other hard decision, as [handoff](../handoff/SKILL.md) defines it, with the expert-loop skill. A problem you meet on the way goes where "Where a finding goes" in handoff says.

Typecheck and run the tests of the files you touch as you go. The full suites and builds run in CI, because several threads share this Mac. Run every example of the spec that can be run, literally.

## Screens

Never guess UI. Take the first that exists:

1. **The Paper frame** of the screen. Match it, also when you change only words on that screen.
2. **A neighbouring screen,** for a small state the frame lacks, such as empty, loading or an error.
3. **Neither:** it is a new screen. Look at three to five shipped screens of the same kind in Mobbin first and name them beside your pictures. Design it, show the owner pictures, and wait for their yes on it. Go on with the parts that don't depend on it.

After any change to UI or content, and above all after content moved, open **every whole screen** it reaches, on a phone (390x844) and on a laptop (1440x900). Read each full list to its end and ask: **"What is odd here?"** Tests passed while a list held a phrase in the wrong place, and the owner found it. Compare each touched screen with its Paper frame side by side. Look at each new state too, with larger text and at 360 px. When something new belongs in several places, such as pictures of dishes, check every place that should show it.

**A page that moves with the scroll:** film it down to the end and back up to the top, and look through the frames for anything that jumps, flashes or is missing. Do it on a phone and in the window size of the owner's last screenshot, at the real sharpness of both screens, because still pictures show only the scenes at rest.

## Review

Run the repo's [code-review](../code-review/SKILL.md), not a built-in command of that name, and [no-comments](../no-comments/SKILL.md) side by side on the same diff. Check each finding against the code, apply the ones you accept without asking, and rerun only the checks they touch.

## Ship it

When the owner starts this skill, that is their yes to commit, push, open the pull request, babysit it and merge what they agreed to, because they are often away when the work is done. When another thread or a skill starts it, [owner-decides.md](../../shared/owner-decides.md) says what its brief must quote before anything merges. Stop before the commit, and show the work instead, only when:

- the owner asked to look first;
- the branch or the checkout holds changes that are not part of this work, because the PR would publish them. Say which.

A [migration, or anything else that needs a yes before the PR opens](../../shared/owner-decides.md), gets committed and stays unpushed until the yes comes. The `Agreed:` line of the issue says what the owner's yes already covered. Read it first, and read their words in the thread it links.

The subject is `<type>(<scope>): <what a reader of the log learns> (TOM-123)`, without the key when there is no ticket. The body has one line for each of these, and leaves out a kind with nothing to list:

- `Decided: <choice> over <other>, because <evidence>`, for each choice of taste or design that nobody made before you;
- `Hacky: <what>, because <reason>; <what would remove it>`;
- `Not applied: <finding>, because <reason>`, for a review finding you left.

The repo is public, so a branch name, a commit and a PR hold no private fact, also when the title of the issue does.

Then follow [pr](../pr/SKILL.md) here, where the evidence is. It opens the PR, babysits it, and merges it only when [owner-decides.md](../../shared/owner-decides.md) allows it. If the branch already has an open PR, push to that one. A step of a map ends as its step file says.

## The last message

It goes to the thread that started this work, else to the owner. When a PR waits for the owner, it goes to the owner in any case and ends with "Merge it?". The owner comes back from another thread and remembers nothing. In a few lines: the PR and whether it is merged or what it waits for, what works now and how to try it, new public API, the choices and hacks, each rule that changed, what you handed off, and what needs the owner. Leave out empty parts. Name the next command and where to run it, such as `/implement TOM-124` in a new session, when there is one.
