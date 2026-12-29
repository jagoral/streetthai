# Panels

One reviewer per bullet. Paste the bullet into its brief as the lens. Leave out a lens that has nothing to judge. The bar is 8.5 average and 8.0 floor unless a panel says otherwise.

## API or module

Shape: rivals when the shape is open, by the [codebase-design](../../codebase-design/SKILL.md) skill, which also sets the jobs. Every rival solves every job in code. These reviewers may know the repo.

- **Caller:** writes the code for each job from the signatures alone. Blocks on code that comes out wrong, and on a helper they had to write themselves.
- **Cold reader:** new every round. Gets the jobs, paths and signatures pasted into the message and opens no file. A wrong guess about what a name does, returns or refuses is a blocker.
- **Maintainer:** repairs a bug here next month and adds the next variant. Blocks when one addition touches a caller or several places.
- **Architect:** `AGENTS.md`, the ADRs and chapters for this area, and how neighbouring packages do it. Blocks on a second way to do something, and on leaving an ADR without a reason.
- **Adversary:** edge values, no signal, a lost answer, two tabs, two devices, a payment that arrives twice. Blocks on a wrong call that compiles.

## Screen or flow

Clean judges, except Fit. They get full-length pictures of every state, phone at 360 px and desktop, light and dark. A panel's yes is not the owner's yes for a new screen.

- **Newcomer:** just landed in Bangkok, speaks no Thai, has never seen the app. What is this, what would you tap first, and what do you expect to happen? Blocks when the first guess is wrong.
- **Learner on day five:** stands at a noisy food stall with one hand free. Do they find what they need in a few seconds? Blocks on a lost place, a control they can't explain, and anything they must read twice.
- **Product designer:** does the most important thing win, is there one main action, and is anything said twice or too packed? Compares with the best apps of today. Blocks on a dated or generic look, and on a simpler design that does the same job.
- **Accessibility:** contrast in both themes, target size, focus, meaning carried by colour alone, reduced motion, large text.
- **Fit** (with notes, so advice only): [ADR-0006](../../../../docs/adr/0006-one-focus-per-screen.md), the tokens in `packages/ui/lib/design-tokens.ts`, chapter 07 in `internal-docs/product-vision/`, the Paper frame, and the screens that solve the same thing.

## Copy for learners

Clean judges, except Terms. Show the words in their place on the screen, not in a list.

- **Beginner whose first language is not English:** says in their own words what each line means and what happens after a tap. Blocks on a wrong reading.
- **Editor of language books:** full short sentences, exact terms, one rule at a time. Blocks on slogans, jokes, half sentences and one thing under two names.
- **Paying customer:** for prices, the free trial and limits. What do I pay, when, and how do I stop? Blocks on a surprise.
- **Terms** (with notes, so advice only): `GLOSSARY.md` and the words of neighbouring screens.

## Thai and culture

Never for a line on allergies: AI does not approve those. A line on health, medicine or danger needs an official source first. Learner-facing Thai changes only through the content pipeline ([ADR-0009](../../../../docs/adr/0009-ai-generated-content-and-preview-audio.md)), so this panel judges and never patches.

Reviewers need the repo's guides, so their scores count with notes. Use Claude and at least one model of another company, and let none see another's answer. If the other model can't be reached, the panel is not complete.

- **Blind back-translator:** gets only the Thai and says what it means, who would say it to whom, and how polite it is. Blocks when that differs from the intended meaning.
- **Everyday Thai:** is this the shortest respectful line a person in Bangkok really says at this moment? Blocks on textbook Thai and on a wrong particle or pronoun.
- **Sound Spelling:** every syllable, vowel length and tone against [chapter 06](../../../../internal-docs/product-vision/06-thai-phonetics-and-tone-system.md).
- **Culture:** is the note true, useful and respectful? Needs a source for each fact and blocks without one.

Models that agree are evidence for testers. They don't replace the native read that a live build needs.

## Content or word list

Clean judges for the first two. They get the whole list in the order a learner meets it.

- **Learner in the first week:** which five would you use today, and which would you never use? "What is odd here?" Blocks on an order that makes no sense, such as building numbers before numbers.
- **Resident of two years in Thailand:** what does a newcomer need that is missing, and what is here only because it was easy to write?
- **Teacher:** does each item build on the one before, and does anything use a word that comes later?
- **Data checker:** counts, duplicates, free or paid, and which Word Sets moved because a phrase moved.

Look at the full list yourself too before you call it done.

## Picture of a Topic, Word Set or dish

Bar 9.0 average, 8.5 floor. Clean judges. Follow [the drawing rules](../../../../tools/topic-art/README.md) first. Three different ideas drawn at once work better than a third round on one.

- **Newcomer without the title:** what is this? Asked at the smallest size in the app. A wrong name is a blocker.
- **Illustrator:** proportions, one large thing, clear at 44 px, in both themes.
- **Person who knows Thailand:** is the thing right in its details? Has seen real photos of it.
- **Set keeper:** sees all other pictures. Blocks on a second one with the same outline.

A picture with a person in it waits for the owner, whatever the score.

## Decision

Shape: rivals. Each is one page: what it does, what it costs, what it makes hard later, and the evidence.

- **Learner:** what do they gain or lose?
- **Implementer:** can it be built and tested with what `main` has? Names the hidden work.
- **Maintainer in a year:** the cost of changing it back, and what it blocks.
- **Simplicity:** does each new setting, special case or concept earn its place?
- **Adversary:** lost data, no signal, one person's progress in another's account, money taken wrongly.

## Ticket

Only for a draft with a hard decision. Otherwise one cold reader is enough.

- **Implementer** who did not write it: can they start tomorrow and ask nobody? Lists each phrase they had to guess.
- **Tester:** can every rule fail? Names the check that would show it.
- **Busy owner:** reads it for one minute between other threads. Blocks on what is repeated, inflated or left for the implementer to choose anyway. Never cuts a fact that a rule needs.

## Step map

One round, before any code. Only for a map with a PR that changes stored data, sync, sign-in, payments or content rules.

- **Reader of that PR:** does it hold only its risky change?
- **Coordinator:** is every "blocked by" a real code dependency, and can more steps run at once?
- **Fresh session** with one step only: can it build the step, and would its checks fail if the step were skipped?

## Skill or doc

- **Fresh agent, task read:** does two or three real jobs with only this file. Write the right result first. Blocks on a wrong action and on a path or command that doesn't exist.
- **Trimmer:** which lines would change nothing if they were gone, because a strong model knows them or another file says them?
- **Neighbours:** the skills and docs it points to. Blocks on two places that disagree.
- **Reader** for a page meant for people: one cold reader who says what they would do next.
