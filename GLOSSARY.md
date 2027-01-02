# StreetThai

StreetThai domain terms are canonical everywhere: code, docs, Linear issues, tests, and commit messages.

## Relationships

```mermaid
classDiagram
    direction TB

    Learner "1" *-- "1" Entitlement : holds
    ThailandPass ..> Entitlement : grants monthly, renews until cancelled
    FreeTrial ..> ThailandPass : its first 7 days
    Learner "1" *-- "1" MemoryBank : owns
    Learner "1" *-- "1" Diary : tells
    MemoryBank "1" *-- "*" PhraseCard : saves
    Topic "1" *-- "1" StudioPack : ships as
    Topic "1" *-- "*" Scene : tells
    Topic "1" *-- "*" BuildUp : offers
    Topic "1" *-- "*" WordSet : offers
    Scene "1" o-- "*" PhraseCard : orders
    BuildUp "1" o-- "1" PhraseCard : ends on
    StudioPack "1" *-- "*" PhraseCard : contains
    PhraseCard "1" *-- "*" AudioClip : recorded as
    PhraseCard "1" *-- "0..2" ReplyVariant : expects
    PhraseCard "1" *-- "0..1" Cue : answers
    PhraseCard "1" *-- "*" WordMeaning : explains
    AllergyProfile "1" *-- "*" AllergyCard : renders as
    CaptureInput ..> InferredThai : decoded into
    InferredThai ..> BetaToneCard : displayed on
    ReadingPath "1" *-- "4" ReadingMilestone : progresses through
```

## Learners & Access

**Learner**:
An English-speaking long-stay visitor or traveler in Thailand using StreetThai.
_Avoid_: user, student, customer

**Entitlement**:
The **Learner**'s current access state (Free, or open through a **Thailand Pass**), including any active **Offline Allowance** window.
_Avoid_: plan, license, tier

**Thailand Pass**:
The only thing that StreetThai sells: $9.99 a month, tax included, taken again every month until the **Learner** cancels. It grants paid **Entitlement**.
_Avoid_: subscription, Pro, plan, membership, 90-Day Pass, monthly pass

**Free Trial**:
The first 7 days of a **Thailand Pass**, once per account. The **Learner** gives a card and pays $0; the first $9.99 is taken when the days end, unless they cancelled before.
_Avoid_: free week, test period, no-card trial

**Offline Allowance**:
The 7 days after a paid month during which an offline device retains paid **Entitlement** before requiring online revalidation. A **Free Trial** has none.
_Avoid_: buffer, cache window, offline grace

## Places in the App

**Learn**:
The first tab. It holds the **Steps of Today** and leads the **Learner** through them, and teaches nothing outside them.
_Avoid_: Home, dashboard, lesson tab

**Steps of Today**:
What the **Learner** does on one day, in this order: some phrases from earlier days, and the new phrases of one **Scene**. They stand under the heading "Today", and the day ends when both are done. More phrases from earlier days are an offer after that.
_Avoid_: plan, goals, tasks, streak, lesson

**Phrases**:
The tab where the **Learner** looks something up: the **Topics**, the **Word Sets**, the prices, the answers and the phrases of the **Memory Bank**.
_Avoid_: library, catalog, courses

**Phrase Place**:
One of the parts of **Phrases** under "What do you need?", such as "Eat and drink" or "Help". Every free **Phrase Card**, every paid **Topic** and every **Word Set** has its home in exactly one, and three phrases that help anywhere stand in others too.
_Avoid_: category, section, folder

**Your Lines**:
The **Talk Lines** that belong to one **Learner**: those a talk has asked for, those they said or picked without help on two days or learned in a **Topic** ("Learned"), those in the **Memory Bank** ("Saved"), and those they said, played or showed in the last two weeks ("Lately").
_Avoid_: history, recent, my phrases

**My Days**:
The place in the app that shows the **Diary** of the **Learner**: their own days in their own answers, the real people they heard and the **Big Talks** they held. A day without an entry is never shown or counted.
_Avoid_: calendar, history, streak, journal, statistics

## Curated Content & Safety

**Topic**:
One everyday situation, such as greetings or street food, that groups **Phrase Cards** under a promise of what the **Learner** can do afterwards.
_Avoid_: category, chapter, lesson, unit

**Scene**:
A run of 4 to 7 **Phrase Cards** inside a **Topic**, in the order one short story needs them.
_Avoid_: section, group, dialogue

**Studio Pack**:
The published content of one **Topic**, of one **Word Set**, or of the prices and dishes: AI-written, opened to testers by an **AI Approval** and to everybody else by the owner and a native speaker, and voiced as **Preview Audio** until studio recordings replace it.
_Avoid_: course, module, deck

