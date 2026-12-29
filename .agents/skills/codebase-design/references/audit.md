# Audit: what is worth restructuring

Find places where a shallow module could become a deep one, and pick the best. The audit changes no code.

## 1. Choose where to look

Take the area you were given. Otherwise look where the code changes most, because a deeper module only pays when somebody works on it again:

```bash
git log --since="6 weeks ago" --name-only --format= -- apps packages | cut -d/ -f1-5 | sort | uniq -c | sort -rn | head -20
```

Leave out data folders such as `packages/content-pipeline/lib/data`. Read `GLOSSARY.md` and the ADRs for the area, so you don't propose again what was already turned down.

## 2. Walk through it

Send one fresh subagent to read the area, and ask where it got stuck:

- One idea needs many small files open at once.
- An interface is nearly as complex as what is behind it.
- Pure functions were taken out so they can be tested, and the bugs are in how they are called.
- Two modules know each other's insides.
- The last fixes in `git log` touched several places for one cause.
- Something is untested, or hard to test through its interface.

Apply the deletion test to each suspect. Check the claims in the code yourself.

## 3. Show the candidates

At most five, strongest first, in your message. When a drawing explains more, write a local page under `.scratch/` and give its path. For each:

- **Where:** the files, and the domain word for what they do together.
- **What it costs today:** a real change or bug from `git log` that was harder because of it.
- **What would change,** in plain words with a small before and after. No interface yet.
- **What gets better** for callers, maintainers and tests.
- **How sure:** strong, worth a look, or a guess.

If one goes against an ADR, say which and why it is worth opening again. Leave it out when the reason is only theory. End with the one you would do first. "Nothing is worth it now" is a good result.

## 4. Go on with one

The audit is not a yes to a restructuring. Whoever asked for it picks. Then:

- a change inside one package that keeps its public API: design it with [codebase-design](../SKILL.md), then use [implement](../../implement/SKILL.md);
- anything larger: suggest `/ticket` to the owner;
- turned down for a reason that will still be true next year: offer to record it in the ADR for that area, so the next audit doesn't bring it back.
