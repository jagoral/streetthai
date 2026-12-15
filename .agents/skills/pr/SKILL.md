---
name: pr
description: Write or update a StreetThai pull request body - Summary, Evidence, Merge Danger - and, for a PR that creates or changes a view, add focused before/after screenshots once the PR is ready. Use whenever opening a PR, writing or rewriting a PR body, or putting screenshots in a PR.
---

Adapted from Matt Pocock's MIT-licensed [`pr`](https://github.com/mattpocock/skills/tree/main/skills/engineering/pr) skill; see [CREDITS.md](CREDITS.md).

Use this template for the PR body:

```markdown
## Summary

<diagram, diff-sketch, or tree>

## Evidence

- **Before:** <screenshot/output/failing test run>
  **After:** <screenshot/output/passing test run>

## Merge Danger

**Door:** <one-way or two-way>

<optional: description>

**Blast Radius:** <one-word description>

<optional: potential ramifications of merge>

Fixes TOM-<n>
```

Skip all preambles and keep prose brief. Use canonical terms from `GLOSSARY.md`. Update a body through the REST API (`gh api repos/{owner}/{repo}/pulls/{n} -X PATCH -F body=@<file>`), because `gh pr edit --body` fails silently on this repo's classic Projects.

## Summary

Pick the smallest view that makes the key point clear, and place it next to the short text it supports. Keep only the calls, files, props, states and boundaries a reviewer needs. Use one, sometimes several, rarely all:

- **Pseudocode** for logic or an algorithm.
- **Call tree** for runtime control flow.
- **Component tree** for UI structure, with the state and module boundaries that matter (`<SettingsView> (apps/web/src/components/settings-view.tsx)`).
- **Shallow file tree** for file responsibility or a broad refactor.
- **Mermaid** for interaction, control flow or data flow (renders on GitHub).
- **`diff`** of any of the above when the point is what changes and the surrounding shape already exists:

```diff
 <AppShell>
   <TabBar>
+    <MemoryBankTab />
   <Outlet>
```

- **The whole block** when most of it is new or omitted context would hide ownership or order.

## Evidence

Show a before and after. Execution-based evidence: the exact test that failed and now passes (as pseudocode), or the console output that changed; "checks are green" alone is a claim, not evidence. When the PR creates or changes a view, open the PR with test evidence and write `Screenshots follow once the PR is ready.`, then replace that line through **Screenshots** below.

## Merge Danger

A two-way door is cheap to roll back; a one-way door is not. Treat as one-way: a Drizzle migration that drops or rewrites data, a removed or renamed `/api/v1` route or field, a change to RxDB/Dexie schemas or replication, and anything behind a kill-condition row in `AGENTS.md`. Be most skeptical of your own "two-way, small" verdict.

Blast radius is what could break if the change is wrong: layout shift, Thai text rendering, offline writes, API consumers, mobile at 360px.

## Screenshots

Every PR that creates or changes a view (a route, screen or component under `apps/web/src/`) shows exactly what changed, so a reviewer sees it without running the branch.

**When:** last, once the PR is ready - checks green, review threads resolved, nothing left to push - because every push can change the UI and earlier captures get redone.

**What:**

- One entry per changed view; a PR touching three screens gets three.
- A whole page or screen: capture the full page. One element or a few: capture only those (`locator.screenshot()`, a little context around them), so the change fills the image.
- Before and after whenever the view existed on the base; a new view gets one "after".
- Same viewport, light theme and data for both: phone 390x844, plus desktop 1440x900 when the change touches the desktop layout.
- Compact in the body: a Markdown image renders at full column width, so a few phone shots fill several screens on GitHub mobile. Lay images out with HTML `<img width>`: phone 220, desktop 360, element crops at most 360. Put all before/after pairs in one table (`View | Before | After`, one row per view) and new views' "after" images three per row.

**How:**

1. **After:** run the branch (`bun run --cwd apps/web dev`), reach the state with Playwright, save to `.pr-media/<view>-after.png` (gitignored).
2. **Before:** `git worktree add ../<repo>-base-shot origin/<base>`, `bun install` there, run it on another port, capture `.pr-media/<view>-before.png` the same way, then `git worktree remove` it.
3. **Upload** with `gh` 2.99+ `--attach`, which hosts each file on GitHub (`user-attachments/assets/...`) and rewrites matching Markdown image paths in the body. In `.pr-media/body.md` (the current body), replace the placeholder with one `![<view> before](./.pr-media/<view>-before.png)` line per image, then:

   ```bash
   gh pr edit <n> --body-file .pr-media/body.md \
     --attach ./.pr-media/<view>-before.png --attach ./.pr-media/<view>-after.png
   ```

4. **Verify:** `gh pr view <n> --json body -q .body | grep -c user-attachments/assets/` equals the image count. On 0 the edit failed silently: post the same section with `gh pr comment <n> --body-file .pr-media/body.md --attach ...`, copy the uploaded URLs into the body, and PATCH it through the REST API.
5. **Lay out:** read the body back, replace the uploaded image lines with the compact HTML tables from **What** (`<img src="<uploaded URL>" alt="<view> before" width="220">`), PATCH it through the REST API, and repeat the count from step 4. Then delete `.pr-media/`.
