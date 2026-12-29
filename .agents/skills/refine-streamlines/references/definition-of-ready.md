# Definition of Ready

A streamline enters `Todo` only when all six checks pass. Until then it stays in `Backlog` with the `Shaping` label.

1. **Outcome and cut-list:** a clear outcome from end to end, and an explicit Out of scope.
2. **Design cleared:**
   - *With a screen:* the owner approved the Paper frames, including the empty, error and 360px states and stacked Thai marks. A panel's score is not that yes.
   - *Foundation or domain:* the public API and its ADR are settled, in the terms of `GLOSSARY.md`.
3. **No blocking question:** every decision that changes the experience, stored data or a boundary is taken. A question that blocks only some rules may stay open under Before you start.
4. **Content and dependencies ready:** the Thai content (`src/content/`) and the code it builds on exist, or this streamline explicitly owns them.
5. **Checks named:** the highest test level for each outcome, and the `bun run verify:<area>` of each kill-condition it touches.
6. **Sized and independent:** at most one scrum-team week as a vertical slice, never padded, and no collision with another active streamline.
