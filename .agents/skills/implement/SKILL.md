---
name: implement
description: Implement one piece of work end to end in this session - a Linear issue too small for sub-issues, or work the session has settled that has no ticket - test-first, reviewed, committed, and on request opened as a PR. Use when the user asks to implement something whose decisions are already taken. take-subtasks-to-pr workers follow its Build section too.
argument-hint: "[TOM-123 | empty: current session]"
---

Implement one unit of work in this session. A `take-subtasks-to-pr` worker follows §3 (Build) as well, under the overrides in [../take-subtasks-to-pr/references/worker-prompt.md](../take-subtasks-to-pr/references/worker-prompt.md), so both paths build the same way.

## 1. Load the spec

- **`TOM-<n>`:** link it (`link_issue` if available), then fetch it (`get_issue` with `includeRelations: true`), its comments (`list_comments`) and its children (`list_issues(parentId: "TOM-<n>")`).
  - Stop and recommend `/take-subtasks-to-pr TOM-<n>` when it has an active sub-issue (any not `Canceled` or `Duplicate`), or a `Branch PR <k>: ` comment with no matching `PR <k>: ` comment.
  - `## Rules & Acceptance Criteria` is the contract: each example gets the check its rule names. `## Decisions Log` is settled, so do not re-decide it. `## Out of Scope` is a hard edge.
  - A rule marked `? Q<n>` with `Q<n>` still open waits for its answer: build the rest, or stop when everything waits. A `## Fog` item the work needs is a stop too: recommend `/to-subtasks TOM-<n>`.
- **No argument:** the spec is what this session has settled. Restate it as numbered rules with concrete examples and a check each (the rule shape in [../to-linear-task/references/task-template.md](../to-linear-task/references/task-template.md)), plus what you treat as out of scope, and ask once about anything still open before writing code. Nothing goes to Linear.
- Read `GLOSSARY.md`, the governing product chapter (00-05 from the `.product-docs/` mirror, refreshed with `bun run product:pull`; 06-09 from `internal-docs/product-vision/`) and any newer ADR in `docs/adr/`, as far as the work touches them.
- **Too big:** several independent seams, more than one PR, or more than one fresh context window: stop and recommend `/to-subtasks TOM-<n>` (with no ticket, `/to-linear-task` first).

## 2. Branch

- A dirty tree: ask whether to commit it first, stash it as `git stash push -u -m "implement preflight <slug>"`, or discard it.
- On `main`: fetch `origin` and create a branch from `origin/main` without tracking it, named by the issue's `gitBranchName`, else `<type>/<kebab-slug>` (`feat`, `fix`, `refactor`, `test`, `docs`, `chore`). On any other branch, work on it.
- With a ticket, move it to `In Progress` if it is still `Todo` or `Backlog`.

## 3. Build

1. Follow `AGENTS.md` strictly: deep-module boundaries, zero flakiness, zero module mocking, Thai content provenance, and interrupt order.
2. Use `codebase-design` when introducing or changing any public package interface, `tdd` to build behavior test-first through public seams, and `formal-verify` when the work touches a kill-condition row.
3. Keep scope inside the spec and its out-of-scope edge. Fix a cheap problem you notice (about 15 minutes) in place; note anything bigger as a follow-up with the file or symbol and why it matters.
4. Never guess UI: a screen or state (empty, error, loading, an open popover) the spec and designs do not show is an open question. Fill a small detail the way neighbouring screens do and log it as a `Decided:` line.
5. Typecheck and run single test files as you go. Finish with every governing check that exists: `bun run check`, `bun run test:e2e` when flows change, and each affected `bun run verify:<area>`.
6. Verify every rule's examples, running the runnable ones literally. Look at each state a UI change adds in the running app and fix what breaks.

## 4. Review

Follow `.agents/skills/code-review/SKILL.md` (not the built-in `/code-review`) against the branch's base (`origin/main`, or the stacked base branch), passing the spec from §1 (the issue body, or the restated session rules) and the governing chapter. Present the findings, apply the accepted ones, and rerun the checks from §3.5.

## 5. Commit and ship

Present the finished work: a short summary, any new or changed public API, the checks run with results, and the draft commit message. The subject follows the repo's form, `<type>(<scope>): <summary> (TOM-<n>)` (without the key when there is no ticket). The body lists, one line each, every choice a reviewer could reverse as `Decided: <choice> over <other option>, because <evidence>`, and every review finding left unfixed as `Not applied: <finding>, because <reason>`.

Then offer two replies and stop; anything else is feedback to act on first:

- **`commit`:** commit to the current branch as presented.
- **`pr`:** commit, push, and open a PR against the branch's base (link it with `link_pull_request` if available), writing the body with `.agents/skills/pr/SKILL.md` (screenshots for changed views go in last, once the PR is ready). The body states the spec (`Fixes TOM-<n>`, or the restated session rules with no ticket). With a ticket, post `PR 1: <url>, branch <name>` on it and move it to `In Review`.

With a ticket, append cross-cutting `Decided:` lines to its `## Decisions Log` with the task-template's canonical procedure. Run follow-ups and unaccepted review findings through the [lean PM gate](../to-linear-task/references/lean-pm-gate.md), report the KEEP and SHRINK items with the PM's verdict, and ask which should become `/to-linear-task` issues.
