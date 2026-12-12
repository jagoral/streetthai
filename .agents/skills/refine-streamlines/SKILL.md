---
name: refine-streamlines
description: Run a two-phase, anti-scope-creep portfolio triage with parallel research subagents and the Lean PM gate to keep Linear (P-TOM-1) topped up to max 3 active/ready streamlines, 1-2 in Shaping, and coarse Backlog epic placeholders.
argument-hint: "[optional focus, milestone, or candidate ideas]"
disable-model-invocation: true
---

Refine StreetThai's next implementation streamlines in project **StreetThai** (`P-TOM-1`, team `TOM`). Keep **Phase 1 strictly read-only** — do not write detailed specs, split subtasks, or mutate Linear until the user approves the proposed Board Diff.

## Linear Board Model

- **`In Progress` + `Todo` (top-level streamlines):** **max 3 total**, refined and cleared by [Definition of Ready](references/definition-of-ready.md).
- **`Backlog` + `Shaping` label:** **1-2 streamlines** currently getting UI/UX design (Paper) or technical/ADR design so they unblock the next wave. Keep **one issue per streamline** (do not create separate "Design X" tickets); attach approved designs/ADRs to that issue, then remove `Shaping` and promote it to `Todo` once DoR passes. Only create a standalone design streamline in `Todo`/`In Progress` when a cross-cutting design effort (e.g., shared nav or MVP-wide screen set like `TOM-37`) unblocks **multiple** downstream streamlines at once.
- **`Backlog` (no `Shaping` label):** **~5-8 coarse epic placeholders** tied strictly to the current and next MVP validation gate (title + 2-line outcome only; no detailed specs or subtasks). Split only when promoted.
- **Appetite:** up to **1 scrum-team week** per streamline (vertical end-to-end slices; never pad a small unblocker to hit a minimum).

## 1. Parallel research (ground opinions in evidence)

Before recommending anything, spawn 3 read-only research subagents in parallel:

1. **Product & MVP Analyst:** Inspect `.product-docs/` (chapters 00-05, especially `05 - MVP Build Schedule & Validation Gates`; run `bun run product:pull` first if missing or stale) and `internal-docs/product-vision/` (06-09). Identify the active validation gate, riskiest untested product assumptions, and what is required now vs. deferrable.
2. **Codebase & Seam Analyst:** Inspect `apps/`, `packages/`, `docs/adr/`, `GLOSSARY.md`, `AGENTS.md` (`Kill-conditions` and `[backlog: ...]` tags), and recent git history. Report what is built vs. stubbed, where clean module boundaries live, and which areas can run as independent streamlines without colliding.
3. **Backlog & Risk Analyst:** Inspect Linear project `P-TOM-1` across `In Progress`, `In Review`, `Todo`, and `Backlog` (`list_issues(project: "P-TOM-1")`). Surface open top-level streamlines, blockers, stale items, and any `AGENTS.md` Kill-condition or red-check gaps.

## 2. Lean PM synthesis (fresh subagent)

Pass the 3 research reports, `AGENTS.md` (`Technology values` + `Kill-conditions`), [definition-of-ready.md](references/definition-of-ready.md), [lean-pm-gate.md](../to-linear-task/references/lean-pm-gate.md), and any user arguments to one fresh **Product Manager** subagent using the Lean PM gate persona.

Instruct the PM subagent:
- **Be strongly opinionated and evidence-backed.** Default answer is NO; apply the 4-week test to every candidate and existing open task.
- **Audit open work first:** Challenge every current `In Progress` and `Todo` top-level streamline — keep, shrink, or kick back to `Backlog`.
- **Top up adaptively:** Propose only enough new streamlines to keep `In Progress + Todo` at **max 3 total**, plus **1-2 in `Shaping`**. Prioritize streamlines that unblock other streams.
- **Enforce Design-first DoR:** Never recommend a streamline for `Todo` if it has unmet DoR checks (especially missing UI design for user-facing work or unsettled ADR/seam for foundation work) — place it in `Shaping` instead.
- **Keep Backlog lean:** Propose adding or pruning coarse epic placeholders (2 lines max each) only for the current + next MVP gate; drop everything else.
- **Stay high-level:** No detailed rules (`R1..Rn`), schemas, file plans, or subtasks in Phase 1.

## 3. Present Board Diff and wait (hard stop)

Show the user a concise **Board Diff** with 5 sections:
1. **Audit of current `In Progress` / `Todo`:** `ID | Verdict (KEEP / SHRINK / KICK BACK) | One-line reason`.
2. **Proposed `Todo` / Ready streamlines (up to cap of 3 active+ready):** ranked, with end-to-end outcome, why now / what it unblocks, independence check, DoR status, and explicit `Out of Scope` (3-5 items).
3. **Proposed `Shaping` (1-2 next):** what UI or ADR design is needed to clear DoR and unblock the next wave.
4. **Backlog epic placeholders:** coarse epics to add or prune (title + 2-line outcome max).
5. **Cut list & blocking trade-offs:** rejected candidates (`DEFER / MERGE / FOG / DROP` + one-line reason) and any decision the user must make.

Stop and wait for the user to approve, adjust, or overrule. Do not touch Linear yet.

## 4. Apply approved changes (Phase 2)

Once the user confirms:
1. **Update Linear (`P-TOM-1`, team `TOM`):**
   - Apply approved edits to existing issues (kick back, shrink, or relabel).
   - Create approved coarse Backlog epic placeholders (`state: "Backlog"`, 2-line outcome + `Out of Scope` only, no subtasks).
   - Create or label approved `Shaping` streamlines (`state: "Backlog"`, `labels` including `"Shaping"` plus type label, listing exact DoR gaps to close).
   - Do **not** silently dump unrefined ideas into `Todo` — promote to `Todo` only once DoR passes.
2. **Hand off cleanly** for the user's chosen streamlines:
   - Needs design / ADR / open decisions settled -> suggest `/grill-with-docs` (or Paper UI design for UI-facing streams).
   - Ready to lock into a full `Todo` spec -> suggest `/to-linear-task`.
   - Already in `Todo` and ready to slice for implementation -> suggest `/to-subtasks TOM-<n>`.
