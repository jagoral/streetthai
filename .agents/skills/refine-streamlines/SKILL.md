---
name: refine-streamlines
description: "Not sure what to build next, or the Linear board has grown messy? Researches product, code and backlog, lets a strict product manager cut, and proposes a board of at most three ready streamlines. Changes nothing before your yes."
argument-hint: "[focus, milestone or candidate ideas - or empty]"
disable-model-invocation: true
---

# Refine streamlines

Decide what StreetThai builds next. **Steps 1 to 3 are read-only:** write no specs and change nothing in Linear until the owner approves the Board Diff. Linear calls are in [linear.md](../../shared/linear.md).

## The board

- **`In Progress` + `Todo`: at most 3 streamlines in total,** each past the [Definition of Ready](references/definition-of-ready.md). Old sub-issues count as part of their parent.
- **`Backlog` with the `Shaping` label: 1 or 2 streamlines** that get their design (Paper) or their ADR now, so they can unblock the next wave. Design is part of the streamline's own issue, never a separate "Design X" issue. The exception is one design effort that unblocks several streamlines at once. When the Definition of Ready passes, remove the label and move the issue to `Todo`.
- **`Backlog` without the label: about 5 to 8 coarse placeholders** for the current and the next validation gate, each a title and a two-line outcome. An idea issue from `/ticket` counts as one. Keep the facts and questions it holds.
- **Size:** at most one scrum-team week for a streamline, as a vertical slice. Never pad a small one that unblocks others.

## 1. Research

Start three read-only subagents in parallel. Each cites its sources.

1. **Product:** `.product-docs/` (chapters 00-05, above all 05 on the validation gates; run `bun run product:pull` when it is missing), `internal-docs/product-vision/` (06-09) and `docs/adr/`, where a newer ADR beats a chapter. Which gate is active, which product assumption is riskiest and untested, and what can wait?
2. **Code:** `apps/`, `packages/`, `docs/adr/`, `GLOSSARY.md`, the kill-conditions and `[backlog: ...]` tags in `AGENTS.md`, and recent git history. What is built and what is a stub, where are the clean boundaries, and which areas can move at the same time without colliding?
3. **Backlog:** every open issue of the project, page by page, and the open PRs. What is really moving, blocked, stale or already done, and which kill-condition or red check has no owner?

## 2. Let the product manager cut

Give the three reports, the [Definition of Ready](references/definition-of-ready.md) and the owner's arguments to one fresh subagent with the brief and persona of the [lean PM gate](references/lean-pm-gate.md). Ask it to:

- **judge the open work first:** keep, shrink or kick back each streamline in `In Progress` and `Todo`;
- **top up only to the limits of the board,** and prefer what unblocks others;
- **put nothing in `Todo` that misses a check of the Definition of Ready.** It goes to `Shaping`, with the gap named;
- **stay high-level:** no rules, schemas, file plans or steps.

## 3. Show the Board Diff, and stop

One screen, most important first. It must make sense to somebody who comes from another thread, so give each issue its name beside its key.

1. **Open work:** issue, KEEP / SHRINK / KICK BACK, the reason in one line.
2. **Ready next:** ranked. The outcome, why now, what it unblocks, whether it can run beside the others, and what is out of scope.
3. **Shaping:** which design or ADR is missing.
4. **Placeholders** to add or close.
5. **Cut:** what was rejected, with its verdict and one line why.

Then ask only what passes the ask filter in [pitch.md](../../shared/pitch.md). Wait for the owner to approve, change or overrule. When another thread started you, it gets the Board Diff, and the yes must still be the owner's.

## 4. Apply what was approved

- Save the old text of each issue you change, then edit, shrink, relabel or move it. `UpdateIssue` changes labels as a list of operations: `labels: [{ type: "add", labels: [{ name: "Shaping" }] }]`.
- Create the approved placeholders and `Shaping` streamlines in `Backlog`. A `Shaping` issue lists the exact gaps that keep it from `Todo`.
- Close only the issues whose closing the owner approved.

Report what changed with links, and name the next step for each streamline the owner picked:

- open decisions, or no design yet: `/grill TOM-n`, in a new session;
- only a running version can answer it: `/spike TOM-n`, in a new session;
- settled but without rules: `/ticket TOM-n`, in a new session;
- ready in `Todo`: `/implement TOM-n` for one PR or `/steps TOM-n` for several, in a new session.
