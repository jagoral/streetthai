---
name: expert-loop
description: Score work or a hard decision with independent experts, and improve it until it meets a bar. Use when the owner says "iterate until X/10", asks for experts, rivals or a council, or when a choice is hard to undo or has no clear winner.
argument-hint: "[work or decision] [until avg X, floor Y] [judged by ...]"
---

# Expert loop

Make the work, let independent experts score it, fix what they block on, and score again until the bar is met.

Makers never score their own work, and neither does anybody who shaped the brief.

## Is a loop worth it?

A loop with four reviewers and three rounds is twelve agent runs or more, plus the makers. Pick the cheapest step that answers the question:

| Situation | Do |
|---|---|
| An ADR, a chapter, the ticket, `AGENTS.md` or a neighbouring screen already answers it | Follow that. No panel. |
| The shape is settled and you only doubt whether it is clear: one more export beside its siblings, a page, a ticket without a hard decision | One cold reader, one time |
| You want to know where finished work stands | One round, no fixes |
| It is hard to undo, has no clear winner, or is a new public API, a screen no design shows, or new copy that many learners meet | The loop |

## 1. Pin the run

Write `<run>/STATE.md` before anything is made. `<run>` is `.scratch/expert-loop/<slug>/`. Keep it current every round, so a fresh session can go on.

- **Bar:** average 8.5, floor 8.0. New pictures of Topics, Word Sets and dishes: 9.0 and 8.5. The owner's own number wins, and a number alone means that average with a floor 0.5 lower. Only the owner lowers a bar, for one named piece.
- **Rounds:** at most 3 for one idea. The owner can set more.
- **Base:** the version the owner last approved. Build on nothing else.
- **Fixed:** the owner's decisions, the ticket's Rules and Decisions, `AGENTS.md` and facts. Reviewers don't argue with these, except with the one choice that this run decides.
- **Panel:** 3 to 6 lenses. [Panels](references/panels.md) has them ready for the usual work. Experts the owner names always join.
- **Shape:** refine, rivals, consult first, cold read, council or score once, from [shapes](references/shapes.md). A hard decision is rivals.
- **Result goes to:** the thread that started the run, else the owner.

```bash
sb() { python3 .agents/skills/expert-loop/scripts/scoreboard.py --file <run>/scores.json "$@"; }
sb init --avg 8.5 --floor 8 --max-rounds 3 --reason "started by implement, <date>"
```

## 2. Make

Use the cheapest medium that can be judged: an outline before prose, signatures before code, one screen before the flow. Give makers the outcome, the fixed list, the craft skills to load and the exact output path. Give them the problem and the data, not your own answer, or they hand it back to you.

## 3. Evidence

Run the checks that apply yourself, only on the files you touched, and record each one: `sb gate --round N --name <check> --result pass|fail`. A check counts only for the version it ran on, so run it again after each fix. Repair a failing check before you spend a round on reviewers.

Reviewers open the real work and never your summary. For a screen that means pictures of the whole page, phone and desktop, light and dark. Test something general, such as an API or a skill, on two or three cases.

## 4. Score

Give every reviewer [the brief](assets/brief.md) and one paragraph for its lens. Start them all in one message and keep their ids.

**Judges of visible work or copy start clean:** outside the repo, without our notes. An agent that starts inside the repo has `AGENTS.md` and the owner's earlier decisions loaded, so it knows what the screen is meant to say and can't be confused by it. [Clean judges](references/clean-judges.md) has the exact steps. Mark every score `clean` or `with notes`. Only clean scores go into `sb add`, and the others go into `STATE.md` as advice. Reviewers of Thai text, code and architecture need the repo, so theirs count.

**AI judges can't hear.** No score is proof that a recording, a tone or a sound effect is right. Use measurements and transcripts as checks, and say that a person still has to listen.

- **The same reviewers score every round.** Send them their own blockers with the fix for each. A new reviewer forgets the old blockers and brings new taste.
- **Cold readers are new every round** and see only the work. Record them under one name, `cold-reader`, or the first one's old score keeps the run open.

## 5. Triage

`sb add` each score. Then:

- **Verify** a claim before you rebuild on it.
- A **blocker** names what breaks, for whom, and a fix. Anything else is taste.
- **The owner outranks the panel.** When they turn down what it passed, quote them in the brief and score again.
- **A score at the bar with a real blocker is not at the bar.**
- **A blocker that comes back becomes a check.** Write it, and prove that it fails on the broken version.
- **Ideas outside the request** go into the report, not into the work.

## 6. Loop

Fix, raise the version, and run `sb status`. Its exit code decides:

- **0:** the bar is met. Make one-line repairs, run the checks again and delete stray drafts.
- **1:** next round. With rivals, `sb rank` first and `sb drop` the weakest.
- **1 with `PLATEAU`, or 2:** polishing has stopped helping, so change the idea and not the details. `sb drop` this one and start a really different one as a new `--candidate` at round 1. You need no permission for that, and several teams may try different ideas at once.

Stop when new ideas no longer beat the best one. Then report the best version, its score and what the panel still disagrees on. It is under its bar, so it does not merge without the owner's word.

## 7. After the bar

Build the winner without asking when the work is small or the owner already agreed to it. What [always waits for the owner](../../shared/owner-decides.md) still waits, whatever the score.

- Record the choice as a `Decided:` line in the commit, or in the ticket's Decisions: the choice, the options it beat, and why.
- When the owner started the loop to choose between options, show at most five that passed, best first, with your pick.
- "I like it" from the owner is a yes to that version. The rounds go on until the bar unless they say stop.

**Report:** the outcome first, then `sb table`, what the panel changed, how many scores were clean, and what is left. In a PR, put the table under Evidence.
