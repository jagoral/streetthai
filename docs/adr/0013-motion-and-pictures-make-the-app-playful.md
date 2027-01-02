# Motion and pictures make the app playful, and there is no game

StreetThai is calm by its layout ([ADR-0006](0006-one-focus-per-screen.md)) and playful by how it moves. One ball rides the tone strokes with the voice, the words and strokes of a tapped row travel to the next screen, icons act out what they do, and the words of some **Word Sets** have a **Moving Picture**. The fun therefore sits on the pages where a **Learner** already practises. A separate game or video would be one more place to build and to come back to, and it would teach beside the lesson instead of in it.

## Every movement shows something

A movement says which phrase was opened, where the voice is, or what a word means. It plays once for each action, and nothing loops or moves by itself, but for one twitch of the cat's ear. An icon stays recognisable in every frame and gets no colour of its own. A touch ends or overtakes a movement at once, and with reduced motion the end state is there without it ([chapter 07 §1B](../../internal-docs/product-vision/07-ux-wireframes-and-core-flows.md#b-learn-the-calm-daily-screen-pack-mode-vs-capture-mode-strictly-3-daily-actions)).

Springs come from the hooks of `motion/react` and one-shot movements from CSS. The components of Motion are not used, which keeps the code of the first page small. The cat is the one drawing with an engine of its own (see below).

The landing page is the exception, because it tells a story to somebody who has not opened the app yet. Its film moves with the scroll and has small springs of its own ([ADR-0002](0002-ui-stack.md)). Two things there move without a touch: the ice falls into the tea, and then the ball rides the first line once, in silence. With reduced motion neither happens.

## A drawing must be read without its word

A **Moving Picture** teaches only when a newcomer names the word from the drawing alone, so each one is tested on people who see no other.

- **The first tap shows the whole meaning.** Few people find the second one, so it only adds a surprise.
- **The one who does the work is the subject.** A duck that lifts an elephant says "strong", not "light".
- **Each extra thing becomes the answer.** A flower turned "walk" into "pass", and a fish turned "sleep" into "dream".
- **A picture that is not named alone may stand with a line that is already understood.** It never opens a word. So the pile of mangoes says "a lot" only on the page where the Learner has just said "I like it a lot".
- **The voice says the word once, together with the movement.** Hearing it twice, before and with the picture, felt like a fault.

## Objects and animals, never drawn people

People drawn in code get necks, hands and smiles wrong, so objects or animals tell the scene ([the drawing rules](../../tools/topic-art/README.md)). The mood is bright: a dark scene reads as frightening and not as an adventure. So the one night of the story, when the power is out, is a deep blue page in both themes, never a black one. A candle and a headlight light its pictures, and the lamp in them is off.

## The words of the Learner's line act on their own table

When the app says the Learner's line, each word does what it says while it sounds: on "like" a cat hugs the mango, and on "a lot" more of them fall. A tap on a word does it again. What acts is written down for each line, because the same word is a joke about mangoes and none about health.

[`who-acts.ts`](../../packages/talk/lib/data/who-acts.ts) has the 46 lines at which a small word is acted or a thing of the picture moves, and [`nobody-acts.ts`](../../packages/talk/lib/data/nobody-acts.ts) the other 900 with the reason. The first yes decides:

1. Illness, pain, what somebody can't eat, danger, an emergency, prayer, death, the King: nobody.
2. What a person feels, or how they are: nobody, except that the Learner likes or doesn't want a thing.
3. Who somebody is, and what they did: nobody. A thing may move, such as a wave at "I went to the sea".
4. A thing in the picture that the line is about: the thing.
5. A small word that means here what its picture shows: that word. "Not" is "I don't want it" and never "it isn't so".
6. None of these, or any doubt: nobody.

Two readers decided about the 742 lines of the talks without seeing each other's answers, and where they disagreed about a word, nobody acts. One reader decided about the 204 phrases that no talk has, and in doubt nobody acts there either. A test fails for a line that nobody has decided about, and for one that acts although its English speaks of health, feelings or people. For a new line, `bun run propose-acts` in `packages/talk` proposes an answer, and somebody reads it. A page acts a word only where its picture is drawn, and an animal does it only on the Learner's own wall or in *Phrases*.

