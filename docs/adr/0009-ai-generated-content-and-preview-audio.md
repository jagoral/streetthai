# AI writes and approves the library for testers, and only the owner and a native speaker open it to everybody else

The library is everything StreetThai gives a voice: **Phrase Cards**, **Reply Variants**, **Build-up** steps, **Word Set** words, prices and dishes. Opus subagents write it as text, code checks it, a second Opus subagent reads it blind, a dictionary and film subtitles are compared with it, two readers from other models judge it again, and an **AI Approval** lets ElevenLabs `eleven_v4` record **Preview Audio** for family and friends. Sound still comes after text, because a clip costs credits and a wrong word is cheap to fix as text and expensive to fix as sound. A live build, which strangers can open, loads a pack only after the owner approved each text, a native Thai speaker read the required list, and the native spot-check of its sound passed. Tone, Sound Spelling and polite-particle errors are a kill-condition, so the automated checks run on every item in both cases. No native speaker reads before the end of January 2027, and nothing for testers waits for one. Until then, AI models from more than one company confirm the quality, as the owner decided on 26 December 2026.

```mermaid
flowchart LR
  M["Library manifest: Topics and briefs, in English"] --> W["Opus subagent writes an answer file"]
  W --> K{"Code checks the text"}
  K -->|problems listed| W
  K -->|pass| T["Checked text, committed in packages/content-pipeline"]
  T --> B["Blind reviewer: translates back, then scores"]
  B -->|problems listed| W
  B --> D["Dictionary, film subtitles and two more readers"]
  D --> A{"AI Approval"}
  A -->|doubt| H["Held with its reasons, stops nothing else"]
  A -->|approve| G{"Recording gate reads origin/main"}
  G --> V["ElevenLabs records, transcribes and aligns"]
  V --> C["src/content/packs, clips on R2: testers only"]
  C --> N["Native speaker reads the required list"]
  N --> O["Owner decides on the review page"]
  O --> S["Native spot-check of the sound"]
  S --> L["Live build"]
```

## Text is finished before any sound is bought

`packages/content-pipeline` has separate commands for text and for sound, and no command does both. The text commands need no key and cost nothing. The writer is not a function call but a folder: `content:brief` writes one request file per item into the gitignored `.content-drafts/`, an Opus subagent writes an answer file beside it, and `content:check` reads the answers. An answer that fails is thrown away and asked for again with its problems listed. Nobody edits an answer, because a hand-patched word skips the rules that produced the rest of the line.

**Every check that can fail without audio runs before audio.** Besides the Sound Spelling, particle and price rules, the text check divides the Thai into its syllables, so forced alignment cannot fail later on a line it was paid for. It also checks that every letter has a known width and that the line fits every desktop stage in one row or two.

**Checked text is committed as the writer's own answer** in `packages/content-pipeline/lib/data/library/`, one file per **Topic**. The app cannot import from there, so unapproved Thai never reaches a **Learner**. The card is built from the answer each time it is read, so a rule that changes is applied to the whole library by the next test run.

## Every item has one record, and its hash ties each verdict to the exact text

The manifest lists every item of the approved library map with its brief. `content:manifest` builds it from the map in `lib/data/library-map/`, and a test keeps the two equal. A phrase recorded before the map that the map replaced stands in the Scene of its replacement, right before it. The prices and dishes keep a pack of their own, `thin-slice`. Each item has a permanent id, unique across the library: the same intent keeps its id, and a new intent gets a new one. Its record holds the hash of the text, the blind reviewer's verdict, the tone check, the AI Approval, the native verdict where one is required, the owner's decision, and their dates. The hash covers everything a **Learner** reads or hears and leaves out the **Topic**, the order and the access label, so moving a phrase keeps its approval and changing one tone mark loses it.

**The library holds at most 530 phrases, 490 words in Word Sets, 24 Topics and 11 Build-ups**, the owner decided. A test of the map (`library-map.test.ts`) guards these numbers.

**The blind reviewer translates the Thai back before it sees the intent.** `content:brief` writes the scoring request only after the back-translation has been handed in, so the reviewer cannot read the answer into the Thai. It then scores meaning, naturalness, word order, register, brevity, replies and consistency from 0 to 2. Any 0, or fewer than 12 of 14 points, fails the text. The scoring request says where the line is said, because a line can rightly hold more words than its meaning, and shows its **Word Meanings**, so that a new meaning is judged and not only stored.

