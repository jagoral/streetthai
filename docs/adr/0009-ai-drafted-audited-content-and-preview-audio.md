# AI drafts Studio Pack copy, a native Thai teacher audits it, and ElevenLabs voices it as Preview Audio

Agents may draft Studio Pack Thai, English glosses and Reply Variants with an LLM, but nothing reaches `src/content/` until the TFL teacher has corrected and signed off each Phrase Card. Clips are rendered with ElevenLabs `eleven_v3` from the signed-off copy and ship as **Preview Audio** until studio recordings replace them after Gate 4. The owner chose this to fill the W4-5 thin slice (25 phrases, a 15-price drill, 30 dishes) without waiting for authored scripts or studio money. The native audit is what keeps the tone, Sound Spelling and polite-particle kill-condition intact, because a model draft is never trusted on its own.

```mermaid
flowchart LR
  B["Brief: situations, English intent, pack"] --> D["LLM draft (gitignored .content-drafts/)"]
  D --> S["Sound Spelling: TFL-typed, later proposed by G2P"]
  S --> A{"TFL sign-off per Phrase Card"}
  A -->|rejected| D
  A -->|audited| C["src/content/ typed data"]
  C --> V["ElevenLabs eleven_v3, one fixed male and one fixed female voice"]
  V --> Q["ASR round-trip + native listen"]
  Q --> R["R2 audio.streetthai.app, source: preview"]
```

## A Phrase Card ships to learners only with an audit record

Every Phrase Card carries an audit status (`placeholder`, `draft` or `audited`) with the reviewer's name and date. Learner-facing builds load only `audited` cards. `placeholder` cards exist for internal UI work, hold only Thai the owner supplies or that chapter 06 already contains, and render a "not audited" badge, so a cold stranger never sees unreviewed Thai. Drafts live in the gitignored `.content-drafts/` folder, which the app never imports, so the Thai-literal lint rule still holds everywhere it applies today. Allergy Cards stay outside this pipeline: they are hand-authored and 100% double-rated under `verify:allergy`.

## Sound Spelling comes from the teacher until the G2P Trie exists

The TFL teacher types Sound Spelling and per-syllable tones for the first packs. Once the build-time G2P Trie in `scripts/g2p/` lands, G2P proposes them, and any card where G2P and the teacher disagree goes back to review. A Phrase Card is never committed with Sound Spelling that only a model produced.

## ElevenLabs renders whole sentences per particle, ahead of time

Each learner line is rendered as a full sentence once per particle variant: male with `kráp`, female with `kâ` or `ká` by sentence type. Splicing a particle onto a shared stem breaks the sentence intonation. Reply Variants use the vendor's voice and particle ([chapter 06](../../internal-docs/product-vision/06-thai-phonetics-and-tone-system.md)). Rendering happens in the content pipeline with only the audited copy as input, so no learner data reaches ElevenLabs and it is a content vendor, not a runtime processor of learner data. Clips are MP3 mono, normalized to -16 LUFS with silence trimmed, and carry machine-readable AI-voice metadata for EU AI Act Art. 50(2) next to the visible `[Preview Audio]` badge. `eleven_v3` is the only ElevenLabs model with Thai; Multilingual v2 and Flash v2.5 have none.

## ElevenLabs must pass the Gate 2 blind test before any clip ships

The voice faces the 80-clip protocol in [chapter 09](../../internal-docs/product-vision/09-nlp-pipeline-and-qa-eval.md) against Azure as the stock alternative: at least 38/40 forced-choice tone ID per rater, at least 95% syllable match and 0% gender or `kâ`/`ká` errors. If it fails, the pipeline keeps the same steps and swaps the voice vendor. Each clip records its source (`preview` or `studio`), so a studio recording replaces a Preview Audio clip and its badge without a schema change.

## Consequences

- **Owner-side doc updates:** the chapter 04 vendor table gains ElevenLabs and the drafting model, and the chapter 02 budget raises the thin-slice TFL review well above $125. Those chapters are Linear documents, outside this repo.
- **Licence check before the first render:** confirm that the ElevenLabs plan grants commercial rights for `eleven_v3` Thai output, since some summaries say beta models are excluded.
- **The drafting model runs in the EU.** The pipeline calls Claude through AWS Bedrock EU, the vendor chapter 09 already names, and sends only briefs and draft copy.
