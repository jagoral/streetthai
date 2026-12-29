# The pitch

One message that gives the owner and you the same picture before any detail exists. There is always one, also when nothing is open, because it is about a shared understanding and not about questions. The owner reads it between several other threads, so it works cold and invites them to push back.

## Shape

At most one screen, about 200 words beside the sketch. Small work takes five lines. Leave out every part that has nothing to say.

```markdown
**{What it is, in product words}** · pitch · needs: {your yes | your yes and one answer}

{The problem, in one sentence, as the learner meets it.}

{A sketch, a before and after, or a real example: what they see first, and what they do next.}

**Smallest useful version:** {the least that solves that sentence} · {small | medium | large}
**On top, each can go:**
- {part}: {what the learner gains} · {size} · {keep or cut, and why}

**How:** {the approach, in at most three short sentences}
**New API:** {the call as its caller writes it, one to five lines; the pattern of ours it follows, or why it leaves it}
**Instead of:** {the strongest other way, and why not}
**Hard to undo:** {each choice on stored data, sync, payments, content or a public API, with the option it beat; for a migration, what it does to the data that is there}
**Not in it:** {what one would expect to find, and will not}
**Biggest risk:** {what could prove this wrong}

{At most three questions that pass the ask filter, each with your pick and the best case for the other answer.}

Issue: {kind, label, priority}

**Does this match your picture?** {What a yes does.} {What still waits for you, and why.}
```

- **Show what the learner meets first:** which view opens, what is preselected, what is empty. Wrong defaults are what the owner most often corrects, and nobody asks about them.
- **Everything beyond the smallest version earns its place,** also when the session already settled on it. Ask whether something the app has today does the job.
- **Say what a yes does, as it is:** "A yes files the issue. `/implement` then builds and merges it without asking again." For an idea: "A yes files the idea, and nothing is built." For work in this session: "A yes builds and merges it." The owner must never agree to a merge without knowing it, or wait for a build that nobody started.
- **Say what is hard to undo even when you are sure.** A confident wrong choice never becomes a question, so this line is where the owner catches it.
- **Say when a panel missed its bar:** the score, and what it still disagrees on, as the biggest risk.
- No edge cases, file paths, rule ids or bare issue keys. Write "the sync issue", with the key as its link.

Then talk for as long as the owner likes. When the picture changes, send the lines that changed, not the whole pitch.

## The ask filter

Ask the owner only when all three hold:

1. **Two answers are really good.** You can argue for the one you don't recommend, and mean it.
2. **Only they know.** It turns on product direction, taste, scope, timing or a promise to somebody. The code, an experiment or a panel cannot settle it.
3. **It changes the picture:** what a learner can do, what is in or out, or the approach.

Settle everything else yourself, in this order: read the code, the ADRs and the earlier decisions; try it in a small experiment; run the [expert-loop](../skills/expert-loop/SKILL.md) skill when it is hard to undo or has no clear winner. Record the choice with its reason.

The filter is for decisions. Permission is separate. [What always waits for the owner](owner-decides.md) says what never goes ahead without their yes.
