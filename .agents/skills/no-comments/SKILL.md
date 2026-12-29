---
name: no-comments
description: Remove comments that explain our own code and repair what each one was hiding. Use before review on any diff that adds or edits a comment, or when asked to prune comments in a path.
argument-hint: "[path... | empty: the diff against main]"
user-invocable: false
---

<!-- Inspired by https://github.com/cursor/plugins/tree/main/pstack/skills/no-comments -->

# No comments

A comment that explains our own code marks a place where the code is not clear. Agents copy what they see, so one that stays gets written again in the next file.

The rule is **Zero explanatory comments** in [AGENTS.md](../../../AGENTS.md). It lists everything that may stay. Look in `tools/oxlint/rules/` for a rule that already checks part of it. What lint can't see is whether a comment is true and tells a caller anything, so a reader judges that.

## Scope

With no argument: the comments that this branch adds or edits against `main`, or against the base branch in a stack, including uncommitted work. With paths: every comment in them. Generated files are out.

**No comment in the scope? Say so and stop.**

## 1. Let somebody else judge

Start one fresh subagent. You wrote the code or know why it is so, and that makes every comment look useful. Give it only this and the scope:

```
Judge the comments in <scope>. Change no file.

Read "Zero explanatory comments" and "Strict typing" in AGENTS.md and the rules in
tools/oxlint/rules/. Only what they allow may stay. When you are not sure, it goes.
- A doc comment stays only on something callers import from a package's root entry file.
  Check that. Each sentence must tell a caller something that the name and the types don't.
- PLATFORM is about something we can't change: a browser, Bun, a library, a standard. Check
  the claim in its source or docs. If you can't, list it under Unsure. SAFETY must state an
  invariant that the code really keeps. SHORTCUT needs a limit and what would trigger its repair.
- "Important", "do not remove" and a long reason are a cause to look closer, not to keep.
- Don't suggest a shorter version of a comment that has to go.
- A lint or type suppression is never allowed. Name the code it hides.

Answer with:
DELETE: path:line - first words
REPAIR: path:line - symbol - what the comment excused - the smallest change that makes it
  clear without words (a name, a type, a constant, a test, dead code removed)
UNSURE: path:line - the claim you could not check
KEPT: how many of each allowed kind
```

If you can't start a subagent, judge it yourself in a separate pass, and say so in the report.

## 2. Apply what holds

Check each point against the code, because the judge can be wrong too. Turn down a point that names code outside the scope, or that would delete a comment the rule allows. "It reads well" is no reason to keep one.

1. **Delete the comments first,** and nothing else. Look at the diff before you go on: only comments may be gone.
2. **Repair what they were hiding.** Do it now when it is small and belongs to this work. Route the rest by "Where a finding goes" in the [handoff](../handoff/SKILL.md) skill. Never put the comment back to mark the spot.
3. **"Keep in sync with" or "do not change" is a rule that only a reader enforces.** Replace it with a type or a test in this change when that is cheap. If it needs a new lint rule, say so in the report, and suggest `/add-rule` to the owner.
4. **An unsure claim about something outside** stays until somebody checks it. List it.

Then lint the changed files with `bunx oxlint --deny-warnings <files>`. When you repaired code, also typecheck the package and run the tests of the files you touched.

## 3. Report

To whoever started this: how many went, what you repaired, which points you turned down and why, and what is still open. Leave out empty parts. For a review finding that you left, add a `Not applied:` line to the commit.
