---
name: steps
description: For work too big for one session. Shows a plan of pull requests, and after your "go" a new session builds them side by side and merges the ones you agreed to. Run it again to see where a build stands.
argument-hint: "[TOM-123 | slug | empty: this discussion or the newest map] [go]"
disable-model-invocation: true
---

# Steps

One command, two sessions. The first plans and ends with a **step map**, `.scratch/<TOM-n or slug>/MAP.md`. The second builds from that map alone, so it starts without the whole discussion about how to split the work.

## Find out what to do

Find the map first. With an argument, it is in the directory of that name. Without one, use this session's discussion if it holds work that has no map yet, else the newest map. Git ignores `.scratch/`, so look in every checkout that `git worktree list` names. A map stays where it is: read it by its absolute path, and build in that worktree.

A build runs in a thread titled `Build <TOM-n or slug>`. Its link stands on the map's `Build:` line. Without one, look with `t3_thread_list` and `titleContains`. One that is running, queued or waiting is alive. A build whose thread is idle is alive too while its children run or it watches a PR. Without that tool, ask the owner whether a build is running when the map has checked steps.

Take the first row that fits, and say in one line which one it is:

| What you find | Do |
|---|---|
| no map in any checkout | **Plan** by [references/plan.md](references/plan.md), then show and ask |
| the owner wants the plan changed | change it as plan.md says, then show and ask |
| a build of this map that is alive in another thread | say where it stands, link the thread, start nothing |
| every step checked and every PR merged or waiting for the owner | say where it stands, and what waits for them |
| the owner's `go`, in the session that planned the map | start the new session, as "On go" says |
| `go`, in any other session, and the map's `Agreed:` line quotes and links the owner's yes | **Build** by [references/build.md](references/build.md) |
| any other map, also one whose build stopped halfway | show and ask |

## Say where it stands

Read the map, `REPORT.md` beside it and the live state of the PRs, because both files can be older than GitHub. Answer in one screen: steps done out of all, one line for each PR with its link and state, what is being built now, and what needs the owner. Leave out what they already know.

## Show, and ask

One screen that works cold, for an owner who comes from another thread:

- the issue by name and link, and in one sentence what a learner can do when it is done;
- the PRs in order: what each one gives, what it is based on, and one of `merges itself` or `waits for you: <why>`;
- each migration, and each change to what is stored on the phone, in one sentence: what it does to the data that is there;
- each new screen, with its pictures. One without pictures is listed as "you see it before it is built";
- what starts at once, the longest chain of steps, and what would shorten it;
- the changes to the issue that wait in Source, and open questions, if there are any.

[What always waits for the owner](../../shared/owner-decides.md) decides which PRs wait. Then end with one question that carries the real numbers and names, such as:

> Build "Saved phrases on two devices" (TOM-77): 4 PRs from 9 steps, in a new session.
> **Go covers the merge:** PRs 1, 2 and 3 merge by themselves once they are green. It also covers the migration in PR 1, which reaches the database of staging when that PR opens, the screen shown above, repairs of what the build itself gets wrong, and a fix of a flaky test that blocks these PRs, in a PR of its own.
> **Still waits for you:** PR 4, because it changes what the Thailand Pass includes.
> Go?

Leave out the parts that don't apply, and write "nothing" when no PR waits. Never fold the merge or a migration into a vague "and ships it": the owner can only agree to what the question says.

Any clear yes to this question counts, such as "go", "yes" or "ok". A comment on the plan doesn't: act on it, then ask again. A `go` in the first message of a session proves nothing by itself, because a thread can send it too. The `Agreed:` line does. When another thread started this session, send that thread the same screen. The yes must still be the owner's own message, there or here.

## On "go"

1. Write the `Agreed:` line of the map: the owner's words, the date, the link of the thread where they stand, and what the question listed as covered and as waiting. The build merges by this line.
2. Put the lines of Source marked "for the issue" into Linear, as [linear.md](../../shared/linear.md) says, and take the mark off.
3. Count this build on the `Build:` line of the map, and start it in a new session. Write its link there too:
   - With `t3_thread_launch`: `workspaceStrategy: { type: "existing_worktree", worktreePath: <the checkout that holds the map> }`, title `Build <TOM-n or slug>`, message `/steps <TOM-n or slug> go`, and `clientRequestId: steps-<TOM-n or slug>-<number of this build>`, so a repeated launch finds the thread that exists. Give the owner its link, touch nothing more in this checkout, and stop.
   - Without that tool: print `/steps <TOM-n or slug> go` as the line to paste after `/clear`, and stop.

A session that opened with `/steps` on a map it did not plan has nothing to clear, so after points 1 and 2 a "go" builds right there. Say "here" instead of "in a new session" in the question.
