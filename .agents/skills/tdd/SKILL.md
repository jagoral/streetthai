---
name: tdd
description: "Build test-first, and judge whether a test is worth keeping. Use when building behaviour or fixing a bug, and when writing or reviewing any test file."
user-invocable: false
---

# Test-driven development

Work in **vertical slices:** one failing test, the code that turns it green, then the next. Tests written in bulk before the code check the behaviour you imagined. Refactor only on green.

## Where to test

Test at the public interface: an entry file of a package, a route, a screen as a learner uses it. The ticket's rules, its Public API and the recorded decisions say which one. When they leave it open, choose it yourself with [codebase-design](../codebase-design/SKILL.md) and record the choice as a `Decided:` line. Don't wait for a confirmation.

"Layout & test routing" in `AGENTS.md` says which runner a file name picks and how much time each suite has. Take the cheapest runner that can fail for the bug you fear: `bun test` before a browser, a browser before `e2e`.

## What makes it good

- Its title says what the system does, in the words of `GLOSSARY.md`.
- It checks the outcome where a caller sees it. Read a saved phrase back through the interface, not with a query of your own.
- The expected value comes from somewhere else than the code: a literal, an example of the ticket, the spec. An assertion that computes its answer the way the code does can never disagree with it.
- Fakes come in through parameters and stand only for what lies outside the system: a vendor, the clock, the network. Module mocks are banned here. Never assert on call counts or their order.
- It breaks when the behaviour breaks and survives a refactor.
- **On a landing page or another marketing page it survives a redesign too.** Test the links, the price and other numbers, Start, the keyboard, and the silence until somebody asks for sound. Check the look and the movement by eye, because the next redesign throws such tests away.

## Testing failure modes

- **Test the failures that the seam owns,** not only the happy path. Assert the error class, its `code` and its `issues`, never its prose.
- **Plant a collision, don't fake it.** For a duplicate or a conflicting state, write the conflicting row with a fixture helper, and let the real constraint fire and be translated at the adapter.
- **Cover every error code.** Loop over `apiErrorCodes`, or type a sample map with `satisfies Record<ApiErrorCode, ...>`, so that a new code without a status or a sample fails the typecheck or the test.

## Traps of the runner

- **Run one file** with `bun test <path>`, or `bun x vitest run --project <node | browser> <path>`. Never use plain `bun <path>`, for the reason `AGENTS.md` gives.
- **`toMatchObject` in `bun test` 1.4.5 passes for two different dates.** Use `toEqual`, or compare them as text.
- **Repeat a press with `pressButton`** (`apps/web/tests/screen-checks.ts`). The first use of a control in a file stays a real click. After a press wait for the next page itself, not only for its address.
- **Allow 1 to 2 px where text widths decide,** because Linux in CI draws text at other widths than a Mac.
- **Look for the old words before you push a change of text:** they stand in `apps/web/tests`, `e2e` and chapter 07.
