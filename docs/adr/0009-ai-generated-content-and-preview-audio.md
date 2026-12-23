# AI generates Studio Pack content, ElevenLabs pregenerates Preview Audio, and a native spot-check gates going live

For the first packs an LLM generates every Studio Pack field: the Thai, the English gloss, Reply Variants, Sound Spelling and per-syllable tones. ElevenLabs `eleven_v4` pregenerates the audio as **Preview Audio**. During user testing, packs reach invited testers after automated checks alone, with no human review. Before StreetThai goes live, a native Thai spot-check of every pack becomes the gate. The owner chose this to fill the W4-5 thin slice (49 phrases, a 15-price drill plus the 95 baht example, 30 dishes) for user testing without waiting for authored scripts, reviewers or studio money. Tone, Sound Spelling and polite-particle errors are a kill-condition, so automated checks run on every card in both phases, and no unreviewed pack reaches the public.

```mermaid
flowchart LR
  B["Brief: situations, English intent, pack"] --> G["Gemini generates Thai, gloss, Reply Variants, Sound Spelling (.content-drafts/)"]
  G --> K["Automated checks on every card"]
  K --> V["ElevenLabs eleven_v4 pregenerates clips"]
  V --> Q["ASR round-trip on every clip"]
  Q --> A["Forced alignment times each syllable"]
  A --> C["src/content/ typed data, status: generated"]
  C --> T["User testing: invited testers only"]
  C --> S{"Before going live: spot-check of the pack sample"}
  S -->|any kill-condition error| F["Full card-by-card review"]
  S -->|pass| L["Live, source: preview audio on R2"]
  F --> L
```

## User-testing builds load generated packs, and live builds load only spot-checked packs

Every Phrase Card carries a review status: `placeholder`, `generated` or `audited`, and every pack records whether its spot-check passed, with the reviewer and date. User-testing builds load `generated` and `audited` cards from any pack that passed the automated checks, and reach only invited testers. Live builds load only packs whose spot-check passed, so the first cold stranger never sees a pack nobody native has sampled. `placeholder` cards exist for internal UI work, hold only Thai the owner supplies or that chapter 06 already contains, and never reach learners or testers. Raw generations stage in the gitignored `.content-drafts/` folder, which the app never imports, and a pack moves into `src/content/` once its automated checks pass. Allergy Cards stay outside this pipeline: they are hand-authored and 100% double-rated under `verify:allergy`, in both phases.

## Sound Spelling is model-generated at first and checked by machine on every card

The model emits Sound Spelling and per-syllable tones in the same structured output as the Thai, so they cannot drift apart. It writes each line without its particle, and code adds the one that matches the voice: male `kráp`, female `kâ` or `ká` by sentence type. Every card must parse against the Sound Spelling syllable schema and use only valid tone marks. A word whose Sound Spelling chapters 06-07 or the golden corpus already fix must match it, and a price line must say its amount. A card that fails is regenerated, not hand-patched. The pipeline is a local command, `bun run content:generate` in `packages/content-pipeline`, because it runs only when content changes and the owner listens before anything is committed. A run makes only what is missing: it keeps every item of the draft and the committed pack, and an item that failed resumes with its checked text and good takes. `--rewrite <id>` is the only way to pay for an item again. Kept items are not generated again when a rule changes, so a test runs the current Sound Spelling, particle and price rules over the committed pack. Once the build-time G2P Trie in `scripts/g2p/` lands, it re-derives Sound Spelling for every committed card, and any card where G2P and the model disagree joins its pack's spot-check sample.

## ElevenLabs pregenerates whole sentences per particle

