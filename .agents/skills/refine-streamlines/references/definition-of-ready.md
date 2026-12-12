# Definition of Ready (DoR)

A streamline may enter `Todo` (Ready to build) only when all 6 checks pass. If any check is missing, keep it in `Backlog` with the `Shaping` label until unblocked.

1. **Outcome & cut-list:** Clear end-to-end outcome and an explicit `Out of Scope` list.
2. **Design cleared:**
   - *UI-facing:* UI/UX design approved (Paper/wireframe + empty, error, 360px, and stacked Thai diacritic states).
   - *Foundation/domain:* Public module seam and ADR settled (`docs/adr/`, canonical `GLOSSARY.md` terms).
3. **No blocking open questions:** Every decision that changes UX, data contracts, or boundaries is resolved (non-blocking unknowns parked in `## Fog`).
4. **Content & upstream deps ready:** Required curated Thai copy/fixtures (`src/content/`) or upstream seams either exist or are explicitly owned by this streamline.
5. **Verification & Kill-conditions named:** Highest testing seam (`bun test`, `browser`, `e2e`) and any affected `AGENTS.md` Kill-condition check (`bun run verify:<area>`) are identified.
6. **Sized & independent:** Fits within **<= 1 scrum-team week** as a vertical slice (never padded to hit a minimum) and does not collide with other active streamlines.
