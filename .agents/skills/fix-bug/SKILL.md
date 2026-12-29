---
name: fix-bug
description: "Something is broken. A failing test first, the fix at its cause, a guard against the whole class, then a pull request. Use for a bug, odd behaviour, a flaky test or a red `main`. For the red checks of one PR use pr. Say \"in its own thread\" to keep working."
argument-hint: "[what is wrong | TOM-123]"
---

# Fix a bug

Open with one line: "Fixing this as a bug: a failing test first." Work on the current branch when the bug belongs to its work, else on a new `fix/<slug>` from a fresh `origin/main`. When the owner wants it in its own thread, give it to [handoff](../handoff/SKILL.md) and go on. A ticket is read and moved as [linear.md](../../shared/linear.md) says.

## Red first

Before you touch the fix, write the test that fails because of the bug, and see it fail for the bug's own reason, not for a bad import or a broken fixture. [tdd](../tdd/SKILL.md) says what makes it a good test. If you cannot write it, you don't understand the bug yet, so keep looking and don't try fixes.

Some bugs show only on a real screen or a real iPhone. Then record the exact steps and a screenshot first, and look for the part of the cause that a test can hold.

**A flaky test is a bug** with the same path, and it goes before any other work. Rerunning it until it passes proves nothing. Find what differs between a green and a red run (order, a real clock, frames, an animation, a leftover of another test) and force the bad case, so that it fails every time. That is your red test. Then fix the cause by "Flaky test resolution" in `AGENTS.md`.

To bring out a flaky browser test, make each frame 100 ms late, or run six copies of the file one after the other. A slowed processor often shows nothing. "Failed to find the current suite" in every checkout means that somebody ran a test file with plain `bun`. Check with `BUN_RUNTIME_TRANSPILER_CACHE_PATH=0`, then move only the bad entry out of `~/Library/Caches/bun/@t@`, never the whole cache.

## The cause, not the symptom

Follow the wrong value back to where it starts, and fix it there. Before you change a shared function, find all its callers and fix it once, where they all pass. A guard, a retry or a `catch` at the place where the failure shows is a patch on the symptom. It is right only when the cause lies outside our code, and then the commit says so with a `Hacky:` line.

Test one hypothesis at a time with the smallest change. **After three failed fixes, stop.** The diagnosis or the design is wrong, and a fourth try will not help. Take the tries out, write down what each one ruled out, and think again from the evidence. A fresh agent that gets the evidence without your theory often sees it. If the design is the cause, treat the new design as a hard decision. If that fails too, report what you know and what you need.

## Shift left

Ask: **what could have caught this before a person did?** Add that guard with the fix. Take the earliest one that catches the whole class, not only this case:

1. **a type** that makes the wrong state impossible to write;
2. **an oxlint rule** in `tools/oxlint/rules/`, with its test in `tools/oxlint/tests/`;
3. **an invariant test** over the whole inventory, such as every phrase, every route or every error code, or a check by [formal-verify](../formal-verify/SKILL.md) in a kill-condition area;
4. **the red test alone,** when the bug is one of a kind.

**Prove the guard:** take the fix out, see the guard fail for the bug's reason, and put the fix back. A guard that stays green without the fix guards nothing. When it also fails on other code, that code has the same bug: fix it here, or hand it off when it needs a change of its own.

## Finish

The diff holds the test, the fix and the guard. Run the review and ship it as "Review" and "Ship it" in [implement](../implement/SKILL.md) say. The PR's Evidence names the guard and shows how it failed without the fix. If only the red test remains, say why nothing earlier could catch the bug.

The last message goes to the thread that started this, else to the owner, and to the owner in any case when the PR waits for them: what was wrong, what works now and how to try it, the guard, and whether the PR is merged or what it waits for.
