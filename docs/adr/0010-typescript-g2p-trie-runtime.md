# Ship the 100% TypeScript G2P Trie runtime instead of a Python Fly.io service

StreetThai adopts the primary 100% TypeScript runtime for **Capture Input** phonetic decoding: an offline Python script compiles a 20,000-word static Trie JSON (~170 KB gzipped, ~135 KB brotli) from `tltk` 1.11 and commercial-safe Thai headwords, and the Bun server (server-only for v1.0) runs Step-0 Unicode normalization, Step-3 numeral verbalization, `Intl.Segmenter('th')`, and longest-match Trie lookup at p50 < 0.1 ms and p99 < 5 ms per phrase. A non-merged spike against the 50-phrase golden-corpus seed ([g2p-golden-corpus.json](../../src/content/fixtures/g2p-golden-corpus.json), 532 spike syllables; 533 after post-spike clock normalization in `NS-09`) reached 96.43% syllable tone accuracy / 1.49% OOV untuned (99.25% / 0.43% OOV in-sample with 37 curated expat/loanword overrides layered over the compiled Trie), clearing the pragmatic Go bar and eliminating the Python/Fly.io EU fallback service (`-$15/mo`, one fewer sub-processor, single TypeScript monorepo on Railway per [ADR-0007](./0007-railway-neon-platform.md)).

```mermaid
flowchart LR
  subgraph Build["Offline Build (scripts/g2p/, Python)"]
    W["CC0 words_th.txt + freq rank (top 20k)"] --> T["TLTK 1.11 g2p (BSD-3-Clause)"]
    T --> M["Slot-classified phoneme-to-Sound-Spelling compiler"]
    O["Curated expat core & loanwords"] --> J["Static Trie JSON (~170 KB gz)"]
    M --> J
  end
  subgraph Runtime["Production Runtime (apps/web + Elysia, 100% TS)"]
    I["Capture Input"] --> S0["Step 0: Unicode norm + repeat clamp"]
    S0 --> S1["Step 1: LLM chat norm (or Intl.Segmenter fallback)"]
    S1 --> S3["Step 3: 3-mode numeral verbalizer"]
    S3 --> L["Longest-match Trie lookup (< 1 ms)"]
    L --> B["Inferred Thai on Beta Tone Card (OOV -> Check tone chip)"]
  end
  J -.->|"bundled static asset"| L
```

## The 50-phrase spike clears the pragmatic Go bar across both hybrid and offline modes

Benchmarking the disposable TypeScript prototype on Bun 1.4.5 against all 50 golden-corpus phrases (20 everyday street-survival, 15 messy LINE chat, 15 numbers/clock/Unicode stress cases) confirmed that a 20,000-word TLTK-compiled Trie handles everyday Thai with sub-millisecond latency and minimal OOV. Unlisted tokens render a `Check tone` chip on **Beta Tone Cards** ([chapter 09](../../internal-docs/product-vision/09-nlp-pipeline-and-qa-eval.md)), so pragmatic evaluation prioritizes spoken **Sound Spelling** and tone accuracy over zero-OOV perfectionism.

| Spike configuration (20,000-word Trie, 532 spike syllables) | Token OOV | Syllable tone exact | Syllable Sound Spelling exact | Phrase tone exact | Latency p50 / p99 |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Raw TLTK 20k, offline `Intl.Segmenter` fallback (untuned baseline) | 3.38% (16/474) | 94.55% (503/532) | 88.91% (473/532) | 62.0% (31/50) | 0.060 ms / 3.223 ms |
| Raw TLTK 20k, oracle Step-1 chat norm (untuned baseline) | 1.49% (7/470) | 96.43% (513/532) | 93.05% (495/532) | 72.0% (36/50) | 0.045 ms / 1.547 ms |
| TLTK 20k + 37 expat/loanword overrides, offline fallback (in-sample tuned) | 2.13% (10/469) | 97.56% (519/532) | 93.80% (499/532) | 84.0% (42/50) | 0.021 ms / 0.111 ms |
| TLTK 20k + 37 expat/loanword overrides, oracle Step-1 chat norm (in-sample tuned) | 0.43% (2/465) | 99.25% (528/532) | 97.93% (521/532) | 96.0% (48/50) | 0.041 ms / 0.998 ms |

The oracle Step-1 rows apply deterministic chat normalization from the spike harness rather than a live LLM call (measuring the upper bound of Step-2 Trie decoding); rows 3–4 are tuned in-sample on these 50 phrases, so row 2 is the untuned baseline and out-of-sample accuracy will be verified on a fresh holdout set before F3 sign-off.

