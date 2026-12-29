# Writing a skill here

## Should it exist?

Most new skills are a reference file in an old one. Add a skill only when both hold:

1. **A real session went wrong without it,** or the owner typed the same long prompt again and again. An idea of what could help is not enough.
2. **The skills we have cannot do it together.** A variant of a job goes into the `references/` of the skill that owns the job, with one line in its `SKILL.md` that says when to read it.

Don't add one of these. Each costs more than it gives:

- a skill that only lists or routes to other skills, because [How we work](../../../../internal-docs/how-we-work.md) shows the main path;
- a skill that teaches what the model knows, such as how to write a good commit message;
- a skill for a rule that a check can hold;
- a second skill for a neighbour's sentence, because then the agent picks one at random.

## Who starts it

| Who | Front matter | For |
|---|---|---|
| The owner and agents | no flag | A step of the main path that an agent may also begin |
| Only the owner | `disable-model-invocation: true` | A step that needs their decision to begin. Its description costs no context, and no other skill can start it |
| Only agents | `user-invocable: false` | A discipline or a tool. It is out of the `/` menu, and the owner can still ask for it in words |

Never set both flags, because then nobody can start it. The menu holds at most 12 skills, so a new one there replaces another. `tests/agent-skills.test.ts` holds both rules, and it also checks names, description length and links.

## The description

At most 45 words. The first sentence is the owner's situation and what they get. Then come the distinct situations that should start it, in the words people type. Synonyms for one situation are one trigger. Name the neighbour when both could claim the same sentence.

## The body

- **Write only what a strong model can't know:** our decisions, our traps, our commands, our bar. Hold each sentence against "A good rule" in [SKILL.md](../SKILL.md), and delete the ones that fail whole.
- **End each step with a sign that it is done,** one that can be checked. "Every changed screen has a picture" works, and "review the screens" does not.
- **A gate stays in `SKILL.md`.** A gate in a reference is a gate that gets skipped.
- **Push down what only some runs need** into `references/`, one level deep. The line that points there says when to read it.
- **For judgement, name the practice and ask an open question.** A fixed number of ideas gives the same amount for small and big work.
- **Say each thing once.** Point to `.agents/shared/`, `AGENTS.md` or the skill that owns it.
- **It works from another thread too.** Say who gets the result: the thread that started it, else the owner. A skill in the menu ends with the next command, and says whether it runs here or in a new session.
- **Results go into the message, a local file or the PR,** never into an Artifact, because only the owner's own prompt asks for one.
- **The repo is public:** no private names, prices or links.

Logic that is fragile or always the same becomes a TypeScript file in `scripts/`, run with Bun. Tell the agent to run it instead of describing it.

## Before you finish

1. Run it on a real task, in a fresh session that knows only the skill.
2. Send a few sentences that should start it, and a few that should start a neighbour, to fresh sessions. Fix the description when the wrong skill starts.
3. Run `bun test tests/agent-skills.test.ts`.
4. Search `AGENTS.md`, `.agents/` and `internal-docs/` for the skill's name, and correct each place that is no longer true. A change to a menu skill nearly always touches How we work.
5. For a skill taken from somebody else and then edited, remove its entry from `skills-lock.json`, or an update overwrites the edit.