What stands in the picture is always the end of a movement ([`acts.ts`](../../apps/web/src/features/acts/acts.ts)), and what the last act began may still be on its way to it. So nobody waits for a picture, and less motion shows the same picture without the way there.

**The cat has a body, and each act is a list of aims for it.** CSS keyframes start from a fixed pose, so a second tap made the cat jump. Now springs carry each part from where it is, with the speed that it has, and the next act only gives them new aims ([`cat-actor.ts`](../../apps/web/src/features/acts/cat/cat-actor.ts)). A tap takes over in the middle, and what the act before it began still comes true: the mango ends in its arms, and the mangoes land. When a voice starts again, the movement is led to its end in about a tenth of a second. The engine asks for frames only while something moves. The face is a [file of its own](../../apps/web/src/features/acts/cat/cat-face.tsx), so it can change without the acts.

**The cat comes up from behind the table a moment after the landlady has spoken,** because nothing moves under a voice. Whoever speaks before that finds it there. One ear twitches once for each table, a good second after the first act, and nothing else moves without a word.

**The Moving Picture of a line stands beside it where nobody acts in the place.** It stands on "It sounds like this", moves once with its word, and again with a tap. A line without that page has its picture in the place of the buttons, from the moment when the Learner has said it, so it never gives an answer away. That screen waits for what still moves, at most 0.8 seconds longer, and a tap goes on at once. By itself the same picture moves once in a visit. [`line-pictures.ts`](../../packages/talk/lib/data/line-pictures.ts) has the 111 lines at which it may stand, and [`lines-without-picture.ts`](../../packages/talk/lib/data/lines-without-picture.ts) the other 109 with the reason: health, how another person is, family and country, a picture about something else, and an elephant. It would stand for the Learner or for a guest, so "I like listening to music" has no picture until another animal wears the headphones. A test fails for a line that nobody has decided about.

**A new line begins with that word, alone and large.** The line grows around it about a second later. Speaking or "Slower" brings the line at once, and nothing waits for the picture to load. A line without such a picture grows as before, and "not yet" and "already" never come first, because nobody names them from their picture.

**Somebody speaks, and then one word.** Nothing moves under a voice. A moment after it one word of the line is acted, once: after "I hear you don't like mango?" the cat sends the mango back. A voice that starts again ends the movement at once, and whoever speaks before it finds it done. With less motion the picture stands there from the start.

**A thing that the Learner gives acts in the picture of the place.** On Ploy's desk the bag of mango stands still while the Learner looks for the words. Once they have said "I've brought you something", each word moves it, until it stands on her side. She is heard and never seen: after her thanks half a mango lies on a plate. Where a thing acts like this, no second picture stands beside the line.

**One shelf shows the words of every line in *Phrases*.** It stands under the search, and a cat sleeps on it until somebody plays a line. The line sounds first, and when its clip ends, about a quarter of a second after the voice, the shelf acts one thing, once ([`features/shelf`](../../apps/web/src/features/shelf/shelf-scene.tsx)):

1. Its small word, when that is "too much", "not", "not yet" or "already". Only the thing changes: "Not spicy" sends a chilli back, "No bag" a bag. The cat is the one from the Daily Talk, and each act is a list of aims for it ([`shelf-stage.ts`](../../apps/web/src/features/shelf/shelf-stage.ts)). "Not yet" and "already" can't be named without their words, so they stand only beside a line that says them and never teach one.
2. Otherwise the Moving Picture that may stand beside the line, by the same list as in the talks. That list has the phrases that no talk has, too.
3. Otherwise the cat sleeps on. That is so for every line about health, about how another person is and about family, and the place *Help* has no shelf at all.

The next tap wins: it ends what moves and begins its own line. The shelf keeps its 118 px from the first paint, so nothing jumps, and the sleeping cat comes with the page, so a line that plays early finds no empty box. Everything else loads after it and never with Home.

**No animal stands where the Learner speaks to somebody,** because it is taken for that person. The one exception is the cat on the Learner's own table in their own room. It never stands at a place that belongs to a named person. There one thing acts after the voice, on the upper edge of their card: an umbrella opens, or ice falls into a glass. "Not yet" and "already" need an animal, so nothing happens there. Where the words leave only a strip of the picture, nothing stands in it.