**The simple line comes first.** The first line for a need is the shortest one that Thai people really say, understand at once and find respectful, always with its polite particle. A longer or more polite line is a phrase of its own after it, only where a **Learner** gains something. `fullerVersionOf` in the map links it to the simple one. The pack names the pair in `fullerVersions` of its **Topic**, once both phrases are published. It is not on the card, because a new field there would make every approval stale. The library check refuses a chain, and a second fuller version of one phrase. The writer and the blind reviewer both work by this rule.

**"And you?" is `kun lâ`, the only line with `คุณ`.** A bare `คุณ` sounds distant at a stall or in a gym, so the text check refuses it everywhere else. Here it is polite to most adults, while `pîi` makes a beginner guess whether the other person is older. The tip gives `pîi lâ` as the warmer choice, and Thai people still say `pîi` in their replies.

**Word Meanings of Reply Variants have a check of their own.** The writer of a card gives none in a reply. `content:replies <topic>` asks for them later, and another subagent must call every meaning of a reply right before `reply-meanings.json` holds it. Each record is tied to a hash of the English, Thai and Sound Spelling of the reply, so a changed reply has no Word Meanings until new ones are checked. `content:topics` puts them on the published cards. They stand outside the hash of the card's text, so adding them to a reply neither ends an approval nor needs a new recording. Any change to the Thai, Sound Spelling, English or tip of a card still ends its approval. For testers the second subagent is enough. Before a live build the native speaker reads every one of them (`lib/reply-reads.ts`).

**What a review finds goes into the brief.** The map keeps it as a hint on the phrase, and the writer reads it with the next request, so nobody edits Thai by hand and the next version does not repeat the mistake. An item that cannot become good enough gets a proposal to hold or cut it, with a reason. The owner's page shows the proposal, and only the owner decides. A phrase published before there were **Word Meanings** is written once more with them, and keeps its Thai so that its clips can be used again.

**What people decide and what AI decides are never in one file.** `content:review` builds a page that shows every item with its verdicts. The page exports the owner's decisions as a file, and `content:decide` is the only code that turns such a file into decisions. The export carries a fingerprint of the page it came from, so decisions made on a page that no longer matches the library are refused. The decision, native-verdict and spot-check files change only in a pull request the owner merges.

**The owner may also cut a phrase or a dish in a chat.** `content:decide --chat` records it with the date, the thread, the question and the owner's exact words, and only after the owner named it, or was asked about it by name. The record says that the owner read no text, so nobody can take it for a decision on the review page. A phrase the owner wants to keep needs no record, because an undecided one stays. A chat can do nothing else: no approval of a text, no native check, nothing on Allergy Cards, and no limit on credits, size or time. The code refuses every decision but a cut, and everything that is no phrase and no dish.

**The coordinator thread may merge a pull request that only removes phrases cut this way.** The owner allowed it in the same chat on 25 December 2026. The question was "May I merge the removal of your five old phrases (PR 254), and later ones like it?", and the answer "yes to all". Such a pull request holds the record of each cut, the refreshed packs and lists, and where a saved phrase and an old link lead. With anything else in it, the owner merges it. Native verdicts, spot-checks, the owner's approvals, Allergy Card copy, and limits on credits, size or time always need the owner's own merge.

## Two sources that are no language model, and two readers who are not the writer, check every line

The writer and the blind reviewer are one model and can share a mistake. `content:evidence` therefore asks two sources that are no language model and stores only what they say about our words in `evidence.json`. The downloaded files stay in the gitignored `.content-drafts/`.