**AI Approval**:
The record of whether automated checks and AI reviewers find the text of one item good enough for testers, with its scores, risk and reasons. It never stands in for a decision of the owner or a verdict of a native speaker, and never opens a live build.
_Avoid_: approval (alone), AI verdict, auto-approval

**Phrase Card**:
One curated street-Thai expression with Thai script, canonical **Sound Spelling**, visual tone markers, and polite particle pairing (`kráp`/`kâ`/`ká`).
_Avoid_: flashcard, lesson card, item

**Reply Variant**:
A realistic spoken reply a Thai vendor or local may give to a **Phrase Card**, trained for ear recognition. Only the exercise "Listen to answers", its screens and its code call a short one an answer.
_Avoid_: response, answer

**Cue**:
An English line on a **Phrase Card** that names the moment to say it, such as "The driver asks where to turn." Every reaction has one, in place of **Reply Variants**. Another phrase has one only when its English leaves the moment open. It has no Thai and no **Audio Clip**.
_Avoid_: prompt, trigger, context

**Word Meaning**:
The English meaning of one word of a **Phrase Card**, a **Reply Variant**, a **Build-up** step or a line of the **First Conversation**, in the place where it is said.
_Avoid_: gloss, word gloss, breakdown

**First Conversation**:
The first meeting with a neighbour, Bee, made of lines the free **Topics** "First words" and "Getting to know people" already have: the **Learner** says hello, their name, their country and their work.
_Avoid_: onboarding, tutorial, role-play, dialogue

**First Visit**:
The first talk of somebody who has held none: two soups teach them the first words by ear, they get three lines ready at their desk, and hold a whole talk in Thai with a colleague, Ploy. At home a woman on the stairs asks them two questions. It is their **Evening** 1, and somebody who learned here before the talks gets only what is new to them.
_Avoid_: onboarding, tutorial, intro

**Talk at the Drinks Stall**:
A short talk with a seller, made of recorded **Phrase Cards** and **Reply Variants** alone: the **Learner** orders a drink, asks the price, pays and says thank you, and decides some of the lines, such as the drink, a wish for it and how to pay. The seller answers what they decided. A **visit** is one talk from the order to the end, and the next visit is another talk.
_Avoid_: role-play, dialogue, scenario, stall lesson

**Fuller Version**:
The longer or more polite **Phrase Card** for the same need as a simple one, which the simple one leads to with the row "You can also say".
_Avoid_: longer version, polite version, alternative

**Check**:
One time that a talk asks the **Learner** for a line, which is a **Phrase Card**, a **Reply Variant** or another recorded sentence or word: whether they needed help, which word they wanted to say once more, and whether they set right what somebody had wrong. They say it to the room and tell with a tap that they did, because the app hears nobody. Where they cannot speak aloud, it is no mistake. They choose one of two lines, and the right one counts as said, the other one as not known.
_Avoid_: review, test, repetition

**Steps of a Line**:
How well the **Learner** knows one line, from 0 to 5: how many planned returns of it they have passed. The line comes back later with each step.
_Avoid_: level, score, mastery, box

**Evening**:
One part of the talk that goes on from day to day, with a piece of its story. It has a number, and the **Learner** can hold it at any time of the day.
_Avoid_: lesson, episode, session

**Big Talk**:
A talk that the **Learner** holds from memory, with the lines of several **Evenings**.
_Avoid_: exam, test, final

**Diary**:
All that the **Learner** told about their own life in the **Evenings**, each thing with its date. It stays on the phone where it was told, and only a file that the **Learner** keeps holds it a second time. A day in it begins at 4 in the morning.
_Avoid_: log, feed, timeline, memories

**Build-up**:
A short path from one Thai verb, a word at a time, to a full **Phrase Card**.
_Avoid_: verb drill, exercise, pattern

**Word Set**:
A small collection of single words of one kind, such as fruit or colours. It has a fixed place in one of the groups of the list, such as "Food and drink", and belongs to the **Topic** of the phrase that it ends on.
_Avoid_: vocabulary list, word list

**Core Word**:
One of the words that somebody who lives in Thailand needs most, such as "go", "not" and "delicious", with two or three short lines that show it together with other words. It may be a word of a **Word Set** or stand in none.
_Avoid_: top word, basic vocabulary, frequency list

