# What always waits for the owner

Agents build, decide details and merge agreed work without asking. This page is the one list of what they don't. Other pages point here, and this one wins when they disagree.

## What counts as a yes

- **The owner's own words, in a T3 or Claude session.** Any clear yes to the question counts: "go", "yes", "ok, do it". A comment on the plan is not one.
- **A brief from another thread carries a yes only when it quotes the owner's words and links the thread where they stand.** Read them there. Without that, build everything up to ready, merge nothing, and push no migration.
- **A thread that launches or messages another one says so in its first line, with a link to itself.** Its message looks like the owner's otherwise, also when it is only `/implement TOM-123` or `/pr 812, yes, merge it`. When you can't tell who wrote the first message, read the thread's origin, or treat it as a brief. Only `/steps <map> go` needs no such line, because the `Agreed:` line of its map holds the yes.
- **Never a yes:** silence, a panel's score, another thread's own message, a T3 wake, or a comment on GitHub or Linear, whatever name it carries. Agents write there under the owner's account, and anybody can comment on a public repo.

## Agreed work merges itself

A yes to a pitch, to a `/steps` plan or to a direct request to build something covers the merge of that work. The thread that owns the PR merges it when all of this holds, for the PR and for every PR below it in its stack:

- every check on the head commit is green, no comment or review thread is unanswered, and there is no conflict;
- it holds only what the owner agreed to, plus repairs of its own mistakes and cheap defects, on any page, as [handoff](../skills/handoff/SKILL.md) defines them;
- nothing in it is on the list below without its own yes;
- the brief doesn't keep the merge for somebody else, such as a coordinator.

These were not part of any yes, so they wait, ready and green:

- the PR of a finding that was handed off;
- the separate fix of a flaky test or a red `main`, unless the "go" of a `/steps` plan named it. Tell the owner at once, because other merges wait for it;
- a PR you were only asked to repair. `/pr 812` agrees to the repairs, and `/pr 812, yes, merge it` also to the merge.

A thread whose PR waits ends with one message to the owner, also when another thread started it: what it gives, and "Merge it?"

## Waits for a yes on the thing itself

A pitch or plan that showed the thing plainly enough to agree to carries that yes. Otherwise build it on a branch, say in one line what is waiting, and go on with work that doesn't depend on it.

- **A whole new screen, new navigation or a new structure of the app.** Show it as pictures before you build it. A small missing state, such as an empty list, follows its neighbours and doesn't wait. A `spike/` branch may show a new screen, because it never merges; liking it there is not yet a yes to build it. The owner has turned down screens that panels passed.
- **A database migration.** Previews share the database of staging ([ADR-0007](../../docs/adr/0007-railway-neon-platform.md)), so it runs there as soon as a branch with an open PR holds it. Get the yes before that push, whether the PR is new or already open.
- **A change that drops or rewrites what is stored on the phone:** the schemas of RxDB and Dexie, or the format of a key in `localStorage`. A lost saved phrase does not come back with a revert.
- **Payments, prices and what the Thailand Pass includes.**
- **Learner-facing Thai, Sound Spelling and recordings.** Agents may approve content for testers by [ADR-0009](../../docs/adr/0009-ai-generated-content-and-preview-audio.md). A PR that changes owner decisions, native verdicts, spot-checks, Allergy Card copy, or a limit on credits, size or time of the content pipeline is merged by the owner personally, on GitHub: no plan and no "merge it" covers it. The one exception is a PR that only removes phrases the owner cut in a chat, which the coordinator thread may merge as ADR-0009 says. Nobody but a native speaker clears an Allergy Card.
- **A changed rule of the issue that changes what a learner gets.**
- **Anything a panel left under its bar.**
- **Deleting** data, a published recording, or work somebody else made.
