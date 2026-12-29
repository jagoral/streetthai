# Writing a rule per surface

Draft in the style of the target surface before you propose. One rule, one surface.

## OXLint rule (`tools/oxlint/`)

1. One rule per file in `tools/oxlint/rules/<rule>.ts`, registered in `tools/oxlint/index.ts`. Follow the shape of `no-bare-error.ts`.
2. Enable it as `"streetthai/<rule>": "error"` in `packages/config/oxlintrc.json`, which every workspace extends. Narrow it with `overrides` there.
3. Test it with `RuleTester` in `tools/oxlint/tests/<rule>.node.test.ts`: one violating case and one clean case for each branch.
4. The message says what to do instead. It is the only documentation the rule gets.

A banned import or property needs no rule file: extend `eslint/no-restricted-imports` or `eslint/no-restricted-properties` in the same config. When `AGENTS.md` still states the rule with an `[enforced-by: ...]` tag for it, delete that text in the same PR.

## `dependency-cruiser` rule

For the import graph, layers, cycles and package boundaries. `AGENTS.md` still tags the config as backlog. Until it exists, the first rule brings the config and its script with it, as a change of its own. Use `severity: "error"` and a `comment` that names what to import instead.

## Invariant or property test

Put it in the `tests/` of the package that owns the behavior, or in the root `tests/` when it covers the whole repo. The suffix decides the runner (`AGENTS.md`, Layout & test routing). The title states the invariant in plain English, and a failure names the offender. For a kill-condition, follow the [formal-verify](../../formal-verify/SKILL.md) skill.

## Existing skill

Read the whole skill first. Put the rule under the heading that owns the idea, next to what it belongs with, never at the end. It pays for its own space: cut what it replaces. Detail that only some branches need goes into the `references/` of the skill, with a line in `SKILL.md` that says when to read it.

## `AGENTS.md`

One bullet with the positive behavior and at most one clause of why, next to related bullets. A second sentence or a code block means that it belongs in a check or a skill. Every session pays for this file, so look for a line to cut when you add one. The `AGENTS.md` of a package (`packages/<name>/AGENTS.md`) repeats nothing from the root.
