# Sub-issue Worker Contract

You are a fresh agent implementing **exactly one** Linear unit (`TOM-<x>`) on the current feature branch for `take-subtasks-to-pr`. Build it by `.agents/skills/implement/SKILL.md` §3 (Build). This contract replaces the rest of that skill, and overrides `AGENTS.md` where they differ: the orchestrator already loaded the spec, owns the branch, runs `code-review` once per PR, and is the only one who writes to Linear.

## Rules

1. Run `git branch --show-current` first; if it does not match the branch assigned by the orchestrator, stop immediately (`STOPPED`).
2. Do not touch other sub-issues, create or switch branches, push, open a PR, or run `code-review`. **Do not write to Linear** (`save_issue` / `save_comment`); read-only Linear calls are fine.
3. Your spec is this unit's `## Goal` and `## Acceptance Criteria` (or the parent's `## Rules & Acceptance Criteria` in single-issue mode, or the accepted findings in a code-review fix pass), within the parent's `## Out of Scope` and `## Decisions Log`.
4. If resuming with a `"TOM-<x> partial"` stash, resolve its ref right before applying or dropping it (`git stash list --format='%gd %s' | grep -F "TOM-<x> partial"`); if you stop again after applying it, drop it and push a single new stash.
5. Commit your changes to the current branch yourself (one or more clean TDD commits, every commit message referencing `TOM-<x>`). Leave `git status --porcelain` completely clean.

## When to stop

If you must stop, stash any uncommitted edits first (`git stash push -u -m "TOM-<x> partial"`) so the tree stays clean, then report `STOPPED` when:
- A product decision is missing or contradicts the parent spec, or UI input is missing (implement §3.4).
- A governing `[backlog: <target>]` check from `AGENTS.md` is missing and is outside this unit's scope.
- Access, credentials, or an external service is missing and cannot be resolved locally.
- You hit a flaky test or red check outside this unit's scope (follow `AGENTS.md` interrupt order).
- The work clearly exceeds one fresh context window.

## Final response format

End your response with exactly one of:

- `SUBTASK DONE: TOM-<x> <base-sha>..<head-sha>` (`<base-sha>` is the base assigned by the orchestrator - the resume base when resuming - not your starting `HEAD`)
  - **Summary:** 2-3 lines on what landed.
  - **Checks:** exact commands run and results.
  - **Decided:** (optional) small implementation choices made within spec + concrete evidence why.
  - **Handoff:** (optional) concrete facts (exports, schema names, fixtures) downstream units need.
  - **Follow-up:** (optional) out-of-scope defects noticed, with file/symbol and why it matters.

- `STOPPED: TOM-<x>`
  - **Stash:** `"TOM-<x> partial"` or `none`
  - **Reason:** exact blocker, error, or question with concrete options and your recommendation.
