---
name: ticket
description: "Start here when there is no issue yet, or one is too big. Turns what you discussed into Linear: a task, a bug, an idea for later, a question for a spike, or a split. You agree to one short pitch first."
argument-hint: "[what it is | TOM-123 to split or rewrite | empty: this session]"
disable-model-invocation: true
---

# Ticket

Turn what this session settled into a Linear issue. The owner is needed once, at the pitch. Linear calls and states are in [linear.md](../../shared/linear.md).

Open with one line that names the kind and the problem as you understood it ("Writing this up as a bug: a saved phrase is gone after a restart"), so a wrong picture is caught early. Go on without waiting. When two kinds fit, take the likelier one and name the other in the pitch.

| The session holds | Kind |
|---|---|
| something to build now | **Task**, the full [template](references/ticket-template.md) |
| something broken | **Bug**, the same template with its bug part. It needs a reproduction: derive one from the session, or ask for it |
| a big idea for later, or a question only a running version can answer | **Idea**, the short form in the template |
| an issue that is next and too big | **Split**, below |

## One idea, one issue

An idea stays one issue, however big it is, until a spike or working code shows where it comes apart. Splitting later is easy, and cleaning up five guessed issues is not. Look first for the issue that already holds the idea, and add to that one.

Steps and PRs are never issues. They live in the `/steps` map.

## 1. Homework, alone

1. Read the code, `GLOSSARY.md`, the ADRs and the product chapters the work touches, and look in Linear for duplicates and neighbours.
2. For a screen, find its Paper frames. A screen with none is an open point, and [owner-decides.md](../../shared/owner-decides.md) says when the owner must see it first.
3. Try a claim that reading can't check in a small experiment.
4. Settle each hard decision (defined in [handoff](../handoff/SKILL.md)) with the [expert-loop](../expert-loop/SKILL.md) skill.
5. **Design a new or changed public API now,** with the [codebase-design](../codebase-design/SKILL.md) skill. The owner agrees to the real shape in the pitch, and nobody has to invent it while they build. An idea has no API yet.

When the risk only shows in a running version, pitch `/spike` or an idea issue instead of a task full of guesses.

## 2. Pitch, and stop

Send the [pitch](../../shared/pitch.md). Then talk until the owner agrees with the picture. Don't show an outline or a draft unless they ask.

Create or change nothing in Linear before the yes. The yes covers the issue, its links, the edits to other issues that the pitch named, and later the build and its merge, by [owner-decides.md](../../shared/owner-decides.md). Fill in the `Agreed:` line of the template, because the session that builds it was not here.

- This session already sent a pitch in this shape and got a yes, as `/grill` does at its end: go on with step 3.
- Another thread started you: send it the pitch. Go on alone only when its brief quotes the owner's yes to this work.

## 3. Write and check, alone

1. Write the full issue from the [template](references/ticket-template.md) into `.scratch/`. Save the old text of every issue you will change there too.
2. Decide the edge cases yourself. Put "(decided by agents)" at the end of each choice that the pitch didn't show and the owner could want otherwise.
3. Give the draft to **one fresh subagent** that hasn't seen this session, with the repo and the text of the issues the draft names. Ask it to report only what fails:
   - Could you start from this alone? What would you have to ask?
   - Does every path, export and "follow the pattern in X" exist, and does X really hold that pattern?
   - Can each rule fail at the check it names? Does each refusal give the exact text or code?
   - Is an open question already answered by the code, an ADR, a chapter or another issue?
   - Does it touch a kill-condition in `AGENTS.md` without a rule that names its `verify:<area>`?
   - Is a fact written in two places, or do two rules disagree?
4. Fix what it found, and let it look once more at only those points. What still fails goes into the report.

Go back to the owner only when a finding changes the picture they agreed to, or adds a choice that is hard to undo. Bring that one thing, not the draft.

## 4. Create

Create the issue with its label, priority and relations. A task or bug that can start is `Todo`; an idea, or work whose every rule waits for an answer, is `Backlog`. Link it to the thread.

## Split

Only work that is next, and only where the pieces are known to come apart: a spike showed it, or the rules are written and there are more than about 15.

- Each piece ships alone and gives the learner something. "The backend part" and "part 1" are not pieces. If they only make sense together, it is one issue, and `/steps` cuts it into PRs.
- Make as few as you can. Each takes whole rules with their open questions, and the ids stay unique across the pieces.
- The original keeps its history and shrinks to the first piece. The others are normal issues beside it, not sub-issues.
- Set `isBlockedBy` only where the order is real.
- One pitch covers the whole set, in build order.

When nobody knows yet where it comes apart, pitch `/spike`.

## Report

Send the link, and at most three choices the owner is most likely to want otherwise, one line each with the option passed over. The report goes to the thread that started you, else to the owner. Close with the next step:

- a task: `/implement TOM-n` for one PR, or `/steps TOM-n` for several, **in a new session**. The issue stands on its own, and the ideas you rejected here would only distract the builder;
- a bug: `/fix-bug TOM-n`, in a new session;
- an idea: `/spike TOM-n`, in a new session, once the owner wants it;
- a split: the line for its first piece.
