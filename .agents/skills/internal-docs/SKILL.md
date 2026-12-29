---
name: internal-docs
description: How to write pages under internal-docs/ and ADRs under docs/adr/. Use when writing, reviewing or editing one, and when a change makes one of them wrong.
user-invocable: false
---

# Internal docs & ADR writing style

Every new design starts from the ADRs and chapters 06-09, so keep them true: a change that makes a sentence, a table or a diagram there wrong updates it in the same PR.

Pages under `internal-docs/` and ADRs under `docs/adr/` are for engineers and agents working in this repo, never end users - plain GitHub-rendered Markdown where relative links and Mermaid diagrams work. Every paragraph must carry a concrete fact the reader acts on.

The repo is public: business product docs (vision, pricing, distribution, legal/tax, schedule) live only as Linear documents in project StreetThai and are read through the generated `.product-docs/` mirror (`bun run product:pull`), so never write or copy them into `internal-docs/`.

## Register

1. **Open with the fact that matters most.** The first sentence of the page - and of every section - states the concrete decision, constraint, or result. Never open with background preamble.
2. **A claim travels with its mechanism.** State what was decided and why it works in the same breath ("inject clocks through parameters: expiry tests stay deterministic without wall-clock waits"). A rule without its mechanism reads as superstition.
3. **Never rewrite what a skill, config, or file already says.** Link the owning file instead of planting a second copy that drifts.
4. **Headings make claims.** Name the decision or problem ("Local writes go through RxDB before the sync routes"), never generic labels like "Overview" or "Background".
5. **Prefer a Mermaid diagram for structure and flow.** Replace prose that narrates a graph or state machine with a compact Mermaid diagram plus a short paragraph.
6. **Real names, real inputs and outputs.** Cite actual packages, entry points, commands, and shapes; never foo/bar or pure abstractions.
7. **Teach a shifted practice as a contrast pair.** Old way, new way, one line each.
8. **Link live files, never dated events.** Point at files or ADR numbers in the tree rather than "as discussed last Tuesday".
9. **Full sentences, fewer of them.** Write plain spoken English - no shorthand arrow chains to decode, and never write meta-commentary about the document itself ("this doc is structured as..."). When a page is too long, cut a whole section instead of compressing sentences into telegraphic fragments.
