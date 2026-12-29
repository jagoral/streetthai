# The map

Copy this into `.scratch/<TOM-n or slug>/MAP.md`, and take out the comments.

```markdown
# MAP: <TOM-n or slug>

## Destination

<What is true when everything is done, in one or two lines.>

## Source

<The issue's name and link. Without one: what the discussion settled, complete enough for somebody who was not there.>
<Lines for the issue, each marked "for the issue" until they are in Linear.>

Agreed: <not yet | the owner's words, date, link of the thread; what it covers: merges, migrations, screens; what waits>
Build: <number of this build, link of its thread>
Report to: <the owner | link and id of the thread that started this>
Who merges: <this build | the thread that keeps the merge>

## Steps

<!-- One line for each step, under its PR. blocked-by names a step, an open question (Q2) or a yes (yes: <screen>). No blocked-by means it can start now. -->

### PR 1: <what it gives, in a few words>

Branch: <branch>
Base: main
Merge: merges itself
PR: <number and state, once it is open>

- [ ] [01-<slug>](01-<slug>.md) <!-- once it runs: link of the child, worktree, start commit; once done: its commits -->

### PR 2: <what it gives>

Branch: <branch>
Base: PR 1
Merge: waits for the owner: <why>
Lands with: <PR n, only when one without the other leaves the app half working>

- [ ] [02-<slug>](02-<slug>.md) - blocked-by: 01
- [ ] [03-<slug>](03-<slug>.md) - blocked-by: 01, yes: <screen>

## Not yet specified

- <work you suspect> - clear after <what has to happen first>

## Out of scope

- <what you ruled out beyond the issue> - <why>
```

`Branch` follows `<type>/<TOM-n>-<slug>`, one name for each PR. Linear closes or moves an issue by the branch it generated, so use the issue's own `gitBranchName` only for the last PR.
