# 07 — UX Wireframes, Core Flows & Offline Stack

[← Thai Phonetics & Tone System](./06-thai-phonetics-and-tone-system.md) · [Index](https://linear.app/tomasz-goral/document/product-vision-00-overview-e410c2fa17ed) · [Next: Progressive Reading Path →](./08-progressive-reading-path.md)

---

## 1. Key Screen Wireframes `[MVP v1.0]`

### A. Cold-Visitor First 10 Seconds (Zero Signup Wall)
Cold pages lead with big Play buttons and plain English (Sound Spelling slightly smaller right beside `? Sound Guide` so symbols never intimidate first-time visitors). **Badge Discipline:** W6–7 preview pages display **`AI voice`** until W9–13 studio recordings replace them with **`[Studio ✓]`**.

```text
┌─────────────────── /muay-thai (Cold QR) ──────────────────┐
│  What Your Kru Says Between Rounds       [ ? Sound Guide ]│
│  ┌──────────────────────────────────────────────────────┐ │
│  │  ▶  TIRED?           nʉ̀ai mái?   (เหนื่อยไหม) [Studio✓]│ │
│  │  ▶  LIGHTER / EASY!  bao bao     (เบาๆ)              │ │
│  │  ▶  HARDER!          rɛɛng ìik   (แรงอีก)            │ │
│  │  ▶  ONE MORE ROUND!  ìik yók nʉng (อีกยกนึง)         │ │
│  └──────────────────────────────────────────────────────┘ │
│  [ 🥊 Quiz Yourself on 6 Kru Calls (No Signup) → ]        │
│  [ G Continue with Google ]    [ Continue with email ]    │
│  StreetThai • Free pocket tools • $19.99 90-day pass      │
│  (one-time, no auto-renew • unlocks full Muay Thai pack   │
│   + hands-free gym commute loop • runs in your browser)   │
└───────────────────────────────────────────────────────────┘

┌──────────────────── /prices (Cold Link) ──────────────────┐
│  🇹🇭 Can You Survive a Thai Street Market? (~90-Sec Test) │
│  Question 1 / 15 • Tap ▶ for real M/F vendor audio        │
│           [  ▶  Play Vendor Price (M/F)  ]                │
│     [ 45฿ ]     [ 145฿ ]     [ 150฿ ]     [ 105฿ ]        │
│  Finish all 15 → Get your shareable score card ("13/15")  │
│  StreetThai • Free 15-price drill or $19.99 90-day pass   │
└───────────────────────────────────────────────────────────┘

┌─────────────── /dishes/pad-kra-pao (Cold SEO) ────────────┐
│  Polite ending: [● kráp (ครับ)] [ kâ (ค่ะ)] [ ? Guide ]   │
│  SHOW THIS TO THE VENDOR                       [48pt 📱]  │
│  ┌──────────────────────────────────────────────────────┐ │
│  │        ผัดกะเพราหมูสับ ไม่ใส่พริก เพิ่มไข่ดาว ครับ        │ │
│  │  pàt gà-prao mǔu sàp mâi sài prík...                 │ │
│  └──────────────────────────────────────────────────────┘ │
│  Protein: [● mǔu sàp] [gài] [mǔu grɔ̀ɔp] [dtâo-hûu] [jee] │
│  Spice:   [● no chili] [less] [med] [very] [+ ⚠️ Allergy] │
│  [ 🖼️ Save Card PNG (Instant) ] [ 📲 Save Offline App ]   │
│  StreetThai • Allergy & Dietary Cards FREE forever        │
└───────────────────────────────────────────────────────────┘
```

**The first address opens a landing page until somebody presses Start.** `/` shows one real phrase with a pale stroke where its last word belongs, and two cards, `kráp` and `kâ`. A press on a card saves the polite word for the whole app, moves the word into the line and plays the phrase in that voice. The page then has Play, a switch for the word, and Start, which opens Home at the same address. The rail and the tab bar come with Start. The phrase is the first one of "First words", or of the first free Topic until that one is published, and the number of free phrases is counted from the content ([`landing-content.ts`](../../apps/web/src/features/landing/landing-content.ts)).

- **Nobody sees the wrong page first.** The HTML of `/` holds Home and the three states of the landing page, and a small script shows one of them before the first paint ([`landing-marks.tsx`](../../apps/web/src/features/landing/landing-marks.tsx)). Somebody who chose a polite word in an older version goes straight to Home. A device with other marks of the app and no word stays empty for at most 1 s, until the app has read its database.
- **The clip starts in the tap without sound, and sounds when the words stand still,** because phones let sound start only in a tap. One constant makes every such clip sound in the tap itself ([`sound-start.ts`](../../apps/web/src/audio/sound-start.ts)).
- **Start takes no press until a moment after the words stand still,** and the switch ignores the second half of a double tap, so nobody leaves by accident.
- **Before Start the legal pages lead back to the landing page** and stand without the rail.

### B. Clean Daily Home Screen (Pack Mode vs. Capture Mode, Strictly 3 Daily Actions)
Every Home label says what happens when you tap it, in words a first-time learner understands. Internal names (drill, loop, FSRS, Day N) never reach the screen. Home never claims to know where the learner is. Days left on the 90-day pass appear in Settings, not on Home. There is no Panic button.
```text
┌───────────── Home (Pack mode, first 45 days) ─────────────┐
│  StreetThai                                               │
│  Good evening                                             │
│  ┌──────────────────────────────────────────────────────┐ │
│  │  Review · 11 phrases ready · About 2 minutes         │ │
│  │  [ ▶ Start review ]                                  │ │
│  │  [ Listen hands-free ]                               │ │
│  │     Plays your phrases with pauses to repeat them.   │ │
│  └──────────────────────────────────────────────────────┘ │
│  [ + Add a phrase ]                                       │
│      Type it in English, or paste Thai from a chat        │
│  ( Home  •  Phrases  •  Food  •  Settings )   glass tabs  │
└───────────────────────────────────────────────────────────┘

┌──────────── Home (Capture mode, from Day 45) ─────────────┐
│  StreetThai                                               │
│  Good evening                                             │
│  ┌──────────────────────────────────────────────────────┐ │
│  │  Review · 9 phrases ready · About 2 minutes          │ │
│  │  [ ▶ Start review ]                                  │ │
│  │  [ Listen hands-free ]                               │ │
│  │     Plays your phrases with pauses to repeat them.   │ │
│  └──────────────────────────────────────────────────────┘ │
│  This week: 3 of 5 phrases saved                          │
│    "What did your Kru say today, or one thing you wished  │
│     you could say?"                                       │
│    [ + Type English or paste Thai ]                       │
│  [ Pack 4: Condo & Grab ]                                 │
│  ( Home  •  Phrases  •  Food  •  Settings )   glass tabs  │
└───────────────────────────────────────────────────────────┘
```

**The four root tabs float in a liquid-glass capsule on phones.** The capsule is a `<nav aria-label="Main">` with Home, Phrases, Food and Settings as links. It sits 16px in from each side and at least 12px up from the bottom (28px on iPhones with a home indicator), and it is 60px tall with 6px padding and a full radius. It has no border or hairline: the glass and a soft shadow set it apart from the content, which scrolls underneath it and fades out under a 120px scroll fade. The glass is `tab-glass` (white at 84% in light, `#3a3a3b` at 64% in dark) under `blur(24px) saturate(150%)`, and it turns opaque where `backdrop-filter` is unsupported or the user asks for reduced transparency. The active tab sits in a soft `tab-pill` capsule, with a filled icon and a weight-600 `foreground` label, and carries `aria-current="page"`. Inactive tabs use outline icons and `tab-inactive` labels at 500. On a tab change the capsule lifts into a clear lens that magnifies the tabs it passes, springs to the new tab, settles back into the pill, and that tab's icon plays one short motion. Under reduced motion the capsule moves instantly and no icon plays. The capsule shows only on root tabs: it hides on pushed screens such as the Phrase Card and while the keyboard is open.

**On phones screens move like in a native app.** A deeper screen slides in from the right over the last one in 0.35 s, and Back slides it out again. The router asks for this on every navigation ([`screen-change.ts`](../../apps/web/src/lib/screen-change.ts)), so a link needs nothing. A tab's screen fades in with a small shift from the side of its tab, while the tab bar stays live. A swipe from the edge of the screen shows the browser's own slide and no second one. A touch ends the motion at once, so a quick tap on Back or Play works. With reduced motion the new screen is there at once, and desktop has no screen change.

**The tune travels with the Learner.** The words, the tone strokes and the ring of the row that was tapped fly to their place on the next screen, one syllable shortly after the other, and Back brings them home together. This is Ride the Tone in navigation: it shows which phrase, Topic or dish was opened, and nothing else on the screen moves by itself. Everything rests within 0.4 s. Both places name what they show in `data-tune` ([`tune-travel.ts`](../../apps/web/src/lib/tune-travel.ts)). A syllable that stands in another row on the next screen stays with its own screen, because it would cross the others, and a line that a bar covers does not fly. On Home the stroke where the ball waits becomes the first stroke of the phrase. Back to Home only the ball flies: it lands on the stroke just done and rides it into colour. Start becomes Play, and Play becomes Start on the way back. Screens without a tune, such as Settings and a Build-up, only slide.

**The installed app on an iPhone opens and scrolls like a native one.** It opens with the logo on the ground of the app, in light or dark. iOS takes this launch image from the page when the Learner adds the app, so the page draws it for that screen ([`launch-image.ts`](../../apps/web/src/lib/launch-image.ts)). A solid strip as tall as the status bar stays at the top edge, because iOS 26 and later blur the top of an app that has none.

**From 1024px every screen stands right of a 96px rail.** The rail holds the letter mark, the four root tabs as an icon over its name, and at its foot Sign in or Account. The current tab has a soft `tab-pill` behind its icon. The rail never collapses and never leaves: Listen to prices and Listen to answers belong to Phrases, a locked phrase's Paywall to Phrases, and the legal pages to Settings.

**Desktop words fill the window.** They stand on one baseline, as on phones. The Sound Spelling takes the largest size that fits its stage on one row, in width and in height. A line too long for the smallest size takes two rows, each with its strokes right under its own words (`fitLine` in [`packages/ui/lib/word-line.ts`](../../packages/ui/lib/word-line.ts)). The words, Play and its Space key keep their places from phrase to phrase.

**Phone Home shows one Scene.** It names the Topic, the Scene and the next phrase. Each phrase of the Scene is one stroke in the tone of its first syllable, three in a row and joined by thin links. The ball waits at the next phrase. Phrases that are done have their colour, also one further on, such as the end of a **Build-up**, and the others are grey. The button opens the next phrase in silence. It says Start until a phrase of the Topic is done, and Continue after it. Back on Home, the ball rides over the stroke just done and colours it. Nothing else stands on Home to choose. Only on a first visit a quiet row leads to the Sound Spelling intro, until the Learner finishes or hides it. The lessons begin with lines from the first conversation, so after its end Home says on the phone and on a desktop, until the first phrase is done: "You have already said the first lines to Bee. Now listen and say them one by one." A phone held sideways has no room for it. On a phone with room for it one more line says what the drawing is, until a phrase is done: "Each line is one phrase. Its shape shows how your voice moves in the first sound." Beside the next phrase stands how many phrases the Scene has, and once one is done "1 of 5 phrases done".

**Home says when everything is finished.** Once every phrase that the Learner may open is done, Home says "You have finished all the free phrases", or "all the phrases" when nothing is locked. It says that they can be repeated and stay finished, and, while Topics are locked, that the others need the Thailand Pass, with a link to the list of the Topics and never to a price. While access is not known, it speaks of the free phrases and says nothing about the Pass. Every stroke keeps its colour, so nothing looks lost. The button says Repeat and opens the phrase that is named above it. On a desktop the same words stand over the phrase, the line for beginners about the strokes is gone, and Next phrase goes on through the phrases again.

**Home says when a Topic is finished.** While the next phrase is the first one that the Learner does of another Topic, Home says "You have finished “First words”" and, under it, one sentence with what they can say now, such as "You can introduce yourself in Thai." Below that stand "New Topic", its title and its first phrase, with Start as the one way on. The sentence belongs to the Topic in the library map (`canSay`) and names only what its phrases teach; a Topic without one has only the heading. On a desktop the words stand in a card over the phrase. On both sizes the line that explains the strokes stands there too. It ends once a second phrase is done, so nothing moves while the first one plays. No points, praise or streaks, and a paid Topic comes next only with the Thailand Pass.

**The device keeps the Learner's place.** It remembers every phrase that stood large, in the order they were opened for the first time, and in the order of the last time. **A phrase is done once the Learner has met it:** they heard their own line, or went on from it with Next phrase or Done, by key, by swipe or with Enter. One that was only opened, and left with Back or with the arrow keys of a list, is still new, so nobody loses the phrase that Next phrase opened as they stopped for the day. What a device kept before this rule stays done. A row that plays in a list does not count, and neither does a phrase opened from Saved. Home shows the first phrase of the course that is not done yet, so a phrase that somebody needed at once, from the middle of a later Topic, never moves it away from the lesson, and neither does looking back at an old one. Who presses Start or Continue of a later Topic has begun that Topic from the phrase that it opens, and so has everybody whose first two phrases there are done: Home goes on there until it is finished, and then comes back. When an update puts a new phrase at the start of a Topic that was begun, Home offers the lesson until that phrase is done, unless Start began it. Of several Topics that were begun, Home goes on in the one that was gone on with last. Paid Topics follow only with paid access; without it, or while access is not known, Home stays in the free Topics and never sells. Once every phrase is done it goes through them again, on from the one that was opened last. Start of a Topic opens the first phrase there that is new. A sentence that a **Build-up** ended in counts as done, on Home too, and alone it begins no Topic. The button says Start until the first phrase of the Topic is done, and Continue after it, and names the phrase that it opens once any is done. One function decides this, [`next-phrase.ts`](../../apps/web/src/features/topics/next-phrase.ts).

**Desktop Home opens with the next phrase of the Scene.** The phrase stands ready and silent, with its Topic, its Scene and the strokes of the Scene above it. It is done once it was heard, or once the Learner goes on from it, and the ball stays with it. Next phrase opens the one after it and plays it, on into the next Scene. Once the Learner went on, Previous stands left of it and leads back through the phrases of this visit and plays them. In a new visit it leads to the phrase directly before, if that one is done. It plays it, and Next phrase then goes on through the same ones, so none is passed over. The left and right arrow keys do the same. Going back opens nothing new. Over the player a line says what the strokes and colours mean. Once the phrase was heard to its end, one answer takes this place, the first of the card that is not the same as the answer before it: `They may say`, its meaning and its Sound Spelling. It waits to be played, stays for this visit, and nothing around it moves. The way to the Sound Spelling intro stands at the right end of the row, and steps back when a long answer needs the room. Beside the title a quiet link leads to the page of the phrase and names what stands there and not on Home: `What they may say back, and a tip`, or only the part that is there. Home stands at the same phrase when the Learner comes back, unless they opened another phrase in between. In the small strokes of the Scene only the phrases that are done have their colour, in any order, as the ticks in Phrases have it, and beside them stands how many that are, such as "3 of 6 phrases done". A phrase that only stands on the screen is not in it before it was heard or the Learner goes on from it, so Home and Phrases say the same number. Before the first one it says how many there are, and once every phrase is done the number is away. Next phrase keeps its place on the right margin, and Play and Slower stand on the left. Home leads to no other way to practise: Food is a tab, and **Word Sets**, Listen to prices and Listen to answers stand in Phrases. The polite word switch saves the choice for the whole app.

**Desktop Phrases is the Topics beside a stage.** The list keeps its own scroll. A click opens a Topic on the stage, and Up and Down go through all Topics in silence, locked ones too. `/phrases` opens the Topic that was open last, or else the one the Learner is in. Space plays the best-known line, Enter is Start, and a click on a phrase opens it and plays it. On the stage the Scenes stand side by side in their order and all titles of a row start at one height, so the first Scene is always the first thing to read. The **Word Sets** of the Topic stand right of the Scenes in a wide window, and under them in a narrower one, where a link in the head of the Topic ("6 word sets") leads down to them. Beside an open phrase the list holds the phrases of its Topic under their Scenes: Up and Down stay in the Topic, its **Build-ups** included, and the arrow or Esc goes back to the Topics. Enter on the row of the open phrase goes on as Down does, here and in Saved, because Enter means "go on" on every stage, and is done with the phrase, which Down only looks at; on the last phrase nothing follows. The replies stand as cards under the phrase: 1 and 2 trade a card with the large words and play it, and the switch at the top then changes their voice instead of the polite word. Show to a local covers the whole window until Esc.

**Desktop Food shows every dish at once.** The menu fills the width beside the rail with three columns of dish names, each followed by the tone strokes of the dish alone, without how many plates and the polite word. Under the pointer the strokes grow and a ball rides them once. The menu is one stop for Tab: the arrow keys move inside it, and Enter or a click opens the dish and plays it.

**Desktop Prices opens at the first price and gives nothing away.** There is no start screen: question 1 waits silently for Play, Space, a number key or a voice, and every later price plays by itself. Before the pick the vendor's line is always the same 8 grey dashes with 7 equal hops, for every price and both voices, because a tone stroke or a syllable count would tell the answer. The words, strokes and Thai are not in the page yet, also not for screen readers. The keys 1 to 4 pick, Enter is Next after the pick, and Escape closes. After the pick the dashes bend into the vendor's strokes. Under each word stands its **Word Meaning**, and the number words stand out. One line adds them up, as "one hundred + five = 105", or says "four × ten = 40" where one word is the whole number. A number that was said short is explained beside it with its full form, because "thousand, two" is 1,200 and not 1,002. So are "hundred, one", which is 100, and "one, hundred, five", which is 105 and not 150. The page states this only for the price that was said and gives no rule, because "one thousand five" can be 1,500 ([`number-sum.ts`](../../apps/web/src/features/price-drill/number-sum.ts)). The title, tiles and Play keep their places, and Slower plays the line slowly at once. A right answer rests the ball at the end of the line; a wrong one leaves the ring at the start, ready to be heard again. `Their voice` changes the voice in the middle of a run without changing its 15 prices ([`price-run.ts`](../../apps/web/src/features/price-drill/price-run.ts)). A run that is closed goes on at the same price until the app reloads. The results show every missed price as a card that plays it, and Try again asks only those, in the other voice.

**No run of Listen to prices can be passed from memory.** Every run goes from easy to hard, and inside each step the order is another one each time: first 20, which has its own word in the Word Set Numbers, then 40, 50 and 60, then 14, 15 and 16, then 21 and 95, then hundreds and thousands. When there are more prices than a run asks, 20 is never the one left out. Beside 20 stand no two amounts of the same words, such as 14 and 40. So are the wrong amounts and the places of all four. Beside a two-digit price stand only two-digit amounts, and beside a longer one at least two that are as long, as far as there are any. Two amounts of the same words in the other order, such as 14 and 40, always stand together, because the ear has to tell them apart. Try again mixes the missed prices and opens with another one than before. Its wrong amounts are other missed prices first, because the results have just listed them all. Two amounts that a short form can mix up, such as 105 and 150, never stand side by side ([`price-questions.ts`](../../apps/web/src/features/price-drill/price-questions.ts)). The stored page cannot know the order, so its amounts stay hidden until the app runs. An unfinished run keeps its order.

**Phone Prices opens at the first price too, and waits for the first tap on Play.** Before the pick the vendor's line is one thin straight line that the ball crosses while the clip plays, the same for every price. The four amounts stay dim until the clip was heard once. Female and male take turns, and every later price plays by itself 0.7 s after it opens. After the pick the line bends into the strokes each word shows its meaning, one line adds the number up as on a desktop, and Play opens into Next with Slower and a small Play beside it. The number words stay on one row when they fit. A clip that cannot play offers Try again and Skip, and a skipped price leaves the count. The results play each missed price and add up its number, and Try again asks only those, in the other voice. An unfinished run goes on at the same price until the app reloads.

**The desktop Paywall stands beside the list that led to it.** `/plans?phrase=<id>` keeps the Topics with the one of the phrase open, or Saved when the phrase was opened there. `/plans?topic=<id>` keeps the Topics too, with the locked Topic and its grey strokes on top of the offer: Back, Esc or a click on the marked row returns to it, with the focus on what opened the Paywall. `/plans` keeps the Settings list. Leaving an offer empties the consent box. The list rests while a payment runs, because another row would close the checkout. A payment that nobody can confirm empties the consent box on every screen size, so paying again takes a new tick; on a desktop its button also turns quiet. When the Pass turns on, the locked phrase wakes up in place: a silent ball gives each word its colour back, and then the locks leave the list. Without a phrase, the ball fills the 90 days instead. From a Topic, the one button then opens it, on every screen size. The phone and the desktop share one state hook, [`use-paywall.ts`](../../apps/web/src/features/paywall/use-paywall.ts).

**Desktop Settings is a list beside its open page, and each page has its own address.** `/settings` opens the account, or signing in while nobody is signed in. Thailand Pass, Polite word and Help and legal open at `/settings/pass`, `/settings/polite` and `/settings/help`. A Learner without a Pass gets the offer at `/plans` instead. Polite word shows one phrase as a man and as a woman says it: a click on a card plays it and saves the choice for the whole app, and Play and Space repeat the chosen one. Until a choice is made, both sizes say "Not set" and no card is chosen. Below 1024px the polite word is a sheet over Settings, so `/settings/polite` goes back to `/settings`.

**Signing in on a desktop never leaves the window the Learner came from.** The rail, the Paywall and Settings share one flow ([`use-sign-in.ts`](../../apps/web/src/features/account/use-sign-in.ts)): from the rail and the Paywall both steps are a dialog in the middle, and in Settings the email stands on the page and only the code opens the dialog. The code is one field drawn as six places, so paste and autofill work, and a wrong code stays selected so typing starts it again. A message has its own place under the field, so nothing in the dialog moves. Phones keep the sheet from the bottom.

**The desktop legal pages keep their contents list beside the text.** The list marks the section being read, and the way back leads to Help and legal. CSS alone places the list, so the pages read the same without JavaScript.

**The Phrases tab lists the Topics, and shows what is free before anything is tapped.** The free Topics stand first with the strokes of the line each is best known by; the others stand under "With the Thailand Pass" with a lock, and open too. With paid access all of them are one list in the order of the library map. After a Pass ended, a line says when, with Extend. While access is checked, the list shows the last access this device knew ([`last-access.ts`](../../apps/web/src/billing/last-access.ts)), so a paying Learner never sees locks flash. The note keeps "free" only when the server said so. Home waits up to two seconds when the note says paid access, so another Scene never shows first. A Topic that this Learner could not open the last time is drawn locked at once. That note only decides what is drawn: what opens and plays always waits for the **Entitlement**. A device that knows nothing shows both headings and no lock, and a paid Topic is then plain text without a way on.

**Words, Listen to prices and Listen to answers are ways to practise that are not Topics.** On a phone they stand between Saved and the Topics, as rows with a picture, a name and one small line, without strokes and without a number. Words says how many **Word Sets** there are and, until the app knows that the Learner has the Thailand Pass, how many of them are free. Listen to prices is the free price exercise. The Word Set Numbers and the Topic Paying and shopping lead to it too. Its address keeps where it was opened (`/prices?set=<id>` or `/prices?topic=<id>`), so Close and Done lead back there, at the same place and with the focus on the same row. Opened by itself, it leads to Phrases. On a desktop these rows stand in the list over the Topics, where the arrow keys pass them by. The Topic Paying and shopping has the way in as one line without a picture, because the list beside it shows the picture. In Numbers the row ends the words.

**Listen to answers trains the short answer that follows a phrase.** The Learner sees a phrase, hears one **Reply Variant** of about five syllables or fewer and picks what it means. A run has up to six answers with three choices each. It asks only about phrases that the Learner heard or left with Next, and may open, so a Learner who met few phrases gets a shorter run. With fewer than two to ask about, the page shows the picture of the exercise, says to listen to about five phrases first and leads to the next one, and until the third phrase the row in Phrases already says when it opens. Phrases that the Learner did not meet only lend the English of their answers as wrong choices. Beside a phrase that has one short answer stand answers that somebody could well give there too ([`believable-answers.ts`](../../apps/web/src/features/answer-drill/believable-answers.ts)), so the ear decides there as well. Phrases with two clearly different answers come first and both are choices, so the ear decides and not the question. The choices wait until the clip was heard once or the Learner stopped it, and nothing of the answer is in the page before the pick. The first question says that a guess is fine, because the answer may be new. After the pick the line bends into the strokes and each word shows its **Word Meaning**. The line that the Learner says then stands quietly under its meaning, in Sound Spelling and in their own voice, and a tap plays it; on a low or crowded phone page it stands under the choices. Slower appears only then and plays the answer slowly at once; it is lit only while the line sounds slowly, so the first hearing is always at normal speed. A run that is closed goes on at the same answer until the app reloads. The end lists the missed answers without a score and asks them again in the other voice, in another order and with the choices in other places. An answer that is picked right only then does not count as understood, because its meaning stood on the screen before: the end says how many needed another try, keeps all of them to play, and "More answers" leaves them out for one run. A missed answer stays on the device ([`missed-store.ts`](../../apps/web/src/features/answer-drill/missed-store.ts)), comes back in a later run and leaves once it is understood at the first try there. The exercise is free with the free phrases.

**Find a word, phrase or dish looks in the words, the Word Sets, the phrases and the dishes of Food.** The field stands over the list of Word Sets. The sets stand in groups with plain names, such as "Numbers and counting", each in a fixed place, the free ones first in their group and then from the easy to the special ([`word-groups.ts`](../../packages/content/lib/data/word-groups.ts)); the phrase that a set ends on never decides it. From the second letter the results take the place of the list: the words, which play in place, then the sets, then the phrases, each with the name of its Topic, and then the dishes, each with what comes on the plate. A word or phrase that is exactly the text comes first, then the free ones, a set stands over the words when only its name has the text, and the phrases stand first when a phrase is open and nothing over it is. "Yes" and "no" alone find first the phrase that is this answer, over the words ([`extra-words.ts`](../../apps/web/src/features/words/extra-words.ts)). The dishes are free, so they stand over what is locked too, after the open phrases. For "food", "dish", "menu" and "eat" alone, a row "All dishes" stands first and leads to Food. A single food such as "shrimp" has no such row, because it could be read as "here are the dishes with it". What needs the Thailand Pass has a lock, shows no Thai and leads to the Paywall, and one line under the first results with a lock says so. A dish is found by what it is, and never by what is in it: by its name, its other names and spellings, and an allowed list of kinds such as noodles or curry ([`dish-search.ts`](../../apps/web/src/features/words/dish-search.ts)). Its description is not searched, because "shrimp" would then show the few dishes that name it, and a Learner who avoids shrimp would take all others for safe. A line over the dishes says that a description does not name everything in a dish. When nothing was found, the page says so, and the list of Word Sets stays. There, and under all results without a dish, it says that dishes are found by name, such as Pad Thai, or by words such as soup and noodles, and not by what is in them, so that nobody reads "no dish has it". Only a search that is plainly about something else, such as "friend" or "thank you", goes without that line: when in doubt, it stays ([`foods.ts`](../../apps/web/src/features/words/foods.ts)). For a food, a diet or a refusal the line stands over the other results, in the colour of the page. There it says: "This search cannot tell you what is in a dish. It finds dishes by name, such as Pad Thai, or by words such as soup and noodles." It stands there too when a dish was found, and it never names the food, because "which dishes have shrimp", read fast, can turn into "no dishes have shrimp". "No" alone and "no problem" are no such refusal. When no dish was found, the warning that stands over dishes follows it, in the same words ([`dish-words.ts`](../../apps/web/src/features/food/dish-words.ts)), so it is on the page once in both cases. On a desktop the open set steps back while the list shows results, unless it is one of them or holds a word that was found. An everyday English word that the app does not use finds the one that it does, as "toilet" finds "restroom" ([`other-words.ts`](../../apps/web/src/features/words/other-words.ts)); only words with the same meaning stand in that list. Some phrases also have extra search words, as "taxi" for "Please pull over right here" ([`extra-words.ts`](../../apps/web/src/features/words/extra-words.ts)); they are only searched and never shown, because they are no translation. When nothing has the text as it stands, its words are looked for one by one: small words such as "where is the" do not count, every other word has to be there, what the Learner refuses is found only behind a "no", and what they want is never found behind one. A question about what is in the food finds words and no phrase. A search about an allergy finds nothing, because no result is an answer to it. Back of a dish and Back and Done of a phrase that was found lead to the search as it was, until another phrase opens beside it on a desktop, and the Learner's place on Home does not move.

**A Topic is one page: its best-known line, its story, its culture notes and its Scenes.** On a phone `/topics/<id>` plays each phrase in place. A row shows the meaning and its tone strokes at list size, on the page with no box. Tapping it plays the phrase in the learner's voice with a small ball, tapping it again stops it, and starting another row stops the first. The active row, the last one played or else the first of an unfinished Topic, shows the ring and a 44px arrow that opens its Phrase Card. Every row has that link for keyboards and screen readers. When a clip fails, one line in its row says so. Start stays at the bottom edge and opens, in silence, the next phrase of this Topic that is new. Once all are known, the Topic is marked as finished and says so after its last Scene, where Done leads. The button then names the Topic where Home goes on, such as "Next: First days", and opens its phrase. When nothing new is left anywhere, the Topic says what Home says, that all is finished, and the button says Repeat this Topic, goes through it again and keeps its place there. Only culture notes that a native speaker confirmed show; one is open at a time. In a locked Topic everything can be read and nothing plays: the strokes are grey, no Sound Spelling shows, and its rows and its one button lead to the Paywall.

**Back from a phrase leads to its Topic, and Back from a Topic to the list, each at the place where the Learner left it.** This also holds when Home or a link opened the phrase. A phrase opened from Saved goes back to Saved.

### C. Phrase Card (One Phrase in Focus; Everything Else One Tap Away)
The Phrase Card fills the screen (`100dvh`) and has one focus: the large line with its meaning, its Sound Spelling tone syllables and strokes, and Play. The large line is the learner's own when the card opens, and any **Reply Variant** can take its place. Slower and the way on sit beside Play, and every other control opens from More, so the eye lands on the strokes and the thumb lands on Play. The strokes take the largest size at which the title, the strokes and the replies stand on the screen together. The rows of a long line are even, so no word stands alone, and no word is broken while a size fits it. When even the smallest size is too tall, as at 200% text size, the player stays whole at the bottom, the rest scrolls, and its lower edge fades.

```text
┌──────────────────────────────────────────────────────────┐
│  ‹                                                 [ ⋯ ] │
│  You say  AI voice                                       │
│  Let's just pay it all together                          │
│                                                          │
│   jàai    ruam    gan    ləəi    ná     kráp             │
│    ╲_      ━       ━      ━      ‾╱      ‾╱              │
│   (low)   (mid)   (mid)  (mid)  (high)  (high)           │
│                                                          │
│  They may say  QR scan or cash?                       ▶  │
│  or            Separate or together?                  ▶  │
│                                                          │
│   ( ◷ )                   ( ▶ )                   ( › )  │
│   Slower                                    Next phrase  │
└──────────────────────────────────────────────────────────┘
```

- **Play** is the ball that rides the strokes with the voice ([ch.06 §2](./06-thai-phonetics-and-tone-system.md#2-tone-syllables-colour-diacritic-and-tone-stroke-wcag-2x-verified)). A second tap stops the clip. When a clip fails, one line above the player says so until the next try. A line without an **Audio Clip** shows its strokes and no player.
- **A finger can carry the ball** on the Phrase Card and the dish page of a phone. It takes the waiting ring, and the ball follows it along the strokes at the learner's own speed. Each syllable sounds as the ball enters it, cut from the phrase's own clip by its measured times. A fast finger never skips a syllable: each takes the ball at least 0.12 s, and each sounds whole, one after another. Let go, and the ball waits 0.5 s, fades, and the ring is back. Once on a device the ring leans along its stroke to show this. Carrying is an extra: Play still does everything, also for a keyboard and a screen reader.
- **`Next phrase`** is the white key right of Play on a phone. It opens the next phrase of the Topic in silence, on into the next Scene, and the clip that plays stops. After the last phrase it is a tick called `Done`, which leads to the list with the last phrase in sight. In a phrase opened from Saved it goes on inside Saved and passes over locked phrases. Before a locked phrase the list ends: the key never opens the Paywall. A phrase opened from a Word Set has only `Done`, which leads back to that set.
- **The Scene shows where it begins and ends.** At the top of a phrase opened from its Topic or from Home, the strokes of its Scene stand as one small line, in colour up to the open phrase. Its own stroke gets its colour once the phrase is done, as on Home, so the line is full once the last one was heard. Under the replies the first phrase says “A new neighbour” begins here, and the last one “Nat is back” ends here, with the name of the Scene that `Next phrase` leads into. The last phrase of a Topic names the Topic. On a very short phone, under 592 px high, the sentence stands above the replies, so the player never hides it. `Next phrase` keeps its name, because Next always means going on. A phrase opened from Saved, a Word Set or the search shows none of this, because its way on leads elsewhere.
- **Three phrases lead to the words beside them.** A row under the title, with the look of "You can also say", leads from "I'm from the UK" to **Countries**, from "I'm a teacher" to **Jobs**, and from "How much is this?" to **Numbers**. Back returns to the phrase, and the set leaves its last row out when that would open the same phrase again. A phrase never has both rows, and one opened from Saved, a found word or a Word Set has none of these three.
- **A swipe across the phrase** does the same with a finger, and also goes back. The phrase follows the finger with its neighbour beside it, while Play stays in its place. Where the list ends, and in a phrase opened from a Word Set, it gives way a little and springs back. A swipe that starts at the edge of the screen belongs to the browser. A finger on the screen ends a slide at once, so quick taps on `Next phrase` all count. A screen reader hears the place of the new phrase in its list, and has a link to the phrase before, which shows when it has the focus.
- **"Please help me!" says when to use it.** A phone keeps the tip of a phrase under More. This phrase shows the first words of its tip under the title: "When: Only for real danger". A desktop shows the whole tip.
- **Slower** plays at 0.75x and stays on, also in the next Phrase Card, until it is tapped again or the app reloads. Its name stands under the clock in every player, because a clock alone does not say what it does, and the button turns ink while it is on. A tap while the phrase plays slows the voice and the ball from where they are.
- **`AI voice`** stands beside `You say` or `They may say`, over the meaning, while the clip is a **Preview Audio** clip. The Learner never reads the name "Preview Audio".
- **More (⋯) sheet:** `Show to a local` (the Thai script full screen, at least 48px, with `Play it out loud`), `Voice` (Male or Female, for the learner's line; a tap switches it in place; `Your voice` and `Their voice` on a card with replies) and the `Tip`. The sheet follows the finger down and closes when it is let go. A clip that plays goes on while the sheet is open.
- **The meaning of each word stands under the large line** when the line has **Word Meanings**, right under the lowest stroke of its own row, so that it never seems to belong to the row below. Under a word of several syllables it stands in the middle, because it belongs to all of them. The words get smaller for it, down to the same least size as without. On a very small phone a few pages scroll. **`Word meanings`** is the first row of More and a switch: it takes the meanings away for every phrase, and the phone keeps the choice. **`Hear each word`** stands under it. It opens in place and shows each word over its meaning, and a tap on a word plays it. It stays open or closed while the app is open.
- **Save** is a bookmark beside More, on a desktop a button right of Show to a local. With nothing saved, Saved shows no phrase: it says so, and how to save one. It keeps the phrase in the **Memory Bank** on this device ([ADR-0008](../../docs/adr/0008-better-auth-and-rxdb-sync.md#the-memory-bank-is-one-document-per-saved-phrase-on-the-device-only)). The first save on a device says "Saved on this device" for 4 seconds, and a save that fails says "Couldn't save. Try again." A second tap takes the phrase off the list and says "Removed from Saved". It always keeps the whole phrase, never a reply alone, so while a reply is large the bookmark is not there and its place stays free. A small filled one in the row of the learner's own line, on a desktop in its card with the word Saved, then shows that the phrase is saved. On a desktop the lines about a tap on Save stand right under the button; in “Build a sentence” this needs a window of 1280 x 780 px, and a smaller one has them in the small line above the title. It comes back with the learner's own line. List rows, dishes and prices have no Save.
- **Saved** is the first row of Phrases once a phrase is saved. It opens `/saved` on a phone, and on a desktop a list in the place of the Topics, beside the phrase that was saved last. The last saved phrase stands first. A locked one keeps its place, says "With the Thailand Pass" and opens the Paywall, which then has Save too, so that the phrase can be removed. `?list=saved` in the address keeps Back, the swipe and the arrow keys inside Saved, also after a reload, the replies and buying the Pass.
- **A reaction has no replies.** It says when to say it, such as "When a friend shows you their new bag", in the place of `They may say`. That line is text and not a button, and on a desktop the keys 1 and 2 rest.
- **A removed phrase stays open**, and its neighbours stay those of its old place, until another phrase opens. Saving it again before that puts it back in that place. Later it goes first, like any new save.
- **Only what works is shown.** A feature without its own screen or content has no button and no row. The place to the right of Play belongs to the way on, so the microphone gets its own place when it ships. Then `ChatGPT Voice Roleplay`, the `Audited: Kru Name ✓` badge and `Report` join the More sheet.

A tap on a reply makes it the large line, on the same screen. The learner's own line then waits in a row at the top:

```text
┌──────────────────────────────────────────────────────────┐
│  ‹                                                 [ ⋯ ] │
│  ‹ Back to  Let's just pay it all together               │
│                                                          │
│  They may say  AI voice                                  │
│  QR scan or cash?                                        │
│                                                          │
│   (tone syllables, strokes, with the ring)               │
│                                                          │
│ (They may say  QR scan or cash?                        ) │
│  or            Separate or together?                  ▶  │
│                                                          │
│   ( ◷ )                   ( ▶ )                   ( › )  │
│   Slower                                    Next phrase  │
└──────────────────────────────────────────────────────────┘
```

- **Every line has one place.** The learner's own line is always at the top, as the title or as a row. The replies are always at the bottom, in the same order, and the row of the large one is filled. The rows stay in sight while a clip plays, and they never move when another line becomes large.
- **The row of the learner's own line says `Back to`** with an arrow and has no play sign, because it leads back. A tap plays the line too, and a screen reader says both.
- **A tap on a row** makes its line large and plays it with the ball. A second tap stops it, and the next one plays it again. Play repeats the large line, and Slower is the same setting for every line.
- **A reply comes from below and the learner's line from above**, while the old line leaves the same way. With reduced motion the new line fades in.
- **`Next phrase`, the swipe and Back** mean the same whichever line is large. The next phrase opens with the learner's own line.
- **Reply Variant:** its Sound Spelling tone syllables and English meaning, never its Thai script. The address `/phrases/<id>/replies` opens the card with the first one large, in silence, also offline and from a **Build-up**.
- **Word meanings** and **Hear each word** explain the large line, whoever says it. In Hear each word one line over the words says `You say` or `They may say` and what the sentence means, because the sheet covers the lines. A line without Word Meanings has neither row, and the row never shows the words of another line. A large reply of a Build-up shows its meanings without a switch, as its steps do. The reply itself gets no button.
- **On a desktop** `Word meanings` is a switch over the stage, with the key W. It puts the meanings under the strokes of the large line, whoever says it; the reply cards never show them. While the large line has no Word Meanings the switch is not there, and nothing else moves because it stands first in its row. If it had the focus, Play gets it, or the card just used when there is no clip to play. A large reply of a Build-up shows its meanings without a switch, as its steps do. Home has the same switch beside `Slower`, with the same key. On or off, it stays so on Home and on the phrase pages while the app is open.
- **Two voices:** on a card with replies, More holds `Your voice` and `Their voice`. Their voice is Male until the learner changes it, as in desktop price practice, because the vendor's voice doesn't depend on the learner's polite word. Both choices stay while the app is open, and another voice never plays by itself.
- **Say it first** opens from the microphone: the Sound Spelling of each syllable is hidden while its tone stroke stays as the hint. The learner says the phrase from the English, can bring the words back, and records with `Hold: A/B` (hold, or tap once to start and again to stop). This recall-then-compare loop is the learning core of the card, and it is what learner personas valued most.
- **Thai script is not on the default card.** A learner who doesn't read Thai never needs it at the stall, and the vendor sees it through `Show to a local` ([ch.08 Stage 1](./08-progressive-reading-path.md#stage-1--speak-first-mvp-default)).
- **Visual rules:** every syllable in every state is a ch.06 tone syllable: coloured Sound Spelling at weight 600 with its tone stroke underneath, and no box. Active states fill instead of drawing outlines: Slower and recording turn ink. The row of the large line is filled too. Type follows [ADR-0006](../../docs/adr/0006-one-focus-per-screen.md).
- **Duration-Gated Pitch-Contour Overlay:** Whole-phrase cards use `Hold: A/B` audio comparison (`Native 1.0x → 0.4s → User`) with no F0 clutter. Tapping core 1–2 syllable words inside `Word-by-Word` opens Pitch Compare against **`102` isolated studio citation words** (`204` clips): **~77 live/long-vowel words AND the gender-critical `kâ`/`ká` pair display the F0 contour** (3-sec calibration, semitone norm against median F0, DTW alignment, 1-line slope cue), while ultra-short stopped syllables (`< 90ms` voiced vowel like `bàt`, `dtàp`, `kráp`) are suppressed via a **duration gate** to `Hold: A/B` + stop cue. Zero server upload, zero fake % score.
- **Trust Badges:** `[Audited: Kru Name ✓]` appears **only** on studio cards, in the More sheet; custom AI cards are transparently labeled **`Beta Tone Card (auto-generated)`** with yellow `Check tone` chips + `"Ask a Thai friend to verify"` share + **`Practise in ChatGPT Voice`** prompt copy button; synthetic TTS displays an `auto-voice` badge + ID3/C2PA metadata.

### D. Dish Page and Show the Vendor
The dish page in the app lets a learner hear one order and show it. It has the Phrase Card's layout: the dish name at the top, the order's tone strokes in the middle, and the actions at the bottom while the rest scrolls.

```text
┌──────────────────────────────┐  ┌──────────────────────────────┐
│  ‹                           │  │  ✕                           │
│  Pad kra pao                 │  │  In Thai (for the vendor)    │
│  AI voice                    │  │  the stored sentence,        │
│                              │  │  as large as it fits         │
│   (tone syllables, strokes)  │  │                              │
│                              │  │  Your order (for you)        │
│  Your polite word [kráp][kâ] │  │  Pad kra pao                 │
│  ( Show the vendor )   ( ▶ ) │  │  ( ▶ Play it out loud )      │
└──────────────────────────────┘  └──────────────────────────────┘
```

- **Your polite word** switches the whole order: `kráp` and `kâ` each have their own stored sentence and **Audio Clip**. Nothing is spliced. The choice is saved for the whole app.
- **Show the vendor** opens the stored Thai full screen, letter for letter. The type is 54px, or smaller when the widest word needs it, and never below 48px. Rows break only between Sound Spelling words ([`thaiWords`](../../packages/content/lib/thai-words.ts)), so every browser breaks them the same way. On a phone narrower than 360px, a word still too wide for its row at 48px breaks between its syllables. Only the words scroll, and `More below` stands above Play while some Thai is hidden.
- **On a phone each row of Food** shows the dish name and how the dish sounds in Sound Spelling, without the polite word.
- **On desktop the dish opens at `/food/<slug>` beside the list of dishes.** Down and Up open the next dish silently, Space plays, and Esc goes back to the menu with the focus on that dish. An order too long for one row breaks before how many plates, and Show the vendor always breaks there ([`orderParts`](../../apps/web/src/features/food/order-parts.ts)). The order also stands in Thai on a card, and that card opens Show the vendor too.
- **One ink button per screen:** on a phone the dish page has Show the vendor as the ink button, with a quiet Play beside it. On desktop it is Play, the ball, and Show the vendor has the soft `secondary` fill. On the vendor screen it is `Play it out loud`, the only button there besides Close.
- **One clip, two Play buttons:** a clip goes on when Show the vendor opens or closes. There, Play reads `Stop` while it sounds. When a clip fails, one line above the buttons says so on both screens, and the Thai stays.

### E. Build-up (One Verb Becomes a Whole Sentence)
A **Build-up** starts with one Thai verb and adds a word or two at each step, until the **Phrase Card** at its end stands there. Its row, `Build a sentence with “can”`, stands above the Scene that it ends in: on the Topic page, and on a desktop also in the list of the Topic. On the desktop stage of a Topic it stands under the title of that Scene. It belongs to the access of its Topic, so in a locked Topic the row and the address lead to the Paywall. A **Build-up** without all its lines and clips has no row and no page.

- **Known words glide, and only the new word arrives.** Every word of every step is one element for the whole **Build-up**. The words that the Learner knows move to their next places on one spring, then the new word rises and its strokes draw themselves. The meanings of the words follow, the new one in ink. The first step shows no meaning under its word, because the title says it. All of it can be stopped, turned back or overtaken at any moment, and nothing blocks a tap. With reduced motion the words stand in their places at once.
- **Next brings the word and says it.** Before a step was heard, the large button is Play, and a white arrow beside it goes on in silence, so a **Build-up** also works without sound. Once the clip ended or was stopped, Next takes the ink and a small Play stands beside it. Next and Stop take no tap in the first 0.3 s after they changed into each other.
- **The strokes at the top are the steps**, each in the tone of its first new word, with a ball where the Learner is. A stroke before the open step goes back to it, in silence. On a phone a swipe across the words goes to the step before or after, in silence too, and the words follow the finger.
- **The last step is the phrase itself**, with Save, More and, on a phone, the replies in rows under it, which work as on the **Phrase Card**. Next there opens the Scene at the Learner's place in it, whichever line is large. It says that the sentence is complete, and which phrases follow. The strokes at the top are then all in colour. On a phone where the step is taller than the screen this stands above the replies, so nobody has to scroll to see that the sentence is complete. From 1280 px on a desktop this stands between Next and Slower. On a narrower desktop it stands at the right of the small line above the title and says only that the sentence is complete, because the list beside it shows the Scene. While a reply is large a swipe does nothing, and the strokes at the top still lead back. The steps do not count as a place in the Topic.
- **The address keeps the step** (`/phrases/build/can#3`), without a new entry for Back.
- **On a desktop** the steps stand on the stage beside the list. Each takes one row, as large as fits, and the last one has the size and the reply cards of its phrase. Space plays or stops, Enter does what Next does, Left and Right show the other steps at once and in silence, and 1 and 2 trade a reply with the sentence. Up, Down and Esc are those of the list. The meanings always show, so there is no `Word meanings` switch.

The rules live in [`build-up-run.ts`](../../apps/web/src/features/build-up/build-up-run.ts) (what each button does), [`step-glide.ts`](../../apps/web/src/features/build-up/step-glide.ts) (the motion) and [`step-layout.ts`](../../packages/ui/lib/step-layout.ts) (sizes and rows).

### F. How to Read the Sounds (Four Screens on Sound Spelling)
`/sounds` teaches how to read Sound Spelling in about a minute, before the quizzes of Lesson 0. Its four screens are Tone changes meaning, Short and long vowels, Similar consonants, and Four new vowel letters. Each has one or two short sentences and two to five words, 13 in all. Play says the words of a screen one after another in the Learner's voice, and a tap on a word says only that word.

- **It opens from** the landing page, a quiet row on Home (a link on a desktop), the sheet More, the Tip on a desktop, and the first row of Help. It closes to where it was opened. The row on Home goes away for good on this device after Done or its cross.
- **All or nothing:** while one of the 26 clips is missing, or the pack may not show in this build, every way in is hidden and `/sounds` opens Home.
- **Time to repeat:** the first two screens are for listening, with 0.4 s between their words. The last two ask the Learner to speak. There the silence after a word is as long as the word took, so longer with Slower, plus 0.8 s. The ball rests at the end of the line until then and sends out one soft ring, which shows that it is the Learner's turn. After the last word Next is there at once, and the ball still waits.
- **The first screen names all five tones.** A key shows mid, low, falling, high and rising, each with its line, its colour and its name, so no tone is known by its colour alone. The lines stand as high as the voice.
- **On the first screen only the line changes.** While kâao sounds, kǎao is a pale trace. Then the line of kâao glides to its place and bends from the falling into the rising tone, and the letters come up. The Learner sees the same letters with another line.
- **It shares the player of the Build-up**, with its order of Play and Next, its strokes at the top, its swipe and its 0.3 s in which Next takes no tap. The last button is Done.
- **On a desktop** it fills the window without the rail. Space plays or stops, Enter does what Next does, the number keys say a word, Left and Right change the screen in silence, and Esc closes.

The words are in the pack `sound-spelling-intro` ([`sound-intro.ts`](../../packages/content/lib/data/sound-intro.ts)). The rules live in [`sounds-run.ts`](../../apps/web/src/features/sounds/sounds-run.ts) (what is said), [`line-trace.ts`](../../apps/web/src/features/sounds/line-trace.ts) (the line that bends) and [`intro-layout.ts`](../../apps/web/src/features/sounds/intro-layout.ts) (sizes).

---

## 2. Lesson 0 — Dual-Voice Active Ear Quizzes (19 Cards, 42 Unique Words = 84 Clips) `[MVP v1.0]`

Active 2-AFC / 3-AFC forced-choice quizzes across both M & F studio voices (high-confusion tone pairs recycle into the 30% Receptive Listening FSRS pool; v1.1 optionally adds a 3rd/4th talker):

**Part 1 — Core Tones, Particles & 3-Way Stops (10 Cards, 23 unique words, ~3 min):**
1. Mid vs. Low: `gao` (เกา scratch) / `gào` (เก่า old)
2. High vs. Rising: `náa` (น้า aunt/uncle) / `nǎa` (หนา thick)
3. **Falling vs. High (Non-Particle):** `kâa` (ค่า cost/fee) / `káa` (ค้า trade/sell)
4. **Gender-Critical Particle:** `kâ` (ค่ะ statement, Falling) / `ká` (คะ question, High)
5. **Canonical Food Pair:** `kâao` (ข้าว rice, Falling) / `kǎao` (ขาว white, Rising)
6. **Distance Pair:** `glâi` (ใกล้ near, Falling) / `glai` (ไกล far, Mid)
7. 3-AFC Tones: `mâi` (ไม่ not) / **`mái` (ไหม-มั้ย short spoken question — never long `ไม้` `máai`)** / `mài` (ใหม่ new)
8. **3-Way Labial Stop Triplet (all Low):** `bàa` (บ่า shoulder) / `bpàa` (ป่า forest) / `pàa` (ผ่า cut)
9. **3-Way Alveolar Stop Triplet (all Mid):** `dii` (ดี good) / `dtii` (ตี hit) / `tii` (ที time/turn)
10. Velar Stop Contrast: `gài` (ไก่ chicken) / `kài` (ไข่ egg)

**Part 2 — Affricate, Vowel Length, `ng-`, Finals & Unfamiliar Vowels (9 Cards, 19 unique words, ~3 min):**
11. Affricate: `jaam` (จาม sneeze) / `chaam` (ชาม bowl)
12. Short vs. Long `a/aa`: `bàt` (บัตร card) / `bàat` (บาท baht)
13. Short vs. Long `ao/aao`: `kào` (เข่า knee) / `kàao` (ข่าว news)
14. Initial `ng-` vs. `n-`: `ngaan` (งาน work) / `naan` (นาน long time)
15. **Unreleased Final Stops (`-p/-t/-k`):** `dtàp` (ตับ liver) / `dtàt` (ตัด cut) / `dtàk` (ตัก scoop)
16. Unrounded `ʉʉ` vs. `uu`: `kʉʉn` (คืน night / return) / `kuun` (คูณ multiply)
17. Wide `ɛɛ` vs. `ee`: `lɛ̂ɛk` (แลก exchange money) / `lêek` (เลข number)
18. Pure `ɔɔ` vs. `oo`: `bɔ̀ɔk` (บอก tell) / `bòok` (โบก wave)
19. Central `əə` vs. `oo`: `təə` (เธอ you / she) / `too` (โทร call; `โท` "second" is a homophone)

---

## 3. Free-Forever Allergy & Dietary Street Food Builder, Prices & Quick-Copy `[MVP v1.0]`

### A. 3-Step Street Food Order Builder (Zero Credits)
- **Instant First-Visit Offline Backup:** 1-tap **`Save Card PNG`** right on the first visit + browser-aware install guide (iPhone Safari, Chrome or Edge: `Share ↑ → Add to Home Screen`; Android: one `Install app` button; in-app browsers from LINE, WhatsApp, Instagram or Facebook: `Open in your browser` first; `Save to Photos` works everywhere) + `"Offline ready ✓ / Re-download"` badge.
- **Step 1 — Top-100 Dishes (Fuzzy Search):** Indexed on 3+ romanization variants (`kaprao`/`krapow`/`gaprao`) + English keywords (`pàt gà-prao`, `kâao sɔɔi` [Mid `sɔɔi`], `sôm-dtam`, `dtôm-yam`, `pàt tai`, `kâao kài jiao`, iced tea/latte, boat noodles, etc.).
- **Step 2 — 10 Proteins & Dietary Options:** `mǔu sàp` (minced pork), `mǔu grɔ̀ɔp` (crispy pork), `gài` (chicken), `nʉ́a` (beef), `gûng` (shrimp), `tá-lee` (seafood), **`bplaa` (`ปลา` — fish)**, `dtâo-hûu` (tofu), **`mang-sà-wí-rát` (`มังสวิรัติ` — vegetarian, with explicit warning that stalls routinely add fish sauce, oyster sauce, shrimp paste [`gà-bpì` กะปิ] & dried shrimp [`gûng hɛ̂ɛng` กุ้งแห้ง] + 1-tap exclusion toggles)**, and **`jee` (`เจ` — strict Thai vegan: no meat, dairy, eggs, garlic, or onion)**.
- **Step 3 — 24 Modifiers & Dedicated Allergy Cards (Every One With Studio Audio; All 12 Safety Slots 100% Double-Rated):**
  - *Spice & Taste (11):* `mâi sài prík` (no chili), `mâi pèt ləəi` (zero spice; notes `mâi pèt`), `pèt nɔ́ɔi` (less spicy), `pèt glaang` (medium), `pèt mâak` (very spicy), `wǎan nɔ́ɔi` (less sweet), `mâi sài nám-dtaan` (no sugar), `nám-kɛ̌ng nɔ́ɔi` (less ice), `mâi sài nám-kɛ̌ng` (no ice), `mâi sài pàk-chii` (no coriander), `mâi sài pǒng-chuu-rót` (no MSG).
  - *Dedicated Allergy & Dietary Cards (8 — FREE FOREVER + Mandatory Red Cross-Contamination Warning Banner: "Thai stalls share woks, peanut oil, shrimp paste & sauces — never rely on an app alone for severe anaphylaxis."):*
    1. **`pɛ́ɛ tùa lí-sǒng run-rɛɛng`** (`แพ้ถั่วลิสงรุนแรง` — severe peanut allergy)
    2. **`mâi sài tùa`** (`ไม่ใส่ถั่ว` — **no peanuts/beans**; explicitly notes this does NOT cover cashews)
    3. **`pɛ́ɛ aa-hǎan tá-lee / pɛ́ɛ gûng`** (`แพ้อาหารทะเล / แพ้กุ้ง` — **shellfish/seafood & shrimp allergy**, noting dried shrimp `gûng hɛ̂ɛng` & shrimp paste `gà-bpì` in som tam/nam prik)
    4. **`pɛ́ɛ tùa bplʉ̀ak kɛ̌ng / mét má-mûang hǐm-má-paan`** (`แพ้ถั่วเปลือกแข็ง / เม็ดมะม่วงหิมพานต์` — **tree nuts & cashews allergy**)
    5. **`mâi sài kài`** (`ไม่ใส่ไข่` — no egg)
    6. **`mâi sài sii-íu / sɔ́ɔt tùa lʉ̌ang`** (`ไม่ใส่ซีอิ๊ว / ซอสถั่วเหลือง` — no soy sauce)
    7. **`mâi sài nám-bplaa`** (`ไม่ใส่น้ำปลา` — no fish sauce)
    8. **`mâi sài sɔ́ɔt hɔ̌i naang-rom`** (`ไม่ใส่ซอสหอยนางรม` — no oyster sauce)
  - *Portions & Serving (5):* `pí-sèet` (extra/large), `pə̂əm kài daao` (+ fried egg), `pə̂əm kài jiao` (+ Thai omelette), `gin tîi nîi` (eat here), `sài tǔng` (takeaway — *vendors also commonly say `glàp bâan` "take home"*).
- **Honest Offline vs. Online Audio Contract:** Offline (after A2HS) = fuzzy search, 48pt Show-to-Local, **48 standalone studio modifier/allergy clips** (`24 × 2`), and **6 top stall-reply clips** (`3 × 2`: `gin tîi nîi rʉ̌ʉ glàp bâan?`, `pèt mái?`, `sài pàk-chii mái?`). Online = full composed-sentence audio rendered in single-voice EU stock TTS (`auto-voice`), with all 134 base slots TFL-audited.

### B. 30-Price Dual-Voice Ear Drill + Street Mode (60 Studio Clips)
- Free `/prices` mini-drill uses **15 prices in both M & F voices**; Pro unlocks all **30 prices** plus **Street Mode** (client WebAudio light Bangkok street/wok ambient bed + 1.15× natural fast playback on prices & vendor replies).
- Drills 15–20 carrier phrases (`ทั้งหมด...บาทครับ/ค่ะ`), `14/40`, `15/50`, `16/60`, `เอ็ด`, `ร้อยนึง`, `ร้อยยี่` (120฿), `สองร้อยห้าสิบ` (250฿, always in full, because `สองร้อยห้า` is also 205฿), `พันสอง` (1,200฿), `พันห้า` (1,500฿), `ยี่สิบ→ยิบ` *(TFL-verified)*, and natural **`nʉ̀ng rɔ́ɔi hâa bàat`** (105฿) vs. `rɔ́ɔi hâa-sìp rə̌ə kráp/ká?` (150฿).

### C. 6 Exact Quick-Copy Messages (WhatsApp / LINE / Condo Drawer)
1. *Drop-off:* `วางไว้ที่ล็อบบี้ได้เลยครับ/ค่ะ` (`waang wái tîi lɔ́p-bîi dâai ləəi kráp/kâ` — "Please leave it at the lobby.")
2. *Arriving soon:* `กำลังลงไปครับ/ค่ะ อีก 5 นาที` (`gam-lang long bpai kráp/kâ ìik hâa naa-tii` — "Coming down now, 5 minutes.")
3. *Condo repair:* `แอร์ไม่เย็นครับ/ค่ะ รบกวนส่งช่างมาดูหน่อยได้ไหมครับ/คะ` (`ɛɛ mâi yen kráp/kâ, róp-guan sòng châang maa duu nɔ̀i dâai mái kráp/ká` — "AC isn't cold; could you send a technician?")
4. *Rent paid:* `โอนค่าเช่าเรียบร้อยแล้วครับ/ค่ะ` (`oon kâa châo rîap-rɔ́ɔi lɛ́ɛo kráp/kâ` — "Transferred the rent already.")
5. *Laundry check:* `ซักผ้าเสร็จหรือยังครับ/คะ` (`sák pâa sèt rʉ̌ʉ yang kráp/ká` — "Is the laundry ready yet?")
6. *Scooter/pickup:* `พรุ่งนี้กี่โมงสะดวกครับ/คะ` (`prûng-níi gìi moong sà-dùak kráp/ká` — "What time works tomorrow?")

---

## 4. 5 Studio Packs, Weekly Challenges & Offline-First Stack

### A. 5 Pure-Studio Packs (90 Phrases + 30 Replies → 150 Phrases + 50 Replies by M10)
*Internal studio inventory: **`572` launch clips** (`180` Packs 1–3 + `60` replies + `60` prices + `84` Lesson 0 + `48` modifiers/allergy + `120` Pack pitch words + `20` female Chiang Mai `jâo` listening-only clips [Central tone colors disabled]) → **`732` clips by M10** (+80 Pack 4, +80 Pack 5). Customer copy shows honest phrase/reply counts.*

1. **Pack 1 `[Launch]` (30 phrases + 10 replies):** *Essentials, Condo & Everyday Banter* (`mâi`/`mâi châi`/`mâi mii`, `mâi dâai [V]` vs. `[V] mâi dâai`).
2. **Pack 2 `[Launch]` (30 phrases + 10 replies):** *Street Food, Cafes & Classifiers* (`náam kùat nʉng` vs. `náam sɔ̌ɔng kùat`, `pèt nɔ́ɔi` vs. `pèt nɔ̀i`, 9 core classifiers).
3. **Pack 3 `[Launch]` (30 phrases + 10 replies):** *Muay Thai, Gym & Recovery* (authentic Thai-English Kru banter `nʉ̀ai mái?`, `bao bao`, `rɛɛng ìik`, `sûu sûu`, `ìik yók nʉng`, counting / `"again again"`, soreness, massage).
4. **Pack 4 `[M7 Studio]` (30 phrases + 10 replies = 80 clips):** *Condo, Landlord, Scooter, Grab & Laundry*.
5. **Pack 5 `[M10 Studio]` (30 phrases + 10 replies = 80 clips):** *Clinic, Pharmacy, Immigration/90-Day Report & Social Banter*.

### B. 12 Concrete Weekly Challenges + Guided Weekly Capture Ritual
- **Weeks 1–12 Real-Life Missions:** W1 Order street food w/ 2 modifiers • W2 Catch a vendor price without looking • W3 Ask your Kru a pad-work/recovery question • W4 Pay together (`jàai ruam gan`) & choose scan/cash • W5 Send a condo/delivery Thai message • W6 Order iced coffee w/ exact sweetness & ice • W7 Capture 5 real phrases from your week • W8 Ask for a massage pressure adjustment • W9 Handle a Grab/taxi drop-off instruction • W10 Survive a 15-price Street-Mode drill at 80%+ • W11 Recognize Northern `jâo` at a Chiang Mai market • W12 Roleplay a 3-turn stall/gym dialogue via the ChatGPT Voice prompt button.
- **Day-45+ Retention Engine:** English-first weekly *"Capture 5 Real Phrases"* prompts (*"What did your Kru say today?"*, *"One thing you ordered tonight"*, *"One sentence you wished you could say"*) turn real life into personal offline FSRS decks.

### C. Local-First Offline Stack (TanStack DB + RxDB) & Commute Loop
- **Structured Offline-First State (`$0` License Cost):** All structured data (append-only `ts-fsrs` review logs, saved custom cards, pack progress, user particle/settings) runs on **TanStack DB (`@tanstack/rxdb-db-collection`, MIT) + RxDB Core (Apache 2.0) + `getRxStorageDexie()` (Apache 2.0)** with **RxDB HTTP replication through the Elysia API into Neon Postgres** ([ADR-0008](../../docs/adr/0008-better-auth-and-rxdb-sync.md), every write validated and scoped to the signed-in learner) — giving instant reactive queries and conflict-resilient offline sync in the Phase 1 PWA. The Phase 2 NitroUI app keeps the same collections and replication routes but needs a native RxDB storage in place of Dexie, because a native runtime has no IndexedDB.
- **Binary Audio Storage Split:** Binary MP3 blobs (**all 5 Studio Packs** + kept-on-phone saved custom-card audio w/ 1-tap re-download/regenerate if iOS clears low-space storage) live in **Workbox Cache Storage / dedicated IndexedDB blob store** so MP3 binaries never bloat RxDB JSON docs or replication.
- **Hands-Free Audio Commute Loop `[MVP v1.0]` (UI label: "Listen hands-free"):** Autoplays due FSRS/pack/saved-custom audio hands-free with **adjustable 2–4s recall pause + 2–3s shadowing repeat gap** (keeps playing on the iOS lock screen with the mute switch on, in Safari and as an installed PWA, per [ADR-0011](../../docs/adr/0011-ios-lock-screen-commute-loop.md), pending its real-iPhone re-check in TOM-70 QA). **FSRS Integrity Rule:** Passive commute listening logs cards as **`Heard (passive)`** - cards remain **due** until actively graded in a 2-minute tap review.
- **Daily Nudges Without Spam:** Free Web Push (`$0/mo`, zero Thai text in payloads) + Resend Pro Email **capped strictly at 3/week** with user-chosen routine anchors (*"before Muay Thai"*, *"before dinner"*) + `"Leaving Thailand"` FSRS Pause & `"Returning in 2 Weeks"` 5-day refresher.

---

[← Thai Phonetics & Tone System](./06-thai-phonetics-and-tone-system.md) · [Index](https://linear.app/tomasz-goral/document/product-vision-00-overview-e410c2fa17ed) · [Next: Progressive Reading Path →](./08-progressive-reading-path.md)
