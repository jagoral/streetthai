# A visit of the Daily Talk is planned whole, and one record on the phone plays it

`startEvening` of [`packages/talk`](../../packages/talk/index.ts) asks the library, the line memory and chance once, and writes the whole visit into one JSON record. From then on `momentNow(record)` gives the screen and `afterMove(record, move, day)` the next record. So whoever leaves in the middle and comes back tomorrow, without a signal or after a restart, gets the same rest, also the same wrong plate. The package holds no clock, no chance and no storage, so a random walk of a thousand visits runs as a plain test.

## The record settles itself, so a crash never counts a line wrongly

- **The record is its own outbox.** What a visit changes outside of it, such as how a line went, stands in `owed` until the app has written it and calls `settleFacts`. A crash between the two writes a fact again, for its own day, which changes nothing there.
- **The page writes each tap at once** ([`talk-store.ts`](../../apps/web/src/features/talk-page/talk-store.ts)): it reads the stored record again, because another tab may have gone on, changes it, saves it whole, writes what is owed and settles that. It does the last two also when it opens. Two tabs that stop between any two writes lose nothing in the random walks of `bun run verify:sync`.
- **A move belongs to one moment.** Each moment carries a number, and a move with an older one gives back the very same record. A second tap and another tab need no rule of their own.
- **A visit of another version is dropped alone.** Its parts change with the app. What is owed and what the Learner told stay.
- **What the Learner told never leaves the phone** ([ADR-0008](0008-better-auth-and-rxdb-sync.md)). `loadTalkLines` still gets the ids of the lines, because they are only content.

## The app finds out how well a line sits from what the Learner does

It hears nothing and says so. Three things count together: the help they took, whether they want to say it once more, and what they do in the story.

| What they do in one turn | Result for the line memory |
| :--- | :--- |
| Say it without help, and without “Say it once more” | `passed` |
| Take the English as help, or read what the other one says, or say it once more, or nod first and then tell them after all | `unsure` |
| Say a new line, or one that the voice said first after a week away, or misunderstand a voice | `unsure` |
| Take the whole line, or the English and then say it once more, or let a mistake about themselves pass | `failed` |
| Say nothing, or read their own line after "I can't talk here" where there are no two to choose from, or say too little twice, or nod where the other one was right | `unsaid` |
| Choose the line that fits out of two, without help | `passed`, also after "I can't talk here", and `unsure` with the English as help |
| Choose the line that doesn't fit | `failed` |

- **Somebody is nearly right, or believes something wrong.** A cook serves the dish with one other word, and one time in three it is the right one. About the Learner themselves nobody can say a line back, because Thai leaves out the "I", so somebody asks what shows their mistake: "What did you have?" to whoever has eaten nothing. Both are data in [`street.ts`](../../packages/talk/street.ts), and [`checks.ts`](../../packages/talk/lib/checks.ts) holds every rule about them.
- **A tap on a word counts nothing.** In the picture the word does what it says, so people tap for fun. Only “Say it once more” tells that a word was hard.
- **A new line is never `passed`,** because it stood there. A line that the Learner never said is never asked for from a situation alone: it opens as a new one, and in one minute a voice says it first.
- **The wrong plate is the same dish with something else,** such as pork for chicken, so that one word tells them apart. Only a dish that comes in one way is mixed up with a **Near Line**.
- **What people have wrong was chosen by AI readers,** and no Thai person has read it yet.
- **No choice between voices in a talk.** It tested the ear of somebody who wanted to speak.
- **Whoever never wants to be asked to speak counts by what they do.** No line of theirs is `unsaid`, or all would come back every day. Whoever finds the right line without help has `passed` it, and so has whoever nods where the other one was right. So their course is as long as that of everybody else.
- **Whoever doesn't speak chooses between two lines,** because reading their own line shows nothing about what they remember. That goes for the setting and for "I can't talk here", and counts the same in both, because the app never hears anybody. Before, eight evenings of somebody on a bus taught them nothing. Both lines stand there by their sounds, and each can be heard first. The second one is what somebody mixed up with theirs, or an answer that the story rules out, such as "I've eaten already." for somebody with a loud stomach. Where the English stands there, it can also be another line that one says to this person in this place. All of this is data in [`second-lines.ts`](../../packages/talk/lib/data/second-lines.ts). It is never one that means nearly the same, or that answers the same question. A line that they know comes first, and while they know too few it is one that they have only heard. So from Evening 2 to 9 practically every silent turn is a choice. Before, half of them had only "Done", which counts for nothing. After a tap on the second one the next page says "Not quite", with the English of what they chose, and then shows the line that fits.
- **A second line rests for a visit when another one fits.** The record keeps in which visit each one last stood there (`stoodBeside`), and the one that rested longest comes first. It is a wish and no rule, because a repeated second line still asks something, and "Done" doesn't.
- **Nothing says "wrong".** After the other line the page says the one that fits, and the story goes on as if they had said it. An answer of the other person to the wrong line would need new texts and recordings for every pair.

