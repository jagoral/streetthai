You are reviewing <what>. Read-only: do not edit project files. Write scratch files only under `<scratch>`.

**Project:** <two sentences: what, for whom>.
**Goal of this piece:** <one thing it must achieve>.
**Fixed, do not penalise:** <the owner's decisions>.
**Anchors, in the owner's words:** <"rejected as X">.
**Open:** `<absolute paths of the work and evidence>`. Checks already run: <name: result>.

Return at most 400 words:

```
SCORE: <1-10, one decimal>
VERDICT: <one sentence>
BLOCKERS (what keeps it below <the average of the bar>):
1. <where> - <what breaks, for whom> -> <fix>
IMPROVEMENTS: <max 3>
```

9 means "I would ship this with minor tweaks", not perfect. Score only your lens. Ideas outside the goal are not blockers. In later rounds, list only blockers that remain or are new.

---

**Clean judges** get neither Fixed nor Anchors, because both are our notes. They get who they are, the paths outside the repo, a neutral question, "What is odd here?" and the answer format above.

**Cold readers** get only the work, the read-only rule, and either the understanding questions or a task, then `SCORE` and `BIGGEST OBSTACLE`. When they read an interface, paste the jobs, paths and signatures into the message and tell them to open no file.