**The gecko walks on the Learner's own wall, and a voice stops him.** He comes in with the picture, half a second before anybody speaks, and freezes in the middle of a step as soon as a voice starts. After it he only puts his foot down, because then it is the Learner's turn. He walks the rest where there are only words to read, and looks at them once. Nothing of him begins while the Learner listens, chooses or speaks, or beside a thing that the story has put there. With less motion he stands where he is drawn. He needs no picture of his own: [`gecko-body.ts`](../../apps/web/src/features/acts/gecko-body.ts) moves the parts of the drawing on the page, and [`gecko-shapes.ts`](../../apps/web/src/features/acts/gecko-shapes.ts) has the bones for the drawing and for the walk.

**On *Today* the gecko gets into trouble, and nobody explains it.** After Evening 4 the empty bag of the mango hangs on his tail, and before Evening 5 a moth lives in it. It plays once when the page opens, and waits for whoever was away. He never looks at the Learner for help. His line comes after he has looked at the bag himself, and a screen reader hears what hangs there. With less motion the picture alone tells it. The page loads the movement after the words.

**A tortoise goes to look at the riddle, and it never tells.** After Evening 4 somebody wonders what Golf hides behind his door. On "Done for now" the tortoise comes out of its shell, sets off to the door, and falls asleep on the way. Before Evening 5 it is back, has seen it, and isn't saying. It comes only where the story leaves a riddle that somebody could go and look at, and [`tortoise-visits.ts`](../../apps/web/src/features/today/tortoise-visits.ts) lists those Evenings with both lines. It and the gecko take turns: it waits until he has looked at his bag, or sleeps again. Each foot stays on its point of the floor until its next step, so it is heavy and slow, and no joke needs its speed. Where the picture is low, the camera steps back and the wall goes on beside it, because a gecko without his head can't say that he is no hook.

**No signal is the cat's fault.** When the next Evening isn't on the phone, the cat treads on the router, lies down, and its lights go out. A screen reader hears that the cat is asleep on the router. Nothing else of the street stands on the wall then.

**In *My days* a picture acts when its page is opened or heard, once.** Before the first talk the cat stands behind an empty table, looks along it to both sides and shrugs: "For once, it wasn't the cat." On a day at the sea one wave comes up to the feet of the tortoise, which lifts them without looking. The wave comes after the voice, and a voice that starts again sends it away. It never reaches further than the knees, because nobody may think of an accident. The still picture stands there before it and after it, and alone with less motion or where the picture is only a strip, as on a phone of 360 x 640.

**What moves on *Today* stands still while a line plays.** It goes on from there after the voice. The first picture is the one where a movement begins, and its parts are moved as soon as the code has loaded. Without that code it stays. With less motion another picture shows one moment of the same story: the tortoise on its way, and the cat asleep.

**On Evening 4 the door acts.** Three bags of mango fall on the knob, one after the other, and a knock moves the picture twice by 3 px. Here alone the gecko moves beside a thing of the story: he goes to look, and stops more than half of his own length away, because an animal near food isn't funny to everybody. Nothing moves while the landlady speaks. After her voice the door opens by the breadth of a hand, and a fourth bag takes the peg, because the knob is full. A tap too early finds everything in its place, and with less motion it hangs there from the start.

## A picture of the street holds both themes in one file

The places, the things of the people, the dishes, the days and the gecko ([`tools/street-art`](../../tools/street-art/README.md)) show the same place by day and in the evening. Most shapes stay and change only their colour, so one file holds both themes, and the page chooses with two CSS variables. The first 207 drawings took 462 kB compressed this way and 749 kB with a file for each theme, and a change of the theme loads nothing.

The phone stores all of them at the first install, as it does with every other picture, so each one is there without a signal. In the bundles of the install they cost about 176 kB. Loading them one evening at a time would save less than a second on a slow line, and would need a second store that can go wrong.

A picture is shown from its file. One whose parts must move comes into the page, because nothing can reach the parts of a file.

What a story puts on the wall of the gecko or into a street is a small file of its own that lies over the picture. Inside the picture it would be stored once for each of his moods, and every page would load what it doesn't show.

When it is late in a story, the picture shows its evening on a light page, too. It sets the two variables for itself, so no scene needs a third drawing.
