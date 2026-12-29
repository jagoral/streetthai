---
name: pr
description: "Open a pull request for finished work, rewrite its text, add screenshots, or take an open one through its checks to merged or ready. Use when the owner asks for a PR, or when an open one has new commits, a conflict or red checks."
argument-hint: "[empty: this branch | PR number or URL to babysit]"
---

# Pull request

With a PR number, or when an open PR needs its checks fixed, go straight to [babysit.md](references/babysit.md). Never open a PR from a `spike/` branch: its code is evidence, and the work starts again from `main`.

## Open it

1. **Compare with the remote:** `git fetch origin <base>`, then `git diff origin/<base>...HEAD`. A stale local base shows changes that are not yours.
2. **Stop for a migration.** A new file in `apps/web/drizzle/` runs on the database of staging as soon as a branch with an open PR holds it, draft or not. That is also true for a later push. The owner's yes comes first ([owner-decides.md](../../shared/owner-decides.md)).
3. **Fix the docs:** `.agents/skills/pr/scripts/doc-lines.sh origin/<base>` prints each place in the ADRs, `internal-docs/`, `AGENTS.md` and `GLOSSARY.md` that names a changed file. Read each against the diff, correct what is no longer true, and commit it with the PR. It finds names only, so ask yourself too whether an ADR describes the behaviour you changed.
4. **Title:** `<type>(<scope>): <what the PR does> (TOM-123)`, in words a reader understands without opening it. The squash merge puts it on `main` for good, so it never says "WIP" or "do not merge".
5. **Body:** write `.pr-media/body.md` (gitignored) from the template below.
6. **Push once and create it ready for review,** not as a draft: `gh pr create --base <base> --title "<title>" --body-file .pr-media/body.md`. Every push to any PR runs CI, a draft too, and a draft skips some browser tests, so it saves nothing and hides something. Two or more PRs that depend on each other are a stack: use [gh-stack](../gh-stack/SKILL.md).
7. **Link it** to the thread with `link_pull_request` when that tool exists, and set the Linear state as [linear.md](../../shared/linear.md) says.
8. **Babysit it:** [babysit.md](references/babysit.md).

After a later push, correct every claim in the body that the push made wrong. Update a body through the REST API, because `gh pr edit --body` can fail here without an error: `gh api repos/{owner}/{repo}/pulls/<n> -X PATCH -F body=@.pr-media/body.md`.

## Template

Adapted from Matt Pocock's `pr` skill (MIT), see [CREDITS.md](CREDITS.md). Use the words of `GLOSSARY.md`, keep prose short, and leave out each part with nothing to say. The repo is public: no private business facts.

````markdown
## Summary

{what changes for a learner or a caller, and one small view of it}

## Public API

```ts
// Added: packages/{name}/index.ts
export function {name}(input: { {field}: {type} }): {result};

// Changed: {path}
// was: {the old signature}
{the new signature}

// Removed: {path}
// {name}: {what to use instead}
```

## Evidence

- **Before:** {screenshot, output or failing test}
  **After:** {screenshot, output or passing test}

## Merge Danger

**Risk:** {high | medium | low}, {the criterion that decided it}

**Door:** {one-way | two-way}. {what a revert cannot undo}

**Blast Radius:** {one or a few words}. {what breaks if this is wrong}

**Choices:**
- {choice} over {other}, because {evidence}

**Hacky:** {what}, because {reason}; {what would remove it}

{Fixes TOM-123 | Part of TOM-123}
````

**Summary.** Pick the smallest view that makes the point: pseudocode for logic, a call or component tree for structure, Mermaid for a flow across modules, or a `diff` of one of these when the shape already exists. Usually one, rarely two.

**Public API.** What code outside this PR's files can call: exports of a package's root files, `/api/v1` routes, `bun run` scripts and their flags. Write one valid TypeScript block, a field per line, and a route as its request and response types. Components, hooks and helpers inside the app don't belong here.

**Evidence.** Name the exact test that failed before and passes now, or show the output that changed. "Checks are green" is a claim. For a bug, name the guard and how it failed without the fix. A change for speed shows the median and the range of repeated, alternating runs of both variants. Measure a first visit over HTTP/2, as Cloudflare sends it: plain `http://localhost` loads six files at a time and looks about 2 s slower. For the length of tests only CI counts. A changed screen gets [screenshots](references/screenshots.md), last, when the checks are green. Until then write `Screenshots follow once the checks are green.`

**Risk.** The highest level that fits. Size never changes it.

- **High:** the PR holds something nobody decided (a behaviour, a screen, a public API, a stored shape), something new without a pattern in this repo (a library, a kind of module, a second way to do one thing), or a change behind a kill-condition row of `AGENTS.md`. What the ticket or the owner said counts as decided.
- **Medium:** decided and built the usual way, but a mistake that the tests miss can hurt: sign-in, stored data, the service worker and offline use, a changed public API, a component many screens share, or a check that guards one of these.
- **Low:** the rest.

**Door.** One-way: a migration that drops or rewrites data, a removed or renamed `/api/v1` route or field, a changed format of anything stored on the phone (RxDB, Dexie, `localStorage`), a published recording that is replaced or deleted. A new recording is two-way. An installed app keeps old code for days, so a revert does not reach everybody at once. Doubt your own "two-way, small".

**Choices and Hacky.** Take them from the `Decided:` and `Hacky:` lines of the commits. They tell the owner what to look at, so list only what somebody could want otherwise.

**The last line.** `Fixes TOM-123` closes the issue at the merge, so only the last PR of an issue carries it.