Cold-loading `trie-20k.json` took 10.8 ms once at process startup. Compiling 15k, 20k, and 25k headwords across 8 forked Python workers took 106.1 s, 143.3 s, and 186.5 s respectively, producing Trie artifacts of 124.4 KB, 169.7 KB, and 214.2 KB gzipped (well below chapter 09's 1–2 MB estimate). Single-threaded `tltk.nlp.g2p` averaged 27–43 ms per word, which would add 150–400 ms of Python CPU latency per phrase on a live Fly.io service.

## Four concrete failure modes shape the production `packages/nlp` and `scripts/g2p` implementation

Every mismatch in the 50-phrase benchmark fell into one of four mechanical categories rather than architectural limits of a static Trie:

1. **`Intl.Segmenter('th')` glues `ๆ` onto the preceding word.** Splitting a trailing `ๆ` before Trie lookup eliminated 5 OOVs (`ช้าๆ`, `เบาๆ`, `สุดๆ`, `เร็วๆ`, `ค่อยๆ`) immediately.
2. **`Intl.Segmenter('th')` mis-splits unfamiliar slang and loanwords across syllable boundaries.** Both remaining OOVs in the hybrid run (`จริงไหมอ่ะ` split into `ไห` and `มอ่ะ` in `LC-09`; `แบตจะหมด` split into `แบ` and `ตจะ` in `LC-12`) came from ICU's Thai dictionary lacking `อ่ะ` and `แบต`. Production Step-1 LLM tokenization avoids ICU splits on normal requests, and the offline fallback should run longest-match Trie segmentation over Thai runs before falling back to `Intl.Segmenter`.
3. **TLTK and StreetThai's Paiboon-derived Sound Spelling differ on four predictable vowel-length and spoken-tone conventions.** Two build-time rules (shortening `-่อย` to `ɔi`, and shortening compound-initial `น้ำ-` to `nám-` while standalone `น้ำ` stays `náam`) resolved most spelling gaps, leaving only three systematic length conventions (`ต้อง` `dtɔ̂ɔng` vs. `dtɔ̂ng`, `ห้อง` `hɔ̂ɔng` vs. `hɔ̂ng`, `เปล่า` `bplào` vs. `bplàao`, all 100% tone-accurate) plus spoken Bangkok tones (`เขา` `káo` and `ไหม` `mái`, per the `TOM-79` owner rubric sign-off) for the curated 500-lemma expat override table.
4. **Loanword codas and one empty TLTK entry need compiler fallbacks.** Out of 20,000 headwords, 43 failed strict Thai syllable parsing: 42 were English loanwords ending in `-l` or `-s` codas (which map cleanly to `-n` and `-t` in Thai phonology) and 1 was `อ่ะ` (returned empty by `tltk`, covered by the expat override table).

## `verify:g2p` guards the shipped tone, price and particle rules before the Trie exists

`bun run verify:g2p` runs [`g2p.verify.test.ts`](../../packages/content-pipeline/tests/g2p.verify.test.ts) against the public entry points of `@streetthai/content-pipeline`, so a wrong rule fails there instead of reaching a Studio Pack. [`verify-g2p.yml`](../../.github/workflows/verify-g2p.yml) runs it on every PR that touches a covered path. The workflow is separate from `verify.yml` because path filters apply to a whole workflow, and a content change should not start the entitlements model check.

| Area | Bounds |
| :--- | :--- |
| Tones and Sound Spelling | Exhaustive: all 50 corpus entries, and 5,248 syllables (32 onsets by 164 rhymes from [chapter 06](../../internal-docs/product-vision/06-thai-phonetics-and-tone-system.md)) under every mark and every tone |
| Tones from Thai letters | Exhaustive: [`toneMismatches`](../../packages/content-pipeline/lib/tone-check.ts) over all 42 living consonants in 12 written forms, each under every tone, and every line of the committed packs, where changing any one tone must be found, except `ไหม` written rising; sampled: at least 20 golden corpus entries, those whose Thai divides into their Sound Spelling |
| Number readings | Exhaustive: full and short readings of 1 to 9,999 baht, each accepted only in the form asked for, read back by a reader written from [chapter 07](../../internal-docs/product-vision/07-ux-wireframes-and-core-flows.md) that shares no code or table with the pipeline |
| Polite particles | Sampled: 5,000 `fast-check` runs with a fixed seed for each of `checkPhrase`, `checkPrice` and `checkDish`, with lines of up to 6 words from a fixed list, plus a pronoun |

- **Covered paths:** `packages/content-pipeline/`, `packages/content/`, the tone names in `packages/ui/lib/design-tokens.ts`, and `src/content/`.
- **Last confirmed sync commit:** `d9f9caec5100a4515a2e6b2cfb9962c556b70163`.
- **Waiting for a native verdict:** three loanwords in the committed pack, `แบงก์`, `มิเตอร์` and `สลิป`, are said with a tone their letters do not show and no chapter or corpus entry fixes. A dictionary confirms them for testers ([ADR-0009](0009-ai-generated-content-and-preview-audio.md)). The check lists them by name, so a fourth one fails it. A dictionary also confirms `เขา` as `káo` and `ฉัน` as `chán` for testers. The corpus records an unstressed `หนึ่ง` as `nʉng`, which is not an exception for the library.
- **A class lent across syllables:** the letters do not say when a consonant without a vowel lends its class to the next syllable, so the check always assumes it does, and never assumes it for a syllable with a vowel. A correct `กรุณา`, `สมาชิก`, `ตำรวจ` or `สำเร็จ` is therefore flagged and goes to the native speaker. The wrong tone the letters suggest, such as `sà-mǎa-kom` for `สมาคม`, passes, and only the blind reviewer and the native speaker can find it.
- **Not covered:** vowel length and syllable breaks, which the tone check takes from the Sound Spelling, a `ไหม` written with its spelled rising tone (the known spellings refuse that one), loanword clusters such as `fr` and `bl`, and the attention call `pîi ká`, which gets `ká` only when its brief says `question`. A statement that ends in `ไหม` or `เหรอ` gets `kâ` only when `ว่า` stands as its own word before it. Without `ว่า` it gets `ká`, because the model sometimes labels a direct question a statement, so a direct question that holds `ว่า` and carries the wrong label gets `kâ`.

## Build-time corpora and `tltk` 1.11 pass the commercial license audit

All build-time inputs are safe for commercial use, and no third-party Python package or raw corpus ships at runtime:

- **`tltk` 1.11 (Chulalongkorn University, Dept. of Linguistics):** `METADATA` declares **BSD-3-Clause** (`LICENSE.txt`, Chulalongkorn 2018), and the official GitHub README explicitly states *"This package is free for commercial use. If you incorporate this package in your work, we would appreciate it if you inform us through awirote@chula.ac.th."* (the wheel still bundles a legacy `LICENSE-gpl.txt`). Post-launch courtesy notification and user-facing BSD copyright notice placement are tracked in `TOM-84`. Its `g2p` path loads Chulalongkorn's own `sylrule.lts`, `thaisyl.dict`, `sylseg.3g`, `thdict`, and `PhSTrigram.sts` and does not read the bundled `BEST.dict`.
- **PyThaiNLP 5.4.1 `words_th.txt` (62,106 Thai headwords):** Released under **CC0-1.0** (verified in `pythainlp/corpus/corpus_license.md`), permitting unrestricted commercial use without attribution.
- **PyThaiNLP 5.4.1 `tnc_freq.txt` (106,122 word-frequency pairs):** Released under **CC0-1.0** in `pythainlp/corpus/corpus_license.md` and used only as a build-time frequency rank filter over `words_th.txt`; raw Thai National Corpus texts are never read or redistributed. If an even stricter provenance posture is desired later, `ttc_freq.txt` (CC0-1.0) or `icubrk_th.txt` (Unicode License Agreement 2016) can replace it without changing the compiler architecture.
- **Curated expat core and loanword overrides:** Authored first-party by StreetThai.

## Considered options

- **Python FastAPI (`TLTK` + `PyThaiNLP 5.4.x`) on Fly.io EU:** Rejected. Beyond adding `$15/mo`, an extra GDPR sub-processor, and cross-service latency, the spike exposed severe Python packaging fragility in `tltk` 1.11: it pins `scikit-learn~=1.2.0` (which fails to build on Python 3.13), omits `pandas` from `Requires-Dist`, eagerly imports `gensim` on `import tltk`, and takes 27–43 ms per word single-threaded. Isolating `tltk` to an offline build script avoids shipping that dependency graph to production.

## Consequences

- **20,000-word Trie + curated override layer is the v1.0 baseline:** `scripts/g2p/` compiles the 20,000-word Trie from CC0 headwords, applies the slot-classified phoneme-to-Sound-Spelling rules, and merges the curated 500-lemma expat core and 400-word loanword table so `packages/nlp` loads one static JSON artifact at startup on the Bun server ([ADR-0001](./0001-frontend-framework.md), [ADR-0005](./0005-elysia-api-layer.md)).
- **Golden corpus anchors `verify:g2p`:** [g2p-golden-corpus.json](../../src/content/fixtures/g2p-golden-corpus.json) is the regression fixture of the check described above, which runs before `packages/nlp` exists because the Studio Pack rules it guards are already live. Step-0 normalization, clock times, phone numbers and rent above 9,999 baht join it in the PR that ships each.
- **Zero spike code merged:** All prototype scripts and compiled JSON files from this evaluation stayed in disposable scratch storage outside the repository.
