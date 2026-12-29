---
name: spike
description: "Not sure an idea can work, or nobody can judge it without trying it? Builds a rough version on a branch that is never merged, shows it, and turns what it taught into a plan."
argument-hint: "[idea | TOM-123]"
---

# Spike

Build first, plan after. What you learn is the product. The code is evidence: pushed, linked and never merged.

## 1. Questions first

Write one to three questions, each with what changes when the answer is no. Take them from the issue when there is one. Start with the question most likely to kill the idea, because a no there saves all the rest. Tell the owner the questions and what they will be able to try, then start without waiting.

## 2. Build rough

- **Branch `spike/<slug>` from fresh `origin/main`,** in a worktree of its own. When this thread already has a clean worktree, use that. With an issue, move it to `In Progress`.
- Build the thinnest thing that runs end to end. Leave out tests, polish and review, and fake whatever no question asks about.
- **Rough code, real design.** People judge an idea by its screen, so a bare page gets a good idea rejected. Follow the Paper frames. Where they don't show a screen that people will judge, design it from its neighbours with the design skills that fit, and settle it with the [expert-loop](../expert-loop/SKILL.md) skill before you show it. A page only you use needs none of this.
- Keep `SPIKE.md` at the root of the branch. Add a row the moment you learn something, surprises included:

| Question | What we believed | What happened | How we know |
|---|---|---|---|

"How we know" is a command with its output, a measurement or a screenshot. An AI can't hear, so a question about sound stays open until a person has listened.

### What still holds on rough code

- **The branch is public the moment you push it.** No secrets, personal data, prices under discussion or private links, in the code or in `SPIKE.md`.
- **Never open a PR from it, not even a draft.** A preview uses the database of staging, so its migration would run there.
- **Write to no shared environment:** not staging, a shared Neon branch, R2 or live Paddle. Use a throwaway Postgres on this computer or PGlite, and check where `DATABASE_URL` points before you start the server.
- **Write no Thai for learners by hand,** Sound Spelling and Allergy Cards included. Use phrases and recordings that are already in `src/content/`. If the idea needs new ones, show a gap marked "Thai comes here".

## 3. Show it

Give the owner something to try on one screen: the address and what to tap, plus a recording or screenshots, because they are often on a phone and can't open an address on this computer. Beside it, say what surprised you and what that changes. When another thread started you, it gets this message.

Iterate on what they say. The idea itself may change, so update the questions. Stop when each has an answer. "This doesn't work, and here is why" is a good result.

Liking a spike is not yet a yes to build it. That comes with the pitch.

## 4. Clean up

Do this also when the idea is dead:

1. Close the table: each question has its answer and evidence, or says what is still open.
2. Commit and push the branch. It stays until the last issue that links it is done.
3. Put the answers and the branch link into the issue that started it. If the idea is dead, recommend closing the issue. Otherwise move it back to `Backlog` until it is planned.
4. When the owner is done trying it, stop the servers and drop the database you started. Stop only process numbers you noted yourself, because other threads run the same programs. Remove a worktree you made with `git worktree remove <path>`, without `--force`. Leave the one T3 Code made for the thread.

## 5. Plan it

When the owner wants it built, stay in this session and follow [ticket](../ticket/SKILL.md) from its step 1. The spike did most of the homework. What is left:

- **Design the API again** with the [codebase-design](../codebase-design/SKILL.md) skill, with the spike's version as one of the rivals. It worked once, which doesn't make it a design.
- **Pitch once,** with one line on what the spike proved, and the open question as the biggest risk. Now you know where the work comes apart, so propose as few issues as it allows, often one. The idea issue becomes the first of them.
- **Each issue stands without the branch.** What you learnt goes in as "Settled by spike" with its evidence, a trap you fell into becomes a rule, and a screen you designed goes in as pictures. Say that Paper doesn't have it yet.

Close with what the owner can answer: "plan it" (`/ticket`, here), "change this and show me again", or "drop it". Once the issues exist, use the closing line of the ticket skill.