## A written Evening says where lines come back, and the plan finds the reason

An Evening is written out whole, in one, three and six minutes, and `returnsHere` marks the places for lines that are due. Whoever stands there asks what the line answers, so no line is only practice:

1. An exchange of that place and person ([`exchanges.ts`](../../packages/talk/lib/data/exchanges.ts)).
2. One that fits this kind of moment ([`anywhere.ts`](../../packages/talk/lib/data/anywhere.ts)): "Are you tired?" before "A little." Nobody asks about food on a ride without a sentence that shows why, and nobody says "Let's go eat!" at the table.
3. A look back to another day, when nothing here asks for it: "One day, with the driver." before "Please pull over right here." Look backs open the visit, before the story, and "That was another day. And this is today:" ends them. So nothing comes between the story and its end, and no meal of a look back is one of today. There is at most one in one minute, three in three and five in six, and never one to a place where the Learner has not been yet. There they can also order for somebody else, which says nothing about their own dinner.

**A line that comes back never contradicts the evening.** [`claims.ts`](../../packages/talk/lib/data/claims.ts) says what a line tells about the Learner or the weather, such as "spice: none". A reason that says something else than any way of the story, or than another line of this visit, is no reason, and the line waits. An Evening names what it tells by itself in `tellsOf`: on Evening 7 nobody asks what the Learner had, because the whole street talks about it. A look back is about another time, so only what lasts has to fit tonight, such as how hot they eat, and look backs never contradict each other. Only a look back asks what the Learner did yesterday, because the last Evening has told it. A line without a real question waits. Before, it came after "Golf asks what you are learning.", and readers took it for an answer that made no sense. `evenings-that-fit.test.ts` walks all Evenings in each length and both voices and looks for every kind of fault that readers without our plans have found.

Real questions leave fewer places for a line, so one more line may come back: four in three minutes and seven in six. In the simulation of 26 Evenings (200 people) people can then say 29.7 lines after three minutes a day, 34.3 after six (35.1 before) and 4.8 after one. In three minutes 5.3 old lines come back in a visit, a due line waits 0.8 days on average, and about ten are due at the end. The middle visit takes 172 seconds in three minutes (168 before) and 199 in six (195 before). To keep that length, in three minutes each new line after the second takes the place of an old one.

Whoever never speaks learns nearly as much: after nine Evenings of three minutes 12.4 lines, and somebody who speaks 12.9.

Nobody asks the same question twice in a visit, or one that the story asks itself: the second line waits for the next visit. So does a line that an Evening doesn't fit, such as "I'm hungry!" after the soup, which its script names in `notTonight`. Due lines that the story brings by itself count towards the four of a visit of three minutes, or the seven of one of six. With nine lines due, or after a week away, the Evening has a form without new lines. Three kinds of new lines still come: one that the next Big Talks need, one that the story can't do without, and one that the Learner asked for with "Learn it now". A Big Talk waits after a week away, because the first visit back is the short one.

A sentence may have a short form, `orBriefly`, for a phone on which the page would scroll. One minute always takes the short form, and so does every page less than 700 px high and narrower than 1024 px. Somebody who speaks to their own family (`toFamily`) leaves out the polite word, in writing and in the sound. A recording without measured times stays whole.

## The next Big Talks get their lines in time

A Big Talk comes only after each of its lines was said once. Somebody who comes for three minutes every day soon has nine lines due on most days, and so held only three of nine Big Talks on their Evening. So the plan counts the lines that the Big Talks ahead still miss, without those that an Evening before them teaches in one of its lengths. As soon as there are 0.7 of them for each Evening that is left, each visit brings one, also while much is due. Then it takes the place of four old lines in three minutes and of two in six, as "Learn it now" does, and a line that the story teaches takes the place of one. Nobody gets such a line in one minute, on the first visit after a week away, on the Evening of another Big Talk, or beside two new lines of the story.

In the simulation people now hold eight of nine on their Evening, and after twelve weeks they can say as many lines as without the rule. In three minutes the middle visit takes three seconds more, and one with a Big Talk takes forty seconds less, because nothing is missing any more. With three old lines in place of four the middle visit would take five seconds more, and with five it would take none, for two lines fewer.

## One minute teaches a line in every second visit at most

In one minute a new line comes when at most two lines are due and the last visit had none. It takes the place of the due line, so the visit gets no longer. Two is enough: in the simulation people can say as many lines after twelve weeks with a limit of two as with one of eight, and about four lines wait for them in place of eleven.

## The story goes on without a line that can't be played

