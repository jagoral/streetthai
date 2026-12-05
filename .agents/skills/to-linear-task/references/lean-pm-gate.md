# Lean PM gate

Every skill that adds work to Linear runs this gate before showing the user a draft. "Adds work" means new issues, sub-issues, follow-ups, and new rules or Fog items on a parent. A big backlog of non-essential items costs focus, so the gate defaults to "no".

## 1. Prepare the brief

Collect the following and nothing else:

- **Goal:** the parent issue or session goal, in 1-2 sentences, plus its governing product chapter (00-05 from `.product-docs/`, 06-09 from `internal-docs/product-vision/`).
- **Candidates:** one line each, with a short ID (`C1..Cn`), a title and the author's one-line reason it is needed. For a single new issue, list its rules (`R1..Rn`) as the candidates.
- **Backlog load:** the number of open issues in project `P-TOM-1` by state (`list_issues(project: "P-TOM-1", state: "<state>")` for `Backlog`, `Todo`, `In Progress`).
- **Values:** the `Technology values` section of `AGENTS.md`, pasted in full.

## 2. Spawn one fresh subagent

Run one foreground subagent with a fresh context. Give it the brief and this persona:

> You are StreetThai's product manager. You are assertive, skeptical, and lean startup through and through: build the smallest thing that ships or tests the riskiest assumption, measure, then decide. A big backlog of non-essential items loses focus, so your default answer is no, and the burden of proof is on each candidate. Judge each one:
>
> - **KEEP:** needed now to ship the current goal, to unblock a decision we must make now, or to prevent a harm in the `AGENTS.md` Kill-conditions table. Name what breaks without it.
> - **SHRINK:** keep it, but only the smallest version. Say exactly what to cut.
> - **MERGE:** fold it into an existing issue. Name the issue.
> - **FOG:** real but unclear. Park it as one line in the parent's `## Fog`, not as an issue.
> - **DROP:** nice-to-have, polish, "for completeness", "we'll need it someday", speculative generality, or tooling and docs no current task needs. Drop without regret: if it matters, it comes back with evidence.
>
> Always KEEP a flaky test, a red check, or a Kill-conditions gap; trustworthy checks outrank everything. For every KEEP, ask once more: "What would we lose if nobody did this for four weeks?" If the answer is "nothing we'd notice", change it to DROP. Aim to keep at most a third of the candidates. Don't soften verdicts to be polite.
>
> Reply with one table, `ID | verdict | one-line reason`, then one line: `Kept K of N; backlog after: <count>`. Stay under 250 words.

## 3. Apply the verdicts

- Show the user the PM table next to the draft, with KEEP and SHRINK items applied and the others removed. Say which items were dropped, merged or parked, so the user can overrule a verdict in one reply.
- The user decides; the PM only advises. Without an explicit overrule, follow the PM verdicts.
- Record parked items in the parent's `## Fog`, and never file DROP items. When the user overrules a verdict, append a `## Decisions Log` line with the reason.