Each learner line is rendered ahead of time as a full sentence once per particle variant, because splicing a particle onto a shared stem breaks the sentence intonation. Reply Variants use the vendor's voice and particle ([chapter 06](../../internal-docs/product-vision/06-thai-phonetics-and-tone-system.md)). Packs ship with their clips already on R2, so the app never calls ElevenLabs at runtime and no learner data reaches it. Every clip passes an ASR round-trip against its card's Thai, and a mismatch is re-rendered. Clips are MP3 mono, normalized to -16 LUFS with silence trimmed, and carry machine-readable AI-voice metadata for EU AI Act Art. 50(2) next to the visible Preview Audio badge. The model is `eleven_v4`: it speaks Thai and is generally available with no alpha or beta label, so the [Beta Services Addendum](https://elevenlabs.io/bsa), which bans commercial use of beta output, does not cover it. Every line in both voices is sent with the `[slowly]` delivery tag, the pace the owner chose for beginners, because `eleven_v4` ignores the `speed` setting.

## Forced alignment gives each clip the time of every syllable

Each clip of a phrase line, Reply Variant or dish sentence carries `timing`: one start and one end per syllable and the clip's length, in seconds. The ball rides by these times, so it keeps to the voice through pauses. Starts alone are not enough: speakers pause up to 0.7 s between words, and the end tells the ball to wait there. Price clips have no timing, because the ball never rides in price practice.

ElevenLabs forced alignment returns a time for each Thai character, and Thai marks no syllable breaks. [`thaiSyllables`](../../packages/content-pipeline/lib/thai-syllables.ts) therefore divides a line by its Sound Spelling: every syllable may only be written in the ways [`thai-spelling.ts`](../../packages/content-pipeline/lib/data/thai-spelling.ts) lists, and exactly one division must fit the whole line. A line with none or several stops the command, so a wrong time is never guessed. The fix is a new entry in that table, never an edit to the pack. Mai yamok (`ๆ`) is written out before alignment, because the mark itself gets almost no time.

`bun run content:generate` times new clips. `bun run content:time` adds the times to clips that are already published, and changes no audio and no clip address. Both keep each alignment in `.content-drafts/`, so no clip is paid for twice.

## Every clip is rendered on a paid ElevenLabs plan with a native Thai voice

Starter is the cheapest plan that covers both needs, and a line costs about 10 credits there, so the thin slice (95 items, with two Reply Variants per phrase, in both voices) takes about 4,000 of the monthly allowance, plus about 1 credit per clip for the ASR round-trip:

- **Commercial rights follow the plan a clip was made on.** Clips made on Free stay [non-commercial with attribution](https://elevenlabs.io/docs/help-center/legal/can-i-publish-the-content-i-generate-on-the-platform) even after an upgrade, while clips made on a paid plan keep their rights after cancelling. The subscription is therefore needed only in months that render, and a Free clip never enters `src/content/` or R2.
- **Native Thai voices need a paid plan.** They live in the Voice Library, which the API refuses to Free accounts with `402 paid_plan_required`. The default voices speak Thai through the model but are not native Thai voices. Female lines use Bua (`wNftMm9mfNi0FgrxUWTC`) and male lines use Kirin (`uI1epevl1X6hqrxEciKt`).

## Before going live, a native spot-check samples every pack and one error fails it

The sample is 20% of a pack's Phrase Cards and Reply Variants, at least 5, plus every card an automated check or a tester flagged. The reviewer reads the Thai, Sound Spelling and tones and listens to both voices of each sampled card. A single tone, Sound Spelling or particle error in the sample sends the whole pack to card-by-card review, because one sampled error means the unsampled cards are likely to carry the same fault. Gloss wording fixes alone do not fail the pack. After launch, learner 🚩 flags go to the monthly TFL retainer queue described in [chapter 09](../../internal-docs/product-vision/09-nlp-pipeline-and-qa-eval.md), every fix becomes a regression case, and a card becomes `audited` once a native reviewer has checked it individually.

## The Gate 2 blind test moves to before Gate 4

Preview Audio ships without the 80-clip blind test against Azure; the ASR round-trip, and from going live the spot-check listening, stand in for it until then. The blind test in [chapter 09](../../internal-docs/product-vision/09-nlp-pipeline-and-qa-eval.md) (at least 38/40 forced-choice tone ID per rater, at least 95% syllable match, 0% gender or `kâ`/`ká` errors) runs before Gate 4. If ElevenLabs fails it, the pipeline keeps the same steps, swaps the voice vendor and re-renders every pack. Each clip records its source (`preview` or `studio`), so a re-render or a studio recording replaces a clip and its badge without a schema change.

## Consequences

- **Testers learn from unreviewed Thai.** User-testing findings about comprehension or tone accuracy can come from content errors, not the product; tester flags feed the first spot-check samples.
- **Learners may meet unsampled errors after going live.** Up to 80% of a passing pack is unreviewed by a human; the per-card checks, the fail-the-pack rule and the flag queue bound that risk, and cards graduate to `audited` as reviewers reach them.
- **Owner-side doc updates:** the chapter 04 vendor table gains ElevenLabs and the generating model, and the chapter 02 TFL budget moves the review cost from the thin slice to the pre-launch spot-checks plus any failed-pack reviews. Those chapters are Linear documents, outside this repo.
- **Gemini generates the packs, and sees only briefs.** The pipeline calls `gemini-helium` through the Vercel AI SDK `@ai-sdk/google` adapter, with `GEMINI_API_KEY` passed in explicitly because the adapter looks for a different variable by default. Output tokens cost the most, so it returns the bare minimum: each line once in a compact format, eight items per call, at minimal reasoning. Hidden reasoning was about 85% of the output before. Raise the reasoning level if a batch starts failing its checks or the spot-check finds tone errors. The exceptions are the 250 baht line and the 18 phrases and 95 baht that the new screens needed: the owner had a Claude subagent write them when the Gemini credits ran out, from the same rules and briefs, and they passed the same checks. The Gemini API gives [no data-residency guarantee](https://aistudio.google.com/docs/terms), which is acceptable because briefs hold no learner data. This decision covers the content pipeline only, not the learner text that [chapter 09](../../internal-docs/product-vision/09-nlp-pipeline-and-qa-eval.md) processes at runtime.