Each place in a script names several lines, the best first, then an English sentence. The plan takes the first that plays: recorded, and on the phone while there is no signal. The **Thailand Pass** makes no difference here ([ADR-0012](0012-entitlements-and-paddle-checkout.md)). So the whole story can be told before the last line is recorded, and also with the free lines alone, and [`tests/street.test.ts`](../../packages/talk/tests/street.test.ts) proves it with the published library. Only a question with fewer than two true answers left is not asked.

*Today* (under `/new`) is where a visit begins and where it ends: the page of the talk has no start and no last page of its own, except for a whole talk that is held again. [`today-state.ts`](../../apps/web/src/features/today/today-state.ts) decides from the record, the **Diary** and the signal which of its states *Today* shows, and every word of it. [`first-today.ts`](../../apps/web/src/features/today/first-today.ts) has the four around the **First Visit**.

**Today begins with the picture that stays.** The words come last, because the engine of the talks and its lines load late. So the HTML of *Today* is the whole page of somebody quite new, and for everybody else a script puts their own scene there before the first paint ([`first-scene.ts`](../../apps/web/src/features/today/first-scene.ts), [`first-marks.tsx`](../../apps/web/src/features/today/first-marks.tsx)). Until the first talk is over, what is stored already tells which one. After that only the engine knows, so *Today* and the talk keep the scenes of the next days (`streetthai.today-scenes.v1`). Without that key the page begins on the wall of the gecko, and nothing else is lost. Nothing asks for the polite word on *Today*, because the **First Visit** does.

Before a talk it asks "How long do you have?", with the last length chosen already, and one button starts. Three buttons with a length each looked like three different talks. A **Big Talk** that waited says its length in words, because it has only one.

After a talk it names one line of the day, when that line helps in real life, and then what stays open ([`gain.ts`](../../apps/web/src/features/today/gain.ts)). "You said this today" stands only over lines that were spoken. A right tap counts as much as a spoken line in the line memory, so the open app remembers which ones were spoken (`spoken-today.ts`) and stores nothing of it. After a reload the page says "You practised this today", which is true either way.

While there is a signal, the phone loads the clips of the next visit ahead, about 90 to 230 of them or 2 to 6 MB, and keeps them until that visit is over. Without a signal only clips on the phone count. When too few are there to tell the story, the visit has none, and the **Evening** waits for the next one.

A Big Talk that was held can be held again from *My Days* (`startTalkAgain`). It changes neither the story nor what stays open. An **Evening** that was left in its middle begins from its start after it, because the record holds one visit.

New lines come in the order in which the next Big Talks need them. `bun run simulate "3 min, every day" 400` in the package walks 400 people through 84 days and shows what a change of these rules does to the number of lines and to the length of a visit.

## The Learner says the line, and taps afterwards

The page asks the **Learner** to say the line aloud, to the room. Then they tap "I said it aloud", the voice says the line, and they compare for themselves. The same button stands in the **First Visit**, in every turn of a talk and in *My days*.

Before, a round dark button said "Speak". One held it, or tapped twice, while a row of dots filled. It looked like a recorder, so people believed that the app checks their voice, and no sentence beside it cured that. The app never listens, and nothing on the page may look as if it did: no holding, no microphone, and nothing that fills while somebody speaks.

- **The button says what the Learner did.** Of the other words that we showed to fresh readers, "Now let me hear it" made one think of the microphone, and "Done" left one unsure.
- **A tap sooner than the recording is long counts as not said** ([`said-after.ts`](../../apps/web/src/features/daily-talk/said-after.ts)). The time runs from the moment when the page opened. Nobody is told off or asked again, and the line comes back another day. The app can't know more than that, and doesn't pretend to.
- **The ways beside it are small and light:** "Help" or "Slower", and "I can't talk here".
- **In *My days* only the first time counts,** as before. So after the voice the button says "Hear it again".

## The First Visit has a plan of its own

The **First Visit** (`/new/start`) is Evening 1, and it does not run through `startEvening`. Its screens teach before they ask: which soup somebody wants is its first word, and a line is found in a question before it is said. None of them is a moment of the Daily Talk, and each would have needed a kind of its own there, for one evening in a life.

- **One pure machine decides every screen** ([`visit-run.ts`](../../apps/web/src/features/first-visit/visit-run.ts)): it takes where somebody is and what they tapped, and says where they are next and what must be written elsewhere. The page writes that first and the place last, so a stop in between repeats a write that changes nothing.
- **At its end `afterFirstVisit` closes Evening 1 in the record of the talks,** as the Evening itself would have. So Evening 2 knows the answers, the open question and the lines, whichever way somebody came. A test compares both records.
- **Who learned here before the talks starts at Ploy's desk.** A line that they have met in any way is neither taught nor listed as new. That includes the lines of a **First Conversation** that they left halfway: the app notes them as met only at its end, so the visit reads the place where they stopped, and writes nothing there.
- **Who leaves in the middle goes on after their last line,** and a talk begins again from its start. On another day the lines that are ready sound once more first.
