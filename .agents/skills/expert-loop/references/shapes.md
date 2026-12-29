# Shapes

- **Refine:** one version, one panel, better every round. The default.
- **Rivals:** 2 to 5 makers answer the same brief in really different ways. Score all of them with `--candidate`. Drop the weakest each round, or the lower half after round 1 when there are four or more. When the owner picks one, stop the rest and go on as refine.
- **Consult first:** 3 to 5 consultants, one lens each, write short briefs before anything is made. Show them the problem and not today's solution, which would anchor them. Merge the briefs and note why you settled each conflict as you did.
- **Cold read:** new agents without any context.
  - *Understanding:* "What is this, who is it for, what would you do next, where did you get lost?" Record how many were right as a gate.
  - *Task:* they do a real task with only the work, such as extending the API or following the skill. Write the right answer first, and use two or three tasks.
  - *Person:* they play a real reader, such as a traveller at a food stall with one hand free.
- **Council:** the same review goes to strong models of different companies. Find them with T3 Code's `orchestrator_capabilities` and send one `delegate_task` for each. If a model can't be reached, say so and don't replace it silently. These children run in this checkout, so they are `with notes`.
- **Score once:** one round and no fixes.

## A panel of your own

When [panels](panels.md) has none that fits, cover these and add the craft lenses the work needs:

- **Audience:** the person it is for. Do they understand it and act?
- **Feasibility:** can it be built, run and paid for?
- **Owner's view:** answers from what the owner really said, with the quote. It predicts the owner and never replaces their yes.
- **Adversary,** when a failure is costly: tries to break it.

Write each reviewer as one paragraph: the role, the lens, what it checks and what it blocks on.
