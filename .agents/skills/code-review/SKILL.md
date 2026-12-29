---
name: code-review
description: "Review a diff on two separate axes: does it follow this repo's written standards, and does it do what the ticket asked for? Use before a commit or a pull request, or when somebody wants a branch, a PR or work in progress reviewed."
user-invocable: false
---

# Code review

Two reviewers read the same diff at the same time, each with a fresh context:

- **Standards:** does the code follow what this repo has written down?
- **Spec:** does it do what was asked, all of it, and nothing else?

They stay apart because a change can pass one and fail the other, and a single list lets the louder axis hide the quieter one.

## 1. Pin the diff

The fixed point is what the caller named, else `origin/main`, else the base branch in a stack. The review usually runs before the commit, so include the working tree:

```bash
git fetch origin main
git diff $(git merge-base <fixed point> HEAD)
git status --short   # the diff leaves out untracked files, so name them to the reviewers
```

For a PR or a range that is already committed, use `git diff <fixed point>...HEAD`. An unknown ref or an empty diff ends the review here.

## 2. Find the spec

Take the first that exists: what the caller passed; the issue in the branch name or the commits, read as [linear.md](../../shared/linear.md) says; the step file or map under `.scratch/`. Add the product chapter that governs the area, 00-05 from `.product-docs/` and 06-09 from `internal-docs/product-vision/`. With no spec anywhere, skip that axis and say so in the report. Don't stop to ask.

## 3. Start both reviewers

Send both in one message. They need the repo, so they work in this checkout and change nothing in it. If you can't start subagents, do the two passes yourself, one after the other. Give each the diff command, the untracked files, and its brief:

**Standards**

> Read `AGENTS.md`, `GLOSSARY.md`, the ADRs in `docs/adr/` that cover the changed area, and the skills under `.agents/skills/` that cover it, such as `tdd` for changed tests and `codebase-design` for a changed public interface. Report (a) each place where the diff breaks a written rule, with the file and the rule, and (b) each design smell that will cost us later, marked as a judgement: duplicated logic, a name that hides what a thing does, an abstraction nobody needs yet, one change scattered over many files. A written rule beats a smell. Skip what oxlint, the types or the formatter already catch. For each finding give the place, what goes wrong and for whom, and the fix. At most 400 words. An empty report is a good report.

Add the list under "Errors" below when the diff touches the API, storage or how the app shows an error.

**Spec**

> Here is the spec: <the text or its path>. Report (a) what it asks for that is missing or half done, (b) behaviour in the diff that nobody asked for, and (c) what looks done but is wrong: try its examples against the code. Quote the line of the spec for each finding. A `Decided:` line in a commit is a choice made on purpose, so report it only when it contradicts the spec. At most 400 words. An empty report is a good report.

## 4. Report

Put the two reports under `## Standards` and `## Spec`, without merging or ranking them against each other. End with one line: how many findings on each axis, and the worst one on each.

Check each finding against the code before you act on it. Who started the review applies it: inside [implement](../implement/SKILL.md) and [fix-bug](../fix-bug/SKILL.md) you apply what you accept without asking. A review of somebody else's branch ends with the report.

## Errors

- **One translator.** A route or a component that turns domain or storage errors into its own answer. Let the error reach the boundary.
- **A leak on the wire.** `error.cause`, a stack or a driver's message in a response, or a status written by hand. The body is `{ error: { code, message, issues } }`, and the status follows from `code` in `packages/api/lib/errors.ts`.
- **Reading before writing to find a duplicate.** Two requests can both pass that check. Let the constraint of the database decide, and translate its error at the adapter.
- **Existence given away.** `forbidden` for a record of somebody else tells that it exists. Answer `not-found`, as for a missing one.
- **UI that reads `error.message`.** Map `code` and `issues` to our own words for the learner.
