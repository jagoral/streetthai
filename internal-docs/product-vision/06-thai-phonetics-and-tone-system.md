# 06 — Thai Phonetics, Visual Tones & Pragmatics

[← MVP Schedule & Gates](https://linear.app/tomasz-goral/document/product-vision-05-mvp-build-schedule-and-validation-gates-2ce2e0437294) · [Index](https://linear.app/tomasz-goral/document/product-vision-00-overview-e410c2fa17ed) · [Next: UX Wireframes & Core Flows →](./07-ux-wireframes-and-core-flows.md)

---

## 1. Canonical Phonetic System: Sound Spelling (derived from Paiboon conventions) `[MVP v1.0]`

Street-sign **RTGS** strips tones and vowel length, while ad-hoc spellings use `ph`/`th` (which English speakers misread as `f` and English `th`). StreetThai enforces **canonical Sound Spelling** across all studio packs, UI, docs, and marketing copy, guarded by an automated CI linter (with an explicit allowlist for English proper nouns, brands, and search-matched slugs: `Muay Thai`, `Kru`, `Chiang Mai`, `Phuket`, `Grab`, `LINE`, `7-Eleven`, `pad-kra-pao`, `khao-soi`).

### Unicode & Font Rendering Rules
- **Sound Spelling Storage & Font:** Stored in **Unicode NFC**, rendered in **Noto Sans** (verified on iOS Safari & Android Chrome so stacked combining diacritics on `ʉ̀`, `ɛ̂`, `ɔ̌`, `ə̀` never clip or collide).
- **Search Normalizer:** Indexed with an **ASCII-folded search normalizer** (`u`/`ue`→`ʉ`, `e`/`ae`→`ɛ`, `o`/`aw`→`ɔ`, stripping diacritics) so plain English keyboards always match.
- **Pasted Thai Script Normalization:** Handled in Step 0 by our TypeScript normalizer (reordering mistyped vowels/tone marks and stripping zero-width spaces while deliberately preserving chat elongations like `น้าาา`; see [Chapter 09](./09-nlp-pipeline-and-qa-eval.md)).

### A. Complete 42 Living Consonants, Unreleased Finals & Glottal Stops

| Sound Type | Sound Spelling | English Anchor | Pronunciation Rule |
| :--- | :---: | :--- | :--- |
| **Unaspirated Initial Stops** *(zero puff)* | **`bp`** (ป), **`dt`** (ต/ฏ), **`g`** (ก) | s**p**ot, s**t**op, s**k**y | Zero breath release. `dtà-gìap` (ตะเกียบ = chopsticks), `bplaa` (ปลา = fish) — never `tà-gìap` or `plaa`. |
| **Aspirated Initial Stops** *(strong puff)* | **`p`** (ผ/พ/ภ), **`t`** (ถ/ท/ธ/ฐ/ฑ/ฒ), **`k`** (ข/ค/ฆ) | **p**et, **t**in, **k**iss | **No `h`:** `p/t/k` (`pǒm`, `pèt`, `kráp`) avoids `ph`→`f` and `th`→`thin`. *(Rare Pali loans like `บัณฑิต` realize `ฑ` as `d`, handled in lexicon.)* |
| **Zero / Glottal Initial** | *(vowel onset)* (**อ**) | silent onset | `อ` is a silent mid-class carrier for vowel-initial syllables (`ao` เอา, `à-rɔ̀i` อร่อย). |
| **Unreleased Final Stops** | **`-p`**, **`-t`**, **`-k`** | stop-lip / stop-tongue | Close airflow cleanly at syllable end with zero breath puff (`kráp`, `pèt`, `bàat`, `yók`, `dtà-gìap`). |
| **Glottal Stop After Short Open Vowels** | *(unwritten `ʔ`)* | sharp catch ("uh-oh") | Short open syllables (`ná`, `kâ`, `sà-`) end abruptly with a crisp glottal stop rather than trailing off. |
| **Voiced Initial Stops** | **`b`** (บ), **`d`** (ด/ฎ) | **b**ed, **d**og | Standard voiced `b`/`d`. |
| **Initial `ng`** | **`ng`** (ง) | si**ng** (syllable start) | Drilled via true minimal pair vs. `n-` in Lesson 0 (`ngaan` งาน vs. `naan` นาน). |
| **Affricates & Fricatives** | **`j`** (จ), **`ch`** (ฉ/ช/ฌ), **`s`** (ส/ศ/ษ/ซ), **`f`** (ฝ/ฟ), **`h`** (ห/ฮ) | **j**ar, **ch**at, **s**end, **f**og, **h**ave | `j` is unaspirated; `ch` is aspirated. |
| **Sonorants** | **`m`** (ม), **`n`** (น/ณ), **`y`** (ย/ญ), **`r`** (ร), **`l`** (ล/ฬ), **`w`** (ว) | Standard English | Local Tips note colloquial Bangkok `r`→`l` or cluster drops (`kráp` → `káp`). |

*(Complete tally: `1+2+1 + 3+6+3 + 1 + 1+2 + 1 + 1+3+4+2+2 + 1+2+2+1+2+1 = 42` living consonants; obsolete `ฃ` and `ฅ` excluded.)*

### B. Complete Vowel & Offglide Inventory
Doubled letters always signal a long vowel (~2× duration):

| Short | Long | Sound Cue | Short | Long | Sound Cue |
| :---: | :---: | :--- | :---: | :---: | :--- |
| **`a`** | **`aa`** | f**a**ther (short vs. held) | **`u`** | **`uu`** | f**oo**d (short vs. held) |
| **`i`** | **`ii`** | mach**i**ne | **`e`** | **`ee`** | p**e**t / h**ey** (pure, no `-y`) |
| **`ʉ`** | **`ʉʉ`** | Say **"oo" (food) with lips spread wide into a smile** | **`ɛ`** | **`ɛɛ`** | c**a**t / b**a**d / c**a**re (wide mouth — distinct from `e`) |
| **`o`** | **`oo`** | g**o** (pure, no `-w`) | **`ɔ`** | **`ɔɔ`** | British **law** / **more** without `r` *(non-merged cue + audio)* |
| **`ə`** | **`əə`** | b**ir**d (British, no `r`) | **Diphthongs** | **`ia`**, **`ʉa`**, **`ua`** | `ia` (ear), `ʉa` (unrounded `ʉ` gliding to `-a`, `rʉa` เรือ), `ua` (tour) |

**Key Offglide & Length Rules:**
- **Standard offglides:** `ai`/`aai` (`mâi`, `jàai`), `ao`/`aao` (`ao`, `kàao`), `əəi` (`ləəi`), `ɔi`/`ɔɔi` (short **`ɔi`** in `-่อย`: `à-rɔ̀i` อร่อย, **`nɔ̀i`** หน่อย [matching Paiboon Dictionary] vs. long **`ɔɔi`**: `rɔ́ɔi` ร้อย, `kâao sɔɔi` ข้าวซอย [Mid tone], **`nɔ́ɔi`** น้อย), `ui` (`kui`), `ooi` (`dooi`), `iu` (`hǐu`), `eo`/`eeo` (`reo`), `ɛo`/`ɛɛo` (`lɛ́ɛo`).
- **Triphthong offglides:** `uai` (`muai`, `chûai`, `dûai`), `iao` (`dǐao`, `bprîao`), `ʉai` (`nʉ̀ai`).
- **Written-short, read-long words:** `ได้` (`dâai`), `ไม้` (`máai`, e.g., `ผลไม้` `pǒn-lá-máai`), `ใต้` (`dtâai`), `เก้า` (`gâao`), `เท้า` (`táao`), `เช้า` (`cháao`).
- **Standalone vs. Compound `น้ำ`:** Standalone stressed `น้ำ` is long (`náam`, e.g., `náam sɔ̌ɔng kùat`); compound-initial `น้ำ-` shortens to `nám-` (`nám-kɛ̌ng`, `nám-bplaa`).
- **Meaning-critical contrast:** `pèt nɔ́ɔi` (เผ็ดน้อย, High + long = *"less spicy"*) vs. `pèt nɔ̀i` (เผ็ดหน่อย, Low + short = *"a bit spicy, please"*).

---

## 2. Tone Syllables: Colour, Diacritic and Tone Stroke (WCAG 2.x Verified)

- **Every syllable carries three cues `[MVP v1.0]`:** **(1) Sound Spelling diacritics**, **(2) the tone colour** of the syllable text and **(3) a tone stroke** under the syllable, rendered **per syllable** inside multi-syllable words (`sà-gɛɛn`, `ngən-sòt`). Tone is **never encoded by colour alone** (WCAG 1.4.1): the diacritic and the tone stroke carry it for colour-blind learners, and the stroke stays as the hint when Sound Spelling is hidden (`Say it first`, Stage 3 `Peek`).
- **Boxless rendering:** the syllable is Noto Sans at weight 600 in its tone colour (`text-tone-<tone>`), with no surface, border or box. The stroke is a thick line with round caps in the same colour, as wide as its syllable. It is `aria-hidden`; the tone name is `sr-only` text inside the syllable span.
- **The stroke shows how the voice moves, at its true height:** each tone has one curve in [`packages/ui/lib/tone-strokes.ts`](../../packages/ui/lib/tone-strokes.ts), so the stroke of a high tone sits higher on the screen than that of a low one. The syllables of a row stand above their strokes on one baseline, because a phrase at five heights is hard to read. Strokes inside a phrase never touch or join.
- **Phrase sizes:** syllable and stroke scale together, in the three sizes that `phraseSizes` in [`packages/ui/lib/tone-strokes.ts`](../../packages/ui/lib/tone-strokes.ts) defines in px. A phrase steps down to the next size when a word is wider than the row, and from Phrase to Long phrase when it needs more than two rows.

  | Size | Used for |
  | :--- | :--- |
  | `phrase` | The Phrase Card on a desktop, the dish page |
  | `long` | Long phrases |
  | `list` | The Phrases list, price answers, words too wide for `long` |

  The large line of a Phrase Card on a phone takes a size of its own between 48 and 23 px, the largest at which the whole card stands on the screen ([`card-fit.ts`](../../apps/web/src/features/phrases/card-fit.ts)). `phraseSizeAt` gives its stroke in the same proportion.

- **Rows break between words:** syllables of one word join with a hyphen in `foreground`. A row breaks after a hyphen only when the word is wider than a row at every size, which happens at 150% and 200% text. A syllable is never split.
- **Mid is ink:** the mid tone uses the body `foreground` colour, mirroring the romanisation, where mid has no diacritic. Only the four marked tones get a hue.
- **Play is the ball that rides the strokes:** a ring waits on the first stroke until the clip sounds and its clock runs. Then the ball appears on that stroke, without flying there from Play, rides each stroke and goes home when the clip ends or a second tap stops it. In the Phrases list, which has no Play button, it shrinks away on its stroke instead. Strokes ahead dim to 75% (56% in dark) and fill as the voice passes; the words never move or change colour. On every animation frame [`createVoiceClock`](../../apps/web/src/ride/voice-clock.ts) smooths the player's position, because browsers repeat a value for some frames, and [`syllableAt`](../../packages/content/lib/syllable-timing.ts) turns it into a syllable with the times measured in that clip ([ADR-0009](../../docs/adr/0009-ai-generated-content-and-preview-audio.md)). In a pause the ball waits at the end of its stroke. A clip without measured times is shared out by vowel length, an estimate that ignores pauses. For a new row it shrinks away and grows at the start of that row, so it never crosses a word. With reduced motion it stands in the middle of each syllable in turn. The ride lives in [`apps/web/src/ride`](../../apps/web/src/ride/use-ball-ride.ts).
- **Single-Source-of-Truth Enum:** every syllable renders from one strict enum (`tone: "mid" | "low" | "falling" | "high" | "rising"`), unit-tested so diacritic, colour and tone stroke cannot diverge. Colours live in `designTokens.<theme>.tone` in [`packages/ui/lib/design-tokens.ts`](../../packages/ui/lib/design-tokens.ts) ([ADR-0004](../../docs/adr/0004-brand-palette.md)).

| Tone | Diacritic | Light text | Contrast on page / card | Dark text | Contrast on page / card | Tone stroke | Example |
| :--- | :---: | :--- | :--- | :--- | :--- | :--- | :--- |
| **`mid`** | *(none)* | `#112D4E` (ink) | 13.04 / 13.91 | `#F1F1F3` (ink) | 17.95 / 15.08 | flat, in the middle | `maa` (มา), `ao` (เอา) |
| **`low`** | `à` | `#384DA9` | 7.02 / 7.49 | `#87A9FF` | 8.82 / 7.41 | starts low, sinks | `jàai` (จ่าย), `pèt` (เผ็ด) |
| **`falling`** | `â` | `#643404` | 9.67 / 10.32 | `#FBB53F` | 11.36 / 9.55 | starts high, drops | `mâi` (ไม่), `kâ` (ค่ะ) |
| **`high`** | `á` | `#2A753F` | 5.30 / 5.65 | `#7AE399` | 12.80 / 10.76 | high, lifts at the end *(Bangkok `35/45`)* | `ná` (นะ), `kráp` (ครับ), `ká` (คะ) |
| **`rising`** | `ǎ` | `#9E478F` | 5.24 / 5.60 | `#DA85C9` | 7.89 / 6.63 | dips, then rises | `mǔu` (หมู), `sǎam` (สาม) |

- **Contrast floor:** every tone colour reaches 4.5:1 on the page, card and `muted` surfaces in both themes; `packages/ui/tests/palette-contrast.test.ts` fails the build otherwise.
- **Colour-blind separation (Machado 2009 full-severity simulation, OKLab ΔE x100):** every tone pair stays at least 11 apart in normal vision, 6.5 under protanopia and deuteranopia and 4 under tritanopia, and pairs whose tone strokes point the same way (low/falling, high/rising) stay at least 10 apart under every vision type. The weakest pairs are light tritan low/high (6.1) and light protan low/rising (6.8); both have strokes that move in opposite directions and different diacritics, so the other two cues separate them.
- **Tones never read as interface or error colours:** each marked tone stays at least 16 from ink, at least 10 from the navy `primary`, ice and the focus ring, and at least 12 from the error red in normal vision (7 under each colour-blind simulation).

> **Never mix tone colour and consonant class colour:** a tone colour always means **Spoken Syllable Tone**. In v1.5 Reading Path, Consonant Class uses neutral geometric badges (`▲ High`, `■ Mid`, `▼ Low`).

---

## 3. Street-Natural Pragmatics, Particles & Pronouns `[MVP v1.0]`

1. **Particle-First Onboarding (Not Binary Gender):** Onboarding asks **"Which polite particle do you use? `kráp` (ครับ) / `kâ` (ค่ะ/คะ)"** — immediately intuitive and matches how Thai actually works.
2. **Exact Female Polite Particle Rules (`ค่ะ` vs. `คะ`):**
   - **Statements, polite requests, answers & embedded-question statements → `ค่ะ` (`kâ`, Falling):** `mâi pèt kâ`, `pûut cháa cháa nɔ̀i kâ`, `mâi rúu wâa tâo-rài kâ` (*"I don't know how much"* = statement).
   - **Direct questions, immediately after `นะ`, calling attention & `สิ`/`ล่ะ` → `คะ` (`ká`, High):** `tâo-rài ká`, `jàai ruam gan ləəi ná ká`, `pîi ká!`, `kruu ká!`, `sì ká`.
3. **Strict Separation of User vs. Vendor Particles:**
   - **User speech & counter-replies** render **only** the user's chosen particle (`kráp` OR `kâ/ká` — never both side-by-side).
   - **Vendor / local audio & script** follow the **vendor's** voice and sentence type (`ครับ` for male vendor; `คะ` for female direct questions like `งั้นสแกนหรือเงินสดคะ?`, `ค่ะ` for female statements), dynamically synced to whichever M or F clip is playing.
4. **Context-Aware Pronouns & Kinship:**
   - **Pro-drop default** in short street requests.
   - When "I" is needed: teach **`pǒm`** (`ผม` — standard polite male "I") for `kráp` speakers and **`chán` / `nǔu` / own nickname** (`ฉัน` neutral female; `nǔu` younger; own nickname warm/casual) for `kâ` speakers — noting that while adult men sometimes use nicknames among close friends or family, with strangers and service staff they should default to `pǒm` or pro-drop.
   - Ban robotic bare `คุณ` (`kun`) in street/gym contexts, with one exception, the learner's "And you?", which is `kun lâ` (คุณล่ะ) because it is polite to most adults and needs no guess about age; otherwise default to `pîi` (พี่) when unsure of age (`nɔ́ɔng` only if clearly younger; `kruu` for Muay Thai trainers); ban formal `dì-chǎn` (ดิฉัน) unless formal register is explicitly requested.

---

[← MVP Schedule & Gates](https://linear.app/tomasz-goral/document/product-vision-05-mvp-build-schedule-and-validation-gates-2ce2e0437294) · [Index](https://linear.app/tomasz-goral/document/product-vision-00-overview-e410c2fa17ed) · [Next: UX Wireframes & Core Flows →](./07-ux-wireframes-and-core-flows.md)