| Source | What it checks | Its weight | Licence |
| :--- | :--- | :--- | :--- |
| Wiktionary, as [Wiktextract data from kaikki.org](https://kaikki.org/dictionary/Thai/) | Tone and vowel length of every word, or of the words a compound is made of | Another reading holds the item. The reading of the whole word counts before that of its parts. A word it lacks is a small doubt | [CC BY-SA 4.0 and GFDL](https://en.wiktionary.org/wiki/Wiktionary:Copyrights): the readings in `evidence.json` stay under it and name the source |
| [OpenSubtitles v2018](https://opus.nlpl.eu/OpenSubtitles-v2018.php) of OPUS, 9.1 million Thai lines | How often a line is said, and whether its words are far more common in another order | A small doubt only. Subtitles are often translated, so they are a sign and no proof | OPUS names no licence. It asks for a link to [opensubtitles.org](http://www.opensubtitles.org/) and to cite Lison and Tiedemann, 2016, "OpenSubtitles2016". We store counts and our own words, never a subtitle |

A word whose spelling differs from the dictionary on purpose stands with its reason in `lib/data/settled-readings.ts`.

`content:second-read` then gives each line to two more readers, and stores their marks for meaning, correctness, real use, simplicity and respect in `second-reads.json`, tied to the item and its exact text. What a reader wrote before it saw more is stored too. The blind reviewer is the only model that reads tips:

- **The street reader** (Claude Sonnet) first writes the shortest respectful line Thais would say in the situation, and only then sees ours. Where the two main lines differ, its own is kept as a small doubt, which is our best sign of whether a line is the simplest one.
- **Gemini 4 Neon**, a model of another company, translates the Thai back before it sees the meaning. It gets only the Thai, the English meaning, the situation and neutral instructions: no project name, no code, nothing personal and never a line on allergies. It is still a language model and no native speaker, and it is used only through the owner's subscription.

**One reader is enough to hold a text.** A 0, or two points lost on one line, holds the item, whatever the others say. The text is written again through the pipeline or stays held; readers who disagree are never settled by a majority, and a second answer of one reader about the same text is refused. A single point lost stays as a reason for the native speaker.

**We measured the checks with planted errors** on 25 December 2026, with the rules as they run.

| Planted | What happened |
| :--- | :--- |
| 3,468 wrong tones | 99.9% refused or held (99.7% without the dictionary) |
| 787 wrong vowel lengths | 98.0% refused or held (76.5% without the dictionary) |
| 1,746 pairs of neighbouring words changed over | 38% noted by the subtitles, which hold nothing. They also note 34 of our 699 lines as they are |
| 64 lines with a wrong order, ending, meaning, register or word, or with padding | Held by the street reader 57, by Gemini 63, by either 64 |
| 67 lines without a planted error | Held by the street reader 1, by Gemini 0 |

These numbers are kinder than real life. Claude wrote the errors, so nobody planted a kind Claude does not think of, and 24 of the 64 lines had only a changed word order or ending. Half of the batch was wrong, while a real batch is mostly right and tires a reader more. No native speaker confirmed the 67 lines. The limit of two points was chosen on the same lines. Even 64 of 64 leaves room for about one missed error in twenty. The blind reviewer found 63 of the 64 with this form, but works with seven other criteria and passes a text that loses two points, so its real rate is not measured.

## An AI Approval opens an item for testers, and nothing else

`content:approve` writes `ai-approvals.json`: for each item the hash of its text, approve or hold, a risk level, every reason, the scores, the reviewers and the date. The hash ties it to the exact text, so one changed tone mark takes the approval away.

**A doubt holds one item.** AI holds a text that the blind reviewer failed, one with a tone that neither its letters nor a dictionary explain, one the map proposes to hold or cut, and one on health, medicine or danger whose facts nobody checked against an official source. It never approves a line on allergies. A list of English and Thai words finds these lines (`lib/data/safety-rules.ts`), so a danger that the list does not name gets through. A line that claims nothing gets a fact check that says so, without a source. A text that one of the readers has not read has no AI Approval, and the gate holds it. A smaller doubt, such as a loanword with an irregular tone, gives a medium risk and is kept as a reason, so that a native speaker can start with the riskiest items. The gate asks the same questions again when it opens, so an approval from before a stricter rule does not count. Any thread may run `content:approve`, and its file needs no merge by the owner.

**A person always outranks it.** The owner's Hold and Cut stand whatever AI says, and a Change stands until there is another text. A native "no" to any part holds the text. A "no" to the Thai or the Sound Spelling stands while the main line stays the same, also with another tip or reply, until the native speaker reads it again. It takes the published card out with the next `content:topics`; the item comes back under its own id once a new text is recorded, so a saved phrase finds it again.

**An AI Approval never opens a live build.** `recordSpotCheck` is the only code that makes a pass, and it refuses while one text of the pack lacks the owner's approval or a required native verdict (`liveDoubts` in `lib/spot-check.ts`). A refresh does not ask about approvals again; it only compares each card's text and clips with what the native speaker heard. A new or changed card therefore clears the pass, so nothing AI approves later slips into a pack that is live. Word Meanings of **Reply Variants** that come or change after the pass clear it too, until the native speaker has read them. A later Hold or Change by the owner keeps the pass and the card. To take a wrong line out, the owner cuts it, or the native speaker refuses its Thai or Sound Spelling. Tests build a pack that only AI approved, try to pass it, and fail if a live build shows a card of it. Nothing catches a pass that somebody types into `spot-checks.json` by hand, so the owner's merge guards that file.

## A published pack follows the manifest and the decisions

One **Topic** is one **Studio Pack**: its title, access, story, confirmed culture notes, Scenes, best-known phrase and cards in one file. Nobody edits that file. `content:topics` derives it from the manifest, the owner's decisions and the cards already published, and a test fails while a committed pack differs. The command makes no text and no sound and needs no recording gate, so a new label, story or order reaches **Learners** without audio.

- **A phrase that moves on the map** takes its clips along and gets the access of its new **Topic**. Whoever moves it edits the map, runs `content:manifest`, `content:native` and `content:topics`, and changes the list of free phrases that `committed-packs.test.ts` names.
- **A phrase that the owner or AI holds** stays as **Learners** have it.
- **A cut phrase** leaves. One that the map replaced stays until its replacement is published or cut too, so nobody who paid has fewer phrases in between. A wrong line is marked `leavesAtOnce` in the map and does not wait.
- **A pack is whole** once every item the owner has not held or cut is published, an approved one in its approved text. An unpublished item that only AI holds counts as missing, so a live build waits for the owner's word on it. It stays whole when an item is added or rewritten later, because the older, checked card is still good.
- **A culture note** is a claim until a native speaker confirms it. It enters the pack only with a confirmation of its exact words; `content:manifest` prints the hash to record and refuses one of other words.
- **A note "Good to know"** is one interesting fact beside a phrase, for a few phrases only and never on an allergy. The map names each source and the day somebody read it. It enters the pack once two models of different companies, neither of them its writer, found no serious doubt, each without the answer of the other. They judge whether it is true, still true, and right in the eyes of a Thai person. One serious doubt holds it, and a changed word needs both again. The record says "ai", and a live build shows only a note that a native speaker confirmed.
- **A new field of a Topic** starts optional, because `content:manifest` and `content:topics` read the old files before they write new ones. Run both, then make it required and add it to the two fixtures with a Topic, `frozen-library.json` and `placeholder-thin-slice.json`, and to the test builders of `packages/content` and `packages/content-pipeline`.

**A Word Set is a pack of its own**, with only words. `wordSet` holds its title, a short note and the phrase of the map it ends on. Its Topic and its access come from that phrase, so nobody has to keep them the same in two places. Only `freeBy` in the library map makes a set free whose Topic needs the **Thailand Pass** ([ADR-0012](0012-entitlements-and-paddle-checkout.md)), and it holds the exact words of the owner. Its place in the list does not: `word-groups.ts` holds the groups, and a test of the map fails for a set without one. A word without a clip in both voices is left out and does not hold back the set; a set without its phrase, or without any word that has sound, is not shown.

## The app knows the whole library at once and loads one Topic at a time

`src/content/index.json` holds what lists and the Paywall need: each **Topic** with its Scenes, the tone strokes of its best-known phrase and whether it has Preview Audio, and each phrase with its meaning, its first tone and its number of **Reply Variants**. It lists a **Build-up** only when every step is published with a clip in both voices, so no Learner meets one with a gap. The library check refuses a **Build-up** that says a line no pack has. Of a **Word Set** it has the title, the phrase and how many words have sound, and of the dishes only how many there are. It also says whether every line of the **First Conversation** has a clip in both voices. The **Word Meanings** of the three **Reply Variants** in it stand in `packages/content/lib/data/first-conversation.ts`, and a test compares them with the Sound Spelling of the replies. The index is about a twentieth of the size of the packs. `content:topics`, `content:publish` and `content:spot-check` write it from the packs, and a test and the web build refuse one that differs. The catalog therefore answers `topics` and `phrases` without waiting, and loads a pack only for a card. Tests of screens that show Topics use the small library in `apps/web/tests/topic-library.ts`.

**What grows with every Word Set and dish loads later.** `src/content/lists.json` holds the words, the note and the letters of each **Word Set**, and the name, kind and description of each dish. Only the search and the page of a **Word Set** need them. The search loads them after the page, and the page of a set has its own words in its HTML. The same three commands write the file, and the same checks refuse one that differs. `light-start.test.ts` fails when a start file holds any of it.

**A page's HTML never holds the whole list.** Every phrase has two prerendered pages, so a list in each of them makes the build grow with the square of the library. A phrase page therefore names only the phrases of its own **Topic**. The page of a free **Topic** holds the rows of its cards, and that of a paid one its text alone, because the browser loads those cards once it knows the **Entitlement**. The page of a free **Topic** has room for 40 phrases under its raw ceiling, about twice what a **Topic** may hold: what a page repeats has one short class in `styles.css`, and the page hands its cards to the app as short lists (`packed-cards.ts`). The size test checks the room.

**The phone stores the card data of every pack, and the pages of free phrases and free Word Sets alone.** With 350 phrases, the pages of Pass phrases would take more room than everything else together. The app draws a phrase from its card data, so all text still works offline. When a Learner opens the address of a Pass phrase itself, the service worker answers with `/phrases/app-shell`, the frame of the app without a screen, and the router fills it with the screen of the address. It does so with a signal too, so a weak one never keeps a Learner waiting. It answers only for the phrases of its own version: an address it does not know may be a phrase added since the install, so it goes to the server. The server still has every page, for a browser that has not installed the app. The access rules live in the app and not in the pages, so they are the same either way. A new kind of page for paid content is left out in the same place, `pagesLeftOut` in `apps/web/vite.config.ts`.

**The phone keeps every Audio Clip that it has downloaded**, up to 20 MB, in a database of its own (`apps/web/src/audio/kept-clips.ts`). It fetches nothing for that alone, so a **Learner** at a stall without a signal still hears what they heard before, and WebKit does not download the same clip again at every visit. The clip that was unused for the longest time goes first, and all of them go when the browser runs short of space, before anything of the app. The database holds the addresses and their order, no times. A clip that was never loaded stays silent without a signal, so no screen claims that sound works offline.

**The size of the installed app has a ceiling per phrase and per Topic**, in `apps/web/tests/precache-size.test.ts`, so new phrases never need a new number and heavier pages fail the check. A new kind of page gets its own allowance there. Each picture of a **Topic** or a **Word Set** has one as well, and no picture may be larger. A picture is a file and never part of the HTML, so the phone stores it once for all pages and shows it offline. A **Topic** without a picture has a plain coloured square, so new Topics can ship before their picture is drawn. `library-size.yml` builds the app with a filler card for each of the 223 phrases and runs the same tests, except four that compare the committed library with the map, so a slow suite or page shows before the phrases exist.

## The recording gate lets the approved items through and names the held ones

`content:voice` builds no ElevenLabs client until the gate has passed. The gate reads the library from `origin/main`, so a local edit approves nothing. A text passes with an AI Approval, or with a blind review, the owner's approval and every native verdict that text needs. Any other item is held: Learners keep the card they have, and the command prints each held item with its reasons. The gate stops everything only when an item left the manifest, because then nobody knows what happened to it. A **Topic** with nothing approved is not recorded.

A draft is published only when it holds exactly the approved items and the held cards Learners already have, so an old or partial draft takes nothing away from Learners. A published clip is used again only when its voice and its Thai are both equal; when only the Sound Spelling changed, the clip stays and is timed again.

**A published clip that sounds wrong is taken again by name:** `content:voice <topic> --retake <clip>`, at most five clips at once. Nothing else is recorded in that run. The gate, the sound checks and the credit limit work as for a first take, so a held item gets no new sound. Learners keep the published clip until `content:publish` ships the draft. The new clip then has an address of its own, and the old one stays in storage.

**Agents use the ElevenLabs and R2 keys only through `content:voice` and `content:publish`.** The keys are the owner's. The commands read them from the environment, and nobody prints, logs or commits them. No other ElevenLabs tool makes library audio, because only these commands pass the gate.

## Code derives every tone from the Thai letters and compares it with the Sound Spelling

A line's tones come from the same writer as its Thai, so a wrong tone looks consistent. The tone check therefore derives each tone from the letters alone: the class of the opening consonant, the tone mark, and whether the syllable ends in a stop. A syllable takes its class from the single consonant before it when that consonant carries an unwritten vowel, which is why the second syllable of `ตลาด` is low.

A mismatch goes to the native speaker and blocks the owner's approval until they confirm the tone. AI may approve the text when a dictionary writes the word out with our tone: `lib/data/tone-evidence.ts` keeps the word, the reading and the link. A word no dictionary has is held. A short exception list holds words whose spoken tone differs from their spelling. It holds only what chapter 06, chapter 07 or the golden corpus already fixes, which is `ไหม`, said `mái`, and `ก็`, said `gɔ̂ɔ`. Only a recorded native verdict adds a word for everybody.

The check trusts the Sound Spelling for where a syllable ends and for how long its vowel is. It finds wrong tones but not every wrong vowel length, which the blind reviewer and the native speaker cover.

## Code picks what the native speaker must read before a live build

The required list is every free phrase, every **Build-up** step, single word and reaction, every item of a **Topic** marked for full reading, every tone mismatch, every text the blind reviewer failed, and 20% of the rest of each **Topic**. The sample uses a fixed seed and the list is stored, so nobody can draw again until an easy sample comes up. An item never leaves the list. `content:native` stores the list. The native speaker works on a page of their own, marks the Thai, the Sound Spelling and the tip separately, and exports a file that the same command records. A text is read once, so an old file cannot replace a "no". An error in the Thai or the Sound Spelling of a sampled line adds its whole **Topic**, because one sampled error means the unsampled lines are likely to carry the same fault.

**The page also holds every card whose replies have unread Word Meanings**, on the list or not. They get a mark of their own, tied to exactly the replies and Word Meanings that were shown. A "no" to them refuses no line and no clip; it only keeps the **Topic** out of a live build until there are other Word Meanings and the native speaker has read those.

## User-testing builds load generated packs, and live builds load only spot-checked packs

Every Phrase Card carries a review status: `placeholder`, `generated` or `audited`, and every pack records whether its spot-check passed, with the reviewer and date. User-testing builds load `generated` and `audited` cards from any pack that passed the automated checks. An AI-approved card is `generated`. Staging and the PR previews ask for no password, so the owner sends their links only to family and friends. Every build that is not live answers with `x-robots-tag: noindex, nofollow`, so search engines do not list it (`indexingRules` in `apps/web/vite.config.ts`). Live builds load only packs whose spot-check passed, so the first stranger never hears a pack nobody native has read and sampled. `placeholder` cards exist for internal UI work, hold only Thai the owner supplies or that chapter 06 already contains, and never reach learners or testers. A pack moves into `src/content/` once its clips pass their automated checks. Allergy Cards stay outside this pipeline: they are hand-authored and 100% double-rated under `verify:allergy`, in both phases.

## Sound Spelling is model-written at first and checked by machine on every item

The model writes the Thai, Sound Spelling, tones and **Word Meanings** in one compact line, so they cannot drift apart. It writes each line without its particle, and code adds the one that matches the voice: male `kráp`, female `kâ` or `ká` by sentence type. Every syllable must parse against the Sound Spelling schema and carry a valid tone mark. A word whose Sound Spelling chapters 06-07 or the golden corpus already fix must match it, and a price line must say its amount. Once the build-time G2P Trie in `scripts/g2p/` lands, it re-derives Sound Spelling for every committed item, and any item where G2P and the model disagree goes to the native speaker.

A **Phrase Card** has 0 to 2 **Reply Variants**, as its brief says. A reaction has a **Cue** instead, because an invented reply to "So cute!" would teach something nobody says.

## ElevenLabs pregenerates whole sentences per particle

Each learner line is rendered ahead of time as a full sentence once per particle variant, because splicing a particle onto a shared stem breaks the sentence intonation. Reply Variants use the vendor's voice and particle ([chapter 06](../../internal-docs/product-vision/06-thai-phonetics-and-tone-system.md)). Packs ship with their clips already on R2, so the app never calls ElevenLabs at runtime and no learner data reaches it. Every clip passes an ASR round-trip against its card's Thai, and a mismatch is re-rendered. Clips are MP3 mono, normalized to -16 LUFS with silence trimmed, and carry machine-readable AI-voice metadata for EU AI Act Art. 50(2) next to the visible label "AI voice". The model is `eleven_v4`: it speaks Thai and is generally available with no alpha or beta label, so the [Beta Services Addendum](https://elevenlabs.io/bsa), which bans commercial use of beta output, does not cover it. Every line in both voices is sent with the `[slowly]` delivery tag, the pace the owner chose for beginners, because `eleven_v4` ignores the `speed` setting.

A single word is not spoken alone. The man's voice says a short word twice, and the transcriber cannot recognise one: it hears "But" for บัตร. So the voice says a short sentence, `คำว่า ...` ("the word …") and then the word. `content:voice` listens to the whole sentence, finds the word with the forced alignment, and keeps what follows the middle of the pause before it, with at most 0.25 seconds before the time that the alignment gives the word. That time is where the vowel begins, and a long first sound such as "s" or "m" mostly starts 0.1 to 0.24 seconds before it. Without a clear pause the take is rejected. A word that the voice says wrongly in this sentence has another opening in `otherWordOpenings`: หก ("six") comes after `สี่ ห้า` ("four, five"). Two pronouns are said high although their letters say rising, and the voice follows the letters. For these the voice reads the spelling people use for the sound, ชั้น for ฉัน and เค้า for เขา (`spokenSpellings`). The card keeps its own spelling, and the transcript must write that one. The transcript cannot tell the two tones apart, so whoever records measures the pitch of these clips against known high and rising words. A falling tone that stays high before another syllable, or a rising tone that hardly rises there, is no reason for a new take, because Thai speakers do the same ([Zsiga and Nitisaroj 2007](https://zsigae.com/wp-content/uploads/2015/10/zsiga_nitisaroj_tonefreaturesthai_2007.pdf)). The report says `isFromSentence`. `content:voice <topic> <id>...` records only these items, for a sample somebody can listen to; such a draft cannot be published.

The report of an item is saved after every take, with what the transcriber heard. A run that ends early therefore leaves the reason for each refusal, and the next run uses the clips that passed for nothing.

## Forced alignment gives each clip the time of every syllable

Each clip of a phrase line, Reply Variant or dish sentence carries `timing`: one start and one end per syllable and the clip's length, in seconds. The ball rides by these times, so it keeps to the voice through pauses. Starts alone are not enough: speakers pause up to 0.7 s between words, and the end tells the ball to wait there. Price clips have no timing, because the ball never rides in price practice.

ElevenLabs forced alignment returns a time for each Thai character, and Thai marks no syllable breaks. [`thaiSyllables`](../../packages/content/lib/thai-syllables.ts) therefore divides a line by its Sound Spelling: every syllable may only be written in the ways [`thai-spelling.ts`](../../packages/content/lib/data/thai-spelling.ts) lists, and exactly one division must fit the whole line. A line with none or several fails the text check, so a wrong time is never guessed. The fix is a new entry in that table, never an edit to the pack. Mai yamok (`ๆ`) is written out before alignment, because the mark itself gets almost no time.

The alignment sometimes gives the last letter of a syllable no length, although the voice goes on: in the man's "I'm an engineer." the last syllable ended 0.24 seconds too early. Then the sound itself gives the end: the first quiet moment, more than 18 dB under the loudest moment of the clip, or the start of the next syllable when the voice does not stop. If the voice comes back in between, there is no clear end and the clip is refused. Published clips keep their times.

`content:voice` times each clip it records, and each published clip whose Sound Spelling changed. It keeps every alignment in `.content-drafts/`, so no clip is paid for twice.

## Every clip is rendered on a paid ElevenLabs plan with a native Thai voice

Starter is the cheapest plan that covers both needs. A line costs about 10 credits there, plus about 1 credit per clip for the ASR round-trip:

- **Commercial rights follow the plan a clip was made on.** Clips made on Free stay [non-commercial with attribution](https://elevenlabs.io/docs/help-center/legal/can-i-publish-the-content-i-generate-on-the-platform) even after an upgrade, while clips made on a paid plan keep their rights after cancelling. The subscription is therefore needed only in months that render, and a Free clip never enters `src/content/` or R2.
- **Native Thai voices need a paid plan.** They live in the Voice Library, which the API refuses to Free accounts with `402 paid_plan_required`. The default voices speak Thai through the model but are not native Thai voices. Female lines use Bua (`wNftMm9mfNi0FgrxUWTC`) and male lines use Kirin (`uI1epevl1X6hqrxEciKt`).

**The library may cost 67,500 credits in total**, the owner decided, counted from 25 December 2026. What was recorded before is not in the count. The account's own counter stands 6,885 higher than ours. The account holds 64,898 credits until 23 January 2027, which is less than the limit. All of them may be used, but spending them is no goal. The owner wrote on 26 December 2026: "you can use all elevenlabs credits", and then: "just use it wisely, I said you can use all, doesn't mean you should force that". So a recording needs a learner who would miss it. The owner says the account buys about 25,000 more by itself when it runs low. Nobody has seen such a purchase yet, nor knows at which balance it comes, so whoever records reads the balance before each run and stops at 5,000 until the owner allows less. No agent changes the plan, the billing or the automatic purchase. `content:voice` counts and stops by itself:

- Every ElevenLabs call goes through one `CreditMeter`, and no client can be built without it. It books what we expect a call to cost at most before the call is sent, and settles it with the cost the vendor reports. A refused request costs nothing. A call that broke off, or whose cost the vendor does not say, keeps its booking. `reserved` in the count names the part that is booked for calls without an answer, so a run that ended early shows what is really spent.
- A Topic is not started when its estimate would pass the limit. The estimate counts the clips that are missing at what a character cost so far, or, before anything is known, at one credit per character and two per clip for listening. A good clip that an earlier run left in the draft is used again, so it counts one credit for its timing. A take that is made again can cost more than the estimate, so each call is checked too.
- The count of every run is in `spending.json`; commit it after each run. A copy in the git folder that all worktrees share counts a run before it is merged and after its worktree is gone. Another computer knows only what is on `main`.
- One recording runs at a time on a computer. A second one is refused, because two would not see each other's cost.
- Only the owner raises the limit, which is `creditLimit` in `lib/credit-meter.ts`.

## Before going live, a native spot-check hears a sample of every pack

The native read covers text; the spot-check covers sound. The sample is 20% of a pack's items, at least 5, plus every item an automated check or a tester flagged. The reviewer listens to both voices of each sampled item against its Thai, Sound Spelling and tones. A single tone, Sound Spelling or particle error sends the whole pack to a full check. A fix to English wording alone does not fail the pack.

`content:spot-check` records the result, and no other command can. It stores a hash of each card's text and clip addresses, so a spot-check is cleared as soon as a card is changed or a new one is added. Taking a card out keeps it, and so does moving one in from another pack that passed. A wrong line can therefore leave a live build the same day. After launch, learner 🚩 flags go to the monthly TFL retainer queue described in [chapter 09](../../internal-docs/product-vision/09-nlp-pipeline-and-qa-eval.md), every fix becomes a regression case, and a card becomes `audited` once a native reviewer has checked it individually.

## The Gate 2 blind test moves to before Gate 4

Preview Audio ships without the 80-clip blind test against Azure; the ASR round-trip, and from going live the spot-check listening, stand in for it until then. The blind test in [chapter 09](../../internal-docs/product-vision/09-nlp-pipeline-and-qa-eval.md) (at least 38/40 forced-choice tone ID per rater, at least 95% syllable match, 0% gender or `kâ`/`ká` errors) runs before Gate 4. If ElevenLabs fails it, the pipeline keeps the same steps, swaps the voice vendor and re-renders every pack. Each clip records its source (`preview` or `studio`), so a re-render or a studio recording replaces a clip and its badge without a schema change.

## Consequences

- **Testers can meet wrong Thai.** No person has read an AI-approved text. The dictionary knows words and not sentences, and three language models can still share a mistake. The owner accepts this for family and friends.
- **Some audio is bought twice.** A text the native speaker changes later is recorded again.
- **Up to 80% of the paid phrases are read by no native speaker.** The per-item checks, the blind reviewer, the rule that one error adds the whole **Topic**, and the flag queue bound that risk. AI reviewers cannot confirm natural Thai or a claim about culture; only the native speaker can.
- **The gate protects against mistakes, not against an agent that edits the gate.** The gate reads the library only from `origin/main`, but its code runs from the working copy, so agents must follow the rule about the keys.
- **What was published before the gate needs people too.** Each of the 49 phrases, 16 prices and 30 dishes needs the owner's approval before a live build.
- **Owner-side doc updates:** the chapter 04 vendor table gains ElevenLabs and Anthropic, and the chapter 02 TFL budget moves the review cost to the native read and the spot-checks, both before launch. Those chapters are Linear documents, outside this repo.
- **Subagents and Gemini see only briefs, texts and rules.** Request files hold no learner data. This decision covers the content pipeline only, not the learner text that [chapter 09](../../internal-docs/product-vision/09-nlp-pipeline-and-qa-eval.md) processes at runtime.
