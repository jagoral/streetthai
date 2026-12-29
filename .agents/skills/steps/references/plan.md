# Plan the steps

The work is an issue or a discussion that is bigger than one session. Turn it into a map: `.scratch/<TOM-n or slug>/MAP.md` and one numbered file per step, in the formats of [map-template.md](map-template.md) and [step-template.md](step-template.md). Both are private, and git ignores them.

## Input

- **An issue:** read it, its comments and its relations as [linear.md](../../../shared/linear.md) says, and save it as `issue.md` beside the map. An issue without rules is an idea. Recommend `/spike` or `/ticket`, and stop.
- **Open sub-issues** from an older way of working: read them as input. Name each one in the step that covers it. Create no new ones.
- **A discussion:** write what it settled into the map's Source, because the build can't read it.

Read `GLOSSARY.md`, the ADRs and the product chapters the work touches. Chapters 00-05 are in `.product-docs/`, which most worktrees lack: run `bun run product:pull`, and if `LINEAR_API_KEY` is missing, read those documents with the Linear tools and copy the parts the steps need beside the map. Then check the plan against the code as it is today, not as the issue remembers it.

Settle open decisions before you chart, because a map built on guesses sends every builder a different way. Ask the owner only what passes the ask filter in [pitch.md](../../../shared/pitch.md). An open question that touches one part blocks only the steps of that part.

If everything fits one session, say so, recommend `/implement`, and make no map.

## The map is an index

- Write the **destination** first. It decides what belongs.
- A decision about the product goes into the issue, or into Source without one. A decision about how to do a step goes into its Approach.
- **Fresh-session test:** somebody with only the step file, the issue and the repo can build the step without asking what the discussion was about.
- **A done-criterion must bite.** One that also passes when the step is skipped tests nothing.
- Work you suspect but can't state yet is one rough line under "Not yet specified". Work you can state is a step, even when it is blocked. What you ruled out goes under "Out of scope", or a later session adds it again.

Before you change a map, look for a build that is alive. If there is one, send it the change instead of editing the files, because a builder reads its step only once.

## Make it fast

Up to four steps are built at once, each in its own worktree. The **critical path**, the longest chain of steps that wait for each other, sets how long everything takes. Shorten it:

- **Only code blocks.** `blocked-by` names a step when this one can't compile or pass its tests without it, or rewrites the same lines. Order in the issue is no reason.
- **Contract first.** When packages or the API get a new or wider entry point, step one is its types, schemas and signatures, with bodies nothing reaches yet. Its PR is reviewed before the others need it: a name that changes in review breaks everybody who already builds on it.
- **Cut along files.** List the files each step will change. Two steps that rewrite the same file are one step, or one blocks the other. Steps that each add a line to the same list may run side by side. Give steps that run side by side different sample data, so their tests don't clash when they meet.
- **Start the uncertain early:** a design, a library nobody here has used, a check that an `AGENTS.md` tag still marks `[backlog: ...]` and this work relies on.
- **A step earns its worktree.** A few minutes of work joins a neighbour.

## Cut the PRs

- **One PR is one change that can go live alone.** A merge to `main` puts it on staging. When a PR would leave the app half working without the next one, stack the two, so they land together.
- **Put the one-way door in a PR of its own.** The [pr skill](../../pr/SKILL.md) says what counts. The ordinary work around it goes into other PRs, as big as makes sense.
- **Keep what waits for the owner apart.** A PR with one waiting line waits as a whole. Put it at the top of its stack, or nothing above it can land.
- **Base on `main` unless a PR needs another one's code.** Then stack it. A stack is one line, so PRs that need the same one but not each other sit beside it, and each costs a rebase when that one lands. Prefer one line when they touch the same files.
- A step may only wait for steps of its own PR or of PRs below it.

## What needs a yes

Mark each PR on the map `merges itself` or `waits for the owner`, by [owner-decides.md](../../../shared/owner-decides.md). Two things get their yes with the "go", if the plan shows them well enough to agree to:

- **A migration.** Its own step and its own PR. Write down the change, what happens to rows that exist, and whether the code that runs on staging today survives it. It reaches staging when the PR opens, so without a yes the PR stays closed. Two migrations run one after the other.
- **A whole new screen, new navigation or a new structure.** Find the approved frames in Paper, or make pictures now with the [expert-loop](../../expert-loop/SKILL.md) skill, and show them with the plan. When that would hold up the plan for long, make the design a step that waits for nothing, let the steps that build the screen wait for `yes: <screen>`, and let everything else go ahead.

## Close

- When a PR touches stored data, sync, sign-in, payments or another row of the kill-condition table in `AGENTS.md`, run one round with the Step map [panel](../../expert-loop/references/panels.md), and also ask it what breaks on staging between two merges. Fix what it blocks on. The steps on such a row name [formal-verify](../../formal-verify/SKILL.md) and their `bun run verify:<area>`.
- Check what the build needs and only the owner can give: `gh`, Linear, Paper when a step draws, and a clean checkout. Ask for it together with the plan, because nobody may be watching after the "go".
- Fill in `Report to` and `Who merges`. A brief from another thread names both. Without one, it is the owner and this build.
- Write changes to the issue into Source, marked "for the issue", so they survive if the session ends here. The "go" agrees to them.

Then show and ask, as [SKILL.md](../SKILL.md) says.
