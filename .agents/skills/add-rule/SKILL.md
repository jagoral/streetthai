---
name: add-rule
description: Agents should always or never do something, or they follow a rule that is wrong. Add, change or delete the rule in the one place where it works, or look back over a session for what to improve.
argument-hint: '[the rule, or "look back" with a session or what went wrong]'
disable-model-invocation: true
---

<!-- Repo's version of https://github.com/EveryInc/compound-engineering-plugin/tree/main/skills/ce-compound skill -->

With no rule in the argument, or when asked to look back over a session, start with [references/look-back.md](references/look-back.md). It finds the candidates, and each one the owner accepts comes back here.

Otherwise classify the rule, propose one surface, get a yes, and write it there. A rule lives in exactly one place.

The rule is the owner's decision. When its purpose or scope is unclear, settle that with them first. You gather facts, classify and draft. When another thread's brief started you, send it the proposal and write nothing until the owner's yes reaches you.

## A good rule

A rule is an opinion the model cannot deduce on its own: a project decision, a trap in the domain, a constraint the code doesn't show. Every draft, for any surface, passes these criteria:

- **Changes behavior.** The no-op test: would the model already do this without the rule? A rule that fails it costs context and says nothing.
- **States the positive.** Name the behavior you want ("inject clocks through the seam"). Keep a prohibition only when no positive wording exists, and say what to do instead.
- **One behavior, checkable.** A diff shows whether it was followed. An example beats an adjective.
- **Carries its why** when the reason isn't obvious, in one clause. A visible reason transfers to new cases, and a bare command gets applied literally.
- **As short as its surface allows.** Every word is paid for on every future turn. A rule that needs paragraphs is a topic for a skill.

Other skills point to this section instead of restating it.

## Change or delete a rule

A wrong rule does more harm than a missing one, because agents follow it. Find every place that states it, with a search over the surfaces below.

- **Outdated or wrong:** correct it where it lives. Fix or delete each copy you found.
- **No longer needed, or a no-op:** delete it. Deleting is as good a result as adding.
- **Broken by agents although it is right:** the wording is not the problem. Move it to a check, or to the skill that is open when it matters.
- **A lint rule, a test or a formal check that is in the way:** it stays unless the owner says in their own words that the behavior it protects is no longer wanted. Making code pass is never the reason.

Then go to "Propose and confirm" with the old and the new wording side by side.

## Classify a new rule

Walk down in order. The first match wins, and a check always beats prose.

1. **Fails the no-op test.** No surface. Say why and stop.
2. **Already enforced** by types, lint, a test, a runtime error or a formal check. No surface: the error message is the rule.
3. **Private:** prices under discussion, people, plans. This repo is public, so it goes to Linear, by [linear.md](../../shared/linear.md).
4. **Checkable over source code.** An OXLint rule in `tools/oxlint/rules/`.
5. **Checkable over imports or package boundaries.** A `dependency-cruiser` rule.
6. **Checkable over behavior, content or files.** An invariant test, a property test, or a check by the `formal-verify` skill.
7. **Belongs to a topic that a skill owns.** Edit that skill.
8. **A big topic with no home,** which no check can hold. A new skill, but only after [references/writing-a-skill.md](references/writing-a-skill.md) agrees.
9. **One line that no check can hold.** The `AGENTS.md` of the package when it applies only there, else the one at the root.

Agent memory is not a surface. Other threads and other tools cannot read it, and nobody reviews it.

Before you propose, search all of these surfaces for the same rule or one that collides with it. A broader rule that already covers it means "no surface". For a collision, show the owner both rules.

## Propose and confirm

Draft in the style of the surface, by [references/surfaces.md](references/surfaces.md). In one message, show the wording, the surface, one line on why this one, and the runner-up when it is close. Wait for the yes.

## Write

Write it to the confirmed surface only. If the owner picked another surface, redraft first, because surfaces read differently. Prove an automated check: it fails on a violating fixture and stays quiet on the clean tree.

Name the file you wrote. The change goes into the PR that is open when it belongs to that work, else into a small one of its own through the `pr` skill, in this same session.
