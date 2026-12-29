# Ticket template

The reader has no memory of the session. Define a shorthand on first use, use the words of `GLOSSARY.md`, and link other issues by key. Leave out every section that has nothing to say, except Before you start.

````markdown
## Summary

{At most three sentences: the problem as the learner meets it today, then what changes. No implementation. Then the sketch or example from the pitch, if it had one.}

## Before you start

{"No question is open.", or each open point:}

- **Q1** {the decision or the missing fact, and who settles it}. Options: (a) {option}, (b) {option}. Recommended: (a), because {reason}. Blocks R4.

**Done already:** {what exists, so nobody builds it again}

## Public API

{Only for what other packages, routes or clients call.}

```ts
// packages/{name}/index.ts
{the signature, one field per line; a comment only for what the type can't show}
```

## Rules

**R1 {The rule, in one sentence}** · `{check}`
So that {what breaks without it}.

- R1.1 {input, in concrete values}: {the result one can see}
- R1.2 {a refused input}: `{error code}`, "{the text the caller or learner sees}"
- R1.3 {an edge case}: {the result} (decided by agents)
- R1.4 {a case that waits}: ? Q1

## Decisions

- **Agreed:** "{the owner's words}", {YYYY-MM-DD}, {link of the thread}. Covers: {the build and its merge, a named migration, a shown screen}. Waits: {what still needs a yes, and why}
- **Decided:** {the choice} over {the other option}, because {reason}.
- **Settled by spike:** {the fact}, because {what was run and what it gave}.
- **Q2** {the question} **Answer:** {the answer}, because {reason}. {Who}, {YYYY-MM-DD}

## Out of scope

- {what a reader would expect here and nobody builds} ({the issue that holds it})

## Starting points

- `{path}` - {what to copy from it}
- {Paper frame, ADR or chapter} - {what it settles}
- [`spike/{slug}`]({link}) - evidence, never merged. Build from `main`.
````

## Rules

- **Each example is one test.** Its id (R1.1) goes with it into the PR, so ids are never reused. "Works well" can't fail, so it is not an example. Values that differ only in input and result fit a table with one id for each row.
- **Checks:** `bun` (domain logic), `node` (needs the Node runtime), `browser` (UI and real IndexedDB), `e2e` (a flow from the allowlist), `verify:<area>` (a kill-condition), `lint`, `manual` (a person does it, and the result goes on the issue). An example with a different check than its rule names its own. `AGENTS.md` says how tests are routed.
- **A rule that touches a kill-condition names its `verify:<area>`,** as the table in `AGENTS.md` gives it. When that script is still marked `[backlog: ...]`, building it is the first rule here, or an issue that blocks this one.
- **A screen has rules for its other states:** empty, loading, offline, failed, and 360px wide with long Thai.
- **Thai, Sound Spelling and allergy text** are named by their source in `src/content/`, or by the step of the content pipeline that will make them. Never write new ones into an issue.
- **Each fact stands in one place.** Elsewhere, name its id. A reason for a rule stays in its "So that", and Decisions holds only choices that no rule states.

## Bug

Use the same template. Summary says what breaks, for whom and how often. After it, add:

```markdown
## Reproduction

1. {numbered steps, or one failing command}

**Today:** {what happens, with the error word for word, because people search for it}
```

Each example fails today and passes after the fix. Starting points name where the cause probably is, and say that it is a guess unless it is proven.

## Idea

No rules, no Public API. Give it a title that makes sense in a list.

```markdown
## Summary

{The problem, who has it, and what they could do afterwards.}

## Before you start

- **Q1** {a question a spike must answer; the one most likely to kill the idea comes first}. If not: {what changes}.

## Decisions

- **Decided:** {what is already settled}, because {reason}.
```

## Changing an issue

Read it again first, save the old text, and patch only your part ([linear.md](../../../shared/linear.md)).

- The text states the current decision as if it had always been so. Linear keeps the history.
- An answered question moves from Before you start to Decisions with its answer, reason and date. Replace every "? Q1" with the agreed value. An answer only in a comment gets missed.
- When the owner agrees with a choice, drop its "(decided by agents)".
- When the first rule that waited can start, move the issue from `Backlog` to `Todo`.