**Moving Picture**:
A drawing that does what a word means, together with the voice. The first time it shows the meaning, the second time a surprise. A **Word Set** has one for each of its words or for none, and some words that the daily talks say often have one without a set. A picture belongs to a word and its **Word Meaning**, so a line in which the same sound means something else has none.
_Avoid_: Animation, animated icon, cartoon

**Dish Taste**:
One to three words on what the usual plate of a dish is like, such as "very spicy, sour, light". It decides which dishes stand under "Not spicy", "Spicy" and "Not fried", and never says that an ingredient is missing.
_Avoid_: trait, tag, dietary label

**Order Change**:
A short line that a **Learner** says right after the order to have a dish cooked in another way, such as "A bit less spicy, please."
_Avoid_: customisation, modifier, option, like, preference

**Verb Use**:
One of the two or three short lines under a verb or a hobby of a **Word Set** that show how people use it, such as "Have you eaten yet?" under "eat" and "I like going to the sea." under "go to the sea".
_Avoid_: example sentence, conjugation, usage

**Talk Line**:
A recorded line that a talk names by its id, in the voice of the person who says it: a **Phrase Card**, a **Reply Variant**, a word, a price, a dish order, a line of a **Core Word**, or a line that was recorded only for the talks and stands in no list.
_Avoid_: utterance, prompt, message

**Near Line**:
A **Talk Line** that a **Learner** could mix up with another one when they only hear it, because both share the beginning, the end or a word. It is about as long and never means the same.
_Avoid_: distractor, wrong answer, decoy

**True Answer**:
A **Talk Line** that a **Learner** can truthfully say about their day or their meal, for one small picture of a day or one dish: a whole line, or the single word, which is a natural answer in Thai.
_Avoid_: canned reply, sample answer

**Daily Talk**:
The talk in the street that goes on from day to day and takes one, three or six minutes. Each visit has five beats: the story answers what stayed open, somebody asks about the **Learner**'s own day, lines come back, the **Learner** asks something, and something stays open.
_Avoid_: lesson, daily practice, exercise, session

**Open Question**:
The question about the story that stands there when a visit of the **Daily Talk** ends, such as "What is Golf hiding in there?". The next visit begins with its answer.
_Avoid_: cliffhanger, teaser, hook

**Audio Clip**:
A spoken clip (male or female voice, plus Chiang Mai `jâo` variants) of one Thai line, such as a **Phrase Card**, **Reply Variant**, **Build-up** step, price or dish order, either studio-recorded or **Preview Audio**.
_Avoid_: recording, sound, TTS

**Preview Audio**:
An **Audio Clip** pregenerated by an AI voice from approved text, until a studio recording replaces it. The **Learner** never reads this name: the app marks such a clip "AI voice".
_Avoid_: TTS, stock audio, fake audio

**Allergy Profile**:
A **Learner**'s selected food allergies and dietary restrictions used to assemble **Allergy Cards**.
_Avoid_: diet settings, food preferences

**Allergy Card**:
A free-forever, offline-ready Thai safety card assembled strictly from audited allergy slots so a vendor can read it with zero mistranslation.
_Avoid_: food card, translation card

**Memory Bank**:
A **Learner**'s personal saved collection of **Phrase Cards** and captured expressions, kept on the device and later synced offline-first. On screen it is called "Saved".
_Avoid_: favorites, bookmarks, saved list

## Phonetics, Decoding & Script

**Sound Spelling**:
The canonical phonetic transcription system used across all StreetThai content (42 living consonants, vowel length, offglides, and exact tone diacritics), derived from Paiboon conventions.
_Avoid_: romanization, transliteration, RTGS, Paiboon+

**Capture Input**:
Ad-hoc Thai text or speech a **Learner** pastes or captures outside curated **Studio Packs**.
_Avoid_: lookup, query

**Inferred Thai**:
Thai inferred at runtime from **Capture Input**, distinct from audited **Studio Pack** copy.
_Avoid_: decoded Thai, translated Thai, raw output

**Beta Tone Card**:
The dedicated UI surface that renders **Inferred Thai** with explicit visual tone markings and beta provenance signaling.
_Avoid_: decoded card, preview card

**Reading Path**:
The progressive 4-stage orthographic path (`Speak First` -> `Class-Batch Consonants` -> `Tone-Colored Script` -> `Native Reader`).
_Avoid_: script bridge, alphabet course, reading mode

**Reading Milestone**:
One of the four milestones along the **Reading Path**.
_Avoid_: script stage, level, step

## Design Process

**Design Prototype**:
A high-fidelity screen or flow design built in Paper, using real-app reference screens from Mobbin as input, to validate UI before it is implemented.
_Avoid_: mockup, wireframe, paper prototype, Figma file
