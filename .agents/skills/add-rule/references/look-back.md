# Look back over a session

<!-- Started from https://github.com/mattpocock/skills/blob/main/skills/engineering/retro/SKILL.md -->

The goal is a better environment for the next session, not a verdict on this one.

## 1. Read what happened

Use the session the owner names, else this one. Read the record, not your memory of it: a T3 Code thread with `t3_thread_read`, or a Claude Code transcript at `${CLAUDE_CONFIG_DIR:-~/.claude}/projects/<repo path with every other character as a hyphen>/<session id>.jsonl`, with the transcripts of its subagents in the folder beside it.

Mark each moment where work was lost: the owner corrected something, the same thing was tried twice, a search took long, a check failed late, or a message had to be explained.

## 2. Ask what would have prevented it

| What went wrong | Look for |
|---|---|
| A mistake a machine could see | A check. Read `package.json` and `.github/workflows/` first: a check that exists but isn't wired up is the finding |
| A bug that reached the owner | The cheapest guard that would have caught it earlier |
| The agent followed a wrong or old rule | The line to correct or delete, and its copies |
| The agent broke a right rule | Why it wasn't seen: buried, too vague, or in a file that was not open at that moment |
| A long search for a file or a fact | One pointer, in the place where the search started |
| A fact nobody could get at: a log, a service, a decision | The access, or the ADR that should have held it |
| Slow or costly tool calls | A script, a narrower command, or a smaller result |
| A question the owner shouldn't have been asked | The [ask filter](../../../shared/pitch.md), and which of its three tests failed |
| Instructions nobody needed | Lines to delete |

One bad moment is an incident. Propose a rule for it only when it will come back, or when once is already too often, as with a kill-condition.

## 3. Propose

Hold each candidate against "A good rule" in [SKILL.md](../SKILL.md), and drop what fails. Send at most five, the costliest problem first. For each one give the moment it comes from, the surface and the final wording, so that a yes is the only confirmation you need. When nothing is worth changing, say so.

Write nothing before the yes. An accepted rule goes to "Write" in [SKILL.md](../SKILL.md). Make any other accepted change, such as a deleted line or a CI step, directly.
