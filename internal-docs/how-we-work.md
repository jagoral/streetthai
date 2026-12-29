# How we work

Claude Code writes the tickets, the code and the pull requests. You decide what gets built and whether it is right. Most work takes two commands, and what you agreed to merges itself once its checks are green.

```mermaid
flowchart LR
    vague["A vague idea"] -->|"/grill"| idea["You know what you want"]
    idea -->|"/ticket"| ticket["An issue in Linear"]
    ticket -->|"/implement"| merged["Merged, or waiting for you"]
    ticket -->|"too big: /steps"| merged
```

## Start with the picture, not the details

When the idea is still rough, let Claude challenge it first:

> /grill I want learners to practise ordering with a friend

It says whether the idea is worth building, sketches two or three ways to do it, and then asks only what it can't settle itself. The sketches are thrown away.

It ends with a pitch, one screen that shows what you would get. After your yes, stay in the same session and type `/ticket`.

When you already know what you want, start with this instead:

> /ticket

You get the pitch right away. Push back until it matches your picture, because changing your mind costs nothing yet. The last line says what your yes covers, the merge included. Then Claude writes the full issue and settles the small cases itself.

## Then let it build

Open a new session. The old one is full of ideas you rejected, and an agent that still sees them builds worse.

> /implement TOM-123

You can walk away now. It writes the tests and the code, reviews its own work, opens the pull request and repairs red checks. To look before anything is pushed, say so at the start:

> /implement TOM-123, and show me before you commit

A small change needs no ticket:

> The empty state of Saved says "No phrase". Make it "No saved phrases yet".

## Big work gets a plan first

Start this one in a new session too:

> /steps TOM-123

You see which pull requests the work splits into, which of them will merge by themselves, and which will wait for you. Change the plan until you like it, then say "go". A new session builds it with up to four agents side by side. Type `/steps TOM-123` again to see how far it is, or to continue a build that stopped.

## Some things always wait for you

A new screen, a database migration, payments, and Thai text or recordings for learners need your yes on the thing itself. So does the fix of a bug that Claude found on the way. Such a pull request comes with one message that ends "Merge it?", and you can answer there, or in any session:

> /pr 812, yes, merge it

A comment on GitHub or in Linear is never taken as your yes, because agents write there under your name.

[What always waits for the owner](../.agents/shared/owner-decides.md) is the full list, and the only place to change it.

## Some days go differently

| When | Type or say |
|---|---|
| something is broken | `/fix-bug saved phrases disappear after a reload` |
| nobody can tell on paper whether an idea works | `/spike can the phone recognise a tone from the microphone?` |
| you want a text, a design or a choice judged | `/expert-loop this page until average 9` |
| you see a bug that is not part of the work | "hand this off, I want to keep going" |
| a pull request has red checks | `/pr 812`, which repairs it and asks before it merges |
| agents keep making a mistake, or follow a wrong rule | `/add-rule never put two primary buttons on a screen` |
| a session went badly | `/add-rule look back` |
| a text for people sounds like a machine | `/humanizer docs/adr/0006-one-focus-per-screen.md` |
| you want to choose what comes next | `/refine-streamlines` |

`/fix-bug` also adds a guard that would have caught the bug before you did. `/spike` builds something rough you can try, and its code is never merged.

## Old names

`/to-linear-task` is now `/ticket`. `/to-subtasks` and `/take-subtasks-to-pr` are `/steps`. `/grill-with-docs` is `/grill`, and `/retro` is `/add-rule look back`. Agents still use the skills that left the menu, such as the design and motion ones, so you can ask for them in plain words.
