---
name: domain-modeling
description: Sharpen the domain model. Use when a term is new, vague or conflicts with GLOSSARY.md, when editing GLOSSARY.md, or when recording or editing an ADR in docs/adr/.
user-invocable: false
---

# Domain Modeling

This skill is for changing the model, not for reading it. The language lives in `GLOSSARY.md` at the repo root, and the decisions live in `docs/adr/`.

## Challenge the words

- **A word that conflicts with the glossary:** answer with our term and teach it once, kindly, in half a sentence: "the flashcard (we call it a **Phrase Card**)". Then use the term and move on.
- **A word that could mean two terms:** ask which one. "Is this a **Phrase Card**, an **Allergy Card** or a **Beta Tone Card**?"
- **An idea that has no term:** say that it is new and propose a name.

Test the boundary between two terms with a concrete scenario that sits right on it. When somebody says how something works, check that the code agrees, and report a contradiction at once.

## Write it down when it settles

Update `GLOSSARY.md` the moment a term is settled, in the format of [GLOSSARY-FORMAT.md](./GLOSSARY-FORMAT.md). It is a glossary and nothing else: no implementation details, no specs, no decisions.

Record a design decision in an ADR, in the format of [ADR-FORMAT.md](./ADR-FORMAT.md) and the register of the [internal-docs](../internal-docs/SKILL.md) skill. When a decision changes, rewrite the ADR that holds it, in the PR that changes the code. A second ADR about the same decision leaves the reader to work out which one is true.
