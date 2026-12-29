# Screenshots

Every PR that creates or changes a view under `apps/web/src/` shows what changed, so that nobody has to run the branch to see it.

**When:** last, when the checks are green, the review threads are closed and nothing is left to push, because each push can change the UI. Changing the body starts no CI. They go in before the merge, also when the PR merges itself.

## What

- One entry for each changed view. Before and after when the view was on the base, one "after" when it is new.
- A whole screen as a full page. For one or a few elements use `locator.screenshot()` with a little context, so that the change fills the image.
- The same viewport, light theme and data for both: phone 390x844, and laptop 1440x900 when that layout changes.

## How

1. **After:** run the branch with `bun run --cwd apps/web dev`, reach the state with Playwright, and save `.pr-media/<view>-after.png`.
2. **Before:** `git worktree add ../<repo>-base-shot origin/<base>`, `bun install` there, start it on another port, and save `.pr-media/<view>-before.png` in your own checkout. Then `git worktree remove` it, and stop only the servers you started, by their process number.
3. **Look at each image** before you upload it. Take it again when it misses the change, cuts through text, or shows a leftover state such as a focus ring.
4. **Upload.** In `.pr-media/body.md`, put one `![<view> before](./.pr-media/<view>-before.png)` line for each image, then:

   ```bash
   gh pr edit <n> --body-file .pr-media/body.md \
     --attach ./.pr-media/<view>-before.png --attach ./.pr-media/<view>-after.png
   ```

5. **Count what arrived:** `gh pr view <n> --json body -q .body | grep -o user-attachments/assets/ | wc -l` equals the number of images.
6. **Lay out:** read the body back, turn the image lines into compact tables, and send it through the REST API. Count again.

   One table holds the pairs (`View | Before | After`), and new views stand three in a row, as `<img src="<uploaded URL>" alt="<view> before" width="220">`: phone 220 wide, laptop 360, a cropped element at most 360. A Markdown image takes the full column, so a few phone shots would fill several screens.

## Traps

- **`--attach` needs `gh` 2.99 or newer,** and the path in the body and in the flag must be the same string. Otherwise the image lands at the end.
- **`gh pr edit` can fail without an error** on this repo. When the count is short, post the images with `gh pr comment <n> --body-file .pr-media/body.md --attach ...`, copy their URLs into the body, and send it through the REST API.
- **Use the content mode "internal",** which is the default, as on staging. With `VITE_CONTENT_BUILD_MODE=user-testing` parts such as "Good to know" are missing, and the picture is wrong.
- **A hidden browser pane** may not finish loading or animating. Check a screen that looks stuck in headless Playwright before you call it a bug.
- **WebKit screenshots during a page transition are wrong:** they leave out named parts and show ghosts. Judge the motion from a screen recording, or in Chromium.
- **A fresh browser asks for the polite word first** and covers the page. Set `streetthai.started.v1` and `streetthai.polite-word.v1` in the storage before you open it.
- **Never edit files in a checkout while its browser tests run.** They load modules from disk as they go and fail like a flake.
- **Keep `.pr-media/` until the PR is merged,** then delete it.
