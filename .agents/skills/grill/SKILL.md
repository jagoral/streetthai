---
name: grill
description: "Have a raw idea, or a plan you want challenged? Asks whether to build it at all, sketches two or three ways, then questions the plan until nothing important is assumed. Use for \"grill me\" and \"is this a good idea?\"."
argument-hint: "[idea | plan | TOM-123]"
---

# Grill

Question the owner until you both see the same thing. A raw idea starts with "Shape the idea". A plan, a decision or an issue goes straight to "Question the plan".

## Shape the idea

Questions about an idea nobody has seen only get guesses, so first give the owner something to react to. Look up what the app, the ADRs and Linear already have, then send one screen:

1. **Should we build it at all?** Name the problem in one sentence, as the learner meets it. Say when something in the app already solves it, or a much smaller change would. Recommend dropping it when that is your honest answer.
2. **Two or three ways to do it,** which differ in what the learner does and not in details. Each gets a rough sketch, what it is good at and what it costs. Send one way when only one makes sense, and say why.
3. **Your pick,** and what would make you choose another.

Close by asking which way fits, or what all of them miss. After "a mix" or "none of these", send the changed sketch, not the whole message again.

**A sketch is thrown away.** Draw boxes and arrows in a text block in the chat, never a file. It shows what is there and what happens next, not how it looks. Looks are settled in Paper, and an idea nobody can judge without trying it goes to `/spike`.

## Question the plan

Work in rounds. Each round holds the decisions you can ask about now. One that depends on an open answer waits for a later round.

1. **Settle what you can.** Facts are your job, never the owner's. Sort the decisions with the ask filter in [pitch.md](../../shared/pitch.md), and say in one line each what you settled yourself. When a question is hard to undo and has no clear winner, run the [expert-loop](../expert-loop/SKILL.md) skill first and bring the winner with its score.
2. **Open with where the plan stands,** in two or three sentences or a sketch, because the owner comes back from another thread.
3. **Ask at most four questions,** the ones that change the most first. Each has your pick and the best case for the other answer. Use the question dialog when the session has one. Otherwise number the questions and letter the options, so that "1 yes, 2 b" from a phone answers the whole round. No answer to a question means it is still open, not a yes.
4. **Follow the answer through.** It can close later questions, open new ones, or break something already settled. Say so when it does.

Try the plan on real cases: a learner at a stall without signal, a second phone, a Thailand Pass that just ended, the longest Thai phrase we have.

When another thread started you, put the same questions to that thread. It is not the owner, so a decision only the owner can take stays open until their words come back.

## Words and decisions

Use the [domain-modeling](../domain-modeling/SKILL.md) skill as you go. When the owner uses another word for a term in `GLOSSARY.md`, answer what they meant and name our term once, kindly: "we call that a **Word Set**". When a term or a design decision is settled, write it into `GLOSSARY.md` or an ADR at once.

These files are public. Business facts and prices still under discussion go to Linear.

The edits ship with the work when you build it in this session. Otherwise put their exact text under Decisions in the issue, because a new session starts from `main` and won't see them.

## Close

You are done when no branch of the plan is silently assumed. Close with the [pitch](../../shared/pitch.md) of what came out, so that one yes agrees to the whole picture and `/ticket` doesn't ask again. Add below it, in one line each, what you settled yourself and what is still unknown. The last line names the next step, here in this session while the discussion is still in it: `/ticket`, `/implement` for a small change that needs no issue, or `/spike` when only a running version can answer what is left. Don't act on the plan before the yes.
