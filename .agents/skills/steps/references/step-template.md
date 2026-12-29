# A step

Copy this into `.scratch/<TOM-n or slug>/<NN>-<slug>.md`. Leave out a line that has nothing to say.

```markdown
# <NN>: <title>

PR <n> of <TOM-n or slug>: <the PR's name on the map>
blocked-by: <step, question or yes>, <the code or the answer it waits for>
Covers: <an old sub-issue, TOM-n>

## Delivers

<The rules this step makes true, copied word for word from the issue with their numbers and examples. Without an issue: what exists when it is done.>

Public API: <the part of the issue's Public API that this step adds>
Relies on: <questions and decisions it builds on>

## Approach

1. <The way chosen while planning, with every decision already taken, so the builder doesn't decide it again.>

## Relevant files

- `path/to/file` - <why it matters>
- Changes: <the files this step will rewrite, so nobody else gets them at the same time>
- Pictures: <the Paper frame or the files in design/, for a screen>

## Done-criteria

- <a command, a test or a check of a file that fails when the step is skipped>
- `bun run verify:<area>` <only when it touches a kill-condition row>

When all of them hold, commit and report as `.agents/skills/steps/references/child.md` says.
```
