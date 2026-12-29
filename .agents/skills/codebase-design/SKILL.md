---
name: codebase-design
description: Design deep modules and prove their interface on real jobs with a fresh reader. Use when adding or changing a package's public API, an endpoint or a seam, when drafting a ticket's Public API, or when looking for parts of the code worth restructuring.
argument-hint: "[package | file | symbol | TOM-123 | audit | empty: the plan or diff in hand]"
user-invocable: false
---

<!-- Adapted from https://github.com/mattpocock/skills/blob/main/skills/engineering/codebase-design/SKILL.md -->

# Codebase design

Design **deep modules**: a lot of behaviour behind a small interface, at a clean seam, tested through that interface. Then prove that somebody who has never seen it uses it right on the first try. You can't judge that about your own design.

Looking for what to restructure, instead of designing one thing? Follow [the audit](references/audit.md).

## Terms

Other skills use these words with this meaning. Domain words come from `GLOSSARY.md`.

- **Module:** anything with an interface and an implementation, from a function to a package.
- **Interface:** everything a caller must know: the types, and also the order of calls, invariants, error modes, configuration and cost. A ticket's Public API lists the interfaces it adds.
- **Implementation:** what is inside.
- **Depth:** how much behaviour a caller gets for each thing they must learn. A **shallow** module has an interface nearly as complex as its inside. Lines of code don't measure it.
- **Leverage:** what callers get from depth. **Locality:** what maintainers get: a change, a bug and its check stay in one place.
- **Seam:** the place where a module's interface lives and where behaviour can be swapped without editing there. Say "boundary" only for the place that translates errors, below.
- **Port:** the interface at a seam to something outside, owned by the code that calls it and named in domain words (`ProgressStore`).
- **Adapter:** what fills a port (`drizzleProgressStore`, `memoryProgressStore`).

## Start from what is decided

Read these before you draw a shape, and give the same paths to every rival and reviewer:

| The change touches | Read |
|---|---|
| Any package | The layout rules in `AGENTS.md`, and the root entry files of the package and its neighbours |
| An endpoint or an error answer | [ADR-0005](../../../docs/adr/0005-elysia-api-layer.md) |
| Sign-in, sync, what a device stores | [ADR-0008](../../../docs/adr/0008-better-auth-and-rxdb-sync.md) |
| The Thailand Pass, payments | [ADR-0012](../../../docs/adr/0012-entitlements-and-paddle-checkout.md) |
| The content pipeline, recordings | [ADR-0009](../../../docs/adr/0009-ai-generated-content-and-preview-audio.md) |
| Tones, Sound Spelling | [Chapter 06](../../../internal-docs/product-vision/06-thai-phonetics-and-tone-system.md) |
| Flows, offline | [Chapter 07](../../../internal-docs/product-vision/07-ux-wireframes-and-core-flows.md) |
| The reading path | [Chapter 08](../../../internal-docs/product-vision/08-progressive-reading-path.md) |
| Decoding Thai, numerals, G2P | [Chapter 09](../../../internal-docs/product-vision/09-nlp-pipeline-and-qa-eval.md), [ADR-0010](../../../docs/adr/0010-typescript-g2p-trie-runtime.md) |

A design may leave one of these when the jobs below show why. Then update that page **in the same change** and name it in the `Decided:` line. A page that is wrong after your change is a defect of your change, because the next design starts from it.

## Principles

- **The deletion test.** Imagine the module gone. If the complexity goes too, it only passed calls through. If it comes back in every caller, the module earns its place.
- **The interface is the test surface.** A test that has to reach past it says that the shape is wrong.
- **One adapter is a guess, two make a seam real.** The second is usually the in-memory one that the tests use.
- **Pass in what varies:** stores, clocks, id makers and payment services come in as parameters. That is how this repo tests without module mocks.
- **Make the obvious call the right one.** Three or more parameters become one object. Alternatives are a union on one field. A normal absence is a value, and a failure is a named error.
- **One verb, one promise.** Follow what the neighbouring exports do before you add a new verb. In `packages/api`, for example, a `create...` function builds something from its adapters.

## Error modes are part of the interface

- **Named error classes in `packages/*`.** Each expected failure, on the server and on the device, is its own `Error` subclass with a plain English message, and a hint how to recover where that helps. Business logic writes no text for callers inline and picks no HTTP status. The lint rule `no-bare-error` refuses a bare `Error`.
- **One translator at each boundary, no `try/catch` in each handler.** `toApiError` in `packages/api/lib/errors.ts` does it for HTTP. Anything it does not know becomes `internal`, and the `cause` stays on the server for the logs.
- **Codes are a closed list.** Error codes are one `as const` list, and the table of HTTP statuses is checked against it with `satisfies`. Every HTTP error answers `{ error: { code, message, issues } }`, with `issues` always an array. The client parses it with Zod and refuses an answer whose status and code disagree.
- **The screen reads `code` and `issues`, never `message`.** The message is for logs. Learners see the app's own copy.
- **A refusal gives nothing away.** Somebody else's record answers the same `not-found` as a missing one.
- **Let the database decide.** Don't read first to check that something is unique or still in the right state. Let the constraint fail, and turn the driver's error into a named one before it leaves the adapter.

## Prove it on real jobs

Do this on the plan, before code exists. Do it again on the diff when the interface changed since.

1. **Write the jobs,** in the words of the domain and without the names from your design:
   - **use:** the call each kind of caller makes;
   - **break:** an edge value, a missing record, no signal, an answer that got lost;
   - **extend:** the next variant or field that the ticket already expects.
   For code that exists, take them from `git log`: its last features and its last fixes.
2. **Write the right answer** for each job first: the code, what it returns, how it fails and which files change. Keep it to yourself. If the answer is long, the interface has already failed.
3. **Give it to one fresh subagent.** Paste the jobs, the file paths and the signatures without bodies into the message. Tell it to open no file, to write the code for each job, and to say what each name does, returns and refuses.
4. **Repair each miss at its kind:**
   - *Wrong code they were sure of:* change the type, so it does not compile. A new name is not enough.
   - *Looked in the wrong file or for another name:* the place and the word they tried are your first candidates.
   - *Right code with a helper of their own:* that work belongs behind the interface.
   - *One addition that changes callers or several places:* move the seam.
   - *Right, but they would check it first:* one type or one sentence in the doc comment.
5. **A name that a reader got wrong never comes back.** Record it in the `Decided:` line, with how it was misread.

**When the shape is open,** one reader is not enough. That is so for a new package or endpoint, a restructuring, or a miss that a type or a name can't repair. Run the [expert-loop](../expert-loop/SKILL.md) skill with its API panel and three rivals: the smallest interface, the most common caller made trivial, and the easiest to extend. For existing code, today's interface is a rival too, so a change has to beat it. [Deepening](references/deepening.md) says how a rival places its seams and tests.

## Give it back

The interface goes into the ticket's Public API or into the PR, as a TypeScript block with one real call. With it go the `Decided:` line, the pages you updated and, for a new domain word, its entry in `GLOSSARY.md` by the [domain-modeling](../domain-modeling/SKILL.md) skill. When another skill or thread asked for the design, it gets the result. Otherwise the owner does.
